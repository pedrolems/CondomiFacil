import { Body, Get, HttpCode, Inject, Param, Post, Query, Req } from '@nestjs/common';
import { RequisicaoInvalida } from '../../../compartilhado/erros/index.js';
import type { RequisicaoComContexto } from '../../../modulos/acesso/index.js';
import {
  FuncionariosServico,
  type EntradaDeDesligamento,
  type FiltrosDeFuncionario,
} from '../../../modulos/condominio/index.js';
import { ator, requisicao } from './estrutura.controller.js';
import { lerPaginacao, paginar, uuidDaRota } from './validacao.js';

const ORDENS = ['nome', '-nome', 'admitido_em', '-admitido_em'];

function lerFiltrosDeFuncionario(q: Record<string, unknown>): FiltrosDeFuncionario {
  const invalidos: string[] = [];
  const ler = (campo: string, valido: (v: string) => boolean) => {
    const v = q[campo];
    if (v === undefined) return undefined;
    if (typeof v === 'string' && valido(v)) return v;
    invalidos.push(campo);
    return undefined;
  };
  const setor = ler('setor', (v) => !v.includes('\0'));
  const busca = ler('busca', (v) => !v.includes('\0'));
  const ordenar = ler('ordenar', (v) => ORDENS.includes(v)) ?? 'nome';
  if (invalidos.length) {
    throw new RequisicaoInvalida(
      invalidos.map((campo) => ({ campo, mensagem: 'Valor inválido.' })),
    );
  }
  return {
    ...lerPaginacao(q),
    setor,
    busca,
    ordenarPor: ordenar.endsWith('admitido_em') ? 'admitido_em' : 'nome',
    decrescente: ordenar.startsWith('-'),
  };
}

/** Rotas de funcionários, iguais na administradora e na autogestão. */
export abstract class FuncionariosController {
  constructor(@Inject(FuncionariosServico) private readonly funcionarios: FuncionariosServico) {}

  protected abstract validar(corpo: unknown): EntradaDeDesligamento;

  @Get('funcionarios')
  async listar(@Req() req: RequisicaoComContexto, @Query() q: Record<string, unknown>) {
    const filtros = lerFiltrosDeFuncionario(q);
    const itens = await this.funcionarios.listar(ator(req), filtros);
    return paginar(itens, filtros.limite, (i) => i.id);
  }

  @Post('funcionarios/:funcionarioId/desligamento')
  @HttpCode(200)
  desligar(
    @Req() req: RequisicaoComContexto,
    @Param('funcionarioId') id: string,
    @Body() corpo: unknown,
  ) {
    const e = this.validar(corpo);
    return this.funcionarios.desligar(ator(req), requisicao(req), uuidDaRota(id), e);
  }
}
