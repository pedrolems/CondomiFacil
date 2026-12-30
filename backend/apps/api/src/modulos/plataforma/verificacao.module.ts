import { Module, type DynamicModule } from '@nestjs/common';
import { LoggerJson } from '../../compartilhado/logger/index.js';
import { ARMAZENAMENTO, type ArmazenamentoDeObjetos } from '../arquivos/index.js';
import { AuditoriaModule } from '../auditoria/index.js';
import { VerificacoesServico } from './aplicacao/verificacoes.servico.js';

// Separado do PlataformaModule: só a API tem a conexão do app_verificacao e o armazenamento.
@Module({})
export class VerificacaoModule {
  static registrar(
    armazenamento: ArmazenamentoDeObjetos,
    logger: LoggerJson = new LoggerJson(),
  ): DynamicModule {
    return {
      module: VerificacaoModule,
      imports: [AuditoriaModule],
      providers: [
        VerificacoesServico,
        { provide: ARMAZENAMENTO, useValue: armazenamento },
        { provide: LoggerJson, useValue: logger },
      ],
      exports: [VerificacoesServico],
    };
  }
}
