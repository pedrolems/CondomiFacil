-- Objetivo: habilitacao_unidade (o morador habilitado) e a invariante de ocupação verificada no
--   commit: desocupada não tem habilitado; ocupada tem exatamente um, ou nenhum com
--   regularizacao_pendente (RM-21).
-- Referência: MER/DER (habilitacao_unidade); RN-CD-04, RN-CD-18, RN-CD-24; ADR-001; fase 2: E7
--   (sem SECURITY DEFINER); RM-21, autorizado por Pedro em 25/12/2026.
-- Pré-condições: V202612250002 aplicada, sem unidade ocupada irregular (a verificação só alcança
--   escritas a partir desta migration).
-- Compatibilidade: cria objetos e acrescenta gatilhos em unidade e vinculo_unidade.
-- Risco de lock: SHARE ROW EXCLUSIVE breve em unidade e vinculo_unidade (gatilhos e FKs).
-- Recuperação: forward-only. Local/CI: recriar o banco ("pnpm db:instalar"). Ambiente
--   compartilhado: corrigir por nova migration, nunca editando esta.
set local lock_timeout = '5s';
set local statement_timeout = '60s';

create table condomifacil.habilitacao_unidade (
  id                 uuid primary key default gen_random_uuid(),
  condominio_id      uuid not null references condomifacil.condominio (id),
  unidade_id         uuid not null,
  vinculo_unidade_id uuid not null,
  inicio             timestamptz not null,
  fim                timestamptz,
  registrado_por_id  uuid not null references condomifacil.usuario (id),
  unique (condominio_id, id),
  foreign key (condominio_id, unidade_id) references condomifacil.unidade (condominio_id, id),
  foreign key (condominio_id, vinculo_unidade_id, unidade_id)
    references condomifacil.vinculo_unidade (condominio_id, id, unidade_id),
  check (fim >= inicio)
);
create unique index habilitacao_unidade_vigente on condomifacil.habilitacao_unidade
  (condominio_id, unidade_id) where fim is null;
create index habilitacao_unidade_unidade on condomifacil.habilitacao_unidade
  (condominio_id, unidade_id);
create index habilitacao_unidade_vinculo on condomifacil.habilitacao_unidade
  (condominio_id, vinculo_unidade_id);
create trigger habilitacao_unidade_fim_nao_futuro
  before insert or update on condomifacil.habilitacao_unidade
  for each row execute function condomifacil.recusar_fim_futuro();

-- Regrava a linha da unidade sem alterá-la: serializa as transações que mexem na mesma unidade e
-- agenda a verificação do commit, que fica só em unidade. Unidade inexistente ou de outro tenant
-- não é achada aqui; a FK ou a política recusa a linha em seguida.
create function condomifacil.serializar_pela_unidade() returns trigger
  language plpgsql
  as $$
begin
  update condomifacil.unidade set regularizacao_pendente = regularizacao_pendente
    where condominio_id = new.condominio_id and id = new.unidade_id;
  return new;
end
$$;
revoke all on function condomifacil.serializar_pela_unidade() from public;
create trigger habilitacao_unidade_serializa
  before insert or update on condomifacil.habilitacao_unidade
  for each row execute function condomifacil.serializar_pela_unidade();
-- Encerrar o vínculo do habilitado sem encerrar a habilitação também quebra a invariante.
create trigger vinculo_unidade_serializa
  before update on condomifacil.vinculo_unidade
  for each row execute function condomifacil.serializar_pela_unidade();

-- Diferida: relê o estado final da transação, com o papel e o contexto de quem escreveu. Unidade
-- invisível no commit (contexto trocado no meio da transação) é recusada.
create function condomifacil.verificar_habilitado_da_unidade() returns trigger
  language plpgsql
  as $$
declare
  u record;
  h record;
begin
  select situacao_ocupacao, regularizacao_pendente,
         case situacao_ocupacao when 'residida_pelo_proprietario' then 'proprietario_representante'
                                when 'alugada' then 'inquilino' end as tipo_esperado
    into u from condomifacil.unidade
    where condominio_id = new.condominio_id and id = new.id;
  if not found then
    raise exception 'unidade % fora do contexto no commit', new.id
      using errcode = '23514', constraint = 'unidade_habilitado_coerente';
  end if;

  select count(*) filter (where hu.fim is null) as vigentes,
         -- Dependente nunca; o vigente é do tipo que a ocupação pede, com vínculo não encerrado.
         coalesce(bool_or(vu.tipo = 'dependente' or hu.inicio > clock_timestamp()
           or (hu.fim is null
               and (vu.fim is not null or vu.tipo is distinct from u.tipo_esperado))), false)
           as invalida
    into h
    from condomifacil.habilitacao_unidade hu
    join condomifacil.vinculo_unidade vu
      on vu.condominio_id = hu.condominio_id and vu.id = hu.vinculo_unidade_id
    where hu.condominio_id = new.condominio_id and hu.unidade_id = new.id;

  -- O índice único já impede dois vigentes; desocupada com vigente cai em "invalida".
  if h.invalida
     or (u.tipo_esperado is not null and h.vigentes = 0 and not u.regularizacao_pendente)
     or exists (
       select from condomifacil.habilitacao_unidade a
       join condomifacil.habilitacao_unidade b
         on b.condominio_id = a.condominio_id and b.unidade_id = a.unidade_id and b.id > a.id
       where a.condominio_id = new.condominio_id and a.unidade_id = new.id
         and tstzrange(a.inicio, a.fim) && tstzrange(b.inicio, b.fim))
  then
    raise exception 'unidade %: habilitado incoerente com a ocupação %', new.id, u.situacao_ocupacao
      using errcode = '23514', constraint = 'unidade_habilitado_coerente';
  end if;
  return null;
end
$$;
revoke all on function condomifacil.verificar_habilitado_da_unidade() from public;
create constraint trigger unidade_habilitado_coerente
  after insert or update of situacao_ocupacao, regularizacao_pendente on condomifacil.unidade
  deferrable initially deferred
  for each row execute function condomifacil.verificar_habilitado_da_unidade();

alter table condomifacil.habilitacao_unidade enable row level security;
alter table condomifacil.habilitacao_unidade force row level security;
create policy habilitacao_unidade_leitura_tenant on condomifacil.habilitacao_unidade
  for select to app_user using (condominio_id = condomifacil.condominio_atual());
create policy habilitacao_unidade_inclusao_tenant on condomifacil.habilitacao_unidade
  for insert to app_user
  with check (condominio_id = condomifacil.condominio_atual()
              and registrado_por_id = condomifacil.usuario_atual());
create policy habilitacao_unidade_encerramento_tenant on condomifacil.habilitacao_unidade
  for update to app_user
  using (condominio_id = condomifacil.condominio_atual() and fim is null)
  with check (condominio_id = condomifacil.condominio_atual());
grant select on condomifacil.habilitacao_unidade to app_user;
grant insert (id, condominio_id, unidade_id, vinculo_unidade_id, inicio, fim, registrado_por_id)
  on condomifacil.habilitacao_unidade to app_user;
grant update (fim) on condomifacil.habilitacao_unidade to app_user;
