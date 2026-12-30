// Pedidos de verificação e comprovantes (RF-AD-25, RN-CD-01, US-PL-05), pela conexão do
// app_verificacao. O Admin interessado não vê nem toca o próprio pedido: o banco o deixa ler, então
// a recusa é daqui. Nome, e-mail, motivo e hash ficam fora de auditoria e log.
import { createHash, randomUUID } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import type { ComponentesPlataforma } from '@condomifacil/shared-types/plataforma';
import {
  RecursoNaoEncontrado,
  RegraDeNegocioViolada,
  RequisicaoInvalida,
} from '../../../compartilhado/erros/index.js';
import { LoggerJson } from '../../../compartilhado/logger/index.js';
import {
  sql,
  type Transacao,
  type TransacaoVerificacao,
} from '../../../compartilhado/tenant/index.js';
import { ExecutorDeVerificacao } from '../../../compartilhado/tenant/verificacao.js';
import { ARMAZENAMENTO, type ArmazenamentoDeObjetos } from '../../arquivos/index.js';
import { AuditoriaServico } from '../../auditoria/index.js';
import { instante, invalido, pessoaDoCorpo, texto, uuidDoCorpo } from '../../condominio/index.js';
import { midiaDoCabecalho, tipoPeloConteudo } from '../dominio/comprovante.js';
import { traduzir, verificacaoEmEstadoInvalido, verificadorEnvolvido } from './comum.js';

type Esq = ComponentesPlataforma['schemas'];
export type Verificacao = Esq['VerificacaoPlataforma'];
export type EntradaDeVerificacao = Esq['VerificacaoEntradaPlataforma'];
export type TipoDeComprovante = Esq['TipoComprovantePlataforma'];

export interface FiltrosDeVerificacao {
  limite: number;
  depoisDe?: string;
  estado?: string;
  condominio_id?: string;
}

const tipoInvalido = () =>
  new RegraDeNegocioViolada('COMPROVANTE_TIPO_INVALIDO', 'Envie um arquivo PDF, JPG ou PNG.');

const EM_ANDAMENTO = ['aguardando_comprovantes', 'em_analise', 'em_revisao'];
const EVENTOS_DE_MANDATO = ['primeira_habilitacao', 'posse', 'recuperacao'];
const EVENTOS_DE_ENCERRAMENTO = ['renuncia_ou_destituicao', 'vacancia'];

/** Cada evento leva os seus dados, sem falta nem sobra. */
function conferirDadosDoEvento(e: EntradaDeVerificacao): void {
  const mandato = EVENTOS_DE_MANDATO.includes(e.evento);
  const exigidos = {
    mandato,
    // Sem o mandato não dá para saber se a unidade cabe.
    ...((!mandato || e.mandato) && {
      unidade: mandato && e.mandato!.funcao !== 'sindico_profissional',
    }),
    encerramento: EVENTOS_DE_ENCERRAMENTO.includes(e.evento),
    substituicao: e.evento === 'emergencia',
  };
  const detalhes = Object.entries(exigidos).flatMap(([campo, exigido]) => {
    if ((e[campo as keyof typeof exigidos] != null) === exigido) return [];
    return [{ campo, mensagem: exigido ? 'Campo obrigatório.' : 'Valor inválido.' }];
  });
  if (detalhes.length) throw new RequisicaoInvalida(detalhes);
}

const dia = (campo: string, v: string) => {
  if (!/^(19|2\d)\d\d-/.test(v)) throw invalido(campo);
  return v;
};

function motivoDoCorpo(v: string): string {
  const t = v.trim();
  if (!t || t.includes('\0')) throw invalido('motivo');
  return t;
}

@Injectable()
export class VerificacoesServico {
  constructor(
    @Inject(ExecutorDeVerificacao) private readonly banco: ExecutorDeVerificacao,
    @Inject(AuditoriaServico) private readonly auditoria: AuditoriaServico,
    @Inject(ARMAZENAMENTO) private readonly armazenamento: ArmazenamentoDeObjetos,
    @Inject(LoggerJson) private readonly logger: LoggerJson,
  ) {}

