// Mandatos: listar, registrar e encerrar (RN-CD-10, RN-CD-13, RN-VO-04, RN-VO-06, RN-VO-15). Só a
// administradora (e o suporte); a sobreposição é decidida pelas restrições do banco.
import { randomUUID } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import type { ComponentesAdministradora } from '@condomifacil/shared-types/administradora';
import {
  Conflito,
  RecursoNaoEncontrado,
  RegraDeNegocioViolada,
  SemPermissao,
} from '../../../compartilhado/erros/index.js';
import { Idempotencia, type Requisicao } from '../../../compartilhado/idempotencia/index.js';
import { sql, TenantContext, type Transacao } from '../../../compartilhado/tenant/index.js';
import { AuditoriaServico } from '../../auditoria/index.js';
import { RELOGIO, type Relogio } from '../../autenticacao/index.js';
import { instante, recusarFuturo } from './datas.js';
import { PapelDoAtor } from './papel-do-ator.js';
import { invalido, type Ator, type Pagina } from './estrutura.servico.js';
import {
  ateAgora,
  encerrarSemLaco,
  momentoDoCondominio,
  travarVinculos,
} from './unidade-em-uso.js';

type Esq = ComponentesAdministradora['schemas'];
export type Mandato = Esq['MandatoAdministradora'];
export type EntradaDeMandato = Esq['MandatoEntradaAdministradora'];
export type EntradaDeEncerramentoDeMandato = Esq['EncerrarMandatoEntradaAdministradora'];
export type EncerramentoDeMandato = Esq['EncerramentoMandatoAdministradora'];

export interface FiltrosDeMandato extends Pagina {
  funcao?: Mandato['funcao'];
  vigentes: boolean;
}

export const SINDICOS = ['sindico_morador', 'sindico_profissional'];

const vigenteJaExiste = () =>
  new Conflito('MANDATO_VIGENTE_JA_EXISTE', 'Já existe um mandato vigente para esta função.');
const jaEncerrado = () => new Conflito('MANDATO_ESTADO_INVALIDO', 'Este mandato já foi encerrado.');

const POR_CONSTRAINT: Record<string, () => Error> = {
  mandato_um_sindico: vigenteJaExiste,
  mandato_um_subsindico: vigenteJaExiste,
  mandato_conselheiro_sem_sobreposicao: vigenteJaExiste,
  mandato_unidades_diferentes: () =>
    new RegraDeNegocioViolada(
      'MANDATO_SINDICO_SUBSINDICO_MESMA_UNIDADE',
      'Síndico e subsíndico precisam ser de unidades diferentes.',
    ),
  // Também quem opera como administradora e é o subsíndico beneficiário (RN-CD-28).
  substituicao_beneficiario_nao_aciona: () => new SemPermissao(),
  substituicao_sem_sobreposicao: () =>
    new Conflito(
      'SUBSTITUICAO_ESTADO_INVALIDO',
      'Já existe uma substituição agendada ou vigente neste período.',
    ),
};

export function traduzir(e: unknown): never {
  const nome = (e as { constraint_name?: string }).constraint_name;
  throw (nome && POR_CONSTRAINT[nome]?.()) || e;
}

/** O mandato com uma das funções que vale em `agora`. */
export function mandatoVigente(
  tx: Transacao,
  condominioId: string,
  funcoes: readonly string[],
  agora: Date,
) {
  return tx
    .selectFrom('mandato')
    .where('condominio_id', '=', condominioId)
    .where('funcao', 'in', funcoes)
    .where('inicio', '<=', agora)
    .where((eb) => eb.or([eb('fim', 'is', null), eb('fim', '>', agora)]))
    .select(['id', 'fim'])
    .executeTakeFirst();
}

@Injectable()
export class MandatosServico {
  constructor(
    @Inject(TenantContext) private readonly tenant: TenantContext,
    @Inject(Idempotencia) private readonly idempotencia: Idempotencia,
    @Inject(AuditoriaServico) private readonly auditoria: AuditoriaServico,
    @Inject(RELOGIO) private readonly relogio: Relogio,
    @Inject(PapelDoAtor) private readonly papelDoAtor: PapelDoAtor,
  ) {}

