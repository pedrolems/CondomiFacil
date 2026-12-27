// Porta de entrada de quem age numa unidade (pré-cadastro, ocupação e contratos): bloqueia a unidade
// e grava a saída do inquilino que passou da carência (D6, RN-CD-21). Também os encerramentos e
// aberturas de vínculo, moradia e habilitação que essas ações compartilham.
import type { RawBuilder } from 'kysely';
import { RecursoNaoEncontrado } from '../../../compartilhado/erros/index.js';
import { sql, type Transacao } from '../../../compartilhado/tenant/index.js';
import {
  dataLocal,
  dentroDaCarencia,
  diasDeCarencia,
  somarDias,
  ultimoDiaDeAcesso,
} from '../../acesso/index.js';
import type { AuditoriaServico } from '../../auditoria/index.js';
import type { Relogio } from '../../autenticacao/index.js';
import type { Ator } from './estrutura.servico.js';

export interface Momento {
  agora: Date;
  /** Fuso do condomínio. */
  fuso: string;
}

/** Vínculos ainda abertos da unidade presos a contrato (inquilino e dependentes dele). */
export async function vinculosDeLocacao(
  tx: Transacao,
  condominioId: string,
  unidadeId: string | undefined,
  { agora, fuso }: Momento,
) {
  let q = tx
    .selectFrom('vinculo_unidade as vu')
    .innerJoin('contrato_locacao as cl', 'cl.id', 'vu.contrato_locacao_id')
    .where('vu.condominio_id', '=', condominioId)
    .where('vu.fim', 'is', null)
    .select([
      'vu.id',
      'vu.vinculo_condominio_id',
      'vu.unidade_id',
      'vu.tipo',
      'cl.id as contrato_id',
      'cl.encerrado_em',
      sql<string | null>`(select v.fim_contratual::text from condomifacil.versao_locacao v
        where v.contrato_locacao_id = cl.id order by v.numero desc limit 1)`.as('fim_contratual'),
    ]);
  if (unidadeId) q = q.where('vu.unidade_id', '=', unidadeId);
  const linhas = await q.execute();
  if (!linhas.length) return [];
  const dias = await diasDeCarencia(tx, agora);
  return linhas.map((l) => {
    const fim = { encerradoEm: l.encerrado_em, fimContratual: l.fim_contratual };
    return {
      ...l,
      /** O contrato já acabou (encerrado ou vencido). */
      terminado:
        l.encerrado_em !== null ||
        (l.fim_contratual !== null && somarDias(l.fim_contratual, -1) < dataLocal(agora, fuso)),
      alemDaCarencia: !dentroDaCarencia(agora, fuso, fim, dias),
      ultimoDia: ultimoDiaDeAcesso(fuso, fim, dias),
    };
  });
}

type Vencidos = Awaited<ReturnType<typeof vinculosDeLocacao>>;

/** O que a D6 gravaria: quem passou da carência e as unidades que ficariam desocupadas. */
export async function saidasPendentes(
  tx: Transacao,
  condominioId: string,
  momento: Momento,
  unidadeId?: string,
): Promise<{ vencidos: Vencidos; desocupadas: string[] }> {
  const vencidos = (await vinculosDeLocacao(tx, condominioId, unidadeId, momento)).filter(
    (v) => v.alemDaCarencia,
  );
  if (!vencidos.length) return { vencidos, desocupadas: [] };
  const desocupadas = await tx
    .selectFrom('unidade as u')
    .where('u.condominio_id', '=', condominioId)
    .where(
      'u.id',
      'in',
      vencidos.map((v) => v.unidade_id),
    )
    .where('u.situacao_ocupacao', '=', 'alugada')
    // Outro contrato em aberto (novo inquilino) mantém a unidade alugada.
    .where((eb) =>
      eb.not(
        eb.exists(
          eb
            .selectFrom('contrato_locacao as o')
            .whereRef('o.unidade_id', '=', 'u.id')
            .where('o.encerrado_em', 'is', null)
            .where(
              'o.id',
              'not in',
              vencidos.map((v) => v.contrato_id),
            )
            .select('o.id'),
        ),
      ),
    )
    .select('u.id')
    .execute();
  return { vencidos, desocupadas: desocupadas.map((u) => u.id) };
}

/**
 * Condição sobre `vinculo_condominio as vc`: não sobra vínculo de unidade (fora os que saem) nem
 * função. Com ela a D6 encerra o vínculo com o condomínio, e a lista já o esconde antes disso.
 */
