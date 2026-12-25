import { Inject, Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { AceitesPendentes } from '../../../compartilhado/erros/index.js';
import type { RequisicaoAutenticada } from '../../autenticacao/index.js';
import { AceitesServico } from './aceites.servico.js';

/** Depois do AutenticadoGuard, nas rotas não liberadas do aceite pendente (guia, seção 2). */
@Injectable()
export class AceitesGuard implements CanActivate {
  constructor(@Inject(AceitesServico) private readonly aceites: AceitesServico) {}

  async canActivate(contexto: ExecutionContext): Promise<boolean> {
    const { autenticacao } = contexto.switchToHttp().getRequest<RequisicaoAutenticada>();
    if (await this.aceites.temPendentes(autenticacao.usuarioId)) throw new AceitesPendentes();
    return true;
  }
}
