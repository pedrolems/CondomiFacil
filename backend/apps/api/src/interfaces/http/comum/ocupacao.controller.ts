import { Body, Get, HttpCode, Inject, Param, Post, Put, Query, Req } from '@nestjs/common';
import { RequisicaoInvalida } from '../../../compartilhado/erros/index.js';
import { UUID } from '../../../compartilhado/uuid.js';
import type { RequisicaoComContexto } from '../../../modulos/acesso/index.js';
import { LimitadorDeTaxa } from '../../../modulos/autenticacao/index.js';
import {
  ContratosServico,
  OcupacaoServico,
  type EntradaDeContrato,
  type EntradaDeDesocupacao,
  type EntradaDeEncerramento,
  type EntradaDeHabilitado,
  type EntradaDeMudanca,
  type EntradaDeRenovacao,
  type EntradaDeRetorno,
  type FiltrosDeContrato,
} from '../../../modulos/condominio/index.js';
import { ator, requisicao } from './estrutura.controller.js';
import { lerPaginacao, paginar, uuidDaRota } from './validacao.js';

export type EscritaDeOcupacao =
  | 'DefinirMoradorHabilitado'
  | 'RegistrarMudancaDeMorador'
  | 'MarcarUnidadeDesocupada'
  | 'RegistrarRetornoDoProprietario'
  | 'CadastrarContratoDeLocacao'
  | 'RenovarContratoDeLocacao'
  | 'EncerrarContratoDeLocacao';

function lerFiltrosDeContrato(q: Record<string, unknown>): FiltrosDeContrato {
  const invalidos: string[] = [];
  const ler = (campo: string, valido: (v: string) => boolean) => {
    const v = q[campo];
    if (v === undefined) return undefined;
    if (typeof v === 'string' && valido(v)) return v;
    invalidos.push(campo);
    return undefined;
  };
  const unidadeId = ler('unidade_id', (v) => UUID.test(v));
  const ordenar = ler('ordenar', (v) => v === 'inicio_contratual' || v === '-inicio_contratual');
  if (invalidos.length) {
    throw new RequisicaoInvalida(
      invalidos.map((campo) => ({ campo, mensagem: 'Valor inválido.' })),
    );
  }
  return { ...lerPaginacao(q), unidadeId, decrescente: ordenar !== 'inicio_contratual' };
}

/** Rotas de ocupação e de locação, iguais na administradora e na autogestão. */
export abstract class OcupacaoController {
  constructor(
    @Inject(OcupacaoServico) private readonly ocupacao: OcupacaoServico,
    @Inject(ContratosServico) private readonly contratos: ContratosServico,
    @Inject(LimitadorDeTaxa) private readonly limitador: LimitadorDeTaxa,
  ) {}

  protected abstract validar<T>(operacao: EscritaDeOcupacao, corpo: unknown): T;

  @Put('unidades/:unidadeId/morador-habilitado')
  definirHabilitado(
    @Req() req: RequisicaoComContexto,
    @Param('unidadeId') id: string,
    @Body() corpo: unknown,
  ) {
    const e = this.validar<EntradaDeHabilitado>('DefinirMoradorHabilitado', corpo);
    return this.ocupacao.definirHabilitado(ator(req), uuidDaRota(id), e);
  }

  @Post('unidades/:unidadeId/mudancas-de-morador')
  registrarMudanca(
    @Req() req: RequisicaoComContexto,
    @Param('unidadeId') id: string,
    @Body() corpo: unknown,
  ) {
    const e = this.validar<EntradaDeMudanca>('RegistrarMudancaDeMorador', corpo);
    return this.ocupacao.registrarMudanca(ator(req), requisicao(req), uuidDaRota(id), e);
  }

  @Post('unidades/:unidadeId/desocupacao')
  @HttpCode(200)
  desocupar(
    @Req() req: RequisicaoComContexto,
    @Param('unidadeId') id: string,
    @Body() corpo: unknown,
  ) {
    const e = this.validar<EntradaDeDesocupacao>('MarcarUnidadeDesocupada', corpo);
    return this.ocupacao.desocupar(ator(req), requisicao(req), uuidDaRota(id), e);
  }

  @Post('unidades/:unidadeId/retorno-do-proprietario')
  @HttpCode(200)
  retornar(
    @Req() req: RequisicaoComContexto,
    @Param('unidadeId') id: string,
    @Body() corpo: unknown,
  ) {
    const e = this.validar<EntradaDeRetorno>('RegistrarRetornoDoProprietario', corpo);
    return this.ocupacao.retornar(ator(req), requisicao(req), uuidDaRota(id), e);
  }

  @Get('contratos-de-locacao')
  async listarContratos(@Req() req: RequisicaoComContexto, @Query() q: Record<string, unknown>) {
    const filtros = lerFiltrosDeContrato(q);
    const itens = await this.contratos.listar(ator(req), filtros);
    return paginar(itens, filtros.limite, (i) => i.id);
  }

  @Post('unidades/:unidadeId/contratos-de-locacao')
  cadastrarContrato(
    @Req() req: RequisicaoComContexto,
    @Param('unidadeId') id: string,
    @Body() corpo: unknown,
  ) {
    // Também revela quem já tem conta: mesmo teto do pré-cadastro, uma contagem por pessoa, antes
    // da validação.
    const dependentes = (corpo as { dependentes?: unknown } | undefined)?.dependentes;
    const pessoas = 1 + (Array.isArray(dependentes) ? dependentes.length : 0);
    // Acima de 20 (`maxItems` do contrato) a validação recusa sem consultar conta: não conta.
    if (pessoas <= 20) this.limitador.porPreCadastro(req.contexto.usuarioId, pessoas);
    const e = this.validar<EntradaDeContrato>('CadastrarContratoDeLocacao', corpo);
    return this.contratos.cadastrar(ator(req), requisicao(req), uuidDaRota(id), e);
  }

  @Post('contratos-de-locacao/:contratoId/renovacao')
  @HttpCode(200)
  renovar(
    @Req() req: RequisicaoComContexto,
    @Param('contratoId') id: string,
    @Body() corpo: unknown,
  ) {
    const e = this.validar<EntradaDeRenovacao>('RenovarContratoDeLocacao', corpo);
    return this.contratos.renovar(ator(req), requisicao(req), uuidDaRota(id), e);
  }

  @Post('contratos-de-locacao/:contratoId/encerramento')
  @HttpCode(200)
  encerrar(
    @Req() req: RequisicaoComContexto,
    @Param('contratoId') id: string,
    @Body() corpo: unknown,
  ) {
    const e = this.validar<EntradaDeEncerramento>('EncerrarContratoDeLocacao', corpo);
    return this.contratos.encerrar(ator(req), requisicao(req), uuidDaRota(id), e);
  }
}
