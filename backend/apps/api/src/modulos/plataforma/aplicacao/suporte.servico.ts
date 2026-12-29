// Acesso do suporte (RN-CD-16, SEG-13). O Admin concede e encerra autorizações (auditadas); o
// próprio suporte abre e encerra o acesso, que fica registrado em acesso_suporte.
import { randomUUID } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import type { ComponentesPlataforma } from '@condomifacil/shared-types/plataforma';
import {
  Conflito,
  RecursoNaoEncontrado,
  RegraDeNegocioViolada,
} from '../../../compartilhado/erros/index.js';
import { sql, TenantContext, type Transacao } from '../../../compartilhado/tenant/index.js';
import { AuditoriaServico } from '../../auditoria/index.js';
import { normalizarEmail } from '../../autenticacao/index.js';
import { instante, invalido, uuidDoCorpo } from '../../condominio/index.js';
import {
  autoconcessao,
  foraDoPlano,
  semAtribuicaoDeSuporte,
  traduzir,
  travarSuporte,
  valorDoCursor,
} from './comum.js';

type Esq = ComponentesPlataforma['schemas'];
export type Autorizacao = Esq['AutorizacaoSuportePlataforma'];
export type EntradaDeAutorizacao = Esq['AutorizacaoSuporteEntradaPlataforma'];
export type AcessoDeSuporte = Esq['AcessoSuportePlataforma'];

export interface FiltrosDeAutorizacao {
  limite: number;
  depoisDe?: string;
  condominioId?: string;
  vigentes: boolean;
}

export interface FiltrosDeAcesso {
  limite: number;
  depoisDe?: string;
  condominioId?: string;
  usuarioId?: string;
  de?: string;
  ate?: string;
  crescente: boolean;
}

const semAutorizacao = () =>
  new RegraDeNegocioViolada(
    'SUPORTE_SEM_AUTORIZACAO',
    'Não há autorização de suporte vigente para este condomínio.',
  );
const autorizacaoEncerrada = () =>
  new Conflito('AUTORIZACAO_ESTADO_INVALIDO', 'Esta autorização já foi encerrada.');
const acessoEncerrado = () =>
  new Conflito('ACESSO_ESTADO_INVALIDO', 'Este acesso já foi encerrado.');

const ACESSO = [
  's.id',
  's.autorizacao_id',
  's.condominio_id',
  's.iniciado_em',
  's.encerrado_em',
  's.finalidade',
  's.recurso_acessado',
] as const;

@Injectable()
export class SuporteServico {
  constructor(
    @Inject(TenantContext) private readonly tenant: TenantContext,
    @Inject(AuditoriaServico) private readonly auditoria: AuditoriaServico,
  ) {}

  /** Do início mais recente para o mais antigo. Vigente: já começou e não terminou. */
  listarAutorizacoes(usuarioId: string, f: FiltrosDeAutorizacao): Promise<Autorizacao[]> {
    return this.tenant.executarComoPlataforma({ usuarioId }, async (tx) => {
      let q = this.autorizacoes(tx)
        .orderBy('a.inicio', 'desc')
        .orderBy('a.id', 'desc')
        .limit(f.limite + 1);
      if (f.condominioId) q = q.where('a.condominio_id', '=', f.condominioId);
      if (f.vigentes) q = q.where('a.inicio', '<=', sql<Date>`now()`).where('a.fim', 'is', null);
      if (f.depoisDe) {
        const inicio = await valorDoCursor(tx, 'autorizacao_suporte', 'inicio', f.depoisDe);
        q = q.where(sql<boolean>`(a.inicio, a.id) < (${inicio}::timestamptz, ${f.depoisDe}::uuid)`);
      }
      return (await q.execute()).map((l) => this.autorizacao(l));
    });
  }

