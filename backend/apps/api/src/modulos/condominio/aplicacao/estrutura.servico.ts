// Blocos, portarias e unidades (RN-CD-04, RN-CD-17). As mesmas regras valem para a administradora e
// para a autogestão (RN-PL-08); quem pode chamar é decidido na borda.
import { Inject, Injectable } from '@nestjs/common';
import type { ComponentesAdministradora } from '@condomifacil/shared-types/administradora';
import {
  Conflito,
  RecursoNaoEncontrado,
  RegraDeNegocioViolada,
  RequisicaoInvalida,
} from '../../../compartilhado/erros/index.js';
import { Idempotencia, type Requisicao } from '../../../compartilhado/idempotencia/index.js';
import {
  sql,
  TenantContext,
  type ContextoDeTenant,
  type Transacao,
} from '../../../compartilhado/tenant/index.js';
import { UUID } from '../../../compartilhado/uuid.js';
import { AuditoriaServico, type EntradaDeAuditoria } from '../../auditoria/index.js';
import { RELOGIO, type Relogio } from '../../autenticacao/index.js';
import { momentoDoCondominio, saidasPendentes } from './unidade-em-uso.js';

type Esq = ComponentesAdministradora['schemas'];
export type Bloco = Esq['BlocoAdministradora'];
export type Portaria = Esq['PortariaAdministradora'];
export type Unidade = Esq['UnidadeAdministradora'];
export type EntradaDeBloco = Esq['BlocoEntradaAdministradora'];
export type EntradaDePortaria = Esq['PortariaEntradaAdministradora'];
export type EntradaDeUnidade = Esq['UnidadeEntradaAdministradora'];

export interface Ator extends ContextoDeTenant {
  usuarioId: string;
  papel: string;
  /** Id da requisição, que liga a auditoria ao log. */
  correlacao: string;
}

export interface Pagina {
  limite: number;
  depoisDe?: string;
}

export interface FiltrosDeUnidade extends Pagina {
  blocoId?: string;
  semBloco: boolean;
  situacoes?: Unidade['situacao_ocupacao'][];
  busca?: string;
  decrescente: boolean;
}

export const invalido = (campo: string) =>
  new RequisicaoInvalida([{ campo, mensagem: 'Valor inválido.' }]);

// O contrato não limita o texto; o teto evita estourar o índice único (500).
// Sem as pontas, "101" e "101 " não viram dois registros.
export function texto(campo: string, v: string): string {
  const t = v.trim();
  if (!t || t.length > 200 || t.includes('\0')) throw invalido(campo);
  return t;
}

function fracao(v: number | null): number | null {
  if (v !== null && !(v > 0 && Number.isFinite(v))) throw invalido('fracao_ideal');
  return v;
}

// O formato `uuid` do contrato aceita o prefixo `urn:uuid:`, que o banco não aceita.
export function uuidDoCorpo(campo: string, v: string): string {
  if (!UUID.test(v)) throw invalido(campo);
  return v.toLowerCase();
}

// Na auditoria o nome vai como `identificacao`: o sanitizador apaga a chave `nome`, que aqui não é
// dado pessoal.
const estadoDaPortaria = ({ nome, ...resto }: Omit<Portaria, 'id'>) => ({
  identificacao: nome,
  ...resto,
});

/** Unicidade e referência a bloco são decididas pelo banco, sem SELECT prévio. */
const POR_CONSTRAINT: Record<string, () => Error> = {
  bloco_condominio_id_nome_key: () =>
    new Conflito('BLOCO_NOME_JA_EXISTE', 'Já existe um bloco com este nome.'),
  unidade_condominio_id_bloco_id_identificacao_key: () =>
    new Conflito(
      'UNIDADE_IDENTIFICACAO_JA_EXISTE',
      'Já existe uma unidade com esta identificação.',
    ),
  // Bloco inexistente e de outro condomínio violam a mesma FK composta: resposta idêntica.
  unidade_condominio_id_bloco_id_fkey: () => invalido('bloco_id'),
  portaria_bloco_condominio_id_bloco_id_fkey: () => invalido('blocos_ids'),
};

function traduzir(e: unknown): never {
  const nome = (e as { constraint_name?: string }).constraint_name;
  throw (nome && POR_CONSTRAINT[nome]?.()) || e;
}

