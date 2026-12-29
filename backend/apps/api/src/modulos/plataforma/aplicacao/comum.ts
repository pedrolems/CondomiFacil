// O que os serviços da plataforma dividem: erros do contrato a partir das restrições do banco,
// documento mascarado e o cursor por coluna.
import {
  Conflito,
  ErroDeAplicacao,
  RegraDeNegocioViolada,
} from '../../../compartilhado/erros/index.js';
import { sql, type Transacao } from '../../../compartilhado/tenant/index.js';
import { invalido } from '../../condominio/index.js';

export const condominioRepetido = () =>
  new Conflito('CONDOMINIO_JA_CADASTRADO', 'Já existe um condomínio com este documento.');
export const administradoraEncerrada = () =>
  new Conflito('ADMINISTRADORA_ESTADO_INVALIDO', 'Esta administradora já foi encerrada.');
export const foraDoPlano = () =>
  new RegraDeNegocioViolada(
    'CONDOMINIO_FORA_DO_PLANO_GESTAO_SUPORTE',
    'O suporte só acessa condomínios do plano Gestão + Suporte.',
  );
export const semAtribuicaoDeSuporte = () =>
  new RegraDeNegocioViolada(
    'USUARIO_SEM_ATRIBUICAO_DE_SUPORTE',
    'Esta pessoa não tem a atribuição de suporte da plataforma.',
  );
export const autoconcessao = () =>
  new ErroDeAplicacao(
    403,
    'AUTOCONCESSAO_NAO_PERMITIDA',
    'Você não pode conceder acesso a si mesmo.',
  );

const POR_CONSTRAINT: Record<string, () => Error> = {
  condominio_cnpj_unico: condominioRepetido,
  // Só a linha antiga, sem CNPJ, chega aqui: a alteração precisa completá-la.
  condominio_cnpj_obrigatorio: () => invalido('documento'),
  administradora_cnpj_unico: () =>
    new Conflito('ADMINISTRADORA_JA_EXISTE', 'Já existe uma administradora com este documento.'),
  administradora_ativa: administradoraEncerrada,
  administradora_sem_administracao_vigente: () =>
    new RegraDeNegocioViolada(
      'ADMINISTRADORA_COM_ADMINISTRACAO_VIGENTE',
      'Esta administradora ainda atende condomínios. Faça a transição deles antes de encerrar.',
    ),
  usuario_administradora_vigente: () =>
    new Conflito('PESSOA_JA_NA_EQUIPE', 'Esta pessoa já faz parte da equipe.'),
  autorizacao_suporte_vigente: () =>
    new Conflito(
      'AUTORIZACAO_SUPORTE_JA_EXISTE',
      'Esta pessoa já tem acesso de suporte vigente neste condomínio.',
    ),
  autorizacao_suporte_modalidade: foraDoPlano,
  autorizacao_suporte_atribuicao: semAtribuicaoDeSuporte,
  acesso_suporte_aberto: () =>
    new Conflito('ACESSO_SUPORTE_JA_ABERTO', 'Já existe um acesso aberto para este condomínio.'),
};

export function traduzir(e: unknown): never {
  const nome = (e as { constraint_name?: string }).constraint_name;
  throw (nome && POR_CONSTRAINT[nome]?.()) || e;
}

/**
 * Trava consultiva até o fim da transação: quem abre acesso de suporte e quem encerra a autorização
 * (ou, na transição, a gestão) do condomínio não correm um sem ver o outro. Tem de ser um comando à
 * parte, antes do que escreve: no READ COMMITTED, o comando seguinte enxerga o que já confirmou.
 * O id vai em minúsculas porque o da rota pode vir em maiúsculas e a chave é texto.
 */
export async function travarSuporte(tx: Transacao, condominioId: string) {
  await sql`select pg_advisory_xact_lock(hashtextextended(${`suporte:${condominioId.toLowerCase()}`}, 0))`.execute(
    tx,
  );
}

/** Só os quatro dígitos do estabelecimento saem; documento fora do formato não sai. */
export const mascarar = (documento: string | null): string | null =>
  documento && /^[0-9A-Z]{12}[0-9]{2}$/.test(documento)
    ? `**.***.***/${documento.slice(8, 12)}-**`
    : null;

/**
 * Valor, como texto, da coluna de ordenação na linha do cursor (o Date perderia os microssegundos).
 * Cursor que não existe é campo inválido.
 */
export async function valorDoCursor(
  tx: Transacao,
  tabela:
    | 'condominio'
    | 'administradora'
    | 'usuario_administradora'
    | 'autorizacao_suporte'
    | 'acesso_suporte',
  coluna: 'nome' | 'inicio' | 'iniciado_em',
  id: string,
): Promise<string> {
  const { rows } = await sql<{ valor: string }>`
    select ${sql.ref(coluna)}::text as valor from ${sql.table(`condomifacil.${tabela}`)}
    where id = ${id}`.execute(tx);
  if (!rows[0]) throw invalido('cursor');
  return rows[0].valor;
}
