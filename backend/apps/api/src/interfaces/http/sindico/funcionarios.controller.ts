import { Controller, UseGuards } from '@nestjs/common';
import { validarSindico } from '@condomifacil/shared-types/sindico';
import { ContextoGuard, Exige } from '../../../modulos/acesso/index.js';
import { AutenticadoGuard } from '../../../modulos/autenticacao/index.js';
import type { EntradaDeDesligamento } from '../../../modulos/condominio/index.js';
import { FuncionariosController } from '../comum/funcionarios.controller.js';
import { validarCorpo } from '../comum/validacao.js';

@Controller('v1/sindico/gestao')
@UseGuards(AutenticadoGuard, ContextoGuard)
@Exige({ papeis: ['sindico'], modalidades: ['autogestao_essencial'] })
export class FuncionariosAutogestaoController extends FuncionariosController {
  protected validar(corpo: unknown) {
    return validarCorpo<EntradaDeDesligamento, Parameters<typeof validarSindico>[0]>(
      'req_sindicoAutogestaoDesligarFuncionario',
      corpo,
      validarSindico,
    );
  }
}