@Injectable()
export class EstruturaServico {
  constructor(
    @Inject(TenantContext) private readonly tenant: TenantContext,
    @Inject(Idempotencia) private readonly idempotencia: Idempotencia,
    @Inject(AuditoriaServico) private readonly auditoria: AuditoriaServico,
    @Inject(RELOGIO) private readonly relogio: Relogio,
  ) {}

  // ---- blocos ----
  listarBlocos(ator: Ator, { limite, depoisDe }: Pagina): Promise<Bloco[]> {
    return this.tenant.executar(ator, (tx) => {
      let q = tx
        .selectFrom('bloco')
        .where('condominio_id', '=', ator.condominioId)
        .select(['id', 'nome'])
        .orderBy('id')
        .limit(limite + 1);
      if (depoisDe) q = q.where('id', '>', depoisDe);
      return q.execute();
    });
  }

  criarBloco(ator: Ator, requisicao: Requisicao, e: EntradaDeBloco): Promise<Bloco> {
    const nome = texto('nome', e.nome);
    return this.criar(ator, requisicao, async (tx) => {
      await this.travarBlocos(tx, ator, 'exclusiva');
      const bloco = await tx
        .insertInto('bloco')
        .values({ condominio_id: ator.condominioId, nome })
        .returning(['id', 'nome'])
        .executeTakeFirstOrThrow();
      await this.auditar(tx, ator, 'bloco.criar', 'bloco', bloco.id, {
        depois: { identificacao: nome },
      });
      return bloco;
    });
  }

  atualizarBloco(ator: Ator, id: string, e: EntradaDeBloco): Promise<Bloco> {
    const nome = texto('nome', e.nome);
    return this.alterar(ator, async (tx) => {
      const antes = await tx
        .selectFrom('bloco')
        .where('condominio_id', '=', ator.condominioId)
        .where('id', '=', id)
        .select('nome')
        .forUpdate()
        .executeTakeFirst();
      if (!antes) throw new RecursoNaoEncontrado();
      await tx
        .updateTable('bloco')
        .set({ nome })
        .where('condominio_id', '=', ator.condominioId)
        .where('id', '=', id)
        .execute();
      await this.auditar(tx, ator, 'bloco.atualizar', 'bloco', id, {
        antes: { identificacao: antes.nome },
        depois: { identificacao: nome },
      });
      return { id, nome };
    });
  }

  // ---- portarias ----
  listarPortarias(ator: Ator, { limite, depoisDe }: Pagina): Promise<Portaria[]> {
    return this.tenant.executar(ator, async (tx) => {
      let q = tx
        .selectFrom('portaria')
        .where('condominio_id', '=', ator.condominioId)
        .select(['id', 'nome', 'atende_todos_blocos'])
        .orderBy('id')
        .limit(limite + 1);
      if (depoisDe) q = q.where('id', '>', depoisDe);
      const portarias = await q.execute();
      if (!portarias.length) return [];
      const blocos = await tx
        .selectFrom('portaria_bloco')
        .where('condominio_id', '=', ator.condominioId)
        .where(
          'portaria_id',
          'in',
          portarias.map((p) => p.id),
        )
        .select(['portaria_id', 'bloco_id'])
        .orderBy('bloco_id')
        .execute();
      return portarias.map((p) => ({
        ...p,
        blocos_ids: blocos.filter((b) => b.portaria_id === p.id).map((b) => b.bloco_id),
      }));
    });
  }

  criarPortaria(ator: Ator, requisicao: Requisicao, e: EntradaDePortaria): Promise<Portaria> {
    const dados = this.dadosDaPortaria(e);
    return this.criar(ator, requisicao, async (tx) => {
      const { id } = await tx
        .insertInto('portaria')
        .values({
          condominio_id: ator.condominioId,
          nome: dados.nome,
          atende_todos_blocos: dados.atende_todos_blocos,
        })
        .returning('id')
        .executeTakeFirstOrThrow();
      await this.associarBlocos(tx, ator, id, dados.blocos_ids);
      await this.auditar(tx, ator, 'portaria.criar', 'portaria', id, {
        depois: estadoDaPortaria(dados),
      });
      return { id, ...dados };
    });
  }

