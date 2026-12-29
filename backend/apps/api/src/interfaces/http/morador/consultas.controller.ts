import { Controller, Get, Inject, Req, UseGuards } from '@nestjs/common';
import { ContextoGuard, Exige, type RequisicaoComContexto } from '../../../modulos/acesso/index.js';
import { AutenticadoGuard } from '../../../modulos/autenticacao/index.js';
import { ConsultasDoTitularServico } from '../../../modulos/condominio/index.js';
import { ator, vinculoDoAtor } from '../comum/estrutura.controller.js';

@Controller('v1/morador')
@UseGuards(AutenticadoGuard, ContextoGuard)
export class ConsultasMoradorController {
  constructor(
    @Inject(ConsultasDoTitularServico) private readonly consultas: ConsultasDoTitularServico,
  ) {}

  @Get('condominio')
  @Exige({ papeis: ['morador'], unidade: 'opcional' })
  condominio(@Req() req: RequisicaoComContexto) {
    return this.consultas.condominio(ator(req));
  }

  @Get('unidade')
  @Exige({ papeis: ['morador'], unidade: 'obrigatoria' })
  unidade(@Req() req: RequisicaoComContexto) {
    return this.consultas.unidadeDoMorador({
      ...ator(req),
      vinculoCondominioId: vinculoDoAtor(req),
      unidadeId: req.contexto.unidadeId!,
    });
  }
}
