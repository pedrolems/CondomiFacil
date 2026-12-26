// Ocupação da unidade: morador habilitado, mudança, desocupação e retorno do proprietário (RN-CD-04,
// 07, 18, 20, 21, 24, 25). As mesmas regras valem para a administradora e para a autogestão.
import { Inject, Injectable } from '@nestjs/common';
import type { ComponentesAdministradora } from '@condomifacil/shared-types/administradora';
import { Conflito, RegraDeNegocioViolada } from '../../../compartilhado/erros/index.js';
import { Idempotencia, type Requisicao } from '../../../compartilhado/idempotencia/index.js';
import { sql, TenantContext, type Transacao } from '../../../compartilhado/tenant/index.js';
import { dataLocal, somarDias } from '../../acesso/index.js';
import { AuditoriaServico, type EntradaDeAuditoria } from '../../auditoria/index.js';
import { RELOGIO, type Relogio } from '../../autenticacao/index.js';
import { instante, recusarFuturo } from './datas.js';
import {
  EstruturaServico,
  invalido,
  texto,
  uuidDoCorpo,
  type Ator,
  type Unidade,
} from './estrutura.servico.js';
import {
  abrirEpisodios,
  abrirUnidade,
  ateAgora,
  contratoAberto,
  encerrarContrato,
  encerrarMoradia,
  encerrarSemLaco,
  encerrarVinculos,
  gravarUnidade,
  habilitar,
  meiaNoite,
  momentoDoCondominio,
  terminarLocacao,
  travarUnidade,
  type Momento,
} from './unidade-em-uso.js';

type Esq = ComponentesAdministradora['schemas'];
export type EntradaDeHabilitado = Esq['DefinirMoradorHabilitadoAdministradora'];
export type EntradaDeMudanca = Esq['MudancaMoradorEntradaAdministradora'];
export type EntradaDeDesocupacao = Esq['DesocuparUnidadeAdministradora'];
export type EntradaDeRetorno = Esq['RetornoProprietarioAdministradora'];
export type Mudanca = Esq['MudancaMoradorAdministradora'];

@Injectable()
export class OcupacaoServico {
  constructor(
    @Inject(TenantContext) private readonly tenant: TenantContext,
    @Inject(Idempotencia) private readonly idempotencia: Idempotencia,
    @Inject(AuditoriaServico) private readonly auditoria: AuditoriaServico,
    @Inject(EstruturaServico) private readonly estrutura: EstruturaServico,
    @Inject(RELOGIO) private readonly relogio: Relogio,
  ) {}

  async definirHabilitado(ator: Ator, unidadeId: string, e: EntradaDeHabilitado): Promise<Unidade> {
    const c = ator.condominioId;
    const id = uuidDoCorpo('vinculo_unidade_id', e.vinculo_unidade_id);
    const inicio = e.inicio === undefined ? undefined : instante('inicio', e.inicio);
    await this.tenant.executar(ator, async (tx) => {
      // Lido antes do bloqueio: se outro pedido trocar enquanto este espera, é conflito (C21-12).
      const visto = await this.habilitado(tx, ator, unidadeId);
      await travarUnidade(tx, c, unidadeId);
      if ((await this.habilitado(tx, ator, unidadeId)) !== visto) throw new Conflito();
      const { momento, situacao } = await this.abrir(tx, ator, unidadeId);
      recusarFuturo(!!inicio && inicio > momento.agora);
      if (situacao === 'desocupada') {
        throw new RegraDeNegocioViolada(
          'UNIDADE_DESOCUPADA_SEM_MORADOR_HABILITADO',
          'Unidade desocupada não tem morador habilitado. Cadastre o inquilino ou o retorno do proprietário primeiro.',
        );
      }
      await this.exigirVinculo(
        tx,
        ator,
        unidadeId,
        id,
        situacao === 'alugada' ? 'inquilino' : 'proprietario_representante',
      );
      const anterior = await this.habilitado(tx, ator, unidadeId);
      if (anterior === id) return;
      const desde = inicio ?? momento.agora;
      await tx
        .updateTable('habilitacao_unidade')
        .set({ fim: sql<Date>`greatest(inicio, ${ateAgora(desde)})` })
        .where('condominio_id', '=', c)
        .where('unidade_id', '=', unidadeId)
        .where('fim', 'is', null)
        .execute();
      await habilitar(tx, ator, unidadeId, id, desde);
      await abrirEpisodios(tx, c, [id], desde);
      await gravarUnidade(tx, c, unidadeId, { regularizacao_pendente: false });
      await this.auditar(tx, ator, 'unidade.definir_habilitado', unidadeId, {
        antes: { vinculo_unidade_id: anterior ?? null },
        depois: { vinculo_unidade_id: id, desde: desde.toISOString() },
      });
    });
    return this.estrutura.obterUnidade(ator, unidadeId);
  }

