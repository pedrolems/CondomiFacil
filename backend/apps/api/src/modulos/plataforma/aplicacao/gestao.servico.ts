// Transição de gestão e assinatura negociada (RF-AD-23, RN-PL-01, RN-PL-06, RN 11.1). O acesso muda
// na efetivação; plano e preço, no ciclo seguinte. A plataforma não toca em nada da gestão.
import { randomUUID } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import type { ComponentesPlataforma } from '@condomifacil/shared-types/plataforma';
import { Conflito, RecursoNaoEncontrado } from '../../../compartilhado/erros/index.js';
import { sql, TenantContext, type Transacao } from '../../../compartilhado/tenant/index.js';
import { AuditoriaServico } from '../../auditoria/index.js';
import { invalido } from '../../condominio/index.js';
import {
  conferirAdministradora,
  exigirAdministradoraDaModalidade,
  inicioDoProximoCiclo,
  precoVigente,
  traduzir,
  travarSuporte,
} from './comum.js';

type Esq = ComponentesPlataforma['schemas'];
export type EntradaDeAssinatura = Esq['AssinaturaEntradaPlataforma'];
export type EntradaDeTransicao = Esq['TransicaoEntradaPlataforma'];
export type Assinatura = Esq['AssinaturaPlataforma'];
export type Transicao = Esq['TransicaoPlataforma'];

const planoDa = (modalidade: string) =>
  modalidade === 'gestao_suporte' ? 'gestao_suporte' : 'essencial';

@Injectable()
export class GestaoServico {
  constructor(
    @Inject(TenantContext) private readonly tenant: TenantContext,
    @Inject(AuditoriaServico) private readonly auditoria: AuditoriaServico,
  ) {}

