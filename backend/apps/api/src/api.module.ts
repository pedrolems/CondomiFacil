import { Module, type DynamicModule, type INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { Config } from './compartilhado/config/config.js';
import { FiltroDeErros } from './compartilhado/erros/index.js';
import { LoggerJson } from './compartilhado/logger/index.js';
import {
  AutenticacaoBancoModule,
  TenantModule,
  VerificacaoBancoModule,
  type OpcoesDoBanco,
} from './compartilhado/tenant/index.js';
import { armazenamentoIndisponivel } from './integracoes/armazenamento/pasta-local.armazenamento.js';
import { EmailModule } from './integracoes/email/email.module.js';
import { EstruturaAdministradoraController } from './interfaces/http/administradora/estrutura.controller.js';
import { FuncionariosAdministradoraController } from './interfaces/http/administradora/funcionarios.controller.js';
import { MandatosAdministradoraController } from './interfaces/http/administradora/mandatos.controller.js';
import { OcupacaoAdministradoraController } from './interfaces/http/administradora/ocupacao.controller.js';
import { PessoasAdministradoraController } from './interfaces/http/administradora/pessoas.controller.js';
import { SolicitacoesAdministradoraController } from './interfaces/http/administradora/solicitacoes.controller.js';
import { SubstituicaoAdministradoraController } from './interfaces/http/administradora/substituicao.controller.js';
import { ConsultasMoradorController } from './interfaces/http/morador/consultas.controller.js';
import { AdministradorasPlataformaController } from './interfaces/http/plataforma/administradoras.controller.js';
import { CondominiosPlataformaController } from './interfaces/http/plataforma/condominios.controller.js';
import { VerificacoesPlataformaController } from './interfaces/http/plataforma/verificacoes.controller.js';
import { ConsultasProprietarioNaoResidenteController } from './interfaces/http/proprietario-nao-residente/consultas.controller.js';
import { AcessoController } from './interfaces/http/comum/acesso.controller.js';
import { EuController } from './interfaces/http/comum/eu.controller.js';
import { AcessoModule } from './modulos/acesso/index.js';
import {
  AutenticacaoModule,
  type ConfigAcesso,
  type Relogio,
} from './modulos/autenticacao/index.js';
import { logDeRequisicao } from './interfaces/http/comum/log-de-requisicao.js';
import { requestId } from './interfaces/http/comum/request-id.js';
import { SaudeController } from './interfaces/http/comum/saude.controller.js';
import { EstruturaAutogestaoController } from './interfaces/http/sindico/estrutura.controller.js';
import { FuncionariosAutogestaoController } from './interfaces/http/sindico/funcionarios.controller.js';
import { OcupacaoAutogestaoController } from './interfaces/http/sindico/ocupacao.controller.js';
import { PessoasAutogestaoController } from './interfaces/http/sindico/pessoas.controller.js';
import { SolicitacoesSindicoController } from './interfaces/http/sindico/solicitacoes.controller.js';
import { SubstituicaoSindicoController } from './interfaces/http/sindico/substituicao.controller.js';
import { CondominioModule } from './modulos/condominio/index.js';
import type { ArmazenamentoDeObjetos } from './modulos/arquivos/index.js';
import { PlataformaModule, VerificacaoModule } from './modulos/plataforma/index.js';

@Module({ controllers: [SaudeController] })
export class ApiModule {}

export interface OpcoesDaApi {
  acesso: ConfigAcesso;
  /** app_user (TenantContext). */
  banco: OpcoesDoBanco;
  /** app_autenticacao (módulo autenticacao). */
  bancoAutenticacao: OpcoesDoBanco;
  /** app_verificacao (verificações da plataforma). */
  bancoVerificacao: OpcoesDoBanco;
  /** Objetos dos comprovantes; sem ele, anexar e baixar respondem 503. */
  armazenamento?: ArmazenamentoDeObjetos;
  relogio?: Relogio;
  logger?: LoggerJson;
}

/** API com banco: saúde, acesso (RM-20) e condomínio (RM-21: estrutura, pessoas, ocupação, funcionários, mandatos, substituição e consultas do morador e do proprietário não residente), solicitações (RM-22) e plataforma (RM-22: condomínios, administradoras, equipes e verificações). `ApiModule` sozinho segue sem banco (testes de saúde). */
@Module({})
export class ApiComBancoModule {
  static registrar(o: OpcoesDaApi): DynamicModule {
    return {
      module: ApiComBancoModule,
      imports: [
        ApiModule,
        TenantModule.registrar(o.banco),
        AutenticacaoBancoModule.registrar(o.bancoAutenticacao),
        EmailModule,
        VerificacaoBancoModule.registrar(o.bancoVerificacao),
        PlataformaModule,
        VerificacaoModule.registrar(o.armazenamento ?? armazenamentoIndisponivel, o.logger),
        AutenticacaoModule.registrar(o.acesso, { relogio: o.relogio, logger: o.logger }),
        AcessoModule.registrar({ relogio: o.relogio }),
        CondominioModule.registrar({ relogio: o.relogio }),
      ],
      controllers: [
        AcessoController,
        EuController,
        EstruturaAdministradoraController,
        EstruturaAutogestaoController,
        PessoasAdministradoraController,
        PessoasAutogestaoController,
        OcupacaoAdministradoraController,
        OcupacaoAutogestaoController,
        FuncionariosAdministradoraController,
        FuncionariosAutogestaoController,
        MandatosAdministradoraController,
        SubstituicaoAdministradoraController,
        SubstituicaoSindicoController,
        SolicitacoesAdministradoraController,
        SolicitacoesSindicoController,
        ConsultasMoradorController,
        ConsultasProprietarioNaoResidenteController,
        CondominiosPlataformaController,
        AdministradorasPlataformaController,
        VerificacoesPlataformaController,
      ],
    };
  }
}

/**
 * Configuração HTTP comum ao processo e aos testes: id da requisição, log, erro padrão e CORS só das
 * origens configuradas, com credenciais (cookie `rt` da web) e nunca curinga.
 */
export function configurarApp(
  app: INestApplication,
  config: Config,
  logger: LoggerJson = new LoggerJson(),
): void {
  (app as NestExpressApplication).disable('x-powered-by');
  app.use(requestId);
  app.use(logDeRequisicao(logger));
  app.useGlobalFilters(new FiltroDeErros(logger));
  app.enableCors({
    origin: config.CORS_ALLOWED_ORIGINS,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    exposedHeaders: ['Retry-After', 'X-Request-Id'],
  });
}
