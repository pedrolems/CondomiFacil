-- Objetivo: funcionario (RM-21): setor, empresa (terceirizado) e datas de admissão e desligamento,
--   com RLS habilitada e forçada.
-- Referência: MER/DER (funcionario); ADR-001; fase 2: E7 (sem SECURITY DEFINER); RM-21, autorizado
--   por Pedro em 25/12/2026.
-- Pré-condições: V202612250002 aplicada (vinculo_condominio).
-- Compatibilidade: só cria objetos. Sem CHECK dos valores de setor: a documentação não os enumera.
-- Risco de lock: SHARE ROW EXCLUSIVE breve em condominio e vinculo_condominio (FKs de tabela nova).
-- Recuperação: forward-only. Local/CI: recriar o banco ("pnpm db:instalar"). Ambiente
--   compartilhado: corrigir por nova migration, nunca editando esta.
set local lock_timeout = '5s';
set local statement_timeout = '60s';

create table condomifacil.funcionario (
  id                    uuid primary key default gen_random_uuid(),
  condominio_id         uuid not null references condomifacil.condominio (id),
  vinculo_condominio_id uuid not null,
  setor                 text not null,
  empresa_nome          text, -- preenchido = terceirizado
  -- Datas no fuso do condomínio. O banco não julga desligamento futuro.
  admitido_em           date not null,
  desligado_em          date,
  unique (condominio_id, id),
  unique (condominio_id, vinculo_condominio_id),
  foreign key (condominio_id, vinculo_condominio_id)
    references condomifacil.vinculo_condominio (condominio_id, id),
  check (setor <> ''),
  check (empresa_nome <> ''),
  check (desligado_em >= admitido_em)
);

alter table condomifacil.funcionario enable row level security;
alter table condomifacil.funcionario force row level security;
create policy funcionario_leitura_tenant on condomifacil.funcionario
  for select to app_user using (condominio_id = condomifacil.condominio_atual());
create policy funcionario_inclusao_tenant on condomifacil.funcionario
  for insert to app_user with check (condominio_id = condomifacil.condominio_atual());
-- Com desligado_em preenchido não casa com o USING: é imutável.
create policy funcionario_alteracao_tenant on condomifacil.funcionario
  for update to app_user
  using (condominio_id = condomifacil.condominio_atual() and desligado_em is null)
  with check (condominio_id = condomifacil.condominio_atual());
grant select on condomifacil.funcionario to app_user;
grant insert (id, condominio_id, vinculo_condominio_id, setor, empresa_nome, admitido_em,
              desligado_em)
  on condomifacil.funcionario to app_user;
grant update (setor, empresa_nome, desligado_em) on condomifacil.funcionario to app_user;
