import { Controller, UseGuards } from '@nestjs/common';
import { validarAdministradora } from '@condomifacil/shared-types/administradora';
import { ContextoGuard, Exige } from '../../../modulos/acesso/index.js';
import { AutenticadoGuard } from '../../../modulos/autenticacao/index.js';
import type { EntradaDeDesligamento } from '../../../modulos/condominio/index.js';
import { FuncionariosController } from '../comum/funcionarios.controller.js';
import { validarCorpo } from '../comum/validacao.js';

@Controller('v1/administradora')
@UseGuards(AutenticadoGuard, ContextoGuard)
@Exige({ papeis: ['administradora', 'suporte'] })
export class FuncionariosAdministradoraController extends FuncionariosController {
  protected validar(corpo: unknown) {
    return validarCorpo<EntradaDeDesligamento, Parameters<typeof validarAdministradora>[0]>(
      'req_administradoraDesligarFuncionario',
      corpo,
      validarAdministradora,
    );
  }
}
