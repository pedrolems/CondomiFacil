import {
  Inject,
  Injectable,
  SetMetadata,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import {
  ForaDaSubstituicao,
  ModalidadeNaoPermiteAcao,
  RequisicaoInvalida,
  SemPermissao,
  VinculoInvalido,
} from '../../../compartilhado/erros/index.js';
import type { ContextoDeTenant } from '../../../compartilhado/tenant/index.js';
import { UUID } from '../../../compartilhado/uuid.js';
import type { RequisicaoAutenticada } from '../../autenticacao/index.js';
import {
  papelAceito,
  unidadeAceita,
  type ContextoDoCondominio,
  type Papel,
  type RegraDeAcesso,
} from '../dominio/contexto.js';
import { AceitesGuard } from './aceites.guard.js';
import { ContextoServico } from './contexto.servico.js';

const REGRA = 'regra_de_acesso';

/** O que a rota exige. Rota sob o ContextoGuard sem isto é recusada. */
export const Exige = (regra: RegraDeAcesso) => SetMetadata(REGRA, regra);

/** Pronto para `TenantContext.executar`. */
export type ContextoDaRequisicao = ContextoDeTenant &
  Omit<ContextoDoCondominio, 'unidades' | 'condominioNome' | 'fusoHorario'> & {
    usuarioId: string;
    papel: Papel;
  };
export type RequisicaoComContexto = RequisicaoAutenticada & { contexto: ContextoDaRequisicao };

function cabecalho(req: Request, nome: string, obrigatorio: boolean): string | undefined {
  const v = req.headers[nome.toLowerCase()];
  if (v === undefined && !obrigatorio) return undefined;
  if (typeof v === 'string' && UUID.test(v)) return v.toLowerCase();
  throw new RequisicaoInvalida([
    { campo: nome, mensagem: v === undefined ? 'Campo obrigatório.' : 'Valor inválido.' },
  ]);
}

/**
 * Rotas de negócio, depois do AutenticadoGuard: aceites, contexto, papel, modalidade e unidade,
 * nesta ordem (C21-10). Os aceites vão aqui dentro para nenhuma rota poder esquecê-los.
 */
@Injectable()
export class ContextoGuard implements CanActivate {
  constructor(
    @Inject(Reflector) private readonly reflector: Reflector,
    @Inject(AceitesGuard) private readonly aceites: AceitesGuard,
    @Inject(ContextoServico) private readonly contextos: ContextoServico,
  ) {}

  async canActivate(contexto: ExecutionContext): Promise<boolean> {
    await this.aceites.canActivate(contexto);
    const req = contexto.switchToHttp().getRequest<RequisicaoComContexto>();
    const regra = this.reflector.getAllAndOverride<RegraDeAcesso | undefined>(REGRA, [
      contexto.getHandler(),
      contexto.getClass(),
    ]);
    const condominioId = cabecalho(req, 'X-Condominio-Id', true)!;
    const unidadeId = regra?.unidade
      ? cabecalho(req, 'X-Unidade-Id', regra.unidade === 'obrigatoria')
      : undefined;
    const { usuarioId } = req.autenticacao;

    const c = await this.contextos.resolver(usuarioId, condominioId);
    if (!c) throw new VinculoInvalido();
    let papel = regra && papelAceito(regra, c.papeis);
    if (!regra || !papel) {
      const avisar = regra?.avisaSubsindico && c.papeis.some((p) => p.papel === 'subsindico');
      throw avisar ? new ForaDaSubstituicao() : new SemPermissao();
    }
    if (
      regra.modalidades &&
      !(c.modalidadeGestao && regra.modalidades.includes(c.modalidadeGestao))
    ) {
      throw new ModalidadeNaoPermiteAcao();
    }
    if (unidadeId) {
      const unidade = unidadeAceita(regra, c.unidades, unidadeId);
      if (!unidade) throw new VinculoInvalido();
      if (regra.papeis.includes(unidade.papel)) papel = unidade.papel;
    }
    req.contexto = {
      condominioId,
      usuarioId,
      unidadeId,
      papel,
      papeis: c.papeis,
      vinculoCondominioId: c.vinculoCondominioId,
      modalidadeGestao: c.modalidadeGestao,
    };
    return true;
  }
}