  conceder(usuarioId: string, e: EntradaDeAutorizacao): Promise<Autorizacao> {
    const email = normalizarEmail(e.email);
    if (email.includes('\0')) throw invalido('email');
    const condominioId = uuidDoCorpo('condominio_id', e.condominio_id);
    const inicio = e.inicio === undefined ? null : instante('inicio', e.inicio);
    if (inicio && inicio.getTime() < Date.now()) throw invalido('inicio');
    return this.tenant
      .executarComoPlataforma({ usuarioId }, async (tx) => {
        await travarSuporte(tx, condominioId);
        // Conta inexistente e conta sem atribuição respondem igual.
        const alvo = await tx
          .selectFrom('usuario as u')
          .leftJoin('atribuicao_plataforma as t', (j) =>
            j
              .onRef('t.usuario_id', '=', 'u.id')
              .on('t.papel', '=', 'suporte')
              .on('t.inicio', '<=', sql<Date>`now()`)
              .on('t.fim', 'is', null),
          )
          .where('u.email_normalizado', '=', email)
          .where('u.anonimizado_em', 'is', null)
          .select(['u.id', 't.id as atribuicao_id'])
          .executeTakeFirst();
        if (alvo?.id === usuarioId) throw autoconcessao();
        if (!alvo?.atribuicao_id) throw semAtribuicaoDeSuporte();
        const condominio = await tx
          .selectFrom('condominio')
          .where('id', '=', condominioId)
          .select('modalidade_gestao')
          .executeTakeFirst();
        if (!condominio) throw invalido('condominio_id');
        if (condominio.modalidade_gestao !== 'gestao_suporte') throw foraDoPlano();
        const id = randomUUID();
        await tx
          .insertInto('autorizacao_suporte')
          .values({
            id,
            condominio_id: condominioId,
            usuario_id: alvo.id,
            atribuicao_plataforma_id: alvo.atribuicao_id,
            inicio: inicio ?? sql<Date>`now()`,
            concedido_por_id: usuarioId,
          })
          .execute();
        const nova = await this.umaAutorizacao(tx, id);
        await this.auditar(tx, usuarioId, 'suporte.conceder', id, {
          condominio_id: condominioId,
          usuario_id: alvo.id,
          inicio: nova.inicio,
        });
        return nova;
      })
      .catch(traduzir);
  }

  /** Sem `fim`, vale agora. Encerrar o que ainda não começou cancela: fim = início. */
  encerrarAutorizacao(usuarioId: string, id: string, pedido?: string): Promise<Autorizacao> {
    const fim = pedido === undefined ? null : instante('fim', pedido);
    return this.tenant
      .executarComoPlataforma({ usuarioId }, async (tx) => {
        const alvo = await tx
          .selectFrom('autorizacao_suporte')
          .where('id', '=', id)
          .select('condominio_id')
          .executeTakeFirst();
        if (!alvo) throw new RecursoNaoEncontrado();
        await travarSuporte(tx, alvo.condominio_id);
        const atual = await tx
          .selectFrom('autorizacao_suporte')
          .where('id', '=', id)
          .select([
            'condominio_id',
            'usuario_id',
            'inicio',
            'fim',
            sql<boolean>`inicio <= now()`.as('comecou'),
          ])
          .forNoKeyUpdate()
          .executeTakeFirst();
        // FOR UPDATE passa pela política de alteração, que esconde a encerrada.
        if (!atual) throw autorizacaoEncerrada();
        if (atual.comecou && fim && (fim < atual.inicio || fim.getTime() > Date.now())) {
          throw invalido('fim');
        }
        await tx
          .updateTable('autorizacao_suporte')
          .set({
            fim: !atual.comecou
              ? sql<Date>`inicio`
              : fim
                ? sql<Date>`greatest(inicio, ${fim}::timestamptz)`
                : sql<Date>`now()`,
          })
          .where('id', '=', id)
          .execute();
        const encerrada = await this.umaAutorizacao(tx, id);
        await this.auditar(tx, usuarioId, 'suporte.encerrar', id, {
          condominio_id: atual.condominio_id,
          usuario_id: atual.usuario_id,
          fim: encerrada.fim,
        });
        return encerrada;
      })
      .catch(traduzir);
  }

  listarAcessos(usuarioId: string, f: FiltrosDeAcesso): Promise<AcessoDeSuporte[]> {
    return this.tenant.executarComoPlataforma({ usuarioId }, async (tx) => {
      const ordem = f.crescente ? 'asc' : 'desc';
      // As datas do filtro são do fuso de cada condomínio.
      const dia = sql<string>`(s.iniciado_em at time zone c.fuso_horario)::date`;
      let q = tx
        .selectFrom('acesso_suporte as s')
        .innerJoin('autorizacao_suporte as a', 'a.id', 's.autorizacao_id')
        .innerJoin('condominio as c', 'c.id', 's.condominio_id')
        .select(ACESSO)
        .orderBy('s.iniciado_em', ordem)
        .orderBy('s.id', ordem)
        .limit(f.limite + 1);
      if (f.condominioId) q = q.where('s.condominio_id', '=', f.condominioId);
      if (f.usuarioId) q = q.where('a.usuario_id', '=', f.usuarioId);
      if (f.de) q = q.where(sql<boolean>`${dia} >= ${f.de}::date`);
      if (f.ate) q = q.where(sql<boolean>`${dia} <= ${f.ate}::date`);
      if (f.depoisDe) {
        const em = await valorDoCursor(tx, 'acesso_suporte', 'iniciado_em', f.depoisDe);
        q = q.where(
          sql<boolean>`(s.iniciado_em, s.id) ${sql.raw(f.crescente ? '>' : '<')} (${em}::timestamptz, ${f.depoisDe}::uuid)`,
        );
      }
      return (await q.execute()) as unknown as AcessoDeSuporte[];
    });
  }

