-- Objetivo: substituicao (RM-21): ausência programada do síndico, assumida pelo subsíndico, com
--   RLS habilitada e forçada. O estado (agendada, vigente, encerrada) é derivado na leitura.
-- Referência: MER/DER (substituicao); C21-07 (só ausência programada); RN-CD-12, RN-CD-28 (o
--   beneficiário não ativa nem desativa); ADR-001; fase 2: E7 (sem SECURITY DEFINER); RM-21,
--   autorizado por Pedro em 25/12/2026.
-- Pré-condições: V202612250004 aplicada (mandato e tipo chave_uuid).
-- Compatibilidade: só cria objetos.
-- Risco de lock: SHARE ROW EXCLUSIVE breve em condominio, mandato e usuario (FKs de tabela nova).
-- Recuperação: forward-only. Local/CI: recriar o banco ("pnpm db:instalar"). Ambiente
--   compartilhado: corrigir por nova migration, nunca editando esta.
set local lock_timeout = '5s';
set local statement_timeout = '60s';

create table condomifacil.substituicao (
  id                    uuid primary key default gen_random_uuid(),
  condominio_id         uuid not null references condomifacil.condominio (id),
  mandato_sindico_id    uuid not null,
  mandato_subsindico_id uuid not null,
  inicio                timestamptz not null,
  fim_previsto          timestamptz not null,
  -- Instante do retorno; nulo até lá. Anterior a inicio = agendada cancelada (período vazio).
  fim                   timestamptz,
  ativado_por_id        uuid not null references condomifacil.usuario (id),
  desativado_por_id     uuid references condomifacil.usuario (id),
  motivo                text,
  unique (condominio_id, id),
  foreign key (condominio_id, mandato_sindico_id) references condomifacil.mandato (condominio_id, id),
  foreign key (condominio_id, mandato_subsindico_id)
    references condomifacil.mandato (condominio_id, id),
  check (fim_previsto > inicio),
  check (fim <= fim_previsto),
  constraint substituicao_retorno_com_autor check ((fim is null) = (desativado_por_id is null)),
  check (motivo <> ''),
  -- Período efetivo; greatest evita o intervalo invertido da agendada cancelada.
  constraint substituicao_sem_sobreposicao exclude using gist (
    condomifacil.chave_uuid(condominio_id, condominio_id, '[]') with &&,
    tstzrange(inicio, greatest(inicio, coalesce(fim, fim_previsto))) with &&
  )
);
create index substituicao_mandato_sindico on condomifacil.substituicao
  (condominio_id, mandato_sindico_id);
create index substituicao_mandato_subsindico on condomifacil.substituicao
  (condominio_id, mandato_subsindico_id);
create index substituicao_ativado_por on condomifacil.substituicao (ativado_por_id);
create index substituicao_desativado_por on condomifacil.substituicao (desativado_por_id)
  where desativado_por_id is not null;

-- funcao e pessoa do mandato são imutáveis para o app_user, então basta verificar na escrita.
-- Mandato inexistente ou de outro condomínio não é achado aqui; a FK ou a política recusa a linha.
create function condomifacil.verificar_substituicao() returns trigger
  language plpgsql
  as $$
declare
  funcao_sindico text;
  substituto record;
begin
  select m.funcao into funcao_sindico from condomifacil.mandato m
    where m.condominio_id = new.condominio_id and m.id = new.mandato_sindico_id;
  select m.funcao, m.usuario_id into substituto from condomifacil.mandato m
    where m.condominio_id = new.condominio_id and m.id = new.mandato_subsindico_id;
  if funcao_sindico not in ('sindico_morador', 'sindico_profissional')
     or substituto.funcao <> 'subsindico' then
    raise exception 'substituição %: exige mandato de síndico e mandato de subsíndico', new.id
      using errcode = '23514', constraint = 'substituicao_funcoes_dos_mandatos';
  end if;
  if substituto.usuario_id in (new.ativado_por_id, new.desativado_por_id) then
    raise exception 'substituição %: o beneficiário não ativa nem desativa', new.id
      using errcode = '23514', constraint = 'substituicao_beneficiario_nao_aciona';
  end if;
  -- recusar_fim_futuro não serve: aceita fim futuro anterior a inicio.
  if new.fim > clock_timestamp() then
    raise exception 'substituição %: retorno no futuro', new.id
      using errcode = '23514', constraint = 'fim_nao_futuro';
  end if;
  return new;
end
$$;
revoke all on function condomifacil.verificar_substituicao() from public;
create trigger substituicao_valida
  before insert or update on condomifacil.substituicao
  for each row execute function condomifacil.verificar_substituicao();

alter table condomifacil.substituicao enable row level security;
alter table condomifacil.substituicao force row level security;
create policy substituicao_leitura_tenant on condomifacil.substituicao
  for select to app_user using (condominio_id = condomifacil.condominio_atual());
create policy substituicao_inclusao_tenant on condomifacil.substituicao
  for insert to app_user
  with check (condominio_id = condomifacil.condominio_atual()
              and ativado_por_id = condomifacil.usuario_atual());
-- Encerrada, por retorno ou por prazo, não casa com o USING: é imutável.
create policy substituicao_retorno_tenant on condomifacil.substituicao
  for update to app_user
  using (condominio_id = condomifacil.condominio_atual()
         and fim is null and fim_previsto > clock_timestamp())
  with check (condominio_id = condomifacil.condominio_atual()
              and desativado_por_id = condomifacil.usuario_atual());
grant select on condomifacil.substituicao to app_user;
grant insert (id, condominio_id, mandato_sindico_id, mandato_subsindico_id, inicio, fim_previsto,
              ativado_por_id, motivo)
  on condomifacil.substituicao to app_user;
grant update (fim, desativado_por_id) on condomifacil.substituicao to app_user;
