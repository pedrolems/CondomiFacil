// Fachada pública do módulo plataforma: fontes dos papéis de administradora e suporte, guard das
// rotas da plataforma, condomínios, administradoras, equipes e acesso de suporte (RM-22).
export {
  ExigePlataforma,
  PlataformaGuard,
  type PapelDePlataforma,
} from './aplicacao/plataforma.guard.js';
export {
  CondominiosDaPlataformaServico,
  type AtualizacaoDeCondominio,
  type EntradaDeCondominio,
  type FiltrosDeCondominio,
} from './aplicacao/condominios.servico.js';
export {
  AdministradorasServico,
  type EntradaDeAdministradora,
  type EntradaDeMembro,
} from './aplicacao/administradoras.servico.js';
export {
  SuporteServico,
  type EntradaDeAutorizacao,
  type FiltrosDeAcesso,
  type FiltrosDeAutorizacao,
} from './aplicacao/suporte.servico.js';
export {
  GestaoServico,
  type EntradaDeAssinatura,
  type EntradaDeTransicao,
} from './aplicacao/gestao.servico.js';
export { PlataformaModule } from './plataforma.module.js';
