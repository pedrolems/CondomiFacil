// Fachada pública do módulo plataforma: fonte do papel de administradora, guard das
// rotas da plataforma, condomínios, administradoras e equipes (RM-22).
export { ExigePlataforma, PlataformaGuard } from './aplicacao/plataforma.guard.js';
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
  GestaoServico,
  type EntradaDeAssinatura,
  type EntradaDeTransicao,
} from './aplicacao/gestao.servico.js';
export { PlataformaModule } from './plataforma.module.js';
