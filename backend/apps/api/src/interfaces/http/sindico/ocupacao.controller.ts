import { Controller, UseGuards } from '@nestjs/common';
import { validarSindico } from '@condomifacil/shared-types/sindico';
import { ContextoGuard, Exige } from '../../../modulos/acesso/index.js';
import { AutenticadoGuard } from '../../../modulos/autenticacao/index.js';
import { OcupacaoController, type EscritaDeOcupacao } from '../comum/ocupacao.controller.js';
import { validarCorpo } from '../comum/validacao.js';

@Controller('v1/sindico/gestao')
@UseGuards(AutenticadoGuard, ContextoGuard)
@Exige({ papeis: ['sindico'], modalidades: ['autogestao_essencial'] })
export class OcupacaoAutogestaoController extends OcupacaoController {
  protected validar<T>(operacao: EscritaDeOcupacao, corpo: unknown): T {
    return validarCorpo<T, Parameters<typeof validarSindico>[0]>(
      `req_sindicoAutogestao${operacao}`,
      corpo,
      validarSindico,
    );
  }
}
