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
import {
  AutenticadoGuard,
  type RequisicaoAutenticada,
} from '../../../modulos/autenticacao/index.js';
import {
  ExigePlataforma,
  PlataformaGuard,
  SuporteServico,
  type EntradaDeAutorizacao,
} from '../../../modulos/plataforma/index.js';
import { paginar, uuidDaRota } from '../comum/validacao.js';
import { FORMATOS, lerFiltros } from './filtros.js';
import { validar } from './validar.js';

/** Autorizações e registro de acessos: só o Admin. */
@Controller('v1/plataforma')
@UseGuards(AutenticadoGuard, PlataformaGuard)
@ExigePlataforma('admin')
export class SuportePlataformaController {
  constructor(@Inject(SuporteServico) private readonly suporte: SuporteServico) {}

  @Get('autorizacoes-suporte')
  async listarAutorizacoes(@Req() req: RequisicaoAutenticada, @Query() q: Record<string, unknown>) {
    const f = lerFiltros(q, {
      condominio_id: FORMATOS.uuid,
      vigentes: FORMATOS.um('true', 'false'),
    });
    const itens = await this.suporte.listarAutorizacoes(req.autenticacao.usuarioId, {
      ...f,
      condominioId: f.condominio_id,
      vigentes: f.vigentes === 'true',
    });
    return paginar(itens, f.limite, (i) => i.id);
  }

  @Post('autorizacoes-suporte')
  conceder(@Req() req: RequisicaoAutenticada, @Body() corpo: unknown) {
    const e = validar<EntradaDeAutorizacao>('req_plataformaConcederAcessoDeSuporte', corpo);
    return this.suporte.conceder(req.autenticacao.usuarioId, e);
  }

  @Post('autorizacoes-suporte/:autorizacaoId/encerramento')
  @HttpCode(200)
  encerrar(
    @Req() req: RequisicaoAutenticada,
    @Param('autorizacaoId') id: string,
    @Body() corpo: unknown,
  ) {
    const e = validar<{ fim?: string }>('req_plataformaEncerrarAcessoDeSuporte', corpo);
    return this.suporte.encerrarAutorizacao(req.autenticacao.usuarioId, uuidDaRota(id), e.fim);
  }

  @Get('acessos-suporte')
  async listarAcessos(@Req() req: RequisicaoAutenticada, @Query() q: Record<string, unknown>) {
    const f = lerFiltros(q, {
      condominio_id: FORMATOS.uuid,
      usuario_id: FORMATOS.uuid,
      de: FORMATOS.data,
      ate: FORMATOS.data,
      ordenar: FORMATOS.um('iniciado_em', '-iniciado_em'),
    });
    const itens = await this.suporte.listarAcessos(req.autenticacao.usuarioId, {
      ...f,
      condominioId: f.condominio_id,
      usuarioId: f.usuario_id,
      crescente: f.ordenar === 'iniciado_em',
    });
    return paginar(itens, f.limite, (i) => i.id);
  }
}

/** Abrir e encerrar o próprio acesso: só o Suporte. */
@Controller('v1/plataforma')
@UseGuards(AutenticadoGuard, PlataformaGuard)
@ExigePlataforma('suporte')
export class ContextoDeSuporteController {
  constructor(@Inject(SuporteServico) private readonly suporte: SuporteServico) {}

  @Post('condominios/:condominioId/contexto-suporte')
  abrir(
    @Req() req: RequisicaoAutenticada,
    @Param('condominioId') id: string,
    @Body() corpo: unknown,
  ) {
    const e = validar<{ finalidade: string }>('req_plataformaAbrirContextoDeSuporte', corpo);
    return this.suporte.abrirAcesso(req.autenticacao.usuarioId, uuidDaRota(id), e.finalidade);
  }

  @Post('acessos-suporte/:acessoId/encerramento')
  @HttpCode(200)
  encerrar(@Req() req: RequisicaoAutenticada, @Param('acessoId') id: string) {
    return this.suporte.encerrarAcesso(req.autenticacao.usuarioId, uuidDaRota(id));
  }
}
