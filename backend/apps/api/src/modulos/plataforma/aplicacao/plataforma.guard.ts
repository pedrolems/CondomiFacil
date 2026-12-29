import {
  Inject,
  Injectable,
  SetMetadata,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { SemPermissao } from '../../../compartilhado/erros/index.js';
import { sql, TenantContext } from '../../../compartilhado/tenant/index.js';
import { AceitesGuard } from '../../acesso/index.js';
import type { RequisicaoAutenticada } from '../../autenticacao/index.js';

const PAPEL = 'papel_plataforma';

/** O que a rota exige: Admin, o único papel da plataforma. Rota sob o PlataformaGuard sem isto é recusada. */
export const ExigePlataforma = () => SetMetadata(PAPEL, 'admin');

/**
 * Rotas de /v1/plataforma, depois do AutenticadoGuard: aceites e atribuição vigente, lida a cada
 * requisição, sem cache (E15). Não há condomínio de contexto.
 */
@Injectable()
export class PlataformaGuard implements CanActivate {
  constructor(
    @Inject(Reflector) private readonly reflector: Reflector,
    @Inject(AceitesGuard) private readonly aceites: AceitesGuard,
    @Inject(TenantContext) private readonly tenant: TenantContext,
  ) {}

  async canActivate(contexto: ExecutionContext): Promise<boolean> {
    await this.aceites.canActivate(contexto);
    const papel = this.reflector.getAllAndOverride<'admin' | undefined>(PAPEL, [
      contexto.getHandler(),
      contexto.getClass(),
    ]);
    if (!papel) throw new SemPermissao();
    const { usuarioId } = contexto.switchToHttp().getRequest<RequisicaoAutenticada>().autenticacao;
    const vigente = await this.tenant.executarComoUsuario({ usuarioId }, (tx) =>
      tx
        .selectFrom('atribuicao_plataforma')
        .where('usuario_id', '=', usuarioId)
        .where('papel', '=', papel)
        .where('inicio', '<=', sql<Date>`now()`)
        .where('fim', 'is', null)
        .select('id')
        .executeTakeFirst(),
    );
    if (!vigente) throw new SemPermissao('admin da plataforma');
    return true;
  }
}
