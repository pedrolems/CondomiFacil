import { Controller, UseGuards } from '@nestjs/common';
import { validarAdministradora } from '@condomifacil/shared-types/administradora';
import { ContextoGuard, Exige } from '../../../modulos/acesso/index.js';
import { AutenticadoGuard } from '../../../modulos/autenticacao/index.js';
import { SubstituicaoController } from '../comum/substituicao.controller.js';
import { validarCorpo } from '../comum/validacao.js';

@Controller('v1/administradora')
@UseGuards(AutenticadoGuard, ContextoGuard)
@Exige({ papeis: ['administradora', 'suporte'] })
export class SubstituicaoAdministradoraController extends SubstituicaoController {
  protected validar<T>(operacao: 'Ativar' | 'Desativar', corpo: unknown): T {
    return validarCorpo<T, Parameters<typeof validarAdministradora>[0]>(
      `req_administradora${operacao}Substituicao`,
      corpo,
      validarAdministradora,
    );
  }
}