  async registrarMudanca(
    ator: Ator,
    requisicao: Requisicao,
    unidadeId: string,
    e: EntradaDeMudanca,
  ): Promise<Mudanca> {
    const c = ator.condominioId;
    const id = uuidDoCorpo('vinculo_unidade_id', e.vinculo_unidade_id);
    const saidaEm = instante('saida_em', e.saida_em);
    const motivo = e.motivo == null ? undefined : texto('motivo', e.motivo);
    const jaSaiu = () =>
      new Conflito('VINCULO_ESTADO_INVALIDO', 'Este morador já saiu da unidade.');

    const r = await this.idempotencia.executar(ator, requisicao, async (tx) => {
      await travarUnidade(tx, c, unidadeId);
      const vinculo = () =>
        tx
          .selectFrom('vinculo_unidade')
          .where('condominio_id', '=', c)
          .where('unidade_id', '=', unidadeId)
          .where('id', '=', id)
          .select(['id', 'tipo', 'fim', 'vinculo_condominio_id', 'contrato_locacao_id'])
          .executeTakeFirst();
      const antes = await vinculo();
      if (!antes) throw invalido('vinculo_unidade_id');
      if (antes.fim) throw jaSaiu();
      const { momento } = await this.abrir(tx, ator, unidadeId);
      // A própria abertura tirou este morador (D6): a saída fica gravada e a resposta é o 409.
      if ((await vinculo())!.fim) return { status: 409 };
      recusarFuturo(saidaEm > momento.agora);

      const dependentes = await tx
        .selectFrom('vinculo_unidade')
        .where('condominio_id', '=', c)
        .where('responsavel_vinculo_id', '=', id)
        .where('fim', 'is', null)
        .select(['id', 'vinculo_condominio_id'])
        .execute();
      const sairam = [antes, ...dependentes];
      const ids = sairam.map((v) => v.id);
      if (antes.tipo === 'inquilino') {
        await this.encerrarNaMudanca(tx, ator, antes.contrato_locacao_id!, saidaEm, momento);
      }
      const eraHabilitado = (await this.habilitado(tx, ator, unidadeId)) === id;
      await encerrarVinculos(tx, c, ids, ateAgora(saidaEm));
      await encerrarSemLaco(tx, c, sairam, ateAgora(saidaEm));
      await gravarUnidade(tx, c, unidadeId, eraHabilitado ? { regularizacao_pendente: true } : {});
      await this.auditar(tx, ator, 'unidade.registrar_mudanca', unidadeId, {
        depois: {
          vinculos_unidade: ids,
          contrato_id: antes.tipo === 'inquilino' ? antes.contrato_locacao_id : null,
          saida_em: saidaEm.toISOString(),
        },
        motivo,
      });
      const corpo: Mudanca = {
        unidade_id: unidadeId,
        acesso_desativado: true,
        // Reservas e visitas ainda não existem (C21-06).
        reservas_futuras_canceladas: 0,
        visitas_recorrentes_encerradas: 0,
        unidade_sem_morador_habilitado: !(await this.habilitado(tx, ator, unidadeId)),
      };
      return { status: 201, corpo };
    });
    if (r.status === 409) throw jaSaiu();
    return r.corpo as Mudanca;
  }