  /** Do mais antigo para o mais novo, sem os pedidos em que o próprio Admin é o interessado. */
  listar(usuarioId: string, f: FiltrosDeVerificacao): Promise<Verificacao[]> {
    return this.executar(usuarioId, async (tx) => {
      let q = this.consulta(tx)
        .where('p.interessado_email', '<>', await this.meuEmail(tx, usuarioId))
        .orderBy('p.registrado_em')
        .orderBy('p.id')
        .limit(f.limite + 1);
      if (f.estado) q = q.where('p.estado', 'in', f.estado.split(','));
      if (f.condominio_id) q = q.where('p.condominio_id', '=', f.condominio_id);
      if (f.depoisDe) {
        // Em texto: o Date perderia os microssegundos.
        const cursor = await tx
          .selectFrom('pedido_verificacao')
          .where('id', '=', f.depoisDe)
          .select(sql<string>`registrado_em::text`.as('em'))
          .executeTakeFirst();
        if (!cursor) throw invalido('cursor');
        q = q.where(
          sql<boolean>`(p.registrado_em, p.id) > (${cursor.em}::timestamptz, ${f.depoisDe}::uuid)`,
        );
      }
      return this.montar(tx, await q.execute());
    });
  }

  obter(usuarioId: string, id: string): Promise<Verificacao> {
    return this.executar(usuarioId, async (tx) => {
      await this.exigirPedido(tx, usuarioId, id);
      return this.um(tx, id);
    });
  }

  registrar(usuarioId: string, e: EntradaDeVerificacao): Promise<Verificacao> {
    conferirDadosDoEvento(e);
    const condominioId = uuidDoCorpo('condominio_id', e.condominio_id);
    const interessado = pessoaDoCorpo(e.interessado, 'interessado.');
    const { mandato, unidade, encerramento, substituicao } = e;

    const inicio = mandato && dia('mandato.inicio', mandato.inicio);
    const fim = mandato?.fim ? dia('mandato.fim', mandato.fim) : null;
    if (inicio && fim && fim < inicio) throw invalido('mandato.fim');
    const data = encerramento && dia('encerramento.data', encerramento.data);
    const de = substituicao && instante('substituicao.inicio', substituicao.inicio);
    const ate = substituicao && instante('substituicao.fim_previsto', substituicao.fim_previsto);
    if (de && ate && ate <= de) throw invalido('substituicao.fim_previsto');
    const identificacao = unidade && texto('unidade.identificacao', unidade.identificacao);
    const bloco =
      unidade?.bloco_nome != null ? texto('unidade.bloco_nome', unidade.bloco_nome) : null;

    return this.executar(usuarioId, async (tx) => {
      const condominio = await tx
        .selectFrom('condominio')
        .where('id', '=', condominioId)
        .select(['modalidade_gestao', 'fuso_horario'])
        .executeTakeFirst();
      if (!condominio) throw invalido('condominio_id');
      // Antes do índice de pedido em andamento, para não revelar que há um.
      if (interessado.email === (await this.meuEmail(tx, usuarioId))) throw verificadorEnvolvido();
      if (
        !EVENTOS_DE_MANDATO.includes(e.evento) &&
        condominio.modalidade_gestao !== 'autogestao_essencial'
      ) {
        throw new RegraDeNegocioViolada(
          'VERIFICACAO_EVENTO_FORA_DA_MODALIDADE',
          'Este tipo de pedido só vale para condomínio em autogestão.',
        );
      }
      if (data) {
        const { rows } = await sql<{ futura: boolean }>`
          select ${data}::date > (now() at time zone ${condominio.fuso_horario}::text)::date
            as futura`.execute(tx);
        if (rows[0]!.futura) throw invalido('encerramento.data');
      }
      const id = randomUUID();
      await tx
        .insertInto('pedido_verificacao')
        .values({
          id,
          condominio_id: condominioId,
          evento: e.evento,
          interessado_nome: interessado.nome,
          interessado_email: interessado.email,
          mandato_funcao: mandato?.funcao ?? null,
          mandato_inicio: inicio ?? null,
          mandato_fim: fim,
          unidade_identificacao: identificacao ?? null,
          unidade_bloco_nome: bloco,
          encerramento_motivo: encerramento?.motivo ?? null,
          encerramento_data: data ?? null,
          substituicao_inicio: de ?? null,
          substituicao_fim_previsto: ate ?? null,
          registrado_por_id: usuarioId,
        })
        .execute();
      await this.auditar(tx, usuarioId, 'verificacao.registrar', 'pedido_verificacao', id, {
        condominio_id: condominioId,
        evento: e.evento,
      });
      return this.um(tx, id);
    });
  }

