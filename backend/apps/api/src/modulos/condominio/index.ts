// Fachada pública do módulo condominio: blocos, portarias, unidades e pessoas, ocupação, contratos, funcionários, mandatos, substituição e consultas do titular (RM-21) e solicitações (RM-22).
export {
  EstruturaServico,
  type Ator,
  type EntradaDeBloco,
  type EntradaDePortaria,
  type EntradaDeUnidade,
  type FiltrosDeUnidade,
} from './aplicacao/estrutura.servico.js';
export {
  PessoasServico,
  type EntradaDePreCadastro,
  type FiltrosDeVinculo,
} from './aplicacao/pessoas.servico.js';
export {
  OcupacaoServico,
  type EntradaDeDesocupacao,
  type EntradaDeHabilitado,
  type EntradaDeMudanca,
  type EntradaDeRetorno,
} from './aplicacao/ocupacao.servico.js';
export {
  ContratosServico,
  type EntradaDeContrato,
  type EntradaDeEncerramento,
  type EntradaDeRenovacao,
  type FiltrosDeContrato,
} from './aplicacao/contratos.servico.js';
export {
  FuncionariosServico,
  type EntradaDeDesligamento,
  type FiltrosDeFuncionario,
} from './aplicacao/funcionarios.servico.js';
export {
  MandatosServico,
  type EntradaDeEncerramentoDeMandato,
  type EntradaDeMandato,
  type FiltrosDeMandato,
} from './aplicacao/mandatos.servico.js';
export {
  SubstituicaoServico,
  type EntradaDeSubstituicao,
} from './aplicacao/substituicao.servico.js';
export {
  SolicitacoesServico,
  SOLICITACOES_DO_SINDICO,
  type EntradaDeRecusa,
  type EntradaDeSolicitacao,
  type FiltrosDeSolicitacao,
  type Solicitacao,
} from './aplicacao/solicitacoes.servico.js';
// Ajudas de validação e de conta que a plataforma reaproveita.
export { invalido, texto, uuidDoCorpo } from './aplicacao/estrutura.servico.js';
export { instante } from './aplicacao/datas.js';
export { acharOuCriarConta, pessoaDoCorpo } from './aplicacao/conta.js';
export { ConsultasDoTitularServico } from './aplicacao/consultas-do-titular.servico.js';
export { EnviarConviteDeAcesso } from './eventos/consumidos/enviar-convite.manipulador.js';
export { CondominioModule } from './condominio.module.js';
