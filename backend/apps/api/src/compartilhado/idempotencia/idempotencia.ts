import { createHash } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { ChaveDeIdempotenciaReutilizada } from '../erros/index.js';
import { sql, TenantContext, type ContextoDeTenant, type Transacao } from '../tenant/index.js';

export interface RespostaDoAto {
  status: number;
  corpo?: unknown;
}

export interface Requisicao {
  /** Valor de Idempotency-Key; sem ele o ato roda normalmente, sem guarda. */
  chave?: string;
  metodo: string;
  rota: string;
  corpo: unknown;
}

const canonico = (v: unknown): unknown =>
  Array.isArray(v)
    ? v.map(canonico)
    : v && typeof v === 'object'
      ? Object.fromEntries(
          Object.entries(v)
            .sort(([a], [b]) => (a < b ? -1 : 1))
            .map(([k, x]) => [k, canonico(x)]),
        )
      : v;

const hashDoCorpo = (corpo: unknown) =>
  createHash('sha256')
    .update(JSON.stringify(canonico(corpo ?? null)))
    .digest('hex');

/**
 * Idempotency-Key (E17): a guarda é gravada na MESMA transação do ato, então ato e guarda nascem ou
 * somem juntos. Pedidos simultâneos com a mesma chave fazem fila num bloqueio da transação, antes de
 * ler a guarda: sem ele o segundo executaria o ato e esbarraria na unicidade do próprio ato antes da
 * PK da guarda. Em READ COMMITTED (padrão do servidor, não alterado pelo TenantContext), a leitura
 * depois da espera já vê a linha gravada. Linha expirada: UPDATE ... where expira_em <= now() (sem
 * ON CONFLICT DO UPDATE, que com RLS erra em vez de filtrar).
 */
@Injectable()
export class Idempotencia {
  constructor(@Inject(TenantContext) private readonly tenant: TenantContext) {}

  async executar(
    ctx: ContextoDeTenant & { usuarioId: string },
    req: Requisicao,
    ato: (tx: Transacao) => Promise<RespostaDoAto>,
  ): Promise<RespostaDoAto & { repetida: boolean }> {
    if (!req.chave) return { ...(await this.tenant.executar(ctx, ato)), repetida: false };
    return this.tenant.executar(ctx, (tx) => this.uma(tx, ctx, req as Required<Requisicao>, ato));
  }

  private async uma(
    tx: Transacao,
    ctx: ContextoDeTenant & { usuarioId: string },
    req: Required<Requisicao>,
    ato: (tx: Transacao) => Promise<RespostaDoAto>,
  ) {
    const hash = hashDoCorpo(req.corpo);
    const trava = `idempotencia:${ctx.condominioId}:${ctx.usuarioId}:${req.chave}`;
    await sql`select pg_advisory_xact_lock(hashtextextended(${trava}, 0))`.execute(tx);
    const existente = await tx
      .selectFrom('requisicao_idempotente')
      .selectAll()
      .select(sql<boolean>`expira_em <= now()`.as('expirada'))
      .where('usuario_id', '=', ctx.usuarioId)
      .where('chave', '=', req.chave)
      .where('condominio_id', '=', ctx.condominioId)
      .executeTakeFirst();
    if (existente && !existente.expirada) {
      if (
        existente.hash_corpo !== hash ||
        existente.metodo !== req.metodo ||
        existente.rota !== req.rota
      ) {
        throw new ChaveDeIdempotenciaReutilizada();
      }
      return {
        status: existente.status_http,
        corpo: existente.resposta ?? undefined,
        repetida: true,
      };
    }

    const r = await ato(tx);
    const valores = {
      metodo: req.metodo,
      rota: req.rota,
      hash_corpo: hash,
      status_http: r.status,
      resposta: (r.corpo ?? null) as never,
    };
    if (existente) {
      await tx
        .updateTable('requisicao_idempotente')
        .set({
          ...valores,
          criada_em: sql`now()`,
          expira_em: sql`now() + interval '24 hours'`,
        })
        .where('condominio_id', '=', ctx.condominioId)
        .where('usuario_id', '=', ctx.usuarioId)
        .where('chave', '=', req.chave)
        .where('expira_em', '<=', sql<Date>`now()`)
        .execute();
    } else {
      await tx
        .insertInto('requisicao_idempotente')
        .values({
          condominio_id: ctx.condominioId,
          usuario_id: ctx.usuarioId,
          chave: req.chave,
          ...valores,
        })
        .execute();
    }
    return { ...r, repetida: false };
  }
}