  /** Condomínio inexistente e condomínio nunca autorizado são indistinguíveis. */
  async abrirAcesso(
    usuarioId: string,
    condominioId: string,
    finalidadeDoCorpo: string,
  ): Promise<AcessoDeSuporte> {
    const finalidade = finalidadeDoCorpo.trim();
    if (!finalidade || finalidade.includes('\0')) throw invalido('finalidade');
    const minhas = await this.tenant.executarComoUsuario({ usuarioId }, (tx) =>
      tx
        .selectFrom('autorizacao_suporte as a')
        .innerJoin('atribuicao_plataforma as t', 't.id', 'a.atribuicao_plataforma_id')
        .where('a.condominio_id', '=', condominioId)
        .where('a.usuario_id', '=', usuarioId)
        .select([
          'a.id',
          sql<boolean>`a.inicio <= now() and a.fim is null and t.fim is null`.as('vigente'),
        ])
        .execute(),
    );
    const vigente = minhas.find((a) => a.vigente);
    if (!vigente) {
      if (!minhas.length) throw semAutorizacao();
      // A modalidade só se lê no contexto do condomínio, e só para quem já teve autorização ali.
      const c = await this.tenant.executar({ condominioId, usuarioId }, (tx) =>
        tx
          .selectFrom('condominio')
          .where('id', '=', condominioId)
          .select('modalidade_gestao')
          .executeTakeFirst(),
      );
      throw c?.modalidade_gestao === 'gestao_suporte' ? semAutorizacao() : foraDoPlano();
    }
    return this.tenant
      .executarComoUsuario({ usuarioId }, async (tx) => {
        await travarSuporte(tx, condominioId);
        const acesso = await tx
          .insertInto('acesso_suporte')
          .values({
            id: randomUUID(),
            condominio_id: condominioId,
            autorizacao_id: vigente.id,
            finalidade,
          })
          .returning([
            'id',
            'autorizacao_id',
            'condominio_id',
            'iniciado_em',
            'encerrado_em',
            'finalidade',
            'recurso_acessado',
          ])
          .executeTakeFirstOrThrow();
        return acesso as unknown as AcessoDeSuporte;
      })
      .catch((e: unknown) => {
        // Autorização encerrada entre a leitura e a escrita: a política recusa.
        if ((e as { code?: string }).code === '42501') throw semAutorizacao();
        return traduzir(e);
      });
  }

  encerrarAcesso(usuarioId: string, id: string): Promise<AcessoDeSuporte> {
    return this.tenant.executarComoUsuario({ usuarioId }, async (tx) => {
      const meu = () =>
        tx
          .selectFrom('acesso_suporte as s')
          .innerJoin('autorizacao_suporte as a', 'a.id', 's.autorizacao_id')
          .where('s.id', '=', id)
          .where('a.usuario_id', '=', usuarioId)
          .select(ACESSO)
          .executeTakeFirst();
      if (!(await meu())) throw new RecursoNaoEncontrado();
      const gravado = await tx
        .updateTable('acesso_suporte')
        .set({ encerrado_em: sql<Date>`greatest(iniciado_em, now())` })
        .where('id', '=', id)
        .where('encerrado_em', 'is', null)
        .returning('id')
        .executeTakeFirst();
      if (!gravado) throw acessoEncerrado();
      return (await meu()) as unknown as AcessoDeSuporte;
    });
  }

  private autorizacoes(tx: Transacao) {
    return tx
      .selectFrom('autorizacao_suporte as a')
      .innerJoin('usuario as u', 'u.id', 'a.usuario_id')
      .innerJoin('usuario as autor', 'autor.id', 'a.concedido_por_id')
      .select([
        'a.id',
        'a.condominio_id',
        'a.inicio',
        'a.fim',
        'u.id as usuario_id',
        'u.nome',
        'autor.nome as autor_nome',
      ]);
  }

  private autorizacao(l: {
    id: string;
    condominio_id: string;
    inicio: Date;
    fim: Date | null;
    usuario_id: string;
    nome: string;
    autor_nome: string;
  }): Autorizacao {
    return {
      id: l.id,
      usuario: { id: l.usuario_id, nome: l.nome },
      condominio_id: l.condominio_id,
      inicio: l.inicio.toISOString(),
      fim: l.fim?.toISOString() ?? null,
      concedido_por: { nome: l.autor_nome },
    };
  }

  private async umaAutorizacao(tx: Transacao, id: string): Promise<Autorizacao> {
    const l = await this.autorizacoes(tx).where('a.id', '=', id).executeTakeFirst();
    if (!l) throw new RecursoNaoEncontrado();
    return this.autorizacao(l);
  }

  private auditar(
    tx: Transacao,
    atorUsuarioId: string,
    acao: string,
    entidadeReferencia: string,
    depois: Record<string, unknown>,
  ) {
    return this.auditoria.registrarPlataforma(tx, {
      atorUsuarioId,
      acao,
      entidadeTipo: 'autorizacao_suporte',
      entidadeReferencia,
      depois,
    });
  }
}
