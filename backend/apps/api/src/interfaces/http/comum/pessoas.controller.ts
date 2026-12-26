import { Body, Get, Inject, Post, Query, Req } from '@nestjs/common';
import { RequisicaoInvalida } from '../../../compartilhado/erros/index.js';
import { UUID } from '../../../compartilhado/uuid.js';
import type { RequisicaoComContexto } from '../../../modulos/acesso/index.js';
import { LimitadorDeTaxa } from '../../../modulos/autenticacao/index.js';
import {
  PessoasServico,
  type EntradaDePreCadastro,
  type FiltrosDeVinculo,
} from '../../../modulos/condominio/index.js';
import { ator, requisicao } from './estrutura.controller.js';
import { lerPaginacao, paginar } from './validacao.js';

function lerFiltrosDeVinculo(q: Record<string, unknown>): FiltrosDeVinculo {
  const invalidos: string[] = [];
  const ler = (campo: string, valido: (v: string) => boolean) => {
    const v = q[campo];
    if (v === undefined) return undefined;
    if (typeof v === 'string' && valido(v)) return v;
    invalidos.push(campo);
    return undefined;
  };
  const busca = ler('busca', (v) => !v.includes('\0'));
  const unidadeId = ler('unidade_id', (v) => UUID.test(v));
  const ordenar = ler('ordenar', (v) => v === 'nome' || v === '-nome');
  if (invalidos.length) {
    throw new RequisicaoInvalida(
      invalidos.map((campo) => ({ campo, mensagem: 'Valor inválido.' })),
    );
  }
  return { ...lerPaginacao(q), busca, unidadeId, decrescente: ordenar === '-nome' };
}

/** Rotas de pessoas, iguais na administradora e na autogestão, como as de estrutura. */
export abstract class PessoasController {
  constructor(
    @Inject(PessoasServico) private readonly pessoas: PessoasServico,
    @Inject(LimitadorDeTaxa) private readonly limitador: LimitadorDeTaxa,
  ) {}

  protected abstract validar(corpo: unknown): EntradaDePreCadastro;

  @Get('vinculos')
  async listarVinculos(@Req() req: RequisicaoComContexto, @Query() q: Record<string, unknown>) {
    const filtros = lerFiltrosDeVinculo(q);
    const itens = await this.pessoas.listarVinculos(ator(req), filtros);
    return paginar(itens, filtros.limite, (i) => i.id);
  }

  @Post('pre-cadastros')
  preCadastrar(@Req() req: RequisicaoComContexto, @Body() corpo: unknown) {
    // Antes de tudo: recusa e repetição também contam.
    this.limitador.porPreCadastro(req.contexto.usuarioId);
    return this.pessoas.preCadastrar(ator(req), requisicao(req), this.validar(corpo));
  }
}