  /** `lerArquivo` só é chamado depois de conferidos pedido, interessado, estado e Content-Type. */
  async anexar(
    usuarioId: string,
    pedidoId: string,
    tipo: TipoDeComprovante,
    contentType: string | undefined,
    lerArquivo: () => Promise<Buffer>,
  ): Promise<Verificacao> {
    await this.executar(usuarioId, async (tx) => {
      const p = await this.exigirPedido(tx, usuarioId, pedidoId);
      if (!EM_ANDAMENTO.includes(p.estado)) throw verificacaoEmEstadoInvalido();
    });
    const midia = midiaDoCabecalho(contentType);
    if (!midia) throw tipoInvalido();
    // Fora de transação: o envio lento não segura conexão nem trava.
    const conteudo = await lerArquivo();
    if (tipoPeloConteudo(conteudo) !== midia) throw tipoInvalido();
    const hash = createHash('sha256').update(conteudo).digest('hex');
    const arquivoId = randomUUID();

    let gravado = false;
    try {
      return await this.executar(usuarioId, async (tx) => {
        const { condominio_id } = await this.exigirPedido(tx, usuarioId, pedidoId);
        await tx
          .insertInto('arquivo')
          .values({
            id: arquivoId,
            condominio_id,
            tipo_midia: midia,
            tamanho_bytes: conteudo.length,
            hash_conteudo: hash,
          })
          .execute();
        const id = randomUUID();
        await tx
          .insertInto('comprovante_verificacao')
          .values({
            id,
            condominio_id,
            pedido_id: pedidoId,
            arquivo_id: arquivoId,
            tipo,
            hash_conteudo: hash,
          })
          .execute();
        // Antes do commit: nenhum registro visível fica sem objeto.
        await this.armazenamento.guardar(arquivoId, conteudo);
        gravado = true;
        await this.auditar(
          tx,
          usuarioId,
          'verificacao.anexar_comprovante',
          'comprovante_verificacao',
          id,
          { condominio_id, pedido_id: pedidoId, tipo },
        );
        return this.um(tx, pedidoId);
      });
    } catch (e) {
      // A falha ao apagar não esconde o erro original; o objeto órfão fica registrado pelo id.
      if (gravado) {
        await this.armazenamento
          .apagar(arquivoId)
          .catch(() => this.logger.erro('comprovante_orfao', { arquivo_id: arquivoId }));
      }
      throw e;
    }
  }

  /** O download é auditado na mesma transação; sem objeto, nada é servido nem registrado. */
  baixar(
    usuarioId: string,
    pedidoId: string,
    comprovanteId: string,
  ): Promise<{ conteudo: Buffer; midia: string }> {
    return this.executar(usuarioId, async (tx) => {
      const { condominio_id } = await this.exigirPedido(tx, usuarioId, pedidoId);
      const c = await tx
        .selectFrom('comprovante_verificacao as c')
        .innerJoin('arquivo as a', 'a.id', 'c.arquivo_id')
        .where('c.pedido_id', '=', pedidoId)
        .where('c.id', '=', comprovanteId)
        .select(['a.id', 'a.tipo_midia'])
        .executeTakeFirst();
      if (!c) throw new RecursoNaoEncontrado();
      await this.auditar(
        tx,
        usuarioId,
        'verificacao.baixar_comprovante',
        'comprovante_verificacao',
        comprovanteId,
        { condominio_id, pedido_id: pedidoId },
      );
      return { conteudo: await this.armazenamento.ler(c.id), midia: c.tipo_midia };
    });
  }

