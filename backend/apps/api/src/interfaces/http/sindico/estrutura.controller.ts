import { Controller, UseGuards } from '@nestjs/common';
import { validarSindico } from '@condomifacil/shared-types/sindico';
import { ContextoGuard, Exige } from '../../../modulos/acesso/index.js';
import { AutenticadoGuard } from '../../../modulos/autenticacao/index.js';
import { EstruturaController, type Escrita } from '../comum/estrutura.controller.js';
import { validarCorpo } from '../comum/validacao.js';

// Autogestão (RN-PL-08). O guard já aceita o subsíndico em substituição (RN-CD-28).
@Controller('v1/sindico/gestao')
@UseGuards(AutenticadoGuard, ContextoGuard)
@Exige({ papeis: ['sindico'], modalidades: ['autogestao_essencial'] })
export class EstruturaAutogestaoController extends EstruturaController {
  protected validar<T>(operacao: Escrita, corpo: unknown): T {
    return validarCorpo<T, Parameters<typeof validarSindico>[0]>(
      `req_sindicoAutogestao${operacao}`,
      corpo,
      validarSindico,
    );
  }
}
