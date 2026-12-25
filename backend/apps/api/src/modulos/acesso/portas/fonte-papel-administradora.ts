import type { Transacao } from '../../../compartilhado/tenant/index.js';

export const FONTE_PAPEL_ADMINISTRADORA = Symbol('FONTE_PAPEL_ADMINISTRADORA');

/** Origem do papel `administradora`: as tabelas são do RM-22, que implementa esta porta. */
export interface FontePapelAdministradora {
  /** `tx` já está no contexto do condomínio. */
  ehDaAdministradora(tx: Transacao, usuarioId: string, condominioId: string): Promise<boolean>;
}

/** Padrão até o RM-22: ninguém é da administradora (falha fechada). */
export const administradoraNegada: FontePapelAdministradora = {
  ehDaAdministradora: () => Promise.resolve(false),
};