export const semOutroLaco = (saem: string[]) =>
  sql<boolean>`not exists (select 1 from condomifacil.vinculo_unidade o
      where o.vinculo_condominio_id = vc.id and o.fim is null
        ${saem.length ? sql`and o.id not in (${sql.join(saem)})` : sql``})
    and not exists (select 1 from condomifacil.funcionario f
      where f.vinculo_condominio_id = vc.id and f.desligado_em is null)
    and not exists (select 1 from condomifacil.mandato m
      where m.vinculo_condominio_id = vc.id
        -- Cancelado (fim = inicio) não é função, mesmo com o fim ainda no futuro (D31).
        and (m.fim is null or (m.fim > now() and m.fim > m.inicio)))`;

export async function momentoDoCondominio(
  tx: Transacao,
  condominioId: string,
  relogio: Relogio,
): Promise<Momento> {
  const { fuso_horario } = await tx
    .selectFrom('condominio')
    .where('id', '=', condominioId)
    .select('fuso_horario')
    .executeTakeFirstOrThrow();
  return { agora: relogio.agora(), fuso: fuso_horario };
}

/**
 * Bloqueia a unidade (antes das demais tabelas) e, se o inquilino passou da carência, grava a saída
 * com a data do fim da carência. undefined: unidade inexistente neste condomínio. Se a ação que
 * chamou for recusada, a saída é desfeita junto e fica para a próxima.
 */
export async function abrirUnidade(
  tx: Transacao,
  auditoria: AuditoriaServico,
  ator: Ator,
  unidadeId: string,
  momento: Momento,
): Promise<{ situacao_ocupacao: string } | undefined> {
  const unidade = await tx
    .selectFrom('unidade')
    .where('condominio_id', '=', ator.condominioId)
    .where('id', '=', unidadeId)
    .select(['situacao_ocupacao', 'versao'])
    .forUpdate()
    .executeTakeFirst();
  if (!unidade) return undefined;
  const { vencidos, desocupadas } = await saidasPendentes(
    tx,
    ator.condominioId,
    momento,
    unidadeId,
  );
  if (!vencidos.length) return unidade;
  // Antes de gravar: a consulta olha os contratos como estavam.
  const desocupar = desocupadas.length > 0;
  await gravarSaida(tx, ator, momento, vencidos);
  if (desocupar) {
    await tx
      .updateTable('unidade')
      .set({
        situacao_ocupacao: 'desocupada',
        regularizacao_pendente: false,
        versao: unidade.versao + 1,
      })
      .where('condominio_id', '=', ator.condominioId)
      .where('id', '=', unidadeId)
      .execute();
  }
  await auditoria.registrar(tx, {
    condominioId: ator.condominioId,
    ator: { usuarioId: ator.usuarioId },
    papelEfetivo: ator.papel,
    acao: 'locacao.saida_por_carencia',
    entidadeTipo: 'unidade',
    entidadeReferencia: unidadeId,
    depois: {
      vinculos_unidade: vencidos.map((v) => v.id),
      contratos: [...new Set(vencidos.map((v) => v.contrato_id))],
    },
    correlacaoOperacao: ator.correlacao,
  });
  return { situacao_ocupacao: desocupar ? 'desocupada' : unidade.situacao_ocupacao };
}

async function gravarSaida(tx: Transacao, ator: Ator, { fuso }: Momento, vencidos: Vencidos) {
  const c = ator.condominioId;
  // Todos os vínculos de um contrato têm o mesmo fim: o dia seguinte ao último da carência.
  for (const contratoId of new Set(vencidos.map((v) => v.contrato_id))) {
    const doContrato = vencidos.filter((v) => v.contrato_id === contratoId);
    const { ultimoDia, fim_contratual } = doContrato[0]!;
    // Nunca antes do início da linha nem depois de agora (o banco recusa fim futuro).
    const em = (dia: string) => sql<Date>`least(${meiaNoite(dia, fuso)}, now())`;
    const saida = em(somarDias(ultimoDia!, 1));
    await encerrarVinculos(
      tx,
      c,
      doContrato.map((v) => v.id),
      saida,
    );
    // Vencido e não encerrado: encerra na data do vencimento (fim_contratual é exclusivo).
    if (fim_contratual) await encerrarContrato(tx, c, contratoId, em(fim_contratual));
    await encerrarSemLaco(
      tx,
      c,
      doContrato,
      saida,
      vencidos.map((v) => v.id),
    );
  }
}

/** Início do dia no fuso do condomínio. */
export const meiaNoite = (dia: string | null, fuso: string) =>
  sql<Date>`((${dia}::date)::timestamp at time zone ${fuso})`;

/** O instante pedido, nunca depois do relógio do banco (que recusa fim e habilitação futuros). */
export const ateAgora = (instante: Date) =>
  sql<Date>`least(${instante}::timestamptz, clock_timestamp())`;

