-- Objetivo: solicitacao (tenant): pedido de cadastro, alteração ou remoção do síndico, com decisão
--   única por outra pessoa, e a contagem de pendentes para a plataforma, sem o conteúdo.
-- Referência: pacote da fase 2, seção 6.3 (decisões 7, 13, 18); RN-CD-06, RN-PL-03 e 05; RF-AD-02 e
--   03; MER/DER (solicitacao); política de acesso, 5.3; contrato SolicitacaoSindico; ADR-001.
-- Pré-condições: V202612280001 aplicada (apuracao_condominio).
-- Compatibilidade: só cria objetos. Os demais tipos do contrato entram com seus módulos.
-- Risco de lock: SHARE ROW EXCLUSIVE breve em condominio, unidade e usuario (FKs de tabela nova).
-- Recuperação: forward-only. Local/CI: recriar o banco ("pnpm db:instalar"). Ambiente
--   compartilhado: corrigir por nova migration, nunca editando esta.
set local lock_timeout = '5s';
set local statement_timeout = '60s';

create table condomifacil.solicitacao (
  id                 uuid primary key default gen_random_uuid(),
  condominio_id      uuid not null references condomifacil.condominio (id),
  solicitante_id     uuid not null references condomifacil.usuario (id),
  tipo               text not null check (tipo in ('cadastro', 'alteracao', 'remocao')),
  unidade_id         uuid,
  descricao          text not null check (char_length(descricao) between 1 and 1000),
  estado             text not null default 'pendente'
    check (estado in ('pendente', 'concluida', 'recusada')),
  enviada_em         timestamptz not null default now(),
  -- Instante da decisão, também na recusa.
  atendida_em        timestamptz,
  executor_id        uuid references condomifacil.usuario (id),
  motivo_recusa      text check (char_length(motivo_recusa) between 1 and 500),
  importacao_inicial boolean not null default false,
  unique (condominio_id, id),
  foreign key (condominio_id, unidade_id) references condomifacil.unidade (condominio_id, id),
  constraint solicitacao_decisao_completa check (
    (estado = 'pendente') = (atendida_em is null)
    and (estado = 'pendente') = (executor_id is null)),
  constraint solicitacao_motivo_so_na_recusa check ((estado = 'recusada') = (motivo_recusa is not null)),
  constraint solicitacao_propria check (executor_id <> solicitante_id),
  check (atendida_em >= enviada_em)
);
create index solicitacao_fila on condomifacil.solicitacao (condominio_id, estado, enviada_em);
create index solicitacao_unidade on condomifacil.solicitacao (condominio_id, unidade_id)
  where unidade_id is not null;

-- Regravar a apuração serializa com a transição, que trava a mesma linha antes de contar pendentes:
-- depois da espera, a leitura da modalidade já vê a transição confirmada (READ COMMITTED).
create function condomifacil.apurar_solicitacao() returns trigger
  language plpgsql
  as $$
begin
  update condomifacil.apuracao_condominio
    set solicitacoes_pendentes = solicitacoes_pendentes + case tg_op when 'INSERT' then 1 else -1 end
    where condominio_id = new.condominio_id;
  if tg_op = 'INSERT' and exists (select from condomifacil.condominio
      where id = new.condominio_id and modalidade_gestao = 'autogestao_essencial') then
    raise exception 'autogestão não tem fila de solicitações'
      using errcode = '23514', constraint = 'solicitacao_modalidade';
  end if;
  return null;
end
$$;
revoke all on function condomifacil.apurar_solicitacao() from public;
create trigger solicitacao_enviada
  after insert on condomifacil.solicitacao
  for each row when (new.estado = 'pendente')
  execute function condomifacil.apurar_solicitacao();
create trigger solicitacao_decidida
  after update of estado on condomifacil.solicitacao
  for each row when (old.estado = 'pendente' and new.estado <> 'pendente')
  execute function condomifacil.apurar_solicitacao();

alter table condomifacil.solicitacao enable row level security;
alter table condomifacil.solicitacao force row level security;
create policy solicitacao_leitura_tenant on condomifacil.solicitacao
  for select to app_user using (condominio_id = condomifacil.condominio_atual());
create policy solicitacao_inclusao_tenant on condomifacil.solicitacao
  for insert to app_user
  with check (condominio_id = condomifacil.condominio_atual()
              and solicitante_id = condomifacil.usuario_atual());
-- Decidida não casa com o USING: a decisão é única e imutável.
create policy solicitacao_decisao_tenant on condomifacil.solicitacao
  for update to app_user
  using (condominio_id = condomifacil.condominio_atual() and estado = 'pendente')
  with check (condominio_id = condomifacil.condominio_atual() and estado <> 'pendente'
              and executor_id = condomifacil.usuario_atual());
grant select on condomifacil.solicitacao to app_user;
-- enviada_em é o horário do banco; importacao_inicial não tem operação no RM-22.
grant insert (id, condominio_id, solicitante_id, tipo, unidade_id, descricao)
  on condomifacil.solicitacao to app_user;
grant update (estado, atendida_em, executor_id, motivo_recusa)
  on condomifacil.solicitacao to app_user;
