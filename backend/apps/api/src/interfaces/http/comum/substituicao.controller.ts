import { Body, Get, HttpCode, Inject, Post, Req } from '@nestjs/common';
import type { RequisicaoComContexto } from '../../../modulos/acesso/index.js';
import {
  SubstituicaoServico,
  type EntradaDeSubstituicao,
} from '../../../modulos/condominio/index.js';
import { ator, requisicao } from './estrutura.controller.js';

/** Rotas da substituição, iguais na administradora e no síndico; a regra de acesso muda. */
export abstract class SubstituicaoController {
  constructor(@Inject(SubstituicaoServico) private readonly substituicoes: SubstituicaoServico) {}

  protected abstract validar<T>(operacao: 'Ativar' | 'Desativar', corpo: unknown): T;

  @Get('substituicao')
  obter(@Req() req: RequisicaoComContexto) {
    return this.substituicoes.obter(ator(req));
  }

  @Post('substituicao/ativacao')
  ativar(@Req() req: RequisicaoComContexto, @Body() corpo: unknown) {
    const e = this.validar<EntradaDeSubstituicao>('Ativar', corpo);
    return this.substituicoes.ativar(ator(req), requisicao(req), e);
  }

  @Post('substituicao/desativacao')
  @HttpCode(200)
  desativar(@Req() req: RequisicaoComContexto, @Body() corpo: unknown) {
    this.validar('Desativar', corpo);
    return this.substituicoes.desativar(ator(req), requisicao(req));
  }
}
