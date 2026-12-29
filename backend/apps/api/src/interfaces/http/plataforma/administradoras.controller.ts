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
  AdministradorasServico,
  ExigePlataforma,
  PlataformaGuard,
  type EntradaDeAdministradora,
  type EntradaDeMembro,
} from '../../../modulos/plataforma/index.js';
import { lerPaginacao, paginar, uuidDaRota } from '../comum/validacao.js';
import { validar } from './validar.js';

@Controller('v1/plataforma/administradoras')
@UseGuards(AutenticadoGuard, PlataformaGuard)
@ExigePlataforma('admin')
export class AdministradorasPlataformaController {
  constructor(
    @Inject(AdministradorasServico) private readonly administradoras: AdministradorasServico,
  ) {}

  @Get()
  async listar(@Req() req: RequisicaoAutenticada, @Query() q: Record<string, unknown>) {
    const f = lerPaginacao(q);
    const itens = await this.administradoras.listar(req.autenticacao.usuarioId, f);
    return paginar(itens, f.limite, (i) => i.id);
  }

  @Post()
  cadastrar(@Req() req: RequisicaoAutenticada, @Body() corpo: unknown) {
    const e = validar<EntradaDeAdministradora>('req_plataformaCadastrarAdministradora', corpo);
    return this.administradoras.cadastrar(req.autenticacao.usuarioId, e);
  }

  @Post(':administradoraId/encerramento')
  @HttpCode(200)
  encerrar(@Req() req: RequisicaoAutenticada, @Param('administradoraId') id: string) {
    return this.administradoras.encerrar(req.autenticacao.usuarioId, uuidDaRota(id));
  }

  @Get(':administradoraId/equipe')
  async listarEquipe(
    @Req() req: RequisicaoAutenticada,
    @Param('administradoraId') id: string,
    @Query() q: Record<string, unknown>,
  ) {
    const alvo = uuidDaRota(id);
    const f = lerPaginacao(q);
    const itens = await this.administradoras.listarEquipe(req.autenticacao.usuarioId, alvo, f);
    return paginar(itens, f.limite, (i) => i.id);
  }

  @Post(':administradoraId/equipe')
  adicionar(
    @Req() req: RequisicaoAutenticada,
    @Param('administradoraId') id: string,
    @Body() corpo: unknown,
  ) {
    const e = validar<EntradaDeMembro>('req_plataformaAdicionarPessoaNaEquipe', corpo);
    return this.administradoras.adicionar(req.autenticacao.usuarioId, uuidDaRota(id), e);
  }

  @Post(':administradoraId/equipe/:membroId/encerramento')
  @HttpCode(200)
  encerrarMembro(
    @Req() req: RequisicaoAutenticada,
    @Param('administradoraId') id: string,
    @Param('membroId') membroId: string,
  ) {
    return this.administradoras.encerrarMembro(
      req.autenticacao.usuarioId,
      uuidDaRota(id),
      uuidDaRota(membroId),
    );
  }
}
