import type { Transacao } from '../../../compartilhado/tenant/index.js';

export const FONTE_PAPEL_ADMINISTRADORA = Symbol('FONTE_PAPEL_ADMINISTRADORA');

/** Origem do papel `administradora`; o adaptador é do módulo plataforma. */
export interface FontePapelAdministradora {
  /** `tx` já está no contexto do condomínio. */
  ehDaAdministradora(
    tx: Transacao,
    usuarioId: string,
    condominioId: string,
    agora: Date,
  ): Promise<boolean>;
}
