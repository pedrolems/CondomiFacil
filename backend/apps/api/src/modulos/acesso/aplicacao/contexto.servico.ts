import { Inject, Injectable } from '@nestjs/common';
import { sql, TenantContext, type Transacao } from '../../../compartilhado/tenant/index.js';
import { RELOGIO, type Relogio } from '../../autenticacao/index.js';
import { dataLocal, dentroDaCarencia } from '../dominio/carencia.js';
import {
  INTERFACE_DO_PAPEL,
  type ContextoDoCondominio,
  type Papel,
  type PapelEfetivo,
  type UnidadeDoContexto,
} from '../dominio/contexto.js';
import {
  FONTE_PAPEL_ADMINISTRADORA,
  type FontePapelAdministradora,
} from '../portas/fonte-papel-administradora.js';
import { FONTE_PAPEL_SUPORTE, type FontePapelSuporte } from '../portas/fonte-papel-suporte.js';

const CARENCIA = 'locacao.carencia_fim_contrato_dias';

const efetivo = (
  papel: Papel,
  funcao_mandato: PapelEfetivo['funcao_mandato'] = null,
  em_substituicao: boolean | null = null,
): PapelEfetivo => ({
  papel,
  interface: INTERFACE_DO_PAPEL[papel],
  funcao_mandato,
  em_substituicao,
});

/**
 * Papéis e unidades do titular hoje. Sem cache, por decisão (E15, revista em 28/12/2026):
 * a perda de acesso vale na requisição seguinte.
 */
@Injectable()
export class ContextoServico {
  constructor(
    @Inject(TenantContext) private readonly tenant: TenantContext,
    @Inject(RELOGIO) private readonly relogio: Relogio,
    @Inject(FONTE_PAPEL_ADMINISTRADORA)
    private readonly administradora: FontePapelAdministradora,
    @Inject(FONTE_PAPEL_SUPORTE) private readonly suporte: FontePapelSuporte,
  ) {}

  /** null: nenhum papel no condomínio. É o que o guard usa: suporte só com acesso aberto. */
  resolver(usuarioId: string, condominioId: string): Promise<ContextoDoCondominio | null> {
    return this.montar(usuarioId, condominioId, false);
  }

  private montar(
    usuarioId: string,
    condominioId: string,
    suporteSemAcesso: boolean,
  ): Promise<ContextoDoCondominio | null> {
    const agora = this.relogio.agora();
    return this.tenant.executar({ condominioId, usuarioId }, async (tx) => {
      // O vínculo é opcional: administradora e suporte entram sem morar nem trabalhar ali.
      const c = await tx
        .selectFrom('condominio as c')
        .leftJoin('vinculo_condominio as vc', (j) =>
          j
            .onRef('vc.condominio_id', '=', 'c.id')
            .on('vc.usuario_id', '=', usuarioId)
            .on('vc.inicio', '<=', agora)
            .on('vc.fim', 'is', null),
        )
        .where('c.id', '=', condominioId)
        .select(['vc.id as vinculo_id', 'c.nome', 'c.modalidade_gestao', 'c.fuso_horario'])
        .executeTakeFirst();
      if (!c) return null;

      const vinculoId = c.vinculo_id;
      const unidades = vinculoId
        ? (await unidadesDosVinculos(tx, [vinculoId], c.fuso_horario, agora))
            // eslint-disable-next-line @typescript-eslint/no-unused-vars -- só sai do resultado
            .map(({ vinculo_condominio_id, ...u }) => u)
        : [];
      const papeis: PapelEfetivo[] = [];
      for (const p of ['morador', 'proprietario_nao_residente'] as const) {
        if (unidades.some((u) => u.papel === p)) papeis.push(efetivo(p));
      }
      if (vinculoId) {
        const autogestao = c.modalidade_gestao === 'autogestao_essencial';
        papeis.push(...(await this.mandatos(tx, condominioId, vinculoId, autogestao, agora)));

        const funcionario = await tx
          .selectFrom('funcionario')
          .where('vinculo_condominio_id', '=', vinculoId)
          // Desligamento não aceita data futura (RN-CD-08): preenchido = já saiu.
          .where('desligado_em', 'is', null)
          .where(sql<boolean>`admitido_em <= ${dataLocal(agora, c.fuso_horario)}::date`)
          .select('setor')
          .executeTakeFirst();
        if (funcionario?.setor === 'portaria' || funcionario?.setor === 'limpeza') {
          papeis.push(efetivo(funcionario.setor));
        }
      }
      if (await this.administradora.ehDaAdministradora(tx, usuarioId, condominioId, agora)) {
        papeis.push(efetivo('administradora'));
      }
      const suporte = await this.suporte.situacaoDoSuporte(tx, usuarioId, condominioId, agora);
      if (suporte === 'com_acesso' || (suporte === 'autorizado' && suporteSemAcesso)) {
        papeis.push(efetivo('suporte'));
      }
      if (!papeis.length) return null;
      return {
        condominioId,
        condominioNome: c.nome,
        fusoHorario: c.fuso_horario,
        vinculoCondominioId: vinculoId,
        modalidadeGestao: c.modalidade_gestao as ContextoDoCondominio['modalidadeGestao'],
        papeis,
        unidades,
      };
    });
  }

