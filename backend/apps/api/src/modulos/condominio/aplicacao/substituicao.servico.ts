// Substituição do síndico por ausência programada (RN-CD-12, RN-CD-27, RN-CD-28; C21-07). O estado é
// derivado na leitura. Emergência e vacância são do RM-22.
import { randomUUID } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import type { ComponentesAdministradora } from '@condomifacil/shared-types/administradora';
import {
  Conflito,
  RegraDeNegocioViolada,
  SemPermissao,
} from '../../../compartilhado/erros/index.js';
import { Idempotencia, type Requisicao } from '../../../compartilhado/idempotencia/index.js';
import { TenantContext, type Transacao } from '../../../compartilhado/tenant/index.js';
import { dataLocal } from '../../acesso/index.js';
import { AuditoriaServico } from '../../auditoria/index.js';
import { RELOGIO, type Relogio } from '../../autenticacao/index.js';
import { instante } from './datas.js';
import { invalido, type Ator } from './estrutura.servico.js';
import { mandatoVigente, SINDICOS, traduzir } from './mandatos.servico.js';
import { PapelDoAtor } from './papel-do-ator.js';
import { ateAgora, momentoDoCondominio, travarVinculos } from './unidade-em-uso.js';

type Esq = ComponentesAdministradora['schemas'];
export type SituacaoDaSubstituicao = Esq['SubstituicaoAdministradora'];
export type EntradaDeSubstituicao = Esq['SubstituicaoEntradaAdministradora'];

const nenhumaAtiva = () =>
  new Conflito('SUBSTITUICAO_ESTADO_INVALIDO', 'Não há substituição ativa para desativar.');

@Injectable()
export class SubstituicaoServico {
  constructor(
    @Inject(TenantContext) private readonly tenant: TenantContext,
    @Inject(Idempotencia) private readonly idempotencia: Idempotencia,
    @Inject(AuditoriaServico) private readonly auditoria: AuditoriaServico,
    @Inject(RELOGIO) private readonly relogio: Relogio,
    @Inject(PapelDoAtor) private readonly papelDoAtor: PapelDoAtor,
  ) {}

  /** A vigente ou, sem ela, a próxima agendada. */
  obter(ator: Ator): Promise<SituacaoDaSubstituicao> {
    return this.tenant.executar(ator, (tx) => this.situacao(tx, ator));
  }

  async ativar(
    ator: Ator,
    requisicao: Requisicao,
    e: EntradaDeSubstituicao,
  ): Promise<SituacaoDaSubstituicao> {
    const c = ator.condominioId;
    const pedido = e.inicio ? instante('inicio', e.inicio) : null;
    const fimPrevisto = instante('fim_previsto', e.fim_previsto);
    const { corpo } = await this.idempotencia.executar(ator, requisicao, async (tx) => {
      await travarVinculos(tx, c);
      const { agora, fuso } = await momentoDoCondominio(tx, c, this.relogio);
      await this.exigirPapelAinda(tx, ator, agora);
      // D33: hoje, no fuso do condomínio, ou depois.
      if (pedido && dataLocal(pedido, fuso) < dataLocal(agora, fuso)) throw invalido('inicio');
      const inicio = pedido ?? agora;
      if (fimPrevisto <= inicio) {
        throw new RegraDeNegocioViolada(
          'SUBSTITUICAO_PERIODO_INVALIDO',
          'O fim previsto não pode ser anterior ao início.',
        );
      }
      if (fimPrevisto <= agora) throw invalido('fim_previsto');
      const sub = await mandatoVigente(tx, c, ['subsindico'], agora);
      if (!sub) {
        throw new RegraDeNegocioViolada(
          'SUBSTITUICAO_SEM_SUBSINDICO',
          // Cada contrato tem o seu texto (UF 4.4 no do síndico).
          ator.papel === 'sindico'
            ? 'Substituição indisponível: o condomínio não tem subsíndico.'
            : 'O condomínio não tem subsíndico com mandato vigente.',
        );
      }
      const sindico = await mandatoVigente(tx, c, SINDICOS, agora);
      if (!sindico) {
        throw new RegraDeNegocioViolada(
          'SUBSTITUICAO_SEM_SINDICO',
          'O condomínio não tem síndico com mandato vigente.',
        );
      }
      // A ausência não passa do mandato de nenhum dos dois.
      if ([sindico, sub].some((m) => m.fim && fimPrevisto > m.fim)) {
        throw invalido('fim_previsto');
      }
      const id = randomUUID();
      const dados = { mandato_sindico_id: sindico.id, mandato_subsindico_id: sub.id };
      await tx
        .insertInto('substituicao')
        .values({
          id,
          condominio_id: c,
          ...dados,
          inicio,
          fim_previsto: fimPrevisto,
          ativado_por_id: ator.usuarioId,
          motivo: e.motivo ?? null,
        })
        .execute()
        .catch(traduzir);
      await this.auditoria.registrar(tx, {
        condominioId: c,
        ator: { usuarioId: ator.usuarioId },
        papelEfetivo: ator.papel,
        acao: 'substituicao.ativar',
        entidadeTipo: 'substituicao',
        entidadeReferencia: id,
        depois: {
          ...dados,
          inicio: inicio.toISOString(),
          fim_previsto: fimPrevisto.toISOString(),
        },
        motivo: e.motivo ?? undefined,
        correlacaoOperacao: ator.correlacao,
      });
      return { status: 201, corpo: { id } };
    });
    return this.tenant.executar(ator, (tx) =>
      this.situacao(tx, ator, (corpo as { id: string }).id),
    );
  }

