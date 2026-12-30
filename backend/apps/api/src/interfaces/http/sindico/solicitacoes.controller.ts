import { Body, Controller, Get, Inject, Post, Query, Req, UseGuards } from '@nestjs/common';
import { validarSindico } from '@condomifacil/shared-types/sindico';
import { ContextoGuard, Exige, type RequisicaoComContexto } from '../../../modulos/acesso/index.js';
import { AutenticadoGuard } from '../../../modulos/autenticacao/index.js';
import {
  SOLICITACOES_DO_SINDICO,
  SolicitacoesServico,
  type EntradaDeSolicitacao,
  type FiltrosDeSolicitacao,
  type Solicitacao,
} from '../../../modulos/condominio/index.js';
import { ator, requisicao } from '../comum/estrutura.controller.js';
import { FORMATOS, lerFiltros } from '../comum/filtros.js';
import { paginar, validarCorpo } from '../comum/validacao.js';

/** O síndico não vê `solicitante`: o contrato dele não o traz. */
const semSolicitante = (s: Solicitacao) => {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- só sai do resultado
  const { solicitante, ...resto } = s;
  return resto;
};

/** Só com administradora (RN-CD-06, RN-PL-08). O subsíndico entra em substituição. */
@Controller('v1/sindico/solicitacoes')
@UseGuards(AutenticadoGuard, ContextoGuard)
@Exige(SOLICITACOES_DO_SINDICO)
export class SolicitacoesSindicoController {
  constructor(@Inject(SolicitacoesServico) private readonly solicitacoes: SolicitacoesServico) {}

  @Get()
  async listar(@Req() req: RequisicaoComContexto, @Query() q: Record<string, unknown>) {
    const f = lerFiltros(q, {
      estado: FORMATOS.lista('pendente', 'concluida', 'recusada'),
      ordenar: FORMATOS.um('enviada_em', '-enviada_em'),
    });
    const itens = await this.solicitacoes.listar(ator(req), {
      ...f,
      estados: f.estado?.split(',') as FiltrosDeSolicitacao['estados'],
      decrescente: f.ordenar !== 'enviada_em',
    });
    return paginar(itens.map(semSolicitante), f.limite, (i) => i.id);
  }

  @Post()
  async criar(@Req() req: RequisicaoComContexto, @Body() corpo: unknown) {
    const e = validarCorpo<EntradaDeSolicitacao, Parameters<typeof validarSindico>[0]>(
      'req_sindicoCriarSolicitacao',
      corpo,
      validarSindico,
    );
    return semSolicitante(await this.solicitacoes.criar(ator(req), requisicao(req), e));
  }
}
