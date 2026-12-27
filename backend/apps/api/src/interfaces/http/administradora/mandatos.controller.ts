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
import { validarAdministradora } from '@condomifacil/shared-types/administradora';
import { RequisicaoInvalida } from '../../../compartilhado/erros/index.js';
import { ContextoGuard, Exige, type RequisicaoComContexto } from '../../../modulos/acesso/index.js';
import { AutenticadoGuard } from '../../../modulos/autenticacao/index.js';
import {
  MandatosServico,
  type EntradaDeEncerramentoDeMandato,
  type EntradaDeMandato,
  type FiltrosDeMandato,
} from '../../../modulos/condominio/index.js';
import { ator, requisicao } from '../comum/estrutura.controller.js';
import { lerPaginacao, paginar, uuidDaRota, validarCorpo } from '../comum/validacao.js';

const FUNCOES = ['sindico_morador', 'sindico_profissional', 'subsindico', 'conselho_fiscal'];

function lerFiltrosDeMandato(q: Record<string, unknown>): FiltrosDeMandato {
  const invalidos: string[] = [];
  const ler = (campo: string, validos: string[]) => {
    const v = q[campo];
    if (v === undefined) return undefined;
    if (typeof v === 'string' && validos.includes(v)) return v;
    invalidos.push(campo);
    return undefined;
  };
  const funcao = ler('funcao', FUNCOES) as FiltrosDeMandato['funcao'];
  const vigentes = ler('vigentes', ['true', 'false']) === 'true';
  if (invalidos.length) {
    throw new RequisicaoInvalida(
      invalidos.map((campo) => ({ campo, mensagem: 'Valor inválido.' })),
    );
  }
  return { ...lerPaginacao(q), funcao, vigentes };
}

const validar = <T>(
  esquema: 'req_administradoraRegistrarMandato' | 'req_administradoraEncerrarMandato',
  corpo: unknown,
) =>
  validarCorpo<T, Parameters<typeof validarAdministradora>[0]>(
    esquema,
    corpo,
    validarAdministradora,
  );

/** Não há equivalente na autogestão. */
@Controller('v1/administradora')
@UseGuards(AutenticadoGuard, ContextoGuard)
@Exige({ papeis: ['administradora', 'suporte'] })
export class MandatosAdministradoraController {
  constructor(@Inject(MandatosServico) private readonly mandatos: MandatosServico) {}

  @Get('mandatos')
  async listar(@Req() req: RequisicaoComContexto, @Query() q: Record<string, unknown>) {
    const filtros = lerFiltrosDeMandato(q);
    const itens = await this.mandatos.listar(ator(req), filtros);
    return paginar(itens, filtros.limite, (i) => i.id);
  }

  @Post('mandatos')
  registrar(@Req() req: RequisicaoComContexto, @Body() corpo: unknown) {
    const e = validar<EntradaDeMandato>('req_administradoraRegistrarMandato', corpo);
    return this.mandatos.registrar(ator(req), requisicao(req), e);
  }

  @Post('mandatos/:mandatoId/encerramento')
  @HttpCode(200)
  encerrar(
    @Req() req: RequisicaoComContexto,
    @Param('mandatoId') id: string,
    @Body() corpo: unknown,
  ) {
    const e = validar<EntradaDeEncerramentoDeMandato>('req_administradoraEncerrarMandato', corpo);
    return this.mandatos.encerrar(ator(req), requisicao(req), uuidDaRota(id), e);
  }
}