  atualizarPortaria(ator: Ator, id: string, e: EntradaDePortaria): Promise<Portaria> {
    const dados = this.dadosDaPortaria(e);
    return this.alterar(ator, async (tx) => {
      const antes = await tx
        .selectFrom('portaria')
        .where('condominio_id', '=', ator.condominioId)
        .where('id', '=', id)
        .select(['nome', 'atende_todos_blocos'])
        .forUpdate()
        .executeTakeFirst();
      if (!antes) throw new RecursoNaoEncontrado();
      await tx
        .updateTable('portaria')
        .set({ nome: dados.nome, atende_todos_blocos: dados.atende_todos_blocos })
        .where('condominio_id', '=', ator.condominioId)
        .where('id', '=', id)
        .execute();
      const removidos = await tx
        .deleteFrom('portaria_bloco')
        .where('condominio_id', '=', ator.condominioId)
        .where('portaria_id', '=', id)
        .returning('bloco_id')
        .execute();
      await this.associarBlocos(tx, ator, id, dados.blocos_ids);
      await this.auditar(tx, ator, 'portaria.atualizar', 'portaria', id, {
        antes: estadoDaPortaria({ ...antes, blocos_ids: removidos.map((b) => b.bloco_id) }),
        depois: estadoDaPortaria(dados),
      });
      return { id, ...dados };
    });
  }

  // Com `atende_todos_blocos`, a lista enviada é descartada: o contrato a define vazia nesse caso.
  private dadosDaPortaria(e: EntradaDePortaria): Omit<Portaria, 'id'> {
    const blocos_ids = e.atende_todos_blocos
      ? []
      : [...new Set((e.blocos_ids ?? []).map((b) => uuidDoCorpo('blocos_ids', b)))].sort();
    if (!e.atende_todos_blocos && !blocos_ids.length) {
      throw new RegraDeNegocioViolada(
        'PORTARIA_SEM_BLOCO',
        'Escolha ao menos um bloco ou marque que a portaria atende todos.',
      );
    }
    return {
      nome: texto('nome', e.nome),
      atende_todos_blocos: e.atende_todos_blocos,
      blocos_ids,
    };
  }

  private async associarBlocos(tx: Transacao, ator: Ator, portariaId: string, blocos: string[]) {
    if (!blocos.length) return;
    await tx
      .insertInto('portaria_bloco')
      .values(
        blocos.map((bloco_id) => ({
          condominio_id: ator.condominioId,
          portaria_id: portariaId,
          bloco_id,
        })),
      )
      .execute();
  }

  // ---- unidades ----
  listarUnidades(ator: Ator, f: FiltrosDeUnidade): Promise<Unidade[]> {
    return this.tenant.executar(ator, async (tx) => {
      const direcao = f.decrescente ? 'desc' : 'asc';
      let q = this.unidades(tx, ator)
        .orderBy('identificacao', direcao)
        .orderBy('id', direcao)
        .limit(f.limite + 1);
      if (f.blocoId) q = q.where('bloco_id', '=', f.blocoId);
      if (f.semBloco) q = q.where('bloco_id', 'is', null);
      const pendentes = await this.pendentes(tx, ator);
      if (f.situacoes) {
        // O filtro vale sobre a situação exibida (D6 ainda não gravada conta como desocupada).
        const ids = pendentes.desocupadas;
        q = q.where(
          ids.length
            ? sql<string>`case when id in (${sql.join(ids)}) then 'desocupada'
                else situacao_ocupacao end`
            : sql.ref<string>('situacao_ocupacao'),
          'in',
          f.situacoes,
        );
      }
      // % e _ são texto na busca; a barra é o escape padrão do LIKE.
      if (f.busca) {
        q = q.where('identificacao', 'ilike', `%${f.busca.replace(/[\\%_]/g, '\\$&')}%`);
      }
      if (f.depoisDe) {
        const ultima = await this.unidades(tx, ator)
          .where('id', '=', f.depoisDe)
          .executeTakeFirst();
        if (!ultima) throw invalido('cursor');
        q = q.where((eb) =>
          eb(
            eb.refTuple('identificacao', 'id'),
            f.decrescente ? '<' : '>',
            eb.tuple(ultima.identificacao, ultima.id),
          ),
        );
      }
      return this.comMorador(tx, ator, await q.execute(), pendentes);
    });
  }

