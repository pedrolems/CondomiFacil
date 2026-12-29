import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  AutenticadoGuard,
  type RequisicaoAutenticada,
} from '../../../modulos/autenticacao/index.js';
import {
  CondominiosDaPlataformaServico,
  ExigePlataforma,
  GestaoServico,
  PlataformaGuard,
  type AtualizacaoDeCondominio,
  type EntradaDeAssinatura,
  type EntradaDeCondominio,
  type EntradaDeTransicao,
} from '../../../modulos/plataforma/index.js';
import { paginar, uuidDaRota } from '../comum/validacao.js';
import { FORMATOS, lerFiltros } from './filtros.js';
import { validar } from './validar.js';

@Controller('v1/plataforma/condominios')
@UseGuards(AutenticadoGuard, PlataformaGuard)
@ExigePlataforma('admin')
export class CondominiosPlataformaController {
  constructor(
    @Inject(CondominiosDaPlataformaServico)
    private readonly condominios: CondominiosDaPlataformaServico,
    @Inject(GestaoServico) private readonly gestao: GestaoServico,
  ) {}

  @Get()
  async listar(@Req() req: RequisicaoAutenticada, @Query() q: Record<string, unknown>) {
    const f = lerFiltros(q, {
      plano: FORMATOS.um('essencial', 'gestao_suporte'),
      busca: FORMATOS.texto,
      ordenar: FORMATOS.um('nome', '-nome'),
    });
    const itens = await this.condominios.listar(req.autenticacao.usuarioId, {
      ...f,
      decrescente: f.ordenar === '-nome',
    });
    return paginar(itens, f.limite, (i) => i.id);
  }

  @Post()
  cadastrar(@Req() req: RequisicaoAutenticada, @Body() corpo: unknown) {
    const e = validar<EntradaDeCondominio>('req_plataformaCadastrarCondominio', corpo);
    return this.condominios.cadastrar(req.autenticacao.usuarioId, e);
  }

  @Get(':condominioId')
  obter(@Req() req: RequisicaoAutenticada, @Param('condominioId') id: string) {
    return this.condominios.obter(req.autenticacao.usuarioId, uuidDaRota(id));
  }

  @Put(':condominioId')
  atualizar(
    @Req() req: RequisicaoAutenticada,
    @Param('condominioId') id: string,
    @Body() corpo: unknown,
  ) {
    const e = validar<AtualizacaoDeCondominio>('req_plataformaAtualizarCondominio', corpo);
    return this.condominios.atualizar(req.autenticacao.usuarioId, uuidDaRota(id), e);
  }

  @Put(':condominioId/assinatura')
  alterarAssinatura(
    @Req() req: RequisicaoAutenticada,
    @Param('condominioId') id: string,
    @Body() corpo: unknown,
  ) {
    const e = validar<EntradaDeAssinatura>('req_plataformaAlterarAssinatura', corpo);
    return this.gestao.alterarAssinatura(req.autenticacao.usuarioId, uuidDaRota(id), e);
  }

  @Post(':condominioId/transicao')
  transicionar(
    @Req() req: RequisicaoAutenticada,
    @Param('condominioId') id: string,
    @Body() corpo: unknown,
  ) {
    const e = validar<EntradaDeTransicao>('req_plataformaTransicionarGestao', corpo);
    return this.gestao.transicionar(req.autenticacao.usuarioId, uuidDaRota(id), e);
  }
}