  pedirComplemento(usuarioId: string, id: string, motivo: string): Promise<Verificacao> {
    const limpo = motivoDoCorpo(motivo);
    return this.mudar(usuarioId, id, 'verificacao.pedir_complemento', (tx) =>
      tx
        .updateTable('pedido_verificacao')
        .set({ estado: 'aguardando_comprovantes', motivo: limpo })
        .where('id', '=', id)
        .where('estado', '=', 'em_analise')
        .returning('condominio_id')
        .executeTakeFirst(),
    );
  }

  /** Uma única vez. */
  contestar(usuarioId: string, id: string, motivo: string): Promise<Verificacao> {
    const limpo = motivoDoCorpo(motivo);
    return this.mudar(usuarioId, id, 'verificacao.contestar', (tx) =>
      tx
        .updateTable('pedido_verificacao')
        .set({ estado: 'em_revisao', motivo_contestacao: limpo, contestado_em: sql<Date>`now()` })
        .where('id', '=', id)
        .where('estado', '=', 'recusada')
        .where('contestado_em', 'is', null)
        .returning('condominio_id')
        .executeTakeFirst(),
    );
  }

  private mudar(
    usuarioId: string,
    id: string,
    acao: string,
    atualizar: (tx: TransacaoVerificacao) => Promise<{ condominio_id: string } | undefined>,
  ): Promise<Verificacao> {
    return this.executar(usuarioId, async (tx) => {
      await this.exigirPedido(tx, usuarioId, id);
      const mudado = await atualizar(tx);
      if (!mudado) throw verificacaoEmEstadoInvalido();
      await this.auditar(tx, usuarioId, acao, 'pedido_verificacao', id, {
        condominio_id: mudado.condominio_id,
      });
      return this.um(tx, id);
    });
  }

  private executar<T>(usuarioId: string, fn: (tx: TransacaoVerificacao) => Promise<T>): Promise<T> {
    return this.banco.executar(usuarioId, fn).catch(traduzir);
  }

  /** Sem e-mail conhecido, a dúvida recusa. */
  private async meuEmail(tx: TransacaoVerificacao, usuarioId: string): Promise<string> {
    const eu = await tx
      .selectFrom('usuario')
      .where('id', '=', usuarioId)
      .select('email_normalizado')
      .executeTakeFirst();
    if (!eu?.email_normalizado) throw verificadorEnvolvido();
    return eu.email_normalizado;
  }

  /** 404 se não existe; 403 se o Admin é o interessado. */
  private async exigirPedido(tx: TransacaoVerificacao, usuarioId: string, id: string) {
    const p = await tx
      .selectFrom('pedido_verificacao')
      .where('id', '=', id)
      .select(['condominio_id', 'estado', 'interessado_email'])
      .executeTakeFirst();
    if (!p) throw new RecursoNaoEncontrado();
    if (p.interessado_email === (await this.meuEmail(tx, usuarioId))) throw verificadorEnvolvido();
    return p;
  }

  private consulta(tx: TransacaoVerificacao) {
    return tx
      .selectFrom('pedido_verificacao as p')
      .innerJoin('usuario as r', 'r.id', 'p.registrado_por_id')
      .selectAll('p')
      .select([
        'r.nome as registrador',
        // Em texto: a coluna date viraria um instante no fuso do servidor.
        sql<string | null>`p.mandato_inicio::text`.as('inicio_do_mandato'),
        sql<string | null>`p.mandato_fim::text`.as('fim_do_mandato'),
        sql<string | null>`p.encerramento_data::text`.as('data_do_encerramento'),
        sql<TipoDeComprovante[]>`condomifacil.comprovantes_faltantes(p.id)`.as('faltantes'),
      ]);
  }