  obterUnidade(ator: Ator, id: string): Promise<Unidade> {
    return this.tenant.executar(ator, async (tx) => {
      const linha = await this.unidades(tx, ator).where('id', '=', id).executeTakeFirst();
      if (!linha) throw new RecursoNaoEncontrado();
      const pendentes = await this.pendentes(tx, ator, id);
      return (await this.comMorador(tx, ator, [linha], pendentes))[0]!;
    });
  }

  criarUnidade(ator: Ator, requisicao: Requisicao, e: EntradaDeUnidade): Promise<Unidade> {
    const dados = {
      bloco_id: e.bloco_id ? uuidDoCorpo('bloco_id', e.bloco_id) : null,
      identificacao: texto('identificacao', e.identificacao),
      fracao_ideal: fracao(e.fracao_ideal ?? null),
    };
    return this.criar(ator, requisicao, async (tx) => {
      await this.exigirBloco(tx, ator, dados.bloco_id);
      const { id } = await tx
        .insertInto('unidade')
        .values({ condominio_id: ator.condominioId, ...dados })
        .returning('id')
        .executeTakeFirstOrThrow();
      await this.auditar(tx, ator, 'unidade.criar', 'unidade', id, { depois: dados });
      return {
        id,
        ...dados,
        situacao_ocupacao: 'desocupada',
        regularizacao_pendente: false,
        morador_habilitado: null,
        versao: 1,
      };
    });
  }

  /** Campo opcional ausente mantém o valor; `null` apaga. */
  atualizarUnidade(ator: Ator, id: string, e: EntradaDeUnidade): Promise<Unidade> {
    const identificacao = texto('identificacao', e.identificacao);
    return this.alterar(ator, async (tx) => {
      const atual = await this.unidades(tx, ator)
        .where('id', '=', id)
        .forUpdate()
        .executeTakeFirst();
      if (!atual) throw new RecursoNaoEncontrado();
      if (e.versao !== undefined && e.versao !== atual.versao) throw new Conflito();
      const antes = {
        bloco_id: atual.bloco_id,
        identificacao: atual.identificacao,
        fracao_ideal: atual.fracao_ideal === null ? null : Number(atual.fracao_ideal),
      };
      const dados = {
        bloco_id:
          e.bloco_id === undefined
            ? antes.bloco_id
            : e.bloco_id && uuidDoCorpo('bloco_id', e.bloco_id),
        identificacao,
        fracao_ideal: e.fracao_ideal === undefined ? antes.fracao_ideal : fracao(e.fracao_ideal),
      };
      await this.exigirBloco(tx, ator, dados.bloco_id);
      await tx
        .updateTable('unidade')
        .set({ ...dados, versao: atual.versao + 1 })
        .where('condominio_id', '=', ator.condominioId)
        .where('id', '=', id)
        .execute();
      await this.auditar(tx, ator, 'unidade.atualizar', 'unidade', id, {
        antes,
        depois: dados,
      });
      const pendentes = await this.pendentes(tx, ator, id);
      const gravada = { ...atual, ...dados, versao: atual.versao + 1 };
      return (await this.comMorador(tx, ator, [gravada], pendentes))[0]!;
    });
  }

  private unidades(tx: Transacao, ator: Ator) {
    return tx
      .selectFrom('unidade')
      .where('condominio_id', '=', ator.condominioId)
      .select([
        'id',
        'bloco_id',
        'identificacao',
        'fracao_ideal',
        'situacao_ocupacao',
        'regularizacao_pendente',
        'versao',
      ]);
  }

  private async pendentes(tx: Transacao, ator: Ator, unidadeId?: string) {
    const momento = await momentoDoCondominio(tx, ator.condominioId, this.relogio);
    return saidasPendentes(tx, ator.condominioId, momento, unidadeId);
  }

