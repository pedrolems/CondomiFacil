// Convite de primeiro acesso (US-AD-01): registrado no cadastro, enviado pelo worker.
import { registrarEvento } from '../../../../compartilhado/outbox/index.js';
import type { Transacao } from '../../../../compartilhado/tenant/index.js';

export const CONVITE_DE_ACESSO = 'acesso.convite_solicitado';

/** Na transação do cadastro, para todos: quem já ativou a conta é filtrado no envio. */
export const registrarConvite = (tx: Transacao, condominioId: string, vinculoId: string) =>
  registrarEvento(tx, {
    condominioId,
    tipo: CONVITE_DE_ACESSO,
    entidadeReferencia: vinculoId,
    carga: { vinculo_condominio_id: vinculoId },
  });
