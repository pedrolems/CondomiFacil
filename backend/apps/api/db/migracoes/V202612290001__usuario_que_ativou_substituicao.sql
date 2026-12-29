-- Objetivo: com condomínio aberto, o app_user lê em usuario também a conta de quem ativou uma
--   substituição daquele condomínio (administradora e suporte atuam sem vínculo; o contrato exige o
--   nome de quem ativou). Quem só desativou não aparece.
-- Referência: decisão de Pedro de 29/12/2026 (RM-22, etapa 3); MER/DER (usuario, substituicao);
--   ADR-001; fase 2: E7 (sem SECURITY DEFINER).
-- Pré-condições: V202612250005 (substituicao) e V202612260001 (usuario_leitura_condominio) aplicadas.
-- Compatibilidade: só acrescenta uma política permissiva de SELECT, sem grant novo. Sem condomínio
--   aberto nada muda.
-- Limitação: a RLS não filtra coluna. Da conta de quem ativou também ficam legíveis e-mail, estado,
--   tema_preferido e anonimizado_em (nunca senha_hash); a API seleciona só o nome.
-- Risco de lock: ACCESS EXCLUSIVE breve em usuario (CREATE POLICY), sem ler nem regravar linhas.
-- Recuperação: forward-only. Local/CI: recriar o banco ("pnpm db:instalar"). Ambiente
--   compartilhado: corrigir por nova migration, nunca editando esta.
set local lock_timeout = '5s';
set local statement_timeout = '60s';

-- As políticas de substituicao não consultam usuario, então não há recursão. Os índices existentes
-- de substituicao, por condominio_id e por ativado_por_id, atendem a busca.
create policy usuario_leitura_ativador_substituicao on condomifacil.usuario
  for select to app_user
  using (exists (
    select from condomifacil.substituicao s
    where s.condominio_id = condomifacil.condominio_atual() and s.ativado_por_id = usuario.id));