  /** Inquilino além da carência aparece como a D6 gravaria, sem gravar. */
  private async comMorador(
    tx: Transacao,
    ator: Ator,
    linhas: {
      id: string;
      bloco_id: string | null;
      identificacao: string;
      fracao_ideal: string | number | null;
      situacao_ocupacao: string;
      regularizacao_pendente: boolean;
      versao: number;
    }[],
    { vencidos, desocupadas }: Awaited<ReturnType<typeof saidasPendentes>>,
  ): Promise<Unidade[]> {
    if (!linhas.length) return [];
    const habilitados = await tx
      .selectFrom('habilitacao_unidade as h')
      .innerJoin('vinculo_unidade as vu', 'vu.id', 'h.vinculo_unidade_id')
      .innerJoin('vinculo_condominio as vc', 'vc.id', 'vu.vinculo_condominio_id')
      .innerJoin('usuario as us', 'us.id', 'vc.usuario_id')
      .where('h.condominio_id', '=', ator.condominioId)
      .where(
        'h.unidade_id',
        'in',
        linhas.map((l) => l.id),
      )
      .where('h.fim', 'is', null)
      .select([
        'h.unidade_id',
        'h.inicio',
        'vu.id as vinculo_unidade_id',
        'vu.tipo',
        'vc.id as vinculo_condominio_id',
        'us.nome',
      ])
      .execute();

    return linhas.map((l) => {
      const h = habilitados.find(
        (x) => x.unidade_id === l.id && !vencidos.some((v) => v.id === x.vinculo_unidade_id),
      );
      const unidade: Unidade = {
        ...l,
        fracao_ideal: l.fracao_ideal === null ? null : Number(l.fracao_ideal),
        situacao_ocupacao: l.situacao_ocupacao as Unidade['situacao_ocupacao'],
      };
      if (desocupadas.includes(l.id)) {
        unidade.situacao_ocupacao = 'desocupada';
        unidade.regularizacao_pendente = false;
      }
      if (!h) return { ...unidade, morador_habilitado: null };
      return {
        ...unidade,
        morador_habilitado: {
          vinculo_unidade_id: h.vinculo_unidade_id,
          vinculo_condominio_id: h.vinculo_condominio_id,
          nome: h.nome,
          tipo: h.tipo as 'proprietario_representante' | 'inquilino',
          inicio: h.inicio.toISOString(),
        },
      };
    });
  }

  /** RN-CD-17: com blocos no condomínio, toda unidade escrita tem bloco. */
  private async exigirBloco(tx: Transacao, ator: Ator, blocoId: string | null): Promise<void> {
    if (blocoId) return;
    await this.travarBlocos(tx, ator, 'compartilhada');
    const existe = await tx
      .selectFrom('bloco')
      .where('condominio_id', '=', ator.condominioId)
      .select('id')
      .limit(1)
      .executeTakeFirst();
    if (existe) {
      throw new RegraDeNegocioViolada('UNIDADE_BLOCO_OBRIGATORIO', 'Escolha o bloco da unidade.');
    }
  }

  // Serializa "criar bloco" com "gravar unidade sem bloco" até o fim da transação; unidades entre
  // si não se esperam.
  private async travarBlocos(tx: Transacao, ator: Ator, modo: 'exclusiva' | 'compartilhada') {
    const chave = sql`hashtextextended(${`bloco:${ator.condominioId}`}, 0)`;
    await (
      modo === 'exclusiva'
        ? sql`select pg_advisory_xact_lock(${chave})`
        : sql`select pg_advisory_xact_lock_shared(${chave})`
    ).execute(tx);
  }

  private async criar<T>(
    ator: Ator,
    requisicao: Requisicao,
    ato: (tx: Transacao) => Promise<T>,
  ): Promise<T> {
    const r = await this.idempotencia
      .executar(ator, requisicao, async (tx) => ({ status: 201, corpo: await ato(tx) }))
      .catch(traduzir);
    return r.corpo as T;
  }

  private alterar<T>(ator: Ator, ato: (tx: Transacao) => Promise<T>): Promise<T> {
    return this.tenant.executar(ator, ato).catch(traduzir);
  }

  private auditar(
    tx: Transacao,
    ator: Ator,
    acao: string,
    entidadeTipo: string,
    entidadeReferencia: string,
    estados: Pick<EntradaDeAuditoria, 'antes' | 'depois'>,
  ): Promise<void> {
    return this.auditoria.registrar(tx, {
      condominioId: ator.condominioId,
      ator: { usuarioId: ator.usuarioId },
      papelEfetivo: ator.papel,
      acao,
      entidadeTipo,
      entidadeReferencia,
      correlacaoOperacao: ator.correlacao,
      ...estados,
    });
  }
}
