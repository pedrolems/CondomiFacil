import type { Transacao } from '../../../compartilhado/tenant/index.js';

export const FONTE_PAPEL_SUPORTE = Symbol('FONTE_PAPEL_SUPORTE');

/** `autorizado` só aparece na lista de contextos; para operar é preciso o acesso aberto. */
export type SituacaoDoSuporte = 'com_acesso' | 'autorizado' | null;

/** Origem do papel `suporte`; o adaptador é do módulo plataforma. */
export interface FontePapelSuporte {
  /** `tx` já está no contexto do condomínio. */
  situacaoDoSuporte(
    tx: Transacao,
    usuarioId: string,
    condominioId: string,
    agora: Date,
  ): Promise<SituacaoDoSuporte>;
}
