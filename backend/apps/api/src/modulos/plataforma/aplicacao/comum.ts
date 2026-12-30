// O que os serviços da plataforma dividem: erros do contrato a partir das restrições do banco,
// documento mascarado e o cursor por coluna.
import {
  Conflito,
  ErroDeAplicacao,
  RegraDeNegocioViolada,
} from '../../../compartilhado/erros/index.js';
import type { RawBuilder } from 'kysely';
import { sql, type Transacao } from '../../../compartilhado/tenant/index.js';
import { invalido, uuidDoCorpo } from '../../condominio/index.js';

export const condominioRepetido = () =>
  new Conflito('CONDOMINIO_JA_CADASTRADO', 'Já existe um condomínio com este documento.');
export const administradoraEncerrada = () =>
  new Conflito('ADMINISTRADORA_ESTADO_INVALIDO', 'Esta administradora já foi encerrada.');
export function exigirAdministradoraDaModalidade(
  modalidade: string,
  id: string | null | undefined,
): string | null {
  const administradora = id ? uuidDoCorpo('administradora_id', id) : null;
  if (modalidade === 'com_administradora' && !administradora) {
    throw new RegraDeNegocioViolada(
      'ADMINISTRADORA_OBRIGATORIA',
      'Escolha a administradora do condomínio.',
    );
  }
  if (modalidade !== 'com_administradora' && administradora) {
    throw new RegraDeNegocioViolada(
      'ADMINISTRADORA_NAO_PERMITIDA',
      'Só condomínio com administradora informa a administradora.',
    );
  }
  return administradora;
}

/** Inexistente é campo inválido; encerrada, conflito. O banco repete a segunda na escrita. */
export async function conferirAdministradora(tx: Transacao, id: string) {
  const a = await tx
    .selectFrom('administradora')
    .where('id', '=', id)
    .select('encerrada_em')
    .executeTakeFirst();
  if (!a) throw invalido('administradora_id');
  if (a.encerrada_em) throw administradoraEncerrada();
}

/** O plano único. */
export const PLANO = 'essencial';

/** Preço da faixa de unidades vigente na data; sem unidades vale a primeira faixa. */
export function precoVigente(tx: Transacao, unidades: number, em: Date | RawBuilder<Date>) {
  const n = Math.max(1, unidades);
  return tx
    .selectFrom('preco_plano as pp')
    .innerJoin('plano as p', 'p.id', 'pp.plano_id')
    .where('p.codigo', '=', PLANO)
    .where('pp.unidades_de', '<=', n)
    .where((eb) => eb.or([eb('pp.unidades_ate', 'is', null), eb('pp.unidades_ate', '>=', n)]))
    .where('pp.vigente_desde', '<=', em)
    .where((eb) => eb.or([eb('pp.vigente_ate', 'is', null), eb('pp.vigente_ate', '>', em)]))
    .select(['pp.id', 'p.nome as plano_nome'])
    .executeTakeFirstOrThrow();
}

/**
 * Próxima meia-noite do dia do ciclo no fuso do condomínio, estritamente depois de `agora` (só os
 * testes informam o instante).
 */
export async function inicioDoProximoCiclo(
  tx: Transacao,
  fuso: string,
  dia: number,
  agora?: string,
): Promise<Date> {
  const instante = agora ? sql`${agora}::timestamptz` : sql`clock_timestamp()`;
  const { rows } = await sql<{ inicio: Date }>`
    select inicio from (
      select (date_trunc('month', ${instante} at time zone ${fuso}::text)
              + make_interval(months => m, days => ${dia}::int - 1)) at time zone ${fuso}::text
             as inicio
      from generate_series(0, 1) as m) as ciclos
    where inicio > ${instante}
    order by inicio limit 1`.execute(tx);
  return rows[0]!.inicio;
}

export const autoconcessao = () =>
  new ErroDeAplicacao(
    403,
    'AUTOCONCESSAO_NAO_PERMITIDA',
    'Você não pode conceder acesso a si mesmo.',
  );

export const verificadorEnvolvido = () =>
  new ErroDeAplicacao(
    403,
    'VERIFICADOR_ENVOLVIDO',
    'Quem está envolvido no pedido não pode verificá-lo.',
  );
export const verificacaoEmEstadoInvalido = () =>
  new Conflito('VERIFICACAO_ESTADO_INVALIDO', 'Este pedido não permite esta ação no estado atual.');

const POR_CONSTRAINT: Record<string, () => Error> = {
  pedido_verificacao_em_andamento: () =>
    new Conflito(
      'VERIFICACAO_JA_ABERTA',
      'Já existe um pedido em andamento para este condomínio e este evento.',
    ),
  pedido_verificacao_estado: verificacaoEmEstadoInvalido,
  comprovante_verificacao_repetido: () =>
    new Conflito('COMPROVANTE_JA_ANEXADO', 'Este arquivo já foi anexado ao pedido.'),
  verificacao_sem_interessado: verificadorEnvolvido,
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
  transicao_gestao_solicitacoes_pendentes: () =>
    new RegraDeNegocioViolada(
      'TRANSICAO_COM_SOLICITACOES_PENDENTES',
      'Resolva as solicitações pendentes antes de passar para a autogestão.',
    ),
  transicao_gestao_sem_sindico: () =>
    new RegraDeNegocioViolada(
      'TRANSICAO_SEM_SINDICO',
      'Para passar à autogestão, o condomínio precisa de síndico com mandato vigente ou habilitação aprovada.',
    ),
};

export function traduzir(e: unknown): never {
  const nome = (e as { constraint_name?: string }).constraint_name;
  throw (nome && POR_CONSTRAINT[nome]?.()) || e;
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
  tabela: 'condominio' | 'administradora' | 'usuario_administradora',
  coluna: 'nome' | 'inicio',
  id: string,
): Promise<string> {
  const { rows } = await sql<{ valor: string }>`
    select ${sql.ref(coluna)}::text as valor from ${sql.table(`condomifacil.${tabela}`)}
    where id = ${id}`.execute(tx);
  if (!rows[0]) throw invalido('cursor');
  return rows[0].valor;
}
