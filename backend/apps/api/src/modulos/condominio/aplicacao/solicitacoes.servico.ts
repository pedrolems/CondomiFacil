// Solicitações de cadastro, alteração e remoção (RN-CD-06, RN-PL-03, RF-AD-02 e 03): o síndico
// envia, a administradora atende ou recusa. Descrição e motivo não vão para auditoria nem log.
import { randomUUID } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import type { ComponentesAdministradora } from '@condomifacil/shared-types/administradora';
import type { ComponentesSindico } from '@condomifacil/shared-types/sindico';
import {
  Conflito,
  ErroDeAplicacao,
  ForaDaSubstituicao,
  ModalidadeNaoPermiteAcao,
  RecursoNaoEncontrado,
  SemPermissao,
} from '../../../compartilhado/erros/index.js';
import { Idempotencia, type Requisicao } from '../../../compartilhado/idempotencia/index.js';
import { sql, TenantContext, type Transacao } from '../../../compartilhado/tenant/index.js';
import { ContextoServico, papelAceito, somarDias, type RegraDeAcesso } from '../../acesso/index.js';
import { AuditoriaServico } from '../../auditoria/index.js';
import { invalido, uuidDoCorpo, type Ator, type Pagina } from './estrutura.servico.js';
import { meiaNoite, travarVinculos } from './unidade-em-uso.js';

type Esq = ComponentesAdministradora['schemas'];
export type Solicitacao = Esq['SolicitacaoCadastroAdministradora'];
export type EntradaDeRecusa = Esq['RecusarSolicitacaoEntradaAdministradora'];
export type EntradaDeSolicitacao = ComponentesSindico['schemas']['CriarSolicitacaoSindico'];

export interface FiltrosDeSolicitacao extends Pagina {
  estados?: Solicitacao['estado'][];
  /** Datas no fuso do condomínio; `ate` é inclusivo. */
  de?: string;
  ate?: string;
  decrescente: boolean;
}

/** A mesma regra vale no guard e na reconferência dentro da transação. */
export const SOLICITACOES_DO_SINDICO: RegraDeAcesso = {
  papeis: ['sindico'],
  modalidades: ['com_administradora'],
  avisaSubsindico: true,
};
const DA_ADMINISTRADORA: RegraDeAcesso = { papeis: ['administradora'] };

const propria = () =>
  new ErroDeAplicacao(
    403,
    'SOLICITACAO_PROPRIA',
    'Quem enviou a solicitação não pode atendê-la nem recusá-la.',
  );
const jaDecidida = () =>
  new Conflito('SOLICITACAO_ESTADO_INVALIDO', 'Esta solicitação já foi atendida ou recusada.');

/** Sem as pontas e não vazio; o tamanho máximo é do Ajv. */
function textoLivre(campo: string, v: string): string {
  const t = v.trim();
  if (!t || t.includes('\0')) throw invalido(campo);
  return t;
}

/** A transição confirmada durante a espera: o gatilho recusa a inclusão. */
function traduzir(e: unknown): never {
  const nome = (e as { constraint_name?: string }).constraint_name;
  throw nome === 'solicitacao_modalidade' ? new ModalidadeNaoPermiteAcao() : e;
}

@Injectable()
export class SolicitacoesServico {
  constructor(
    @Inject(TenantContext) private readonly tenant: TenantContext,
    @Inject(Idempotencia) private readonly idempotencia: Idempotencia,
    @Inject(AuditoriaServico) private readonly auditoria: AuditoriaServico,
    @Inject(ContextoServico) private readonly contextos: ContextoServico,
  ) {}

  listar(ator: Ator, f: FiltrosDeSolicitacao): Promise<Solicitacao[]> {
    const c = ator.condominioId;
    return this.tenant.executar(ator, async (tx) => {
      const direcao = f.decrescente ? 'desc' : 'asc';
      let q = this.solicitacoes(tx, ator)
        .orderBy('s.enviada_em', direcao)
        .orderBy('s.id', direcao)
        .limit(f.limite + 1);
      if (f.estados) q = q.where('s.estado', 'in', f.estados);
      if (f.de || f.ate) {
        const { fuso_horario } = await tx
          .selectFrom('condominio')
          .where('id', '=', c)
          .select('fuso_horario')
          .executeTakeFirstOrThrow();
        if (f.de) q = q.where('s.enviada_em', '>=', meiaNoite(f.de, fuso_horario));
        if (f.ate) q = q.where('s.enviada_em', '<', meiaNoite(somarDias(f.ate, 1), fuso_horario));
      }
      if (f.depoisDe) {
        // Como texto: o Date perderia os microssegundos do envio.
        const ultima = await tx
          .selectFrom('solicitacao')
          .where('condominio_id', '=', c)
          .where('id', '=', f.depoisDe)
          .select(sql<string>`enviada_em::text`.as('enviada_em'))
          .executeTakeFirst();
        if (!ultima) throw invalido('cursor');
        const depois = sql.raw(f.decrescente ? '<' : '>');
        q = q.where(
          sql<boolean>`(s.enviada_em, s.id) ${depois}
            (${ultima.enviada_em}::timestamptz, ${f.depoisDe}::uuid)`,
        );
      }
      return (await q.execute()) as unknown as Solicitacao[];
    });
  }