  /**
   * Até `limite` + 1 contextos ordenados por condomínio. Condomínio sem `modalidade_gestao` fica de
   * fora: o contrato não admite nulo (quem a preenche é a criação do condomínio, RM-22).
   */
  async listar(
    usuarioId: string,
    limite: number,
    depoisDe?: string,
  ): Promise<ContextoDoCondominio[]> {
    // Só candidatos: quem decide o papel é `montar`. Sem condomínio aberto, a RLS mostra ao titular
    // as próprias linhas e as administrações vigentes da sua administradora.
    const candidatos = await this.tenant.executarComoUsuario({ usuarioId }, (tx) => {
      const agora = this.relogio.agora();
      const origens = tx
        .selectFrom('vinculo_condominio')
        .where('usuario_id', '=', usuarioId)
        .where('inicio', '<=', agora)
        .where('fim', 'is', null)
        .select('condominio_id')
        .union(
          tx
            .selectFrom('administracao_condominio')
            .where('inicio', '<=', agora)
            .where('fim', 'is', null)
            .select('condominio_id'),
        )
        .union(
          tx
            .selectFrom('autorizacao_suporte')
            .where('usuario_id', '=', usuarioId)
            .where('inicio', '<=', agora)
            .where('fim', 'is', null)
            .select('condominio_id'),
        );
      let q = tx.selectFrom(origens.as('o')).select('condominio_id').orderBy('condominio_id');
      if (depoisDe) q = q.where('condominio_id', '>', depoisDe);
      return q.execute();
    });
    const itens: ContextoDoCondominio[] = [];
    for (const { condominio_id } of candidatos) {
      const c = await this.montar(usuarioId, condominio_id, true);
      if (c?.modalidadeGestao) itens.push(c);
      if (itens.length > limite) break;
    }
    return itens;
  }

  private async mandatos(
    tx: Transacao,
    condominioId: string,
    vinculoId: string,
    autogestao: boolean,
    agora: Date,
  ): Promise<PapelEfetivo[]> {
    const vigentes = await tx
      .selectFrom('mandato')
      .where('vinculo_condominio_id', '=', vinculoId)
      .where('inicio', '<=', agora)
      .where((eb) => eb.or([eb('fim', 'is', null), eb('fim', '>', agora)]))
      .orderBy('funcao')
      .select(['id', 'funcao'])
      .execute();

    const papeis: PapelEfetivo[] = [];
    for (const m of vigentes) {
      const funcao = m.funcao as NonNullable<PapelEfetivo['funcao_mandato']>;
      if (funcao === 'conselho_fiscal') papeis.push(efetivo('conselho_fiscal', funcao));
      else if (funcao !== 'subsindico') papeis.push(efetivo('sindico', funcao));
      else {
        // Substituição vigente, sem retorno e com o mandato do síndico ainda vigente.
        const substituindo = await tx
          .selectFrom('substituicao as s')
          .innerJoin('mandato as t', 't.id', 's.mandato_sindico_id')
          .where('s.mandato_subsindico_id', '=', m.id)
          .where('s.inicio', '<=', agora)
          .where('s.fim_previsto', '>', agora)
          .where('s.fim', 'is', null)
          .where('t.inicio', '<=', agora)
          .where((eb) => eb.or([eb('t.fim', 'is', null), eb('t.fim', '>', agora)]))
          .select('s.id')
          .executeTakeFirst();
        // Na autogestão a vacância exige comprovação (RM-22).
        const assume =
          substituindo !== undefined ||
          (!autogestao && (await vagoPorEncerramento(tx, condominioId, agora)));
        papeis.push(efetivo('subsindico', funcao, assume));
      }
    }
    return papeis;
  }
}

/**
 * D29: o último síndico que chegou a valer (período não vazio) foi encerrado antes do prazo. Fim
 * natural e cancelado não contam; um novo mandato que comece passa a ser o último.
 */
async function vagoPorEncerramento(
  tx: Transacao,
  condominioId: string,
  agora: Date,
): Promise<boolean> {
  const ultimo = await tx
    .selectFrom('mandato')
    .where('condominio_id', '=', condominioId)
    .where('funcao', 'in', ['sindico_morador', 'sindico_profissional'])
    .where('inicio', '<=', agora)
    .where((eb) => eb.or([eb('fim', 'is', null), eb('fim', '>', eb.ref('inicio'))]))
    .orderBy('inicio', 'desc')
    .select(['fim', 'encerramento_motivo'])
    .limit(1)
    .executeTakeFirst();
  // O encerramento não aceita data futura: com motivo, o fim já passou.
  return Boolean(ultimo?.encerramento_motivo && ultimo.fim! <= agora);
}