  /** Encerra a que a leitura mostra: a vigente volta agora; a agendada é cancelada (fim < inicio). */
  async desativar(ator: Ator, requisicao: Requisicao): Promise<SituacaoDaSubstituicao> {
    const c = ator.condominioId;
    await this.idempotencia.executar(ator, requisicao, async (tx) => {
      await travarVinculos(tx, c);
      const agora = this.relogio.agora();
      await this.exigirPapelAinda(tx, ator, agora);
      const atual = await this.emAberto(tx, c, agora);
      if (!atual) throw nenhumaAtiva();
      const gravado = await tx
        .updateTable('substituicao')
        .set({ fim: ateAgora(agora), desativado_por_id: ator.usuarioId })
        .where('condominio_id', '=', c)
        .where('id', '=', atual.id)
        .returning('fim')
        // Nenhuma linha: o prazo venceu entre a leitura e a escrita.
        .executeTakeFirst()
        .catch(traduzir);
      if (!gravado) throw nenhumaAtiva();
      await this.auditoria.registrar(tx, {
        condominioId: c,
        ator: { usuarioId: ator.usuarioId },
        papelEfetivo: ator.papel,
        acao: 'substituicao.desativar',
        entidadeTipo: 'substituicao',
        entidadeReferencia: atual.id,
        depois: { fim: gravado.fim!.toISOString() },
        correlacaoOperacao: ator.correlacao,
      });
      return { status: 200, corpo: { id: atual.id } };
    });
    return this.obter(ator);
  }

  /** O guard decidiu em outra transação: mandato ou acesso podem ter acabado até a trava. */
  private async exigirPapelAinda(tx: Transacao, ator: Ator, agora: Date) {
    if (ator.papel !== 'sindico') return this.papelDoAtor.exigirAinda(tx, ator);
    if (!(await this.ehSindico(tx, ator, agora))) throw new SemPermissao();
  }

  private ehSindico(tx: Transacao, ator: Ator, agora: Date) {
    return tx
      .selectFrom('mandato as m')
      .innerJoin('vinculo_condominio as vc', 'vc.id', 'm.vinculo_condominio_id')
      .where('m.condominio_id', '=', ator.condominioId)
      .where('vc.usuario_id', '=', ator.usuarioId)
      .where('m.funcao', 'in', SINDICOS)
      .where('m.inicio', '<=', agora)
      .where((eb) => eb.or([eb('m.fim', 'is', null), eb('m.fim', '>', agora)]))
      .select('m.id')
      .executeTakeFirst();
  }

  private emAberto(tx: Transacao, condominioId: string, agora: Date) {
    return tx
      .selectFrom('substituicao')
      .where('condominio_id', '=', condominioId)
      .where('fim', 'is', null)
      .where('fim_previsto', '>', agora)
      .orderBy('inicio')
      .select(['id', 'inicio'])
      .limit(1)
      .executeTakeFirst();
  }

  /** Com `id`, mostra aquela (a recém-criada); sem ele, a que está em aberto. */
  private async situacao(tx: Transacao, ator: Ator, id?: string): Promise<SituacaoDaSubstituicao> {
    const c = ator.condominioId;
    const agora = this.relogio.agora();
    const aberta = await this.emAberto(tx, c, agora);
    const mostrada = id ?? aberta?.id;
    // Do usuario só sai o nome. Os instantes saem como Date e viram texto ISO no JSON.
    const s =
      mostrada &&
      (await tx
        .selectFrom('substituicao as s')
        .innerJoin('mandato as m', 'm.id', 's.mandato_subsindico_id')
        .innerJoin('vinculo_condominio as vc', 'vc.id', 'm.vinculo_condominio_id')
        .innerJoin('usuario as b', 'b.id', 'vc.usuario_id')
        .innerJoin('usuario as a', 'a.id', 's.ativado_por_id')
        .where('s.condominio_id', '=', c)
        .where('s.id', '=', mostrada)
        .select([
          's.id',
          's.mandato_sindico_id',
          's.mandato_subsindico_id',
          's.inicio',
          's.fim_previsto',
          's.fim',
          's.motivo',
          'vc.id as vinculo_condominio_id',
          'b.nome as beneficiario_nome',
          'a.nome as ativado_por_nome',
        ])
        .executeTakeFirstOrThrow());
    let substituicao = null;
    if (s) {
      const { vinculo_condominio_id, beneficiario_nome, ativado_por_nome, ...campos } = s;
      substituicao = {
        ...campos,
        estado:
          s.fim || s.fim_previsto <= agora
            ? 'encerrada'
            : s.inicio > agora
              ? 'agendada'
              : 'vigente',
        beneficiario: { vinculo_condominio_id, nome: beneficiario_nome },
        ativado_por: { nome: ativado_por_nome },
      };
    }
    return {
      ativa: Boolean(aberta && aberta.inicio <= agora),
      subsindico_disponivel: Boolean(await mandatoVigente(tx, c, ['subsindico'], agora)),
      substituicao,
    } as unknown as SituacaoDaSubstituicao;
  }
}