  transicionar(usuarioId: string, id: string, e: EntradaDeTransicao): Promise<Transicao> {
    const nova = e.modalidade_gestao;
    const administradora = exigirAdministradoraDaModalidade(nova, e.administradora_id);
    return this.tenant
      .executarComoPlataforma({ usuarioId }, async (tx) => {
        await travarSuporte(tx, id);
        // Trava a linha antes de ler a assinatura, que um ajuste concorrente pode estar trocando.
        const c = await this.condominio(tx, id);
        if (administradora) await conferirAdministradora(tx, administradora);
        const anterior = c.modalidade_gestao;
        // O banco não dá um código só para "nada muda"; com a trava, a leitura é a atual.
        if (nova === anterior && administradora === (await this.administradora(tx, c.id))) {
          throw new Conflito(
            'MODALIDADE_JA_VIGENTE',
            'O condomínio já está nesta forma de gestão.',
          );
        }
        const assinatura = await this.assinaturaAberta(tx, c.id);
        const mudaPlano = (anterior === 'gestao_suporte') !== (nova === 'gestao_suporte');
        // Havendo agendada, a troca vale na mesma data dela.
        const comercial = !mudaPlano
          ? null
          : assinatura?.agendada
            ? assinatura.inicio
            : await inicioDoProximoCiclo(
                tx,
                c.fuso_horario,
                assinatura?.ciclo_dia ?? (await this.diaDeHoje(tx, c.fuso_horario)),
              );

        // Primeiro a transição: o gatilho confere o estado de partida e as exigências do destino.
        const transicao = await tx
          .insertInto('transicao_gestao')
          .values({
            id: randomUUID(),
            condominio_id: c.id,
            modalidade_anterior: anterior,
            modalidade_nova: nova,
            administradora_id: administradora,
            autoridade_solicitante: e.autoridade_solicitante,
            representacao_verificada: e.representacao_verificada,
            comercial_vigente_desde: comercial,
            registrado_por_id: usuarioId,
          })
          .returning(['id', 'acesso_vigente_desde'])
          .executeTakeFirstOrThrow();

        if (nova !== anterior) {
          await tx
            .updateTable('condominio')
            .set({ modalidade_gestao: nova })
            .where('id', '=', c.id)
            .execute();
        }
        // greatest: quem esperou a trava tem now() anterior ao do ato que passou na frente.
        await tx
          .updateTable('administracao_condominio')
          .set({ fim: sql<Date>`greatest(inicio, now())` })
          .where('condominio_id', '=', c.id)
          .where('fim', 'is', null)
          .execute();
        if (administradora) {
          await tx
            .insertInto('administracao_condominio')
            .values({
              condominio_id: c.id,
              administradora_id: administradora,
              inicio: sql<Date>`now()`,
            })
            .execute();
        }
        if (anterior === 'gestao_suporte' && nova !== 'gestao_suporte') {
          // A já começada termina agora; a futura é cancelada (fim = início).
          await tx
            .updateTable('autorizacao_suporte')
            .set({ fim: sql<Date>`greatest(inicio, now())` })
            .where('condominio_id', '=', c.id)
            .where('fim', 'is', null)
            .execute();
        }

        const plano = planoDa(nova);
        // Condomínio antigo sem assinatura ganha a primeira.
        let precoNovo: string | undefined;
        if (mudaPlano || !assinatura) {
          const unidades = await this.unidades(tx, c.id);
          const preco = await precoVigente(tx, plano, unidades, comercial ?? sql<Date>`now()`);
          precoNovo = preco.id;
          await this.substituir(tx, c.id, {
            preco_plano_id: preco.id,
            inicio: comercial ?? sql<Date>`now()`,
            ciclo_dia: assinatura?.ciclo_dia ?? (await this.diaDeHoje(tx, c.fuso_horario)),
          });
        }

        await this.auditoria.registrarPlataforma(tx, {
          atorUsuarioId: usuarioId,
          acao: 'condominio.transicionar_gestao',
          entidadeTipo: 'condominio',
          entidadeReferencia: c.id,
          depois: {
            transicao_id: transicao.id,
            modalidade_anterior: anterior,
            modalidade_gestao: nova,
            administradora_id: administradora,
            autoridade_solicitante: e.autoridade_solicitante,
            representacao_verificada: e.representacao_verificada,
            acesso_vigente_desde: transicao.acesso_vigente_desde.toISOString(),
            comercial_vigente_desde: comercial?.toISOString() ?? null,
            ...(precoNovo && { preco_plano_id: precoNovo }),
          },
        });
        const { nome } = await tx
          .selectFrom('plano')
          .where('codigo', '=', plano)
          .select('nome')
          .executeTakeFirstOrThrow();
        return {
          id: transicao.id,
          condominio_id: c.id,
          modalidade_anterior: anterior,
          modalidade_gestao: nova,
          administradora_id: administradora,
          plano: { codigo: plano, nome },
          acesso_vigente_desde: transicao.acesso_vigente_desde.toISOString(),
          comercial_vigente_desde: comercial?.toISOString() ?? null,
        } satisfies Transicao;
      })
      .catch(traduzir);
  }

  /** Só valor e franquia negociados; plano, faixa e ciclo ficam. Vale no ciclo seguinte. */
  alterarAssinatura(usuarioId: string, id: string, e: EntradaDeAssinatura): Promise<Assinatura> {
    const valor = e.valor_negociado_centavos;
    const franquia = e.franquia_negociada;
    if (valor != null && !(Number.isSafeInteger(valor) && valor > 0)) {
      throw invalido('valor_negociado_centavos');
    }
    if (franquia != null && !(franquia > 0 && franquia <= 2_147_483_647)) {
      throw invalido('franquia_negociada');
    }
    return this.tenant
      .executarComoPlataforma({ usuarioId }, async (tx) => {
        // Trava antes de ler a assinatura: outro ajuste ou uma transição terminam primeiro.
        const c = await this.condominio(tx, id);
        const atual = await this.assinaturaAberta(tx, c.id);
        if (!atual) throw new RecursoNaoEncontrado();
        if (valor != null || franquia != null) {
          const unidades = await this.unidades(tx, c.id);
          if (valor != null && unidades <= 600) throw invalido('valor_negociado_centavos');
          if (franquia != null && (unidades <= 600 || atual.plano_codigo !== 'gestao_suporte')) {
            throw invalido('franquia_negociada');
          }
        }
        const inicio = atual.agendada
          ? atual.inicio
          : await inicioDoProximoCiclo(tx, c.fuso_horario, atual.ciclo_dia);
        const nova = await this.substituir(tx, c.id, {
          preco_plano_id: atual.preco_plano_id,
          inicio,
          ciclo_dia: atual.ciclo_dia,
          valor_negociado_centavos: valor,
          franquia_negociada: franquia,
        });
        await this.auditoria.registrarPlataforma(tx, {
          atorUsuarioId: usuarioId,
          acao: 'assinatura.alterar',
          entidadeTipo: 'assinatura_condominio',
          entidadeReferencia: nova,
          depois: {
            condominio_id: c.id,
            preco_plano_id: atual.preco_plano_id,
            efetiva_a_partir_de: inicio.toISOString(),
            valor_negociado_centavos: valor,
            franquia_negociada: franquia,
          },
        });
        return {
          condominio_id: c.id,
          plano: { codigo: atual.plano_codigo, nome: atual.plano_nome },
          preco_plano_id: atual.preco_plano_id,
          ciclo_dia: atual.ciclo_dia,
          efetiva_a_partir_de: inicio.toISOString(),
          valor_negociado_centavos: valor,
          franquia_negociada: franquia,
        } satisfies Assinatura;
      })
      .catch(traduzir);
  }