  async desocupar(
    ator: Ator,
    requisicao: Requisicao,
    unidadeId: string,
    e: EntradaDeDesocupacao,
  ): Promise<Unidade> {
    const c = ator.condominioId;
    const desde = instante('desde', e.desde);
    await this.idempotencia.executar(ator, requisicao, async (tx) => {
      await travarUnidade(tx, c, unidadeId);
      const { momento, situacao } = await this.abrir(tx, ator, unidadeId);
      recusarFuturo(desde > momento.agora);
      if (situacao === 'desocupada') return { status: 200 };
      const aberto = await contratoAberto(tx, c, unidadeId, momento);
      if (aberto?.vigente) {
        throw new RegraDeNegocioViolada(
          'UNIDADE_COM_CONTRATO_ATIVO',
          'Encerre o contrato de locação antes de marcar a unidade como desocupada.',
        );
      }
      const { sairam, saida } = await terminarLocacao(tx, c, unidadeId, momento, aberto, desde);
      await encerrarSemLaco(tx, c, sairam, saida);
      // O vínculo do proprietário e dos dependentes dele continua (D14); só a moradia acaba.
      await encerrarMoradia(tx, c, unidadeId, ateAgora(desde));
      await gravarUnidade(tx, c, unidadeId, {
        situacao_ocupacao: 'desocupada',
        regularizacao_pendente: false,
      });
      await this.auditar(tx, ator, 'unidade.desocupar', unidadeId, {
        antes: { situacao_ocupacao: situacao },
        depois: {
          situacao_ocupacao: 'desocupada',
          desde: desde.toISOString(),
          vinculos_unidade: sairam.map((v) => v.id),
        },
      });
      return { status: 200 };
    });
    return this.estrutura.obterUnidade(ator, unidadeId);
  }

  async retornar(
    ator: Ator,
    requisicao: Requisicao,
    unidadeId: string,
    e: EntradaDeRetorno,
  ): Promise<Unidade> {
    const c = ator.condominioId;
    const id = uuidDoCorpo('vinculo_unidade_id', e.vinculo_unidade_id);
    const inicio = e.inicio === undefined ? undefined : instante('inicio', e.inicio);
    await this.idempotencia.executar(ator, requisicao, async (tx) => {
      await travarUnidade(tx, c, unidadeId);
      const { momento, situacao } = await this.abrir(tx, ator, unidadeId);
      recusarFuturo(!!inicio && inicio > momento.agora);
      await this.exigirVinculo(tx, ator, unidadeId, id, 'proprietario_representante');
      const anterior = await this.habilitado(tx, ator, unidadeId);
      if (situacao === 'residida_pelo_proprietario' && anterior === id) return { status: 200 };
      const aberto = await contratoAberto(tx, c, unidadeId, momento);
      if (aberto?.vigente) {
        throw new RegraDeNegocioViolada(
          'UNIDADE_COM_INQUILINO_ATIVO',
          'Encerre o contrato do inquilino antes do retorno do proprietário.',
        );
      }
      const desde = inicio ?? momento.agora;
      const { sairam, saida } = await terminarLocacao(tx, c, unidadeId, momento, aberto, desde);
      await encerrarSemLaco(tx, c, sairam, saida);
      await habilitar(tx, ator, unidadeId, id, desde);
      const dependentes = await tx
        .selectFrom('vinculo_unidade')
        .where('condominio_id', '=', c)
        .where('responsavel_vinculo_id', '=', id)
        .where('fim', 'is', null)
        .select('id')
        .execute();
      await abrirEpisodios(tx, c, [id, ...dependentes.map((d) => d.id)], desde);
      await gravarUnidade(tx, c, unidadeId, {
        situacao_ocupacao: 'residida_pelo_proprietario',
        regularizacao_pendente: false,
      });
      await this.auditar(tx, ator, 'unidade.retorno_do_proprietario', unidadeId, {
        antes: { situacao_ocupacao: situacao },
        depois: {
          situacao_ocupacao: 'residida_pelo_proprietario',
          vinculo_unidade_id: id,
          desde: desde.toISOString(),
          saidas: sairam.map((v) => v.id),
        },
      });
      return { status: 200 };
    });
    return this.estrutura.obterUnidade(ator, unidadeId);
  }