  async criar(ator: Ator, requisicao: Requisicao, e: EntradaDeSolicitacao): Promise<Solicitacao> {
    const c = ator.condominioId;
    const descricao = textoLivre('descricao', e.descricao);
    const unidade = e.unidade_id == null ? null : uuidDoCorpo('unidade_id', e.unidade_id);
    const { corpo } = await this.idempotencia.executar(ator, requisicao, async (tx) => {
      await travarVinculos(tx, c);
      const papel = await this.reconferir(tx, ator, SOLICITACOES_DO_SINDICO);
      if (unidade) {
        const daqui = await tx
          .selectFrom('unidade')
          .where('condominio_id', '=', c)
          .where('id', '=', unidade)
          .select('id')
          .executeTakeFirst();
        if (!daqui) throw invalido('unidade_id');
      }
      const id = randomUUID();
      const dados = { tipo: e.tipo, unidade_id: unidade };
      await tx
        .insertInto('solicitacao')
        .values({ id, condominio_id: c, solicitante_id: ator.usuarioId, descricao, ...dados })
        .execute()
        .catch(traduzir);
      // O papel do envio só fica aqui: é dele que sai `solicitante.papel`.
      await this.auditoria.registrar(tx, {
        condominioId: c,
        ator: { usuarioId: ator.usuarioId },
        papelEfetivo: papel,
        acao: 'solicitacao.criar',
        entidadeTipo: 'solicitacao',
        entidadeReferencia: id,
        depois: dados,
        correlacaoOperacao: ator.correlacao,
      });
      return { status: 201, corpo: { id } };
    });
    return this.um(ator, (corpo as { id: string }).id);
  }

  atender(ator: Ator, requisicao: Requisicao, id: string): Promise<Solicitacao> {
    return this.decidir(ator, requisicao, id, 'solicitacao.atender', {
      estado: 'concluida',
      motivo_recusa: null,
    });
  }

  recusar(
    ator: Ator,
    requisicao: Requisicao,
    id: string,
    e: EntradaDeRecusa,
  ): Promise<Solicitacao> {
    return this.decidir(ator, requisicao, id, 'solicitacao.recusar', {
      estado: 'recusada',
      motivo_recusa: textoLivre('motivo', e.motivo),
    });
  }

  private async decidir(
    ator: Ator,
    requisicao: Requisicao,
    id: string,
    acao: string,
    decisao: { estado: 'concluida' | 'recusada'; motivo_recusa: string | null },
  ): Promise<Solicitacao> {
    const c = ator.condominioId;
    await this.idempotencia.executar(ator, requisicao, async (tx) => {
      await travarVinculos(tx, c);
      const papel = await this.reconferir(tx, ator, DA_ADMINISTRADORA);
      // Sem FOR UPDATE: a política de alteração esconderia a já decidida (404 em vez de 409).
      const s = await tx
        .selectFrom('solicitacao')
        .where('condominio_id', '=', c)
        .where('id', '=', id)
        .select('solicitante_id')
        .executeTakeFirst();
      if (!s) throw new RecursoNaoEncontrado();
      if (s.solicitante_id === ator.usuarioId) throw propria();
      const gravada = await tx
        .updateTable('solicitacao')
        .set({
          ...decisao,
          atendida_em: sql<Date>`clock_timestamp()`,
          executor_id: ator.usuarioId,
        })
        .where('condominio_id', '=', c)
        .where('id', '=', id)
        .where('estado', '=', 'pendente')
        .returning('id')
        .executeTakeFirst();
      if (!gravada) throw jaDecidida();
      await this.auditoria.registrar(tx, {
        condominioId: c,
        ator: { usuarioId: ator.usuarioId },
        papelEfetivo: papel,
        acao,
        entidadeTipo: 'solicitacao',
        entidadeReferencia: id,
        depois: { estado: decisao.estado },
        correlacaoOperacao: ator.correlacao,
      });
      return { status: 200, corpo: { id } };
    });
    return this.um(ator, id);
  }

  /** O guard decidiu em outra transação: papel e modalidade podem ter mudado até a trava. */
  private async reconferir(tx: Transacao, ator: Ator, regra: RegraDeAcesso) {
    const c = await this.contextos.resolverEm(tx, ator.usuarioId, ator.condominioId);
    if (!c) throw new SemPermissao();
    if (c.modalidadeGestao !== 'com_administradora') throw new ModalidadeNaoPermiteAcao();
    const papel = papelAceito(regra, c.papeis);
    if (papel) return papel;
    const avisar = regra.avisaSubsindico && c.papeis.some((p) => p.papel === 'subsindico');
    throw avisar ? new ForaDaSubstituicao() : new SemPermissao();
  }

  private um(ator: Ator, id: string): Promise<Solicitacao> {
    return this.tenant.executar(ator, async (tx) => {
      const s = await this.solicitacoes(tx, ator).where('s.id', '=', id).executeTakeFirstOrThrow();
      return s as unknown as Solicitacao;
    });
  }

  // Do usuario só sai o nome. Os instantes saem como Date e viram texto ISO no JSON.
  private solicitacoes(tx: Transacao, ator: Ator) {
    // Sem registro de envio (só em dado montado fora da API), vale o papel que abre a rota.
    const papel = sql<string>`coalesce((select a.papel_efetivo from condomifacil.auditoria a
      where a.condominio_id = s.condominio_id and a.entidade_tipo = 'solicitacao'
        and a.entidade_referencia = s.id::text and a.acao = 'solicitacao.criar'
      limit 1), 'sindico')`;
    return tx
      .selectFrom('solicitacao as s')
      .innerJoin('usuario as u', 'u.id', 's.solicitante_id')
      .where('s.condominio_id', '=', ator.condominioId)
      .select([
        's.id',
        's.tipo',
        's.unidade_id',
        's.descricao',
        's.estado',
        's.enviada_em',
        's.atendida_em',
        's.motivo_recusa',
        sql<Solicitacao['solicitante']>`json_build_object('nome', u.nome, 'papel', ${papel})`.as(
          'solicitante',
        ),
      ]);
  }
}
