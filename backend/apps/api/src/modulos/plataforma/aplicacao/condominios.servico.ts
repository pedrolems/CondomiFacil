// Cadastro de condomínios pela plataforma (RF-AD-22, RN-PL-01, RN-PL-09). Só dados da plataforma:
// nada da gestão é lido. Plano, ciclo e modalidade não mudam aqui.
import { randomUUID } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import type { ComponentesPlataforma } from '@condomifacil/shared-types/plataforma';
import { RecursoNaoEncontrado, RegraDeNegocioViolada } from '../../../compartilhado/erros/index.js';
import { sql, TenantContext, type Transacao } from '../../../compartilhado/tenant/index.js';
import { AuditoriaServico } from '../../auditoria/index.js';
import { invalido, texto, uuidDoCorpo } from '../../condominio/index.js';
import { administradoraEncerrada, mascarar, traduzir, valorDoCursor } from './comum.js';

type Esq = ComponentesPlataforma['schemas'];
export type CondominioDaPlataforma = Esq['CondominioPlataforma'];
export type EntradaDeCondominio = Esq['CondominioEntradaPlataforma'];
export type AtualizacaoDeCondominio = Esq['CondominioAtualizacaoPlataforma'];

export interface FiltrosDeCondominio {
  limite: number;
  depoisDe?: string;
  plano?: string;
  busca?: string;
  decrescente: boolean;
}

/** Nome IANA exato, que o banco e o Intl conhecem (o Intl sozinho aceita "+03:00" e minúsculas). */
async function validarFuso(tx: Transacao, fuso: string): Promise<void> {
  try {
    new Intl.DateTimeFormat('en-CA', { timeZone: fuso });
  } catch {
    throw invalido('fuso_horario');
  }
  const { rows } = await sql`select 1 from pg_timezone_names where name = ${fuso}`.execute(tx);
  if (!rows.length) throw invalido('fuso_horario');
}

@Injectable()
export class CondominiosDaPlataformaServico {
  constructor(
    @Inject(TenantContext) private readonly tenant: TenantContext,
    @Inject(AuditoriaServico) private readonly auditoria: AuditoriaServico,
  ) {}

  listar(usuarioId: string, f: FiltrosDeCondominio): Promise<CondominioDaPlataforma[]> {
    return this.tenant.executarComoPlataforma({ usuarioId }, async (tx) => {
      const ordem = f.decrescente ? 'desc' : 'asc';
      let q = this.consulta(tx)
        .orderBy('c.nome', ordem)
        .orderBy('c.id', ordem)
        .limit(f.limite + 1);
      if (f.plano) q = q.where('p.codigo', '=', f.plano);
      // % e _ são texto na busca; a barra é o escape padrão do LIKE.
      if (f.busca) q = q.where('c.nome', 'ilike', `%${f.busca.replace(/[\\%_]/g, '\\$&')}%`);
      if (f.depoisDe) {
        const nome = await valorDoCursor(tx, 'condominio', 'nome', f.depoisDe);
        q = q.where(
          sql<boolean>`(c.nome, c.id) ${sql.raw(f.decrescente ? '<' : '>')} (${nome}, ${f.depoisDe}::uuid)`,
        );
      }
      return (await q.execute()).map((l) => this.saida(l));
    });
  }

  obter(usuarioId: string, id: string): Promise<CondominioDaPlataforma> {
    return this.tenant.executarComoPlataforma({ usuarioId }, (tx) => this.um(tx, id));
  }

  cadastrar(usuarioId: string, e: EntradaDeCondominio): Promise<CondominioDaPlataforma> {
    const nome = texto('nome', e.nome);
    const modalidade = e.modalidade_gestao;
    // Nasce sem unidades: valor e franquia negociados só existem acima de 600.
    if (e.valor_negociado_centavos != null) throw invalido('valor_negociado_centavos');
    if (e.franquia_negociada != null) throw invalido('franquia_negociada');
    if ((modalidade === 'gestao_suporte') !== (e.plano_codigo === 'gestao_suporte')) {
      throw new RegraDeNegocioViolada(
        'PLANO_INCOERENTE_COM_MODALIDADE',
        'O plano não combina com a forma de gestão escolhida.',
      );
    }
    const administradora = e.administradora_id
      ? uuidDoCorpo('administradora_id', e.administradora_id)
      : null;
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
    return this.tenant
      .executarComoPlataforma({ usuarioId }, async (tx) => {
        const fuso = e.fuso_horario;
        if (fuso != null) await validarFuso(tx, fuso);
        if (administradora) {
          const a = await tx
            .selectFrom('administradora')
            .where('id', '=', administradora)
            .select('encerrada_em')
            .executeTakeFirst();
          if (!a) throw invalido('administradora_id');
          if (a.encerrada_em) throw administradoraEncerrada();
        }
        const id = randomUUID();
        await tx
          .insertInto('condominio')
          .values({
            id,
            nome,
            documento_protegido: e.documento,
            modalidade_gestao: modalidade,
            ...(fuso != null && { fuso_horario: fuso }),
          })
          .execute();
        // Sem unidades vale a primeira faixa.
        const preco = await tx
          .selectFrom('preco_plano as pp')
          .innerJoin('plano as p', 'p.id', 'pp.plano_id')
          .where('p.codigo', '=', e.plano_codigo)
          .where('pp.unidades_de', '=', 1)
          .where('pp.vigente_desde', '<=', sql<Date>`now()`)
          .where((eb) =>
            eb.or([eb('pp.vigente_ate', 'is', null), eb('pp.vigente_ate', '>', sql<Date>`now()`)]),
          )
          .select('pp.id')
          .executeTakeFirstOrThrow();
        const assinatura = await tx
          .insertInto('assinatura_condominio')
          .values({
            condominio_id: id,
            preco_plano_id: preco.id,
            inicio: sql<Date>`now()`,
            ciclo_dia:
              e.ciclo_dia ??
              sql<number>`(select least(28, extract(day from now() at time zone fuso_horario))::int
                from condomifacil.condominio where id = ${id})`,
          })
          .returning(['id', 'ciclo_dia'])
          .executeTakeFirstOrThrow();
        const administracao =
          administradora &&
          (await tx
            .insertInto('administracao_condominio')
            .values({
              condominio_id: id,
              administradora_id: administradora,
              inicio: sql<Date>`now()`,
            })
            .returning('id')
            .executeTakeFirstOrThrow());
        await this.auditoria.registrarPlataforma(tx, {
          atorUsuarioId: usuarioId,
          acao: 'condominio.cadastrar',
          entidadeTipo: 'condominio',
          entidadeReferencia: id,
          depois: {
            modalidade_gestao: modalidade,
            plano_codigo: e.plano_codigo,
            preco_plano_id: preco.id,
            assinatura_id: assinatura.id,
            ciclo_dia: assinatura.ciclo_dia,
            ...(administracao && {
              administradora_id: administradora,
              administracao_id: administracao.id,
            }),
          },
        });
        return this.um(tx, id);
      })
      .catch(traduzir);
  }