/** Grava o fim, nunca antes do início da linha. */
export async function encerrarContrato(
  tx: Transacao,
  condominioId: string,
  contratoId: string,
  em: RawBuilder<Date>,
) {
  await tx
    .updateTable('contrato_locacao')
    .set({ encerrado_em: sql<Date>`greatest(inicio, ${em})` })
    .where('condominio_id', '=', condominioId)
    .where('id', '=', contratoId)
    .where('encerrado_em', 'is', null)
    .execute();
}

/** Encerra os vínculos com a unidade e o que pende deles (episódios e habilitação). */
export async function encerrarVinculos(
  tx: Transacao,
  condominioId: string,
  ids: string[],
  em: RawBuilder<Date>,
) {
  if (!ids.length) return;
  const fim = sql<Date>`greatest(inicio, ${em})`;
  for (const tabela of ['episodio_moradia', 'habilitacao_unidade'] as const) {
    await tx
      .updateTable(tabela)
      .set({ fim })
      .where('condominio_id', '=', condominioId)
      .where('vinculo_unidade_id', 'in', ids)
      .where('fim', 'is', null)
      .execute();
  }
  await tx
    .updateTable('vinculo_unidade')
    .set({ fim })
    .where('condominio_id', '=', condominioId)
    .where('id', 'in', ids)
    .where('fim', 'is', null)
    .execute();
}

/** O vínculo com o condomínio de quem saiu acaba se não sobrar outro vínculo nem função. */
export async function encerrarSemLaco(
  tx: Transacao,
  condominioId: string,
  sairam: { id: string; vinculo_condominio_id: string }[],
  em: RawBuilder<Date>,
  saem = sairam.map((v) => v.id),
) {
  if (!sairam.length) return;
  await tx
    .updateTable('vinculo_condominio as vc')
    .set({ fim: sql<Date>`greatest(inicio, ${em})` })
    .where('vc.condominio_id', '=', condominioId)
    .where(
      'vc.id',
      'in',
      sairam.map((v) => v.vinculo_condominio_id),
    )
    .where('vc.fim', 'is', null)
    .where(semOutroLaco(saem))
    .execute();
}

/** Encerra quem mora na unidade (habilitação e episódios), mantendo os vínculos. */
export async function encerrarMoradia(
  tx: Transacao,
  condominioId: string,
  unidadeId: string,
  em: RawBuilder<Date>,
) {
  const fim = sql<Date>`greatest(inicio, ${em})`;
  await tx
    .updateTable('habilitacao_unidade')
    .set({ fim })
    .where('condominio_id', '=', condominioId)
    .where('unidade_id', '=', unidadeId)
    .where('fim', 'is', null)
    .execute();
  await tx
    .updateTable('episodio_moradia')
    .set({ fim })
    .where('condominio_id', '=', condominioId)
    .where('fim', 'is', null)
    .where('vinculo_unidade_id', 'in', (eb) =>
      eb
        .selectFrom('vinculo_unidade')
        .where('condominio_id', '=', condominioId)
        .where('unidade_id', '=', unidadeId)
        .select('id'),
    )
    .execute();
}

/**
 * Abre o período de moradia de quem ainda não tem um: em `desde`, sem começar antes do vínculo nem
 * da habilitação vigente, e sem sobrepor outro período da mesma pessoa nesta unidade.
 */
export async function abrirEpisodios(
  tx: Transacao,
  condominioId: string,
  vinculosDeUnidade: string[],
  desde: Date,
) {
  for (const id of vinculosDeUnidade) {
    await sql`
      insert into condomifacil.episodio_moradia (condominio_id, vinculo_unidade_id, inicio)
      select vu.condominio_id, vu.id, greatest(${ateAgora(desde)}, vu.inicio,
          (select h.inicio from condomifacil.habilitacao_unidade h
            where h.unidade_id = vu.unidade_id and h.fim is null),
          (select max(e.fim) from condomifacil.episodio_moradia e
             join condomifacil.vinculo_unidade o on o.id = e.vinculo_unidade_id
             join condomifacil.vinculo_condominio oc on oc.id = o.vinculo_condominio_id
           where o.unidade_id = vu.unidade_id and oc.usuario_id = vc.usuario_id))
      from condomifacil.vinculo_unidade vu
      join condomifacil.vinculo_condominio vc on vc.id = vu.vinculo_condominio_id
      where vu.condominio_id = ${condominioId} and vu.id = ${id}
        and not exists (select 1 from condomifacil.episodio_moradia a
          where a.vinculo_unidade_id = vu.id and a.fim is null)`.execute(tx);
  }
}