  /** Travado até o fim da transação. */
  private async condominio(tx: Transacao, id: string) {
    const c = await tx
      .selectFrom('condominio')
      .where('id', '=', id)
      .where('modalidade_gestao', 'is not', null)
      .select(['id', 'fuso_horario', 'modalidade_gestao'])
      .forNoKeyUpdate()
      .executeTakeFirst();
    if (!c) throw new RecursoNaoEncontrado();
    return {
      ...c,
      modalidade_gestao: c.modalidade_gestao as EntradaDeTransicao['modalidade_gestao'],
    };
  }

  private async administradora(tx: Transacao, condominioId: string): Promise<string | null> {
    const a = await tx
      .selectFrom('administracao_condominio')
      .where('condominio_id', '=', condominioId)
      .where('fim', 'is', null)
      .select('administradora_id')
      .executeTakeFirst();
    return a?.administradora_id ?? null;
  }

  /** A sem fim: a vigente ou, se houver, a agendada para o próximo ciclo. */
  private assinaturaAberta(tx: Transacao, condominioId: string) {
    return tx
      .selectFrom('assinatura_condominio as s')
      .innerJoin('preco_plano as pp', 'pp.id', 's.preco_plano_id')
      .innerJoin('plano as p', 'p.id', 'pp.plano_id')
      .where('s.condominio_id', '=', condominioId)
      .where('s.fim', 'is', null)
      .select([
        's.preco_plano_id',
        's.inicio',
        's.ciclo_dia',
        'p.codigo as plano_codigo',
        'p.nome as plano_nome',
        sql<boolean>`s.inicio > clock_timestamp()`.as('agendada'),
      ])
      .executeTakeFirst();
  }

  /** Fecha a aberta no início da nova (a agendada é cancelada: fim = início) e inclui a outra. */
  private async substituir(
    tx: Transacao,
    condominioId: string,
    nova: {
      preco_plano_id: string;
      inicio: Date | ReturnType<typeof sql<Date>>;
      ciclo_dia: number;
      valor_negociado_centavos?: number | null;
      franquia_negociada?: number | null;
    },
  ): Promise<string> {
    await tx
      .updateTable('assinatura_condominio')
      .set({
        fim: sql<Date>`case when inicio > clock_timestamp() then inicio else ${nova.inicio} end`,
      })
      .where('condominio_id', '=', condominioId)
      .where('fim', 'is', null)
      .execute();
    const { id } = await tx
      .insertInto('assinatura_condominio')
      .values({ condominio_id: condominioId, ...nova })
      .returning('id')
      .executeTakeFirstOrThrow();
    return id;
  }

  private async unidades(tx: Transacao, condominioId: string): Promise<number> {
    const a = await tx
      .selectFrom('apuracao_condominio')
      .where('condominio_id', '=', condominioId)
      .select('unidades')
      .executeTakeFirst();
    return a?.unidades ?? 0;
  }

  /** Dia do ciclo de quem não tem assinatura: hoje no fuso, até 28. */
  private async diaDeHoje(tx: Transacao, fuso: string): Promise<number> {
    const { rows } = await sql<{ dia: number }>`
      select least(28, extract(day from now() at time zone ${fuso}::text))::int as dia`.execute(tx);
    return rows[0]!.dia;
  }
}