/** Unidades a que os vínculos dão acesso hoje: a carência e o D14 valem na leitura, sem gravar. */
export async function unidadesDosVinculos(
  tx: Transacao,
  vinculoIds: string[],
  fuso: string,
  agora: Date,
): Promise<(UnidadeDoContexto & { vinculo_condominio_id: string })[]> {
  if (!vinculoIds.length) return [];
  const linhas = await tx
    .selectFrom('vinculo_unidade as vu')
    .innerJoin('unidade as u', 'u.id', 'vu.unidade_id')
    .leftJoin('bloco as b', 'b.id', 'u.bloco_id')
    .leftJoin('contrato_locacao as cl', 'cl.id', 'vu.contrato_locacao_id')
    .where('vu.vinculo_condominio_id', 'in', vinculoIds)
    .where('vu.inicio', '<=', agora)
    // Fim gravado corta na hora, sem carência (mudança registrada).
    .where('vu.fim', 'is', null)
    // Sem contrato: dependente do proprietário só enquanto o dono reside (RN-CD-19). Com contrato:
    // só na unidade alugada, com versão, e o encerrado cede ao novo contrato ativo (D5).
    .where(
      sql<boolean>`case
        when vu.contrato_locacao_id is null then
          vu.tipo <> 'dependente' or u.situacao_ocupacao = 'residida_pelo_proprietario'
        else
          u.situacao_ocupacao = 'alugada'
          and exists (select 1 from condomifacil.versao_locacao v
            where v.contrato_locacao_id = cl.id)
          and (cl.encerrado_em is null or not exists (select 1
            from condomifacil.contrato_locacao novo
            where novo.unidade_id = vu.unidade_id and novo.encerrado_em is null))
        end`,
    )
    // Dependente cai junto com o vínculo do responsável.
    .where(
      sql<boolean>`not exists (select 1 from condomifacil.vinculo_unidade r
        where r.id = vu.responsavel_vinculo_id and r.fim is not null)`,
    )
    .orderBy('vu.unidade_id')
    .select([
      'vu.vinculo_condominio_id',
      'vu.unidade_id',
      'vu.tipo',
      'vu.contrato_locacao_id',
      'u.identificacao',
      'u.situacao_ocupacao',
      'b.nome as bloco_nome',
      'cl.encerrado_em',
      sql<string | null>`(select v.fim_contratual::text from condomifacil.versao_locacao v
        where v.contrato_locacao_id = cl.id order by v.numero desc limit 1)`.as('fim_contratual'),
      sql<boolean>`exists (select 1 from condomifacil.habilitacao_unidade h
        where h.vinculo_unidade_id = vu.id and h.inicio <= ${agora} and h.fim is null)`.as(
        'habilitado',
      ),
    ])
    .execute();

  const dias = linhas.some((l) => l.contrato_locacao_id) ? await diasDeCarencia(tx, agora) : 0;
  return linhas
    .filter(
      (l) =>
        !l.contrato_locacao_id ||
        dentroDaCarencia(
          agora,
          fuso,
          { encerradoEm: l.encerrado_em, fimContratual: l.fim_contratual },
          dias,
        ),
    )
    .map((l) => ({
      vinculo_condominio_id: l.vinculo_condominio_id,
      unidade_id: l.unidade_id,
      identificacao: l.identificacao,
      bloco_nome: l.bloco_nome,
      tipo_vinculo: l.tipo as UnidadeDoContexto['tipo_vinculo'],
      morador_habilitado: l.habilitado,
      papel:
        l.tipo === 'proprietario_representante' &&
        l.situacao_ocupacao !== 'residida_pelo_proprietario'
          ? 'proprietario_nao_residente'
          : 'morador',
    }));
}

export async function diasDeCarencia(tx: Transacao, agora: Date): Promise<number> {
  const proprio = await tx
    .selectFrom('parametro_condominio as p')
    .innerJoin('parametro_definicao as d', 'd.id', 'p.definicao_id')
    .where('d.chave', '=', CARENCIA)
    .where('p.vigente_desde', '<=', agora)
    .orderBy('p.vigente_desde', 'desc')
    .select('p.valor_json')
    .limit(1)
    .executeTakeFirst();
  const valor =
    proprio ??
    (await tx
      .selectFrom('parametro_padrao as p')
      .innerJoin('parametro_definicao as d', 'd.id', 'p.definicao_id')
      .where('d.chave', '=', CARENCIA)
      .where('p.vigente_desde', '<=', agora)
      .orderBy('p.vigente_desde', 'desc')
      .select('p.valor_json')
      .limit(1)
      .executeTakeFirstOrThrow());
  return Number(valor.valor_json);
}
