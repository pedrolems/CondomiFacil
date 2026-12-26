import { Controller, UseGuards } from '@nestjs/common';
import { validarAdministradora } from '@condomifacil/shared-types/administradora';
import { ContextoGuard, Exige } from '../../../modulos/acesso/index.js';
import { AutenticadoGuard } from '../../../modulos/autenticacao/index.js';
import { OcupacaoController, type EscritaDeOcupacao } from '../comum/ocupacao.controller.js';
import { validarCorpo } from '../comum/validacao.js';

@Controller('v1/administradora')
@UseGuards(AutenticadoGuard, ContextoGuard)
@Exige({ papeis: ['administradora', 'suporte'] })
export class OcupacaoAdministradoraController extends OcupacaoController {
  protected validar<T>(operacao: EscritaDeOcupacao, corpo: unknown): T {
    return validarCorpo<T, Parameters<typeof validarAdministradora>[0]>(
      `req_administradora${operacao}`,
      corpo,
      validarAdministradora,
    );
  }
}