  /** Documento e fuso omitidos (ou fuso nulo) mantêm o atual. */
  atualizar(
    usuarioId: string,
    id: string,
    e: AtualizacaoDeCondominio,
  ): Promise<CondominioDaPlataforma> {
    const nome = texto('nome', e.nome);
    return this.tenant
      .executarComoPlataforma({ usuarioId }, async (tx) => {
        const atual = await tx
          .selectFrom('condominio')
          .where('id', '=', id)
          .where('modalidade_gestao', 'is not', null)
          .select(['nome', 'documento_protegido', 'fuso_horario'])
          .forNoKeyUpdate()
          .executeTakeFirst();
        if (!atual) throw new RecursoNaoEncontrado();
        if (e.fuso_horario != null) await validarFuso(tx, e.fuso_horario);
        const novo = {
          nome,
          documento_protegido: e.documento ?? atual.documento_protegido,
          fuso_horario: e.fuso_horario ?? atual.fuso_horario,
        };
        await tx.updateTable('condominio').set(novo).where('id', '=', id).execute();
        await this.auditoria.registrarPlataforma(tx, {
          atorUsuarioId: usuarioId,
          acao: 'condominio.atualizar',
          entidadeTipo: 'condominio',
          entidadeReferencia: id,
          depois: {
            campos: (['nome', 'documento_protegido', 'fuso_horario'] as const)
              .filter((c) => novo[c] !== atual[c])
              .map((c) => (c === 'documento_protegido' ? 'documento' : c)),
          },
        });
        return this.um(tx, id);
      })
      .catch(traduzir);
  }

  private async um(tx: Transacao, id: string): Promise<CondominioDaPlataforma> {
    const linha = await this.consulta(tx).where('c.id', '=', id).executeTakeFirst();
    if (!linha) throw new RecursoNaoEncontrado();
    return this.saida(linha);
  }

  // Linha antiga sem modalidade não cabe no contrato (campo obrigatório) e fica fora. A sem
  // assinatura mostra o plano que a modalidade exige (o banco só aceita esse par).
  private consulta(tx: Transacao) {
    return tx
      .selectFrom('condominio as c')
      .leftJoin('assinatura_condominio as s', (j) =>
        j
          .onRef('s.condominio_id', '=', 'c.id')
          .on('s.inicio', '<=', sql<Date>`now()`)
          .on((eb) => eb.or([eb('s.fim', 'is', null), eb('s.fim', '>', sql<Date>`now()`)])),
      )
      .leftJoin('preco_plano as pp', 'pp.id', 's.preco_plano_id')
      .leftJoin('plano as assinado', 'assinado.id', 'pp.plano_id')
      .innerJoin('plano as p', (j) =>
        j.on(sql<boolean>`p.codigo = coalesce(assinado.codigo,
          case c.modalidade_gestao when 'gestao_suporte' then 'gestao_suporte' else 'essencial' end)`),
      )
      .leftJoin('apuracao_condominio as u', 'u.condominio_id', 'c.id')
      .leftJoin('administracao_condominio as a', (j) =>
        j.onRef('a.condominio_id', '=', 'c.id').on('a.fim', 'is', null),
      )
      .where('c.modalidade_gestao', 'is not', null)
      .select([
        'c.id',
        'c.nome',
        'c.documento_protegido',
        'c.fuso_horario',
        'c.modalidade_gestao',
        'p.codigo as plano_codigo',
        'p.nome as plano_nome',
        'u.unidades',
        'a.administradora_id',
      ]);
  }

  private saida(l: {
    id: string;
    nome: string;
    documento_protegido: string | null;
    fuso_horario: string;
    modalidade_gestao: string | null;
    plano_codigo: string;
    plano_nome: string;
    unidades: number | null;
    administradora_id: string | null;
  }): CondominioDaPlataforma {
    return {
      id: l.id,
      nome: l.nome,
      documento_mascarado: mascarar(l.documento_protegido),
      fuso_horario: l.fuso_horario,
      plano: { codigo: l.plano_codigo, nome: l.plano_nome },
      unidades_apuradas: l.unidades ?? 0,
      administradora_id: l.administradora_id,
      modalidade_gestao: l.modalidade_gestao as CondominioDaPlataforma['modalidade_gestao'],
    };
  }
}
