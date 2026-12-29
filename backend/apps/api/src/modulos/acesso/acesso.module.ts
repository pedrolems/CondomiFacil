import { Module, type DynamicModule } from '@nestjs/common';
import { RELOGIO, relogioDoSistema, type Relogio } from '../autenticacao/index.js';
import { AceitesGuard } from './aplicacao/aceites.guard.js';
import { AceitesServico } from './aplicacao/aceites.servico.js';
import { ContextoGuard } from './aplicacao/contexto.guard.js';
import { ContextoServico } from './aplicacao/contexto.servico.js';
import { PerfilServico } from './aplicacao/perfil.servico.js';

const SERVICOS = [AceitesServico, PerfilServico, ContextoServico, AceitesGuard, ContextoGuard];

// Usa o TenantContext do TenantModule global (app_user). Quem usa os guards importa também o
// AutenticacaoModule (AutenticadoGuard vem antes). As portas de papel vêm do PlataformaModule.
@Module({})
export class AcessoModule {
  static registrar(opcoes: { relogio?: Relogio } = {}): DynamicModule {
    return {
      module: AcessoModule,
      providers: [{ provide: RELOGIO, useValue: opcoes.relogio ?? relogioDoSistema }, ...SERVICOS],
      exports: SERVICOS,
    };
  }
}