/** Habilita o vínculo, sem sobrepor a habilitação anterior da unidade. */
export async function habilitar(
  tx: Transacao,
  ator: Ator,
  unidadeId: string,
  vinculoUnidadeId: string,
  desde: Date,
) {
  await sql`
    insert into condomifacil.habilitacao_unidade
      (condominio_id, unidade_id, vinculo_unidade_id, inicio, registrado_por_id)
    select vu.condominio_id, vu.unidade_id, vu.id, greatest(${ateAgora(desde)}, vu.inicio,
        (select max(h.fim) from condomifacil.habilitacao_unidade h
          where h.unidade_id = vu.unidade_id)), ${ator.usuarioId}
    from condomifacil.vinculo_unidade vu
    where vu.condominio_id = ${ator.condominioId} and vu.id = ${vinculoUnidadeId}
      and vu.unidade_id = ${unidadeId}`.execute(tx);
}

/** Contrato não encerrado da unidade; `vigente` é o que ainda não venceu. */
export async function contratoAberto(
  tx: Transacao,
  condominioId: string,
  unidadeId: string,
  { agora, fuso }: Momento,
) {
  const c = await tx
    .selectFrom('contrato_locacao as cl')
    .where('cl.condominio_id', '=', condominioId)
    .where('cl.unidade_id', '=', unidadeId)
    .where('cl.encerrado_em', 'is', null)
    .select([
      'cl.id',
      sql<string | null>`(select v.fim_contratual::text from condomifacil.versao_locacao v
        where v.contrato_locacao_id = cl.id order by v.numero desc limit 1)`.as('fim_contratual'),
    ])
    .executeTakeFirst();
  if (!c) return undefined;
  // fim_contratual é exclusivo.
  return { ...c, vigente: c.fim_contratual === null || dataLocal(agora, fuso) < c.fim_contratual };
}

/**
 * Tira da unidade o inquilino vencido ou na carência (D5, D10): o contrato aberto é encerrado na
 * data do vencimento e a saída é gravada em `desde`, nunca antes do fim do contrato. Quem chama
 * recusa antes o contrato vigente e depois encerra o vínculo com o condomínio (encerrarSemLaco).
 */
export async function terminarLocacao(
  tx: Transacao,
  condominioId: string,
  unidadeId: string,
  { agora, fuso }: Momento,
  aberto: { id: string; fim_contratual: string | null } | undefined,
  desde = agora,
) {
  if (aberto) {
    await encerrarContrato(
      tx,
      condominioId,
      aberto.id,
      sql<Date>`least(${meiaNoite(aberto.fim_contratual, fuso)}, ${ateAgora(agora)})`,
    );
  }
  const sairam = await tx
    .selectFrom('vinculo_unidade as vu')
    .innerJoin('contrato_locacao as cl', 'cl.id', 'vu.contrato_locacao_id')
    .where('vu.condominio_id', '=', condominioId)
    .where('vu.unidade_id', '=', unidadeId)
    .where('vu.fim', 'is', null)
    .select(['vu.id', 'vu.vinculo_condominio_id', 'cl.id as contrato_id', 'cl.encerrado_em'])
    .execute();
  const saida = new Date(Math.max(desde.getTime(), ...sairam.map((v) => +(v.encerrado_em ?? 0))));
  await encerrarVinculos(
    tx,
    condominioId,
    sairam.map((v) => v.id),
    ateAgora(saida),
  );
  return { sairam, saida: ateAgora(saida) };
}

/**
 * Toda escrita que cria ou encerra vínculo passa por aqui, antes do bloqueio da unidade (ordem:
 * guarda de idempotência, condomínio, unidade): sem isso, ações em unidades diferentes decidem o
 * vínculo com o condomínio sem ver uma à outra.
 * shortcut: serializa as ações de ocupação e pré-cadastro do condomínio inteiro; são administrativas
 * e raras. Se virar gargalo, travar por pessoa, em ordem.
 */
export async function travarVinculos(tx: Transacao, condominioId: string) {
  await sql`select pg_advisory_xact_lock(hashtextextended(${`vinculos:${condominioId}`}, 0))`.execute(
    tx,
  );
}

/** Bloqueia a unidade até o fim da transação; de outro condomínio é inexistente. */
export async function travarUnidade(tx: Transacao, condominioId: string, unidadeId: string) {
  await travarVinculos(tx, condominioId);
  const u = await tx
    .selectFrom('unidade')
    .where('condominio_id', '=', condominioId)
    .where('id', '=', unidadeId)
    .select('id')
    .forUpdate()
    .executeTakeFirst();
  if (!u) throw new RecursoNaoEncontrado();
}

export async function gravarUnidade(
  tx: Transacao,
  condominioId: string,
  unidadeId: string,
  mudancas: { situacao_ocupacao?: string; regularizacao_pendente?: boolean },
) {
  await tx
    .updateTable('unidade')
    .set((eb) => ({ ...mudancas, versao: eb('versao', '+', 1) }))
    .where('condominio_id', '=', condominioId)
    .where('id', '=', unidadeId)
    .execute();
}