  /** Vigentes, passados e futuros, do início mais recente para o mais antigo. */
  listar(ator: Ator, f: FiltrosDeMandato): Promise<Mandato[]> {
    return this.tenant.executar(ator, async (tx) => {
      let q = this.mandatos(tx, ator)
        .orderBy('m.inicio', 'desc')
        .orderBy('m.id', 'desc')
        .limit(f.limite + 1);
      if (f.funcao) q = q.where('m.funcao', '=', f.funcao);
      if (f.vigentes) {
        const agora = this.relogio.agora();
        q = q
          .where('m.inicio', '<=', agora)
          .where((eb) => eb.or([eb('m.fim', 'is', null), eb('m.fim', '>', agora)]));
      }
      if (f.depoisDe) {
        // Como texto: o Date perderia os microssegundos do início.
        const ultimo = await tx
          .selectFrom('mandato')
          .where('condominio_id', '=', ator.condominioId)
          .where('id', '=', f.depoisDe)
          .select(sql<string>`inicio::text`.as('inicio'))
          .executeTakeFirst();
        if (!ultimo) throw invalido('cursor');
        q = q.where(
          sql<boolean>`(m.inicio, m.id) < (${ultimo.inicio}::timestamptz, ${f.depoisDe}::uuid)`,
        );
      }
      return (await q.execute()) as unknown as Mandato[];
    });
  }

  async registrar(ator: Ator, requisicao: Requisicao, e: EntradaDeMandato): Promise<Mandato> {
    const c = ator.condominioId;
    const inicio = instante('inicio', e.inicio);
    const fim = e.fim ? instante('fim', e.fim) : null;
    if (fim && fim <= inicio) throw invalido('fim');
    const unidade = e.unidade_referencia_id ?? null;
    if (e.funcao === 'sindico_profissional' && unidade) {
      throw new RegraDeNegocioViolada(
        'MANDATO_PROFISSIONAL_SEM_UNIDADE',
        'Síndico profissional não tem unidade de referência.',
      );
    }
    if ((e.funcao === 'sindico_morador' || e.funcao === 'subsindico') && !unidade) {
      throw invalido('unidade_referencia_id');
    }
    const { corpo } = await this.idempotencia.executar(ator, requisicao, async (tx) => {
      await travarVinculos(tx, c);
      await this.papelDoAtor.exigirAinda(tx, ator);
      const vinculo = await tx
        .selectFrom('vinculo_condominio')
        .where('condominio_id', '=', c)
        .where('id', '=', e.vinculo_condominio_id)
        .where('fim', 'is', null)
        .select('id')
        .executeTakeFirst();
      if (!vinculo) throw invalido('vinculo_condominio_id');
      if (unidade) {
        const daPessoa = await tx
          .selectFrom('vinculo_unidade')
          .where('condominio_id', '=', c)
          .where('vinculo_condominio_id', '=', vinculo.id)
          .where('unidade_id', '=', unidade)
          .where('fim', 'is', null)
          .select('id')
          .executeTakeFirst();
        if (!daPessoa) throw invalido('unidade_referencia_id');
      }
      const id = randomUUID();
      const dados = {
        vinculo_condominio_id: vinculo.id,
        funcao: e.funcao,
        unidade_referencia_id: unidade,
        inicio,
        fim,
      };
      await tx
        .insertInto('mandato')
        .values({ id, condominio_id: c, ...dados, registrado_por_id: ator.usuarioId })
        .execute()
        .catch(traduzir);
      await this.auditoria.registrar(tx, {
        condominioId: c,
        ator: { usuarioId: ator.usuarioId },
        papelEfetivo: ator.papel,
        acao: 'mandato.registrar',
        entidadeTipo: 'mandato',
        entidadeReferencia: id,
        depois: { ...dados, inicio: inicio.toISOString(), fim: fim?.toISOString() ?? null },
        correlacaoOperacao: ator.correlacao,
      });
      return { status: 201, corpo: { id } };
    });
    return this.tenant.executar(ator, (tx) => this.um(tx, ator, (corpo as { id: string }).id));
  }