  /** Momento lido depois do bloqueio, para nunca ficar atrás do que o pedido anterior gravou. */
  private async abrir(tx: Transacao, ator: Ator, unidadeId: string) {
    const momento = await momentoDoCondominio(tx, ator.condominioId, this.relogio);
    const unidade = await abrirUnidade(tx, this.auditoria, ator, unidadeId, momento);
    return { momento, situacao: unidade!.situacao_ocupacao };
  }

  private async habilitado(tx: Transacao, ator: Ator, unidadeId: string) {
    const h = await tx
      .selectFrom('habilitacao_unidade')
      .where('condominio_id', '=', ator.condominioId)
      .where('unidade_id', '=', unidadeId)
      .where('fim', 'is', null)
      .select('vinculo_unidade_id')
      .executeTakeFirst();
    return h?.vinculo_unidade_id;
  }

  private async exigirVinculo(
    tx: Transacao,
    ator: Ator,
    unidadeId: string,
    id: string,
    tipo: string,
  ) {
    const v = await tx
      .selectFrom('vinculo_unidade')
      .where('condominio_id', '=', ator.condominioId)
      .where('unidade_id', '=', unidadeId)
      .where('id', '=', id)
      .where('tipo', '=', tipo)
      .where('fim', 'is', null)
      .select('id')
      .executeTakeFirst();
    if (!v) throw invalido('vinculo_unidade_id');
  }

  /** D11 e D16: o contrato acaba no dia da saída, ou no do vencimento se veio antes. */
  private async encerrarNaMudanca(
    tx: Transacao,
    ator: Ator,
    contratoId: string,
    saidaEm: Date,
    { agora, fuso }: Momento,
  ) {
    const versao = await tx
      .selectFrom('versao_locacao')
      .where('condominio_id', '=', ator.condominioId)
      .where('contrato_locacao_id', '=', contratoId)
      .orderBy('numero', 'desc')
      .limit(1)
      .select([
        sql<string>`inicio_contratual::text`.as('inicio'),
        sql<string | null>`fim_contratual::text`.as('fim'),
      ])
      .executeTakeFirstOrThrow();
    const dia = dataLocal(saidaEm, fuso);
    if (dia < versao.inicio) {
      throw new RegraDeNegocioViolada(
        'CONTRATO_DATAS_INVALIDAS',
        'A data de saída não pode ser anterior à de início do contrato.',
      );
    }
    // Já encerrado (na carência) fica como está.
    await encerrarContrato(
      tx,
      ator.condominioId,
      contratoId,
      sql<Date>`least(${meiaNoite(somarDias(dia, 1), fuso)}, ${meiaNoite(versao.fim, fuso)},
        ${ateAgora(agora)})`,
    );
  }

  private auditar(
    tx: Transacao,
    ator: Ator,
    acao: string,
    unidadeId: string,
    dados: Pick<EntradaDeAuditoria, 'antes' | 'depois' | 'motivo'>,
  ) {
    return this.auditoria.registrar(tx, {
      condominioId: ator.condominioId,
      ator: { usuarioId: ator.usuarioId },
      papelEfetivo: ator.papel,
      acao,
      entidadeTipo: 'unidade',
      entidadeReferencia: unidadeId,
      correlacaoOperacao: ator.correlacao,
      ...dados,
    });
  }
}
