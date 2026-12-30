import { Module, type DynamicModule } from '@nestjs/common';
import { Idempotencia } from '../../compartilhado/idempotencia/index.js';
import { AcessoModule } from '../acesso/index.js';
import { AuditoriaModule } from '../auditoria/index.js';
import { RELOGIO, relogioDoSistema, type Relogio } from '../autenticacao/index.js';
import { ConsultasDoTitularServico } from './aplicacao/consultas-do-titular.servico.js';
import { ContratosServico } from './aplicacao/contratos.servico.js';
import { EstruturaServico } from './aplicacao/estrutura.servico.js';
import { FuncionariosServico } from './aplicacao/funcionarios.servico.js';
import { MandatosServico } from './aplicacao/mandatos.servico.js';
import { PapelDoAtor } from './aplicacao/papel-do-ator.js';
import { OcupacaoServico } from './aplicacao/ocupacao.servico.js';
import { PessoasServico } from './aplicacao/pessoas.servico.js';
import { SolicitacoesServico } from './aplicacao/solicitacoes.servico.js';
import { SubstituicaoServico } from './aplicacao/substituicao.servico.js';

// Usa o TenantContext do TenantModule global (app_user).
@Module({})
export class CondominioModule {
  static registrar(opcoes: { relogio?: Relogio } = {}): DynamicModule {
    return {
      module: CondominioModule,
      imports: [AuditoriaModule, AcessoModule.registrar(opcoes)],
      providers: [
        { provide: RELOGIO, useValue: opcoes.relogio ?? relogioDoSistema },
        Idempotencia,
        PapelDoAtor,
        EstruturaServico,
        PessoasServico,
        OcupacaoServico,
        ContratosServico,
        FuncionariosServico,
        MandatosServico,
        SubstituicaoServico,
        SolicitacoesServico,
        ConsultasDoTitularServico,
      ],
      exports: [
        EstruturaServico,
        PessoasServico,
        OcupacaoServico,
        ContratosServico,
        FuncionariosServico,
        MandatosServico,
        SubstituicaoServico,
        SolicitacoesServico,
        ConsultasDoTitularServico,
      ],
    };
  }
}
