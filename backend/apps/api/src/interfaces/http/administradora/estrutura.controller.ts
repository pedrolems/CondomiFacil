import { Controller, UseGuards } from '@nestjs/common';
import { validarAdministradora } from '@condomifacil/shared-types/administradora';
import { ContextoGuard, Exige } from '../../../modulos/acesso/index.js';
import { AutenticadoGuard } from '../../../modulos/autenticacao/index.js';
import { EstruturaController, type Escrita } from '../comum/estrutura.controller.js';
import { validarCorpo } from '../comum/validacao.js';

@Controller('v1/administradora')
@UseGuards(AutenticadoGuard, ContextoGuard)
@Exige({ papeis: ['administradora', 'suporte'] })
export class EstruturaAdministradoraController extends EstruturaController {
  protected validar<T>(operacao: Escrita, corpo: unknown): T {
    return validarCorpo<T, Parameters<typeof validarAdministradora>[0]>(
      `req_administradora${operacao}`,
      corpo,
      validarAdministradora,
    );
  }
}
