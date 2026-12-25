-- Objetivo: mandato (RM-21): síndico morador ou profissional, subsíndico e conselho fiscal, com
--   prazo, encerramento antecipado e as regras de não sobreposição, com RLS habilitada e forçada.
-- Referência: MER/DER (mandato); RN-CD-10, RN-VO-04 (síndico morador e subsíndico de unidades
--   diferentes); ADR-001; fase 2: E7 (sem SECURITY DEFINER); RM-21, autorizado por Pedro em
--   25/12/2026.
-- Pré-condições: V202612250002 aplicada (vinculo_condominio).
-- Compatibilidade: só cria objetos. Sem extensão: ver o tipo chave_uuid.
-- Risco de lock: SHARE ROW EXCLUSIVE breve em condominio, unidade, vinculo_condominio e usuario
--   (FKs de tabela nova).
-- Recuperação: forward-only. Local/CI: recriar o banco ("pnpm db:instalar"). Ambiente
--   compartilhado: corrigir por nova migration, nunca editando esta.
set local lock_timeout = '5s';
set local statement_timeout = '60s';

-- O GiST nativo não compara uuid por igualdade (seria o btree_gist), mas compara intervalos: o
-- intervalo [x, x] só se sobrepõe a outro [x, x]. Permite EXCLUDE por condomínio sem extensão, e a
-- regra vale entre transações simultâneas em qualquer nível de isolamento.
create type condomifacil.chave_uuid as range (subtype = uuid);

create table condomifacil.mandato (
  id                    uuid primary key default gen_random_uuid(),
  condominio_id         uuid not null references condomifacil.condominio (id),
  vinculo_condominio_id uuid not null,
  funcao                text not null,
  unidade_referencia_id uuid,
  inicio                timestamptz not null,
  -- Pode ser futuro (prazo registrado na posse); vigente = agora em [inicio, fim). Nulo = sem prazo
  -- registrado.
  fim                   timestamptz,
  encerramento_motivo   text,
  registrado_por_id     uuid not null references condomifacil.usuario (id),
  -- Cópia de vinculo_condominio.usuario_id, preenchida só pelo gatilho: a mesma pessoa pode ter
  -- mais de um vínculo ao longo do tempo, e a regra do conselho é por pessoa.
  usuario_id            uuid,
  unique (condominio_id, id),
  foreign key (condominio_id, vinculo_condominio_id)
    references condomifacil.vinculo_condominio (condominio_id, id),
  foreign key (condominio_id, unidade_referencia_id)
    references condomifacil.unidade (condominio_id, id),
  check (funcao in ('sindico_morador', 'sindico_profissional', 'subsindico', 'conselho_fiscal')),
  constraint mandato_unidade_conforme_funcao check (
    case funcao when 'sindico_profissional' then unidade_referencia_id is null
                when 'conselho_fiscal' then true
                else unidade_referencia_id is not null end),
  check (encerramento_motivo in ('renuncia', 'destituicao', 'desligamento_profissional')),
  check (encerramento_motivo is null or fim is not null),
  check (fim >= inicio), -- fim = inicio (intervalo vazio) cancela o que nem começou
  constraint mandato_um_sindico exclude using gist (
    condomifacil.chave_uuid(condominio_id, condominio_id, '[]') with &&,
    tstzrange(inicio, fim) with &&
  ) where (funcao in ('sindico_morador', 'sindico_profissional')),
  constraint mandato_um_subsindico exclude using gist (
    condomifacil.chave_uuid(condominio_id, condominio_id, '[]') with &&,
    tstzrange(inicio, fim) with &&
  ) where (funcao = 'subsindico'),
  -- RN-CD-10, RN-VO-04. Dois síndicos ou dois subsíndicos já são recusados acima. O condomínio entra
  -- na chave para uma unidade alheia cair na FK, sem revelar conflito de outro condomínio.
  constraint mandato_unidades_diferentes exclude using gist (
    condomifacil.chave_uuid(condominio_id, condominio_id, '[]') with &&,
    condomifacil.chave_uuid(unidade_referencia_id, unidade_referencia_id, '[]') with &&,
    tstzrange(inicio, fim) with &&
  ) where (funcao in ('sindico_morador', 'subsindico')),
  constraint mandato_conselheiro_sem_sobreposicao exclude using gist (
    condomifacil.chave_uuid(condominio_id, condominio_id, '[]') with &&,
    condomifacil.chave_uuid(usuario_id, usuario_id, '[]') with &&,
    tstzrange(inicio, fim) with &&
  ) where (funcao = 'conselho_fiscal' and usuario_id is not null) -- [nulo, nulo] cobriria todos
);
create index mandato_vinculo on condomifacil.mandato (condominio_id, vinculo_condominio_id);
create index mandato_unidade on condomifacil.mandato (condominio_id, unidade_referencia_id)
  where unidade_referencia_id is not null;
create index mandato_registrado_por on condomifacil.mandato (registrado_por_id);

-- Vínculo inexistente ou de outro condomínio deixa usuario_id nulo; a FK ou a política recusa a
-- linha em seguida.
create function condomifacil.preencher_usuario_do_mandato() returns trigger
  language plpgsql
  as $$
begin
  new.usuario_id := (select vc.usuario_id from condomifacil.vinculo_condominio vc
    where vc.condominio_id = new.condominio_id and vc.id = new.vinculo_condominio_id);
  return new;
end
$$;
revoke all on function condomifacil.preencher_usuario_do_mandato() from public;
create trigger mandato_usuario
  before insert or update of condominio_id, vinculo_condominio_id, usuario_id
  on condomifacil.mandato
  for each row execute function condomifacil.preencher_usuario_do_mandato();

create function condomifacil.verificar_encerramento_de_mandato() returns trigger
  language plpgsql
  as $$
begin
  if new.fim is null or new.fim >= old.fim or new.encerramento_motivo is null then
    raise exception 'mandato %: só se antecipa o fim, e com motivo', new.id
      using errcode = '23514', constraint = 'mandato_encerramento_antecipado';
  end if;
  return new;
end
$$;
revoke all on function condomifacil.verificar_encerramento_de_mandato() from public;
create trigger mandato_encerramento_antecipado
  before update of fim, encerramento_motivo on condomifacil.mandato
  for each row execute function condomifacil.verificar_encerramento_de_mandato();

alter table condomifacil.mandato enable row level security;
alter table condomifacil.mandato force row level security;
create policy mandato_leitura_tenant on condomifacil.mandato
  for select to app_user using (condominio_id = condomifacil.condominio_atual());
create policy mandato_inclusao_tenant on condomifacil.mandato
  for insert to app_user
  with check (condominio_id = condomifacil.condominio_atual()
              and registrado_por_id = condomifacil.usuario_atual());
-- Terminado não casa com o USING: é imutável.
create policy mandato_encerramento_tenant on condomifacil.mandato
  for update to app_user
  using (condominio_id = condomifacil.condominio_atual()
         and (fim is null or fim > clock_timestamp()))
  with check (condominio_id = condomifacil.condominio_atual());
grant select on condomifacil.mandato to app_user;
-- encerramento_motivo só entra no encerramento.
grant insert (id, condominio_id, vinculo_condominio_id, funcao, unidade_referencia_id, inicio, fim,
              registrado_por_id)
  on condomifacil.mandato to app_user;
grant update (fim, encerramento_motivo) on condomifacil.mandato to app_user;
