import {
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { validarAdministradora } from '@condomifacil/shared-types/administradora';
import { ContextoGuard, Exige, type RequisicaoComContexto } from '../../../modulos/acesso/index.js';
import { AutenticadoGuard } from '../../../modulos/autenticacao/index.js';
import {
  SolicitacoesServico,
  type EntradaDeRecusa,
  type FiltrosDeSolicitacao,
} from '../../../modulos/condominio/index.js';
import { ator, requisicao } from '../comum/estrutura.controller.js';
import { FORMATOS, lerFiltros } from '../comum/filtros.js';
import { paginar, uuidDaRota, validarCorpo } from '../comum/validacao.js';

/** A fila não existe na autogestão (RN-PL-08). */
@Controller('v1/administradora/solicitacoes-de-cadastro')
@UseGuards(AutenticadoGuard, ContextoGuard)
@Exige({ papeis: ['administradora'], modalidades: ['com_administradora'] })
export class SolicitacoesAdministradoraController {
  constructor(@Inject(SolicitacoesServico) private readonly solicitacoes: SolicitacoesServico) {}

  @Get()
  async listar(@Req() req: RequisicaoComContexto, @Query() q: Record<string, unknown>) {
    const f = lerFiltros(q, {
      estado: FORMATOS.lista('pendente', 'concluida', 'recusada'),
      de: FORMATOS.data,
      ate: FORMATOS.data,
      ordenar: FORMATOS.um('enviada_em', '-enviada_em'),
    });
    const itens = await this.solicitacoes.listar(ator(req), {
      ...f,
      estados: f.estado?.split(',') as FiltrosDeSolicitacao['estados'],
      decrescente: f.ordenar === '-enviada_em',
    });
    return paginar(itens, f.limite, (i) => i.id);
  }

  /** Sem corpo: o que vier é ignorado. */
  @Post(':solicitacaoId/atendimento')
  @HttpCode(200)
  atender(@Req() req: RequisicaoComContexto, @Param('solicitacaoId') id: string) {
    return this.solicitacoes.atender(ator(req), requisicao(req), uuidDaRota(id));
  }

  @Post(':solicitacaoId/recusa')
  @HttpCode(200)
  recusar(
    @Req() req: RequisicaoComContexto,
    @Param('solicitacaoId') id: string,
    @Body() corpo: unknown,
  ) {
    const e = validarCorpo<EntradaDeRecusa, Parameters<typeof validarAdministradora>[0]>(
      'req_administradoraRecusarSolicitacaoDeCadastro',
      corpo,
      validarAdministradora,
    );
    return this.solicitacoes.recusar(ator(req), requisicao(req), uuidDaRota(id), e);
  }
}
