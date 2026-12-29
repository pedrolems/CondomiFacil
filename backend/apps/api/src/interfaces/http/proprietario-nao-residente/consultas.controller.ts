import { Controller, Get, Inject, Req, UseGuards } from '@nestjs/common';
import { ContextoGuard, Exige, type RequisicaoComContexto } from '../../../modulos/acesso/index.js';
import { AutenticadoGuard } from '../../../modulos/autenticacao/index.js';
import { ConsultasDoTitularServico } from '../../../modulos/condominio/index.js';
import { ator, vinculoDoAtor } from '../comum/estrutura.controller.js';

@Controller('v1/proprietario-nao-residente')
@UseGuards(AutenticadoGuard, ContextoGuard)
@Exige({ papeis: ['proprietario_nao_residente'], unidade: 'obrigatoria' })
export class ConsultasProprietarioNaoResidenteController {
  constructor(
    @Inject(ConsultasDoTitularServico) private readonly consultas: ConsultasDoTitularServico,
  ) {}

  @Get('unidade')
  unidade(@Req() req: RequisicaoComContexto) {
    return this.consultas.unidadeDoProprietario({
      ...ator(req),
      vinculoCondominioId: vinculoDoAtor(req),
      unidadeId: req.contexto.unidadeId!,
    });
  }
}
