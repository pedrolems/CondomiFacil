// Contratos de locação: listar, cadastrar, renovar e encerrar (RN-CD-04, 20, 21; D5, D10, D12, D13,
// D15, D17). As mesmas regras valem para a administradora e para a autogestão.
import { Inject, Injectable } from '@nestjs/common';
import type { ComponentesAdministradora } from '@condomifacil/shared-types/administradora';
import {
  Conflito,
  RecursoNaoEncontrado,
  RegraDeNegocioViolada,
} from '../../../compartilhado/erros/index.js';
import { Idempotencia, type Requisicao } from '../../../compartilhado/idempotencia/index.js';
import { sql, TenantContext, type Transacao } from '../../../compartilhado/tenant/index.js';
import { dataLocal, dentroDaCarencia, diasDeCarencia, somarDias } from '../../acesso/index.js';
import { AuditoriaServico, type EntradaDeAuditoria } from '../../auditoria/index.js';
import { RELOGIO, type Relogio } from '../../autenticacao/index.js';
import { registrarConvite } from '../eventos/publicados/convite-de-acesso.js';
import { acharOuCriarConta, pessoaDoCorpo, vinculoVigente } from './conta.js';
import { data, recusarFuturo } from './datas.js';
import { invalido, texto, type Ator, type Pagina } from './estrutura.servico.js';
import {
  abrirEpisodios,
  abrirUnidade,
  ateAgora,
  contratoAberto,
  encerrarContrato,
  encerrarMoradia,
  encerrarSemLaco,
  gravarUnidade,
  habilitar,
  meiaNoite,
  momentoDoCondominio,
  terminarLocacao,
  travarUnidade,
  type Momento,
} from './unidade-em-uso.js';

type Esq = ComponentesAdministradora['schemas'];
export type Contrato = Esq['ContratoLocacaoAdministradora'];
export type EntradaDeContrato = Esq['ContratoLocacaoEntradaAdministradora'];
export type EntradaDeRenovacao = Esq['RenovarContratoEntradaAdministradora'];
export type EntradaDeEncerramento = Esq['EncerrarContratoEntradaAdministradora'];

export interface FiltrosDeContrato extends Pagina {
  unidadeId?: string;
  decrescente: boolean;
}

const datasInvalidas = (mensagem: string) =>
  new RegraDeNegocioViolada('CONTRATO_DATAS_INVALIDAS', mensagem);
const FIM_ANTES_DO_INICIO = 'A data de fim do contrato não pode ser anterior à de início.';
const jaEncerrado = () =>
  new Conflito('CONTRATO_ESTADO_INVALIDO', 'Este contrato já foi encerrado.');

/** Confere o que o contrato da API não expressa. */
function conferir(e: EntradaDeContrato) {
  const inicio = data('inicio_contratual', e.inicio_contratual);
  const fim = e.fim_contratual == null ? null : data('fim_contratual', e.fim_contratual);
  if (fim !== null && fim < inicio) throw datasInvalidas(FIM_ANTES_DO_INICIO);
  const inquilino = pessoaDoCorpo(e.inquilino, 'inquilino.');
  const vistos = new Set([inquilino.email]);
  const dependentes = (e.dependentes ?? []).map((d, i) => {
    const p = pessoaDoCorpo(d, `dependentes.${i}.`);
    if (vistos.has(p.email)) throw invalido(`dependentes.${i}.email`);
    vistos.add(p.email);
    return p;
  });
  return { inicio, fim, pessoas: [inquilino, ...dependentes] };
}

@Injectable()
export class ContratosServico {
  constructor(
    @Inject(TenantContext) private readonly tenant: TenantContext,
    @Inject(Idempotencia) private readonly idempotencia: Idempotencia,
    @Inject(AuditoriaServico) private readonly auditoria: AuditoriaServico,
    @Inject(RELOGIO) private readonly relogio: Relogio,
  ) {}

