import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { validarSindico } from '@condomifacil/shared-types/sindico';
import { ContextoGuard, Exige, type RequisicaoComContexto } from '../../../modulos/acesso/index.js';
import { AutenticadoGuard } from '../../../modulos/autenticacao/index.js';
import { SubstituicaoController } from '../comum/substituicao.controller.js';
import { validarCorpo } from '../comum/validacao.js';

/** Todas as modalidades, fora de /gestao. Só o titular ativa e desativa (RN-CD-28). */
@Controller('v1/sindico')
@UseGuards(AutenticadoGuard, ContextoGuard)
@Exige({ papeis: ['sindico'], semSubstituto: true })
export class SubstituicaoSindicoController extends SubstituicaoController {
  protected validar<T>(operacao: 'Ativar' | 'Desativar', corpo: unknown): T {
    return validarCorpo<T, Parameters<typeof validarSindico>[0]>(
      `req_sindico${operacao}Substituicao`,
      corpo,
      validarSindico,
    );
  }

  /** O subsíndico vê o estado também fora da substituição (RN-CD-27). */
  @Get('substituicao')
  @Exige({ papeis: ['sindico', 'subsindico'] })
  override obter(@Req() req: RequisicaoComContexto) {
    return super.obter(req);
  }
}
