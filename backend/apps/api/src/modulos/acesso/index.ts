// Fachada pública do módulo acesso: aceites e perfil próprio (RM-20), contexto e papel (RM-21). Código, sessão e senha são do
// módulo autenticacao.
export {
  AceitesServico,
  type AceiteRegistrado,
  type DocumentoPendente,
} from './aplicacao/aceites.servico.js';
export { PerfilServico, type Perfil, type Tema } from './aplicacao/perfil.servico.js';
export { AceitesGuard } from './aplicacao/aceites.guard.js';
export {
  ContextoGuard,
  Exige,
  type ContextoDaRequisicao,
  type RequisicaoComContexto,
} from './aplicacao/contexto.guard.js';
export {
  ContextoServico,
  diasDeCarencia,
  unidadesDosVinculos,
} from './aplicacao/contexto.servico.js';
export {
  dataLocal,
  dentroDaCarencia,
  fimDaLocacao,
  somarDias,
  ultimoDiaDeAcesso,
} from './dominio/carencia.js';
export type { ContextoDoCondominio, Modalidade, Papel, RegraDeAcesso } from './dominio/contexto.js';
export {
  FONTE_PAPEL_ADMINISTRADORA,
  type FontePapelAdministradora,
} from './portas/fonte-papel-administradora.js';
export {
  FONTE_PAPEL_SUPORTE,
  type FontePapelSuporte,
  type SituacaoDoSuporte,
} from './portas/fonte-papel-suporte.js';
export { AcessoModule } from './acesso.module.js';
