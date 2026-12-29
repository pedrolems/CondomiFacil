// O guard lê o papel noutra transação: quem o perdeu enquanto esperava a trava não grava.
import { Inject, Injectable } from '@nestjs/common';
import { SemPermissao } from '../../../compartilhado/erros/index.js';
import type { Transacao } from '../../../compartilhado/tenant/index.js';
import { FONTE_PAPEL_ADMINISTRADORA, type FontePapelAdministradora } from '../../acesso/index.js';
import { RELOGIO, type Relogio } from '../../autenticacao/index.js';
import type { Ator } from './estrutura.servico.js';

@Injectable()
export class PapelDoAtor {
  constructor(
    @Inject(RELOGIO) private readonly relogio: Relogio,
    @Inject(FONTE_PAPEL_ADMINISTRADORA)
    private readonly administradora: FontePapelAdministradora,
  ) {}

  /** Só para `administradora`; qualquer outro papel é recusado. */
  async exigirAinda(tx: Transacao, { usuarioId, condominioId, papel }: Ator): Promise<void> {
    const agora = this.relogio.agora();
    const tem =
      papel === 'administradora' &&
      (await this.administradora.ehDaAdministradora(tx, usuarioId, condominioId, agora));
    if (!tem) throw new SemPermissao();
  }
}
