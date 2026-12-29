import { Body, Get, Inject, Param, Post, Put, Query, Req } from '@nestjs/common';
import { RequisicaoInvalida, VinculoInvalido } from '../../../compartilhado/erros/index.js';
import { UUID } from '../../../compartilhado/uuid.js';
import type { RequisicaoComContexto } from '../../../modulos/acesso/index.js';
import {
  EstruturaServico,
  type Ator,
  type EntradaDeBloco,
  type EntradaDePortaria,
  type EntradaDeUnidade,
  type FiltrosDeUnidade,
} from '../../../modulos/condominio/index.js';
import { lerChaveDeIdempotencia } from './chave-de-idempotencia.js';
import { lerPaginacao, paginar, uuidDaRota } from './validacao.js';

export type Escrita =
  | 'CriarBloco'
  | 'AtualizarBloco'
  | 'CriarPortaria'
  | 'AtualizarPortaria'
  | 'CriarUnidade'
  | 'AtualizarUnidade';

const SITUACOES = ['residida_pelo_proprietario', 'alugada', 'desocupada'] as const;

function lerFiltrosDeUnidade(q: Record<string, unknown>): FiltrosDeUnidade {
  const invalidos: string[] = [];
  const ler = (campo: string, valido: (v: string) => boolean) => {
    const v = q[campo];
    if (v === undefined) return undefined;
    if (typeof v === 'string' && valido(v)) return v;
    invalidos.push(campo);
    return undefined;
  };
  const blocoId = ler('bloco_id', (v) => UUID.test(v));
  const semBloco = ler('sem_bloco', (v) => v === 'true' || v === 'false') === 'true';
  const situacoes = ler('situacao_ocupacao', (v) =>
    v.split(',').every((s) => (SITUACOES as readonly string[]).includes(s)),
  )?.split(',') as FiltrosDeUnidade['situacoes'];
  const busca = ler('busca', (v) => !v.includes('\0'));
  const ordenar = ler('ordenar', (v) => v === 'identificacao' || v === '-identificacao');
  if (semBloco && q.bloco_id !== undefined) invalidos.push('sem_bloco');
  if (invalidos.length) {
    throw new RequisicaoInvalida(
      invalidos.map((campo) => ({ campo, mensagem: 'Valor inválido.' })),
    );
  }
  return {
    ...lerPaginacao(q),
    blocoId,
    semBloco,
    situacoes,
    busca,
    decrescente: ordenar === '-identificacao',
  };
}

export const ator = (req: RequisicaoComContexto): Ator => ({
  ...req.contexto,
  correlacao: String(req.res!.getHeader('X-Request-Id')),
});

/** O papel de unidade já garante o vínculo; o tipo admite nulo por causa da administradora e suporte. */
export function vinculoDoAtor(req: RequisicaoComContexto): string {
  if (!req.contexto.vinculoCondominioId) throw new VinculoInvalido();
  return req.contexto.vinculoCondominioId;
}

export const requisicao = (req: RequisicaoComContexto) => ({
  chave: lerChaveDeIdempotencia(req),
  metodo: req.method,
  rota: req.path,
  corpo: req.body as unknown,
});

/**
 * Rotas de estrutura, iguais na administradora e na autogestão (RN-PL-08). Cada interface herda,
 * declara prefixo, guards e regra de acesso e valida o corpo pelo seu contrato.
 */
export abstract class EstruturaController {
  constructor(@Inject(EstruturaServico) private readonly estrutura: EstruturaServico) {}

  protected abstract validar<T>(operacao: Escrita, corpo: unknown): T;

  @Get('blocos')
  async listarBlocos(@Req() req: RequisicaoComContexto, @Query() q: Record<string, unknown>) {
    const pagina = lerPaginacao(q);
    const itens = await this.estrutura.listarBlocos(ator(req), pagina);
    return paginar(itens, pagina.limite, (i) => i.id);
  }

  @Post('blocos')
  criarBloco(@Req() req: RequisicaoComContexto, @Body() corpo: unknown) {
    const e = this.validar<EntradaDeBloco>('CriarBloco', corpo);
    return this.estrutura.criarBloco(ator(req), requisicao(req), e);
  }

  @Put('blocos/:blocoId')
  atualizarBloco(
    @Req() req: RequisicaoComContexto,
    @Param('blocoId') id: string,
    @Body() corpo: unknown,
  ) {
    const e = this.validar<EntradaDeBloco>('AtualizarBloco', corpo);
    return this.estrutura.atualizarBloco(ator(req), uuidDaRota(id), e);
  }

  @Get('portarias')
  async listarPortarias(@Req() req: RequisicaoComContexto, @Query() q: Record<string, unknown>) {
    const pagina = lerPaginacao(q);
    const itens = await this.estrutura.listarPortarias(ator(req), pagina);
    return paginar(itens, pagina.limite, (i) => i.id);
  }

  @Post('portarias')
  criarPortaria(@Req() req: RequisicaoComContexto, @Body() corpo: unknown) {
    const e = this.validar<EntradaDePortaria>('CriarPortaria', corpo);
    return this.estrutura.criarPortaria(ator(req), requisicao(req), e);
  }

  @Put('portarias/:portariaId')
  atualizarPortaria(
    @Req() req: RequisicaoComContexto,
    @Param('portariaId') id: string,
    @Body() corpo: unknown,
  ) {
    const e = this.validar<EntradaDePortaria>('AtualizarPortaria', corpo);
    return this.estrutura.atualizarPortaria(ator(req), uuidDaRota(id), e);
  }

  @Get('unidades')
  async listarUnidades(@Req() req: RequisicaoComContexto, @Query() q: Record<string, unknown>) {
    const filtros = lerFiltrosDeUnidade(q);
    const itens = await this.estrutura.listarUnidades(ator(req), filtros);
    return paginar(itens, filtros.limite, (i) => i.id);
  }

  @Get('unidades/:unidadeId')
  obterUnidade(@Req() req: RequisicaoComContexto, @Param('unidadeId') id: string) {
    return this.estrutura.obterUnidade(ator(req), uuidDaRota(id));
  }

  @Post('unidades')
  criarUnidade(@Req() req: RequisicaoComContexto, @Body() corpo: unknown) {
    const e = this.validar<EntradaDeUnidade>('CriarUnidade', corpo);
    return this.estrutura.criarUnidade(ator(req), requisicao(req), e);
  }

  @Put('unidades/:unidadeId')
  atualizarUnidade(
    @Req() req: RequisicaoComContexto,
    @Param('unidadeId') id: string,
    @Body() corpo: unknown,
  ) {
    const e = this.validar<EntradaDeUnidade>('AtualizarUnidade', corpo);
    return this.estrutura.atualizarUnidade(ator(req), uuidDaRota(id), e);
  }
}