  private async um(tx: TransacaoVerificacao, id: string): Promise<Verificacao> {
    const linhas = await this.consulta(tx).where('p.id', '=', id).execute();
    return (await this.montar(tx, linhas))[0]!;
  }

  private async montar(
    tx: TransacaoVerificacao,
    linhas: Awaited<ReturnType<ReturnType<VerificacoesServico['consulta']>['execute']>>,
  ): Promise<Verificacao[]> {
    if (!linhas.length) return [];
    const ids = linhas.map((l) => l.id);
    const comprovantes = await tx
      .selectFrom('comprovante_verificacao as c')
      .innerJoin('arquivo as a', 'a.id', 'c.arquivo_id')
      .where('c.pedido_id', 'in', ids)
      .orderBy('c.enviado_em')
      .orderBy('c.id')
      .select(['c.id', 'c.pedido_id', 'c.tipo', 'a.tipo_midia', 'a.tamanho_bytes', 'c.enviado_em'])
      .execute();
    const decisoes = await tx
      .selectFrom('decisao_verificacao as d')
      .innerJoin('usuario as u', 'u.id', 'd.decidido_por_id')
      .where('d.pedido_id', 'in', ids)
      .select(['d.pedido_id', 'd.etapa', 'd.decidido_em', 'u.nome'])
      .execute();
    // Os instantes saem como Date e viram texto ISO no JSON.
    return linhas.map((l) => {
      const decisao = (etapa: string) =>
        decisoes.find((d) => d.pedido_id === l.id && d.etapa === etapa);
      const primeira = decisao('decisao');
      const revisao = decisao('revisao');
      return {
        id: l.id,
        condominio_id: l.condominio_id,
        evento: l.evento,
        estado: l.estado,
        interessado: { nome: l.interessado_nome, email: l.interessado_email },
        mandato: l.mandato_funcao && {
          funcao: l.mandato_funcao,
          inicio: l.inicio_do_mandato,
          fim: l.fim_do_mandato,
        },
        unidade: l.unidade_identificacao && {
          identificacao: l.unidade_identificacao,
          bloco_nome: l.unidade_bloco_nome,
        },
        encerramento: l.encerramento_motivo && {
          motivo: l.encerramento_motivo,
          data: l.data_do_encerramento,
        },
        substituicao: l.substituicao_inicio && {
          inicio: l.substituicao_inicio,
          fim_previsto: l.substituicao_fim_previsto,
        },
        comprovantes: comprovantes
          .filter((c) => c.pedido_id === l.id)
          .map((c) => ({
            id: c.id,
            tipo: c.tipo,
            tipo_conteudo: c.tipo_midia,
            tamanho_bytes: c.tamanho_bytes,
            enviado_em: c.enviado_em,
          })),
        comprovantes_faltantes: l.faltantes,
        motivo: l.motivo,
        motivo_contestacao: l.motivo_contestacao,
        registrada_em: l.registrado_em,
        registrada_por: { nome: l.registrador },
        decidida_em: primeira?.decidido_em ?? null,
        decidida_por: primeira ? { nome: primeira.nome } : null,
        revisada_em: revisao?.decidido_em ?? null,
        revisada_por: revisao ? { nome: revisao.nome } : null,
      } as unknown as Verificacao;
    });
  }

  private auditar(
    tx: TransacaoVerificacao,
    atorUsuarioId: string,
    acao: string,
    entidadeTipo: string,
    entidadeReferencia: string,
    depois: Record<string, unknown>,
  ) {
    // O serviço de auditoria é tipado para o app_user; a tabela e as colunas são as mesmas.
    return this.auditoria.registrarPlataforma(tx as unknown as Transacao, {
      atorUsuarioId,
      acao,
      entidadeTipo,
      entidadeReferencia,
      depois,
    });
  }
}
