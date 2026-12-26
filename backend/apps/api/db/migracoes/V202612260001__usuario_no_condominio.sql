-- Objetivo: usuario visto de dentro de um condomínio aberto (RM-21). D20: o app_user lê quem tem ou
--   teve vínculo com o condomínio. D21: o pré-cadastro acha a conta pelo e-mail exato e a cria se
--   não existir; conta existente é reaproveitada sem alteração.
-- Referência: D20 e D21, aprovadas por Pedro em 26/12/2026; MER/DER, seção 4.1 (usuario) e
--   vinculo_condominio; ADR-001; fase 2: E7 (sem SECURITY DEFINER).
-- Pré-condições: V202611240001 (usuario) e V202612250002 (vinculo_condominio) aplicadas.
-- Compatibilidade: só acrescenta políticas permissivas de SELECT e INSERT, um GRANT de INSERT por
--   coluna e a função email_pre_cadastro(). Sem condomínio aberto nada muda: só o titular. UPDATE
--   segue só do tema e só do titular; app_autenticacao não muda.
-- Limitação: a RLS não filtra coluna. Nas linhas de terceiros também ficam legíveis estado,
--   tema_preferido e anonimizado_em (nunca senha_hash); a API seleciona só o que precisa.
-- Risco de lock: ACCESS EXCLUSIVE breve em usuario (CREATE POLICY), sem ler nem regravar linhas.
-- Recuperação: forward-only. Local/CI: recriar o banco ("pnpm db:instalar"). Ambiente
--   compartilhado: corrigir por nova migration, nunca editando esta.
set local lock_timeout = '5s';
set local statement_timeout = '60s';

-- E-mail do pré-cadastro em curso, já normalizado pela API (app.email_pre_cadastro por
-- set_config(..., true)); ausente ou vazio vira NULL e não casa com nenhuma linha.
create function condomifacil.email_pre_cadastro() returns text
  language sql stable parallel safe
  as $$ select nullif(current_setting('app.email_pre_cadastro', true), '') $$;
revoke all on function condomifacil.email_pre_cadastro() from public;
grant execute on function condomifacil.email_pre_cadastro() to app_user;

-- D20: vínculo vigente ou encerrado. As políticas de vinculo_condominio não consultam usuario, então
-- não há recursão; a busca por pessoa usa o índice vinculo_condominio_usuario.
create policy usuario_leitura_condominio on condomifacil.usuario
  for select to app_user
  using (exists (
    select from condomifacil.vinculo_condominio v
    where v.condominio_id = condomifacil.condominio_atual() and v.usuario_id = usuario.id));

-- D21: só a linha do e-mail exato, e só com condomínio aberto.
create policy usuario_leitura_pre_cadastro on condomifacil.usuario
  for select to app_user
  using (condomifacil.condominio_atual() is not null
         and email_normalizado = condomifacil.email_pre_cadastro());

create policy usuario_inclusao_pre_cadastro on condomifacil.usuario
  for insert to app_user
  with check (condomifacil.condominio_atual() is not null
              and email_normalizado = condomifacil.email_pre_cadastro()
              and estado = 'pre_cadastrado'
              and senha_hash is null
              and anonimizado_em is null);
grant insert (id, nome, email_normalizado) on condomifacil.usuario to app_user;
