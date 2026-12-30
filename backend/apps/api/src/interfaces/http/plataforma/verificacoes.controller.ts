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
  Res,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { RequisicaoInvalida } from '../../../compartilhado/erros/index.js';
import {
  AutenticadoGuard,
  type RequisicaoAutenticada,
} from '../../../modulos/autenticacao/index.js';
import {
  ExigePlataforma,
  extensaoDe,
  LIMITE_DO_COMPROVANTE,
  PlataformaGuard,
  VerificacoesServico,
  type EntradaDeVerificacao,
  type TipoDeComprovante,
} from '../../../modulos/plataforma/index.js';
import { FORMATOS, lerFiltros } from '../comum/filtros.js';
import { paginar, uuidDaRota } from '../comum/validacao.js';
import { lerCorpo } from './corpo-binario.js';
import { validar } from './validar.js';

const ESTADOS = ['aguardando_comprovantes', 'em_analise', 'aprovada', 'recusada', 'em_revisao'];
const TIPOS = FORMATOS.um(
  'identidade_solicitante',
  'identificacao_condominio',
  'ata_ou_termo',
  'contrato',
  'prova_autorizacao',
);

@Controller('v1/plataforma/verificacoes')
@UseGuards(AutenticadoGuard, PlataformaGuard)
@ExigePlataforma()
export class VerificacoesPlataformaController {
  constructor(@Inject(VerificacoesServico) private readonly verificacoes: VerificacoesServico) {}

  @Get()
  async listar(@Req() req: RequisicaoAutenticada, @Query() q: Record<string, unknown>) {
    const f = lerFiltros(q, {
      estado: FORMATOS.lista(...ESTADOS),
      condominio_id: FORMATOS.uuid,
    });
    const itens = await this.verificacoes.listar(req.autenticacao.usuarioId, f);
    return paginar(itens, f.limite, (i) => i.id);
  }

  @Post()
  registrar(@Req() req: RequisicaoAutenticada, @Body() corpo: unknown) {
    const e = validar<EntradaDeVerificacao>('req_plataformaRegistrarVerificacao', corpo);
    return this.verificacoes.registrar(req.autenticacao.usuarioId, e);
  }

  @Get(':verificacaoId')
  obter(@Req() req: RequisicaoAutenticada, @Param('verificacaoId') id: string) {
    return this.verificacoes.obter(req.autenticacao.usuarioId, uuidDaRota(id));
  }

  // O corpo é o arquivo: o parser JSON não o toca, porque o tipo não é application/json.
  @Post(':verificacaoId/comprovantes')
  anexar(
    @Req() req: RequisicaoAutenticada,
    @Param('verificacaoId') id: string,
    @Query('tipo') tipo: unknown,
  ) {
    if (typeof tipo !== 'string' || !TIPOS(tipo)) {
      throw new RequisicaoInvalida([{ campo: 'tipo', mensagem: 'Valor inválido.' }]);
    }
    return this.verificacoes.anexar(
      req.autenticacao.usuarioId,
      uuidDaRota(id),
      tipo as TipoDeComprovante,
      req.headers['content-type'],
      () => lerCorpo(req, LIMITE_DO_COMPROVANTE),
    );
  }

  @Get(':verificacaoId/comprovantes/:comprovanteId')
  async baixar(
    @Req() req: RequisicaoAutenticada,
    @Param('verificacaoId') id: string,
    @Param('comprovanteId') comprovanteId: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { conteudo, midia } = await this.verificacoes.baixar(
      req.autenticacao.usuarioId,
      uuidDaRota(id),
      uuidDaRota(comprovanteId),
    );
    res.set({ 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' });
    return new StreamableFile(conteudo, {
      type: midia,
      disposition: `attachment; filename="comprovante.${extensaoDe(midia)}"`,
      length: conteudo.length,
    });
  }

  @Post(':verificacaoId/complemento')
  @HttpCode(200)
  pedirComplemento(
    @Req() req: RequisicaoAutenticada,
    @Param('verificacaoId') id: string,
    @Body() corpo: unknown,
  ) {
    const { motivo } = validar<{ motivo: string }>('req_plataformaPedirComplemento', corpo);
    return this.verificacoes.pedirComplemento(req.autenticacao.usuarioId, uuidDaRota(id), motivo);
  }

  @Post(':verificacaoId/contestacao')
  @HttpCode(200)
  contestar(
    @Req() req: RequisicaoAutenticada,
    @Param('verificacaoId') id: string,
    @Body() corpo: unknown,
  ) {
    const { motivo } = validar<{ motivo: string }>('req_plataformaContestarVerificacao', corpo);
    return this.verificacoes.contestar(req.autenticacao.usuarioId, uuidDaRota(id), motivo);
  }
}