  listar(ator: Ator, f: FiltrosDeContrato): Promise<Contrato[]> {
    return this.tenant.executar(ator, async (tx) => {
      const { fuso } = await momentoDoCondominio(tx, ator.condominioId, this.relogio);
      const direcao = f.decrescente ? 'desc' : 'asc';
      let q = this.contratos(tx, ator, fuso)
        .orderBy('v.inicio_contratual', direcao)
        .orderBy('cl.id', direcao)
        .limit(f.limite + 1);
      if (f.unidadeId) q = q.where('cl.unidade_id', '=', f.unidadeId);
      if (f.depoisDe) {
        const ultimo = await this.contratos(tx, ator, fuso)
          .where('cl.id', '=', f.depoisDe)
          .executeTakeFirst();
        if (!ultimo) throw invalido('cursor');
        const depois = sql.raw(f.decrescente ? '<' : '>');
        q = q.where(sql<boolean>`(v.inicio_contratual, cl.id) ${depois}
          (${ultimo.inicio_contratual}::date, ${ultimo.id}::uuid)`);
      }
      return (await q.execute()).map(paraResposta);
    });
  }

  /** A guarda de idempotência fica só com o id: a resposta, que tem nome, é lida do banco. */
  async cadastrar(
    ator: Ator,
    requisicao: Requisicao,
    unidadeId: string,
    entrada: EntradaDeContrato,
  ): Promise<Contrato> {
    const d = conferir(entrada);
    const r = await this.idempotencia.executar(ator, requisicao, async (tx) => {
      await travarUnidade(tx, ator.condominioId, unidadeId);
      return { status: 201, corpo: { id: await this.registrar(tx, ator, unidadeId, d) } };
    });
    return this.obter(ator, (r.corpo as { id: string }).id);
  }

  async renovar(
    ator: Ator,
    requisicao: Requisicao,
    contratoId: string,
    e: EntradaDeRenovacao,
  ): Promise<Contrato> {
    const c = ator.condominioId;
    const fim = e.fim_contratual === null ? null : data('fim_contratual', e.fim_contratual);
    const motivo = e.motivo == null ? null : texto('motivo', e.motivo);
    await this.idempotencia.executar(ator, requisicao, async (tx) => {
      const { momento, contrato } = await this.travarContrato(tx, ator, contratoId);
      const { agora, fuso } = momento;
      if (contrato.encerrado_em) throw jaEncerrado();
      // Antes de abrir a unidade: a D6 encerraria o contrato e a recusa sairia com o outro texto.
      const atual = { encerradoEm: null, fimContratual: contrato.fim_exclusivo };
      if (!dentroDaCarencia(agora, fuso, atual, await diasDeCarencia(tx, agora))) {
        throw new Conflito(
          'CONTRATO_ESTADO_INVALIDO',
          'O prazo para renovar este contrato terminou. Cadastre um contrato novo.',
        );
      }
      await abrirUnidade(tx, this.auditoria, ator, contrato.unidade_id, momento);
      if (fim !== null && fim < contrato.inicio_contratual) {
        throw datasInvalidas(FIM_ANTES_DO_INICIO);
      }
      if (fim !== null && fim < dataLocal(agora, fuso)) {
        throw datasInvalidas('A nova data de fim não pode estar no passado.');
      }
      const numero = contrato.versao_numero + 1;
      const fimExclusivo = fim === null ? null : somarDias(fim, 1);
      await tx
        .insertInto('versao_locacao')
        .values({
          condominio_id: c,
          contrato_locacao_id: contratoId,
          numero,
          inicio_contratual: contrato.inicio_contratual,
          fim_contratual: fimExclusivo,
          registrado_por_id: ator.usuarioId,
          motivo,
        })
        .execute();
      await this.auditar(tx, ator, 'contrato.renovar', contratoId, {
        antes: {
          versao: contrato.versao_numero,
          fim_contratual: contrato.fim_exclusivo && somarDias(contrato.fim_exclusivo, -1),
        },
        depois: { versao: numero, fim_contratual: fim },
      });
      return { status: 200 };
    });
    return this.obter(ator, contratoId);
  }

  async encerrar(
    ator: Ator,
    requisicao: Requisicao,
    contratoId: string,
    e: EntradaDeEncerramento,
  ): Promise<Contrato> {
    const c = ator.condominioId;
    const dia = data('encerrado_em', e.encerrado_em);
    const motivo = e.motivo == null ? undefined : texto('motivo', e.motivo);
    await this.idempotencia.executar(ator, requisicao, async (tx) => {
      const { momento, contrato } = await this.travarContrato(tx, ator, contratoId);
      const { agora, fuso } = momento;
      if (contrato.encerrado_em) throw jaEncerrado();
      recusarFuturo(dia > dataLocal(agora, fuso));
      if (dia < contrato.inicio_contratual) {
        throw datasInvalidas(
          'A data de encerramento não pode ser anterior à de início do contrato.',
        );
      }
      await encerrarContrato(
        tx,
        c,
        contratoId,
        sql<Date>`least(${meiaNoite(somarDias(dia, 1), fuso)}, ${ateAgora(agora)})`,
      );
      await this.auditar(tx, ator, 'contrato.encerrar', contratoId, {
        depois: { unidade_id: contrato.unidade_id, encerrado_em: dia },
        motivo,
      });
      // Depois do encerramento: se ele já põe a saída além da carência, a D6 grava com essa data.
      await abrirUnidade(tx, this.auditoria, ator, contrato.unidade_id, momento);
      return { status: 200 };
    });
    return this.obter(ator, contratoId);
  }

