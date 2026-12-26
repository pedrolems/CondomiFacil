import { Controller, UseGuards } from '@nestjs/common';
import { validarSindico } from '@condomifacil/shared-types/sindico';
import { ContextoGuard, Exige } from '../../../modulos/acesso/index.js';
import { AutenticadoGuard } from '../../../modulos/autenticacao/index.js';
import type { EntradaDePreCadastro } from '../../../modulos/condominio/index.js';
import { PessoasController } from '../comum/pessoas.controller.js';
import { validarCorpo } from '../comum/validacao.js';

@Controller('v1/sindico/gestao')
@UseGuards(AutenticadoGuard, ContextoGuard)
@Exige({ papeis: ['sindico'], modalidades: ['autogestao_essencial'] })
export class PessoasAutogestaoController extends PessoasController {
  protected validar(corpo: unknown) {
    return validarCorpo<EntradaDePreCadastro, Parameters<typeof validarSindico>[0]>(
      'req_sindicoAutogestaoPreCadastrarPessoa',
      corpo,
      validarSindico,
    );
  }
}
