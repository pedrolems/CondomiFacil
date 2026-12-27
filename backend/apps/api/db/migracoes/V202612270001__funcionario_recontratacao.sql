-- Objetivo: permitir recadastrar como funcionário quem foi desligado e manteve o vínculo com o
--   condomínio: um só registro ativo por vínculo; os desligados ficam como histórico.
-- Referência: MER/DER (funcionario); RN-CD-08; RM-21, correção autorizada por Pedro em 27/12/2026.
-- Pré-condições: V202612250006 aplicada (funcionario).
-- Compatibilidade: afrouxa a unicidade, então nenhuma linha existente a viola. Nenhuma FK usa a
--   restrição removida (com uma, o DROP sem CASCADE falharia). RLS, políticas e grants não mudam.
-- Risco de lock: ACCESS EXCLUSIVE em funcionario até o commit, com criação do índice (tabela
--   pequena).
-- Recuperação: forward-only. Local/CI: recriar o banco ("pnpm db:instalar"). Ambiente
--   compartilhado: corrigir por nova migration, nunca editando esta.
set local lock_timeout = '5s';
set local statement_timeout = '60s';

alter table condomifacil.funcionario
  drop constraint funcionario_condominio_id_vinculo_condominio_id_key;
-- A API reconhece a duplicidade por este nome (pessoas.servico.ts).
create unique index funcionario_ativo on condomifacil.funcionario
  (condominio_id, vinculo_condominio_id) where desligado_em is null;