  private async registrar(
    tx: Transacao,
    ator: Ator,
    unidadeId: string,
    d: ReturnType<typeof conferir>,
  ): Promise<string> {
    const c = ator.condominioId;
    const momento = await momentoDoCondominio(tx, c, this.relogio);
    const { agora, fuso } = momento;
    // Aqui dentro, e não em `conferir`: o reenvio em outro dia devolve o que já foi cadastrado.
    const hoje = dataLocal(agora, fuso);
    recusarFuturo(d.inicio > hoje);
    if (d.fim !== null && d.fim < hoje) {
      throw datasInvalidas('A data de fim do contrato não pode estar no passado.');
    }
    const unidade = (await abrirUnidade(tx, this.auditoria, ator, unidadeId, momento))!;
    const aberto = await contratoAberto(tx, c, unidadeId, momento);
    if (aberto?.vigente) {
      throw new Conflito(
        'CONTRATO_ATIVO_JA_EXISTE',
        'Esta unidade já tem um contrato de locação ativo.',
      );
    }
    const { sairam, saida } = await terminarLocacao(tx, c, unidadeId, momento, aberto);
    // O proprietário residente vira não residente: os vínculos dele e dos dependentes ficam.
    await encerrarMoradia(tx, c, unidadeId, ateAgora(agora));

    // Contas e vínculos em ordem de e-mail: dois cadastros com as mesmas pessoas não se travam.
    const vinculos = new Map<string, { usuarioId: string; vinculoId: string }>();
    for (const p of [...d.pessoas].sort((a, b) => (a.email < b.email ? -1 : 1))) {
      const { id: usuarioId } = await acharOuCriarConta(tx, p.nome, p.email);
      const vinculoId = await vinculoVigente(tx, ator, usuarioId, agora);
      const jaNaUnidade = await tx
        .selectFrom('vinculo_unidade')
        .where('condominio_id', '=', c)
        .where('unidade_id', '=', unidadeId)
        .where('vinculo_condominio_id', '=', vinculoId)
        .where('fim', 'is', null)
        .select('id')
        .executeTakeFirst();
      if (jaNaUnidade) throw new Conflito();
      vinculos.set(p.email, { usuarioId, vinculoId });
    }
    const pessoas = d.pessoas.map((p) => vinculos.get(p.email)!);

    // O início nunca fica depois de agora, e permite encerrar em qualquer dia desde o contratual.
    const { id: contratoId } = await tx
      .insertInto('contrato_locacao')
      .values({
        condominio_id: c,
        unidade_id: unidadeId,
        inquilino_vinculo_id: pessoas[0]!.vinculoId,
        inicio: sql<Date>`least(${meiaNoite(d.inicio, fuso)}, ${ateAgora(agora)})`,
      })
      .returning('id')
      .executeTakeFirstOrThrow();
    await tx
      .insertInto('versao_locacao')
      .values({
        condominio_id: c,
        contrato_locacao_id: contratoId,
        numero: 1,
        inicio_contratual: d.inicio,
        fim_contratual: d.fim === null ? null : somarDias(d.fim, 1),
        registrado_por_id: ator.usuarioId,
      })
      .execute();
    const ids: string[] = [];
    for (const { vinculoId } of pessoas) {
      const { id } = await tx
        .insertInto('vinculo_unidade')
        .values({
          condominio_id: c,
          vinculo_condominio_id: vinculoId,
          unidade_id: unidadeId,
          tipo: ids.length ? 'dependente' : 'inquilino',
          inicio: ateAgora(agora),
          contrato_locacao_id: contratoId,
          responsavel_vinculo_id: ids[0] ?? null,
        })
        .returning('id')
        .executeTakeFirstOrThrow();
      ids.push(id);
    }
    await habilitar(tx, ator, unidadeId, ids[0]!, agora);
    await abrirEpisodios(tx, c, ids, agora);
    await gravarUnidade(tx, c, unidadeId, {
      situacao_ocupacao: 'alugada',
      regularizacao_pendente: false,
    });
    // Por último: quem saiu e voltou neste contrato mantém o vínculo com o condomínio.
    await encerrarSemLaco(tx, c, sairam, saida);
    await this.auditar(tx, ator, 'contrato.cadastrar', contratoId, {
      antes: { situacao_ocupacao: unidade.situacao_ocupacao },
      depois: {
        unidade_id: unidadeId,
        situacao_ocupacao: 'alugada',
        versao: 1,
        inicio_contratual: d.inicio,
        fim_contratual: d.fim,
        usuarios: pessoas.map((p) => p.usuarioId),
        vinculos_unidade: ids,
        saidas: sairam.map((v) => v.id),
      },
    });
    for (const { vinculoId } of pessoas) await registrarConvite(tx, c, vinculoId);
    return contratoId;
  }

