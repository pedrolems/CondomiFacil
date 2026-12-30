import {
  Global,
  Inject,
  Injectable,
  Module,
  type DynamicModule,
  type OnApplicationShutdown,
} from '@nestjs/common';
import { criarBanco, type Banco, type OpcoesDoBanco } from './banco.js';
import { abrirTransacao, type TransacaoVerificacao } from './transacao.js';
import type { DbVerificacao } from './tipos.js';

export const BANCO_VERIFICACAO = Symbol('BANCO_VERIFICACAO');

/**
 * Conexão própria da verificação (RM-22): papel app_verificacao, fora do TenantContext e sem
 * condomínio de contexto. As políticas exigem um Admin vigente como titular. Só o módulo plataforma
 * a usa.
 */
@Injectable()
export class ExecutorDeVerificacao {
  constructor(@Inject(BANCO_VERIFICACAO) private readonly banco: Banco<DbVerificacao>) {}

  executar<T>(usuarioId: string, fn: (tx: TransacaoVerificacao) => Promise<T>): Promise<T> {
    return abrirTransacao(this.banco, { usuarioId }, fn);
  }
}

@Global()
@Module({})
export class VerificacaoBancoModule implements OnApplicationShutdown {
  constructor(@Inject(BANCO_VERIFICACAO) private readonly banco: Banco<DbVerificacao>) {}

  static registrar(opcoes: OpcoesDoBanco): DynamicModule {
    return {
      module: VerificacaoBancoModule,
      providers: [
        { provide: BANCO_VERIFICACAO, useFactory: () => criarBanco<DbVerificacao>(opcoes) },
        ExecutorDeVerificacao,
      ],
      exports: [ExecutorDeVerificacao],
    };
  }

  onApplicationShutdown(): Promise<void> {
    return this.banco.encerrar();
  }
}