  /** Encerrar o que ainda não começou cancela: fim = inicio, e ele nunca passa a valer (D31). */
  async encerrar(
    ator: Ator,
    requisicao: Requisicao,
    mandatoId: string,
    e: EntradaDeEncerramentoDeMandato,
  ): Promise<EncerramentoDeMandato> {
    const c = ator.condominioId;
    const fim = instante('fim', e.fim);
    await this.idempotencia.executar(ator, requisicao, async (tx) => {
      await travarVinculos(tx, c);
      await this.papelDoAtor.exigirAinda(tx, ator);
      const { agora } = await momentoDoCondominio(tx, c, this.relogio);
      // Sem FOR UPDATE: a política de alteração esconderia o já terminado (404 em vez de 409).
      const m = await tx
        .selectFrom('mandato')
        .where('condominio_id', '=', c)
        .where('id', '=', mandatoId)
        .select(['vinculo_condominio_id', 'inicio', 'fim', 'encerramento_motivo'])
        .executeTakeFirst();
      if (!m) throw new RecursoNaoEncontrado();
      if (m.encerramento_motivo || (m.fim && m.fim <= agora)) throw jaEncerrado();
      recusarFuturo(fim > agora);
      const comecou = m.inicio <= agora;
      if (comecou && fim < m.inicio) throw invalido('fim');
      const gravado = await tx
        .updateTable('mandato')
        .set({
          fim: comecou ? sql<Date>`greatest(inicio, ${fim}::timestamptz)` : sql<Date>`inicio`,
          encerramento_motivo: e.encerramento_motivo,
        })
        .where('condominio_id', '=', c)
        .where('id', '=', mandatoId)
        .returning(['fim'])
        // Nenhuma linha: o prazo venceu entre a leitura e a escrita.
        .executeTakeFirst();
      if (!gravado) throw jaEncerrado();
      // Em aberto, agendadas ou vigentes: sem isso bloqueariam o período do próximo síndico. As já
      // terminadas pelo prazo a política de alteração não alcança.
      const substituicoes = await tx
        .updateTable('substituicao')
        .set({
          fim: sql<Date>`least(${ateAgora(gravado.fim!)}, fim_previsto)`,
          desativado_por_id: ator.usuarioId,
        })
        .where('condominio_id', '=', c)
        .where('fim', 'is', null)
        .where((eb) =>
          eb.or([
            eb('mandato_sindico_id', '=', mandatoId),
            eb('mandato_subsindico_id', '=', mandatoId),
          ]),
        )
        .returning('id')
        .execute()
        .catch(traduzir);
      await encerrarSemLaco(
        tx,
        c,
        [{ id: mandatoId, vinculo_condominio_id: m.vinculo_condominio_id }],
        ateAgora(comecou ? fim : agora),
        [], // nenhum vínculo de unidade sai junto
      );
      await this.auditoria.registrar(tx, {
        condominioId: c,
        ator: { usuarioId: ator.usuarioId },
        papelEfetivo: ator.papel,
        acao: 'mandato.encerrar',
        entidadeTipo: 'mandato',
        entidadeReferencia: mandatoId,
        depois: {
          vinculo_condominio_id: m.vinculo_condominio_id,
          fim: gravado.fim!.toISOString(),
          ...(substituicoes.length && {
            substituicoes_encerradas: substituicoes.map((s) => s.id),
          }),
        },
        motivo: e.encerramento_motivo,
        correlacaoOperacao: ator.correlacao,
      });
      return { status: 200, corpo: { id: mandatoId } };
    });
    return this.tenant.executar(ator, async (tx) => {
      const mandato = await this.um(tx, ator, mandatoId);
      const linha = mandato as unknown as { inicio: Date; fim: Date };
      // Cancelado ficou com o período vazio.
      const eraSindico = SINDICOS.includes(mandato.funcao) && linha.fim > linha.inicio;
      const agora = this.relogio.agora();
      const sub = eraSindico && (await mandatoVigente(tx, c, ['subsindico'], agora));
      return {
        mandato,
        subsindico_assume: Boolean(sub),
        alerta_sem_subsindico: eraSindico && !sub,
      };
    });
  }

  private async um(tx: Transacao, ator: Ator, id: string): Promise<Mandato> {
    const m = await this.mandatos(tx, ator).where('m.id', '=', id).executeTakeFirstOrThrow();
    return m as unknown as Mandato;
  }

  // Do usuario só sai o nome. Os instantes saem como Date e viram texto ISO no JSON.
  private mandatos(tx: Transacao, ator: Ator) {
    return tx
      .selectFrom('mandato as m')
      .innerJoin('vinculo_condominio as vc', 'vc.id', 'm.vinculo_condominio_id')
      .innerJoin('usuario as u', 'u.id', 'vc.usuario_id')
      .where('m.condominio_id', '=', ator.condominioId)
      .select([
        'm.id',
        'm.vinculo_condominio_id',
        'u.nome',
        'm.funcao',
        'm.unidade_referencia_id',
        'm.inicio',
        'm.fim',
        'm.encerramento_motivo',
      ]);
  }
}