  /** Bloqueia a unidade do contrato e relê o contrato já com o bloqueio. */
  private async travarContrato(tx: Transacao, ator: Ator, contratoId: string) {
    const achado = await tx
      .selectFrom('contrato_locacao')
      .where('condominio_id', '=', ator.condominioId)
      .where('id', '=', contratoId)
      .select('unidade_id')
      .executeTakeFirst();
    if (!achado) throw new RecursoNaoEncontrado();
    await travarUnidade(tx, ator.condominioId, achado.unidade_id);
    const momento = await momentoDoCondominio(tx, ator.condominioId, this.relogio);
    const contrato = await this.contratos(tx, ator, momento.fuso)
      .where('cl.id', '=', contratoId)
      .executeTakeFirstOrThrow();
    return { momento, contrato };
  }

  private obter(ator: Ator, id: string): Promise<Contrato> {
    return this.tenant.executar(ator, async (tx) => {
      const { fuso }: Momento = await momentoDoCondominio(tx, ator.condominioId, this.relogio);
      return paraResposta(
        await this.contratos(tx, ator, fuso).where('cl.id', '=', id).executeTakeFirstOrThrow(),
      );
    });
  }

  /** Contrato com a última versão e o nome do inquilino. */
  private contratos(tx: Transacao, ator: Ator, fuso: string) {
    return tx
      .selectFrom('contrato_locacao as cl')
      .innerJoin('versao_locacao as v', (join) =>
        join.onRef('v.contrato_locacao_id', '=', 'cl.id')
          .on(sql<boolean>`v.numero = (select max(n.numero) from condomifacil.versao_locacao n
            where n.contrato_locacao_id = cl.id)`),
      )
      .innerJoin('vinculo_condominio as vc', 'vc.id', 'cl.inquilino_vinculo_id')
      .innerJoin('usuario as u', 'u.id', 'vc.usuario_id')
      .where('cl.condominio_id', '=', ator.condominioId)
      .select([
        'cl.id',
        'cl.unidade_id',
        'cl.inquilino_vinculo_id',
        'u.nome as inquilino_nome',
        'v.numero as versao_numero',
        sql<string>`v.inicio_contratual::text`.as('inicio_contratual'),
        sql<string | null>`v.fim_contratual::text`.as('fim_exclusivo'),
        // Data do instante imediatamente anterior: um dia passado é gravado como o início do seguinte.
        sql<string | null>`((cl.encerrado_em - interval '1 microsecond')
          at time zone ${fuso})::date::text`.as('encerrado_em'),
      ]);
  }

  private auditar(
    tx: Transacao,
    ator: Ator,
    acao: string,
    contratoId: string,
    dados: Pick<EntradaDeAuditoria, 'antes' | 'depois' | 'motivo'>,
  ) {
    return this.auditoria.registrar(tx, {
      condominioId: ator.condominioId,
      ator: { usuarioId: ator.usuarioId },
      papelEfetivo: ator.papel,
      acao,
      entidadeTipo: 'contrato_locacao',
      entidadeReferencia: contratoId,
      correlacaoOperacao: ator.correlacao,
      ...dados,
    });
  }
}

function paraResposta({
  fim_exclusivo,
  ...c
}: Omit<Contrato, 'fim_contratual'> & { fim_exclusivo: string | null }): Contrato {
  return { ...c, fim_contratual: fim_exclusivo && somarDias(fim_exclusivo, -1) };
}
