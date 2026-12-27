// Pessoas do condomínio: listar vínculos e pré-cadastrar (RN-CD-01, 05, 09, 19, 20, 21, 24, 26). As
// mesmas regras valem para a administradora e para a autogestão (RN-PL-08).
import { Inject, Injectable } from '@nestjs/common';
import type { ComponentesAdministradora } from '@condomifacil/shared-types/administradora';
import {
  Conflito,
  RecursoNaoEncontrado,
  RegraDeNegocioViolada,
  RequisicaoInvalida,
} from '../../../compartilhado/erros/index.js';
import { Idempotencia, type Requisicao } from '../../../compartilhado/idempotencia/index.js';
import { sql, TenantContext, type Transacao } from '../../../compartilhado/tenant/index.js';
import { dataLocal, unidadesDosVinculos } from '../../acesso/index.js';
import { AuditoriaServico } from '../../auditoria/index.js';
import { RELOGIO, type Relogio } from '../../autenticacao/index.js';
import { registrarConvite } from '../eventos/publicados/convite-de-acesso.js';
import { acharOuCriarConta, pessoaDoCorpo, vinculoVigente } from './conta.js';
import { invalido, texto, uuidDoCorpo, type Ator, type Pagina } from './estrutura.servico.js';
import {
  abrirUnidade,
  momentoDoCondominio,
  saidasPendentes,
  semOutroLaco,
  travarUnidade,
  travarVinculos,
  vinculosDeLocacao,
  type Momento,
} from './unidade-em-uso.js';

type Esq = ComponentesAdministradora['schemas'];
export type Vinculo = Esq['VinculoAdministradora'];
export type EntradaDePreCadastro = Esq['PreCadastroAdministradora'];

export interface FiltrosDeVinculo extends Pagina {
  busca?: string;
  unidadeId?: string;
  decrescente: boolean;
}

const jaTemHabilitado = (mensagem: string) =>
  new RegraDeNegocioViolada('UNIDADE_JA_TEM_MORADOR_HABILITADO', mensagem);

/** Duplicidades decididas pelo banco (RN-CD-26: um proprietário representante por unidade). */
const DUPLICADOS = new Set([
  'vinculo_unidade_proprietario_vigente',
  'funcionario_condominio_id_vinculo_condominio_id_key',
]);

function traduzir(e: unknown): never {
  throw DUPLICADOS.has((e as { constraint_name?: string }).constraint_name ?? '')
    ? new Conflito()
    : e;
}

const obrigatorio = <T>(campo: string, v: T | null | undefined): T => {
  if (v === null || v === undefined) {
    throw new RequisicaoInvalida([{ campo, mensagem: 'Campo obrigatório.' }]);
  }
  return v;
};

/** Confere o que o contrato não expressa e descarta o que não vale para o tipo. */
function conferir(e: EntradaDePreCadastro) {
  const { nome, email } = pessoaDoCorpo(e);
  if (e.tipo !== 'funcionario' && e.empresa_nome != null) throw invalido('empresa_nome');

  const comUnidade = e.tipo === 'morador' || e.tipo === 'proprietario_nao_residente';
  const tipoVinculo =
    e.tipo === 'morador'
      ? obrigatorio('tipo_vinculo', e.tipo_vinculo)
      : e.tipo === 'proprietario_nao_residente'
        ? 'proprietario_representante'
        : null;
  const dependente = tipoVinculo === 'dependente';
  return {
    tipo: e.tipo,
    nome,
    email,
    tipoVinculo,
    unidadeId: comUnidade
      ? uuidDoCorpo('unidade_id', obrigatorio('unidade_id', e.unidade_id))
      : null,
    responsavelId: dependente
      ? uuidDoCorpo(
          'responsavel_vinculo_unidade_id',
          obrigatorio('responsavel_vinculo_unidade_id', e.responsavel_vinculo_unidade_id),
        )
      : null,
    funcionario:
      e.tipo === 'funcionario'
        ? {
            // Minúsculas: o papel (portaria, limpeza) é decidido por comparação exata.
            setor: texto('setor', obrigatorio('setor', e.setor)).toLowerCase(),
            empresa_nome: e.empresa_nome == null ? null : texto('empresa_nome', e.empresa_nome),
          }
        : null,
  };
}
type PreCadastro = ReturnType<typeof conferir>;

@Injectable()
export class PessoasServico {
  constructor(
    @Inject(TenantContext) private readonly tenant: TenantContext,
    @Inject(Idempotencia) private readonly idempotencia: Idempotencia,
    @Inject(AuditoriaServico) private readonly auditoria: AuditoriaServico,
    @Inject(RELOGIO) private readonly relogio: Relogio,
  ) {}

  /** Só vínculos vigentes, sem conta anonimizada. A carência vale na leitura, sem gravar. */
  listarVinculos(ator: Ator, f: FiltrosDeVinculo): Promise<Vinculo[]> {
    return this.tenant.executar(ator, async (tx) => {
      const momento = await momentoDoCondominio(tx, ator.condominioId, this.relogio);
      const direcao = f.decrescente ? 'desc' : 'asc';
      let q = this.vinculos(tx, ator)
        .where('vc.fim', 'is', null)
        .where('u.anonimizado_em', 'is', null)
        .orderBy('u.nome', direcao)
        .orderBy('vc.id', direcao)
        .limit(f.limite + 1);
      // Quem a D6 tiraria do condomínio já não é vigente (D24), sem gravar nada aqui.
      const { vencidos } = await saidasPendentes(tx, ator.condominioId, momento);
      if (vencidos.length) {
        q = q.where((eb) =>
          eb.not(
            eb.and([
              eb(
                'vc.id',
                'in',
                vencidos.map((v) => v.vinculo_condominio_id),
              ),
              semOutroLaco(vencidos.map((v) => v.id)),
            ]),
          ),
        );
      }
      if (f.busca) {
        // % e _ são texto na busca; a barra é o escape padrão do LIKE.
        const trecho = `%${f.busca.replace(/[\\%_]/g, '\\$&')}%`;
        q = q.where((eb) =>
          eb.or([eb('u.nome', 'ilike', trecho), eb('u.email_normalizado', 'ilike', trecho)]),
        );
      }
      if (f.unidadeId) {
        // Quem segue na lista por outro laço também não é mais desta unidade.
        q = q.where((eb) => {
          let daUnidade = eb
            .selectFrom('vinculo_unidade as vu')
            .whereRef('vu.vinculo_condominio_id', '=', 'vc.id')
            .where('vu.unidade_id', '=', f.unidadeId!)
            .where('vu.fim', 'is', null)
            .select('vu.id');
          if (vencidos.length) {
            daUnidade = daUnidade.where(
              'vu.id',
              'not in',
              vencidos.map((v) => v.id),
            );
          }
          return eb.exists(daUnidade);
        });
      }
      if (f.depoisDe) {
        const ultima = await this.vinculos(tx, ator)
          .where('vc.id', '=', f.depoisDe)
          .executeTakeFirst();
        if (!ultima) throw invalido('cursor');
        q = q.where((eb) =>
          eb(
            eb.refTuple('u.nome', 'vc.id'),
            f.decrescente ? '<' : '>',
            eb.tuple(ultima.nome, ultima.id),
          ),
        );
      }
      return this.comFuncoes(tx, momento, await q.execute(), vencidos);
    });
  }

  /**
   * A guarda de idempotência fica só com o id: a resposta é lida do banco, na primeira vez e na
   * repetição. Nenhum campo, status ou mensagem diz se a conta já existia; o nome gravado, se
   * diferente do digitado, pode revelar, e o limite de taxa (D25) contém a descoberta em volume.
   */
  async preCadastrar(
    ator: Ator,
    requisicao: Requisicao,
    entrada: EntradaDePreCadastro,
  ): Promise<Vinculo> {
    const dados = conferir(entrada);
    const { corpo } = await this.idempotencia
      .executar(ator, requisicao, async (tx) => ({
        status: 201,
        corpo: { id: await this.registrar(tx, ator, dados) },
      }))
      .catch(traduzir);
    const { id } = corpo as { id: string };
    return this.tenant.executar(ator, async (tx) => {
      const linha = await this.vinculos(tx, ator).where('vc.id', '=', id).executeTakeFirstOrThrow();
      const momento = await momentoDoCondominio(tx, ator.condominioId, this.relogio);
      const { vencidos } = await saidasPendentes(tx, ator.condominioId, momento);
      return (await this.comFuncoes(tx, momento, [linha], vencidos))[0]!;
    });
  }

  private async registrar(tx: Transacao, ator: Ator, d: PreCadastro): Promise<string> {
    const c = ator.condominioId;
    // O "agora" é lido depois do bloqueio, para não ficar atrás do que o pedido anterior gravou.
    // Sem unidade também: criar função concorre com o encerramento do vínculo em outra ação.
    await travarVinculos(tx, c);
    if (d.unidadeId) {
      await travarUnidade(tx, c, d.unidadeId).catch((e: unknown) => {
        throw e instanceof RecursoNaoEncontrado ? invalido('unidade_id') : e;
      });
    }
    const momento = await momentoDoCondominio(tx, c, this.relogio);
    // Primeiro a unidade (bloqueio e D6) e as recusas que não dependem da pessoa.
    let responsavel: { id: string; contrato_locacao_id: string | null } | undefined;
    if (d.unidadeId) {
      const unidade = (await abrirUnidade(tx, this.auditoria, ator, d.unidadeId, momento))!;
      if (d.tipo === 'morador' && d.tipoVinculo === 'proprietario_representante') {
        const locacao = await vinculosDeLocacao(tx, c, d.unidadeId, momento);
        if (locacao.some((v) => v.tipo === 'inquilino' && v.terminado)) {
          throw jaTemHabilitado(
            'O inquilino ainda está no prazo de carência. Antes, desocupe a unidade, cadastre um novo contrato ou registre o retorno do proprietário.',
          );
        }
      }
      if (d.responsavelId) {
        const r = await tx
          .selectFrom('vinculo_unidade')
          .where('condominio_id', '=', c)
          .where('unidade_id', '=', d.unidadeId)
          .where('id', '=', d.responsavelId)
          .where('tipo', '!=', 'dependente')
          .where('fim', 'is', null)
          .select(['id', 'tipo', 'contrato_locacao_id'])
          .executeTakeFirst();
        if (!r) throw invalido('responsavel_vinculo_unidade_id');
        if (r.tipo !== 'inquilino' && unidade.situacao_ocupacao !== 'residida_pelo_proprietario') {
          throw new RegraDeNegocioViolada(
            'VINCULO_PROPRIETARIO_NAO_RESIDENTE',
            'O proprietário não mora nesta unidade, por isso o dependente dele não teria acesso.',
          );
        }
        responsavel = r;
      }
    }

    const conta = await acharOuCriarConta(tx, d.nome, d.email);
    const vinculoId = await vinculoVigente(tx, ator, conta.id, momento.agora);
    if (d.unidadeId) {
      await this.vincularUnidade(tx, ator, d, vinculoId, momento, responsavel);
    }
    if (d.funcionario) {
      await tx
        .insertInto('funcionario')
        .values({
          condominio_id: c,
          vinculo_condominio_id: vinculoId,
          ...d.funcionario,
          admitido_em: dataLocal(momento.agora, momento.fuso),
        })
        .execute();
    }
    // Só ids e códigos: nem nome nem e-mail.
    await this.auditoria.registrar(tx, {
      condominioId: c,
      ator: { usuarioId: ator.usuarioId },
      papelEfetivo: ator.papel,
      acao: 'pessoa.pre_cadastrar',
      entidadeTipo: 'vinculo_condominio',
      entidadeReferencia: vinculoId,
      depois: {
        usuario_id: conta.id,
        unidade_id: d.unidadeId,
        tipo: d.tipo,
        tipo_vinculo: d.tipoVinculo,
        conta_criada: conta.criada,
      },
      correlacaoOperacao: ator.correlacao,
    });
    await registrarConvite(tx, c, vinculoId);
    return vinculoId;
  }

  /** Cria o vínculo com a unidade, sempre sem habilitar ninguém: a ocupação não muda aqui. */
  private async vincularUnidade(
    tx: Transacao,
    ator: Ator,
    d: PreCadastro,
    vinculoId: string,
    { agora }: Momento,
    responsavel?: { id: string; contrato_locacao_id: string | null },
  ): Promise<void> {
    const c = ator.condominioId;
    const unidadeId = d.unidadeId!;
    if (d.tipo === 'morador' && d.tipoVinculo === 'proprietario_representante') {
      const habilitado = await tx
        .selectFrom('habilitacao_unidade as h')
        .innerJoin('vinculo_unidade as vu', 'vu.id', 'h.vinculo_unidade_id')
        .where('h.condominio_id', '=', c)
        .where('h.unidade_id', '=', unidadeId)
        .where('h.fim', 'is', null)
        .select('vu.vinculo_condominio_id')
        .executeTakeFirst();
      if (habilitado && habilitado.vinculo_condominio_id !== vinculoId) {
        throw jaTemHabilitado(
          'Esta unidade já tem um morador habilitado. Registre a mudança de morador antes.',
        );
      }
    }
    const existente = await tx
      .selectFrom('vinculo_unidade')
      .where('condominio_id', '=', c)
      .where('unidade_id', '=', unidadeId)
      .where('vinculo_condominio_id', '=', vinculoId)
      .where('fim', 'is', null)
      .select('id')
      .executeTakeFirst();
    if (existente) throw new Conflito();
    const { id } = await tx
      .insertInto('vinculo_unidade')
      .values({
        condominio_id: c,
        vinculo_condominio_id: vinculoId,
        unidade_id: unidadeId,
        tipo: d.tipoVinculo!,
        inicio: agora,
        contrato_locacao_id: responsavel?.contrato_locacao_id ?? null,
        responsavel_vinculo_id: responsavel?.id ?? null,
      })
      .returning('id')
      .executeTakeFirstOrThrow();
    // O dependente mora na unidade: abre o período de residência (MER, episodio_moradia).
    if (responsavel) {
      await tx
        .insertInto('episodio_moradia')
        .values({ condominio_id: c, vinculo_unidade_id: id, inicio: agora })
        .execute();
    }
  }

  // Do usuario só saem id, nome e e-mail: estado, tema e anonimização não são lidos.
  private vinculos(tx: Transacao, ator: Ator) {
    return tx
      .selectFrom('vinculo_condominio as vc')
      .innerJoin('usuario as u', 'u.id', 'vc.usuario_id')
      .where('vc.condominio_id', '=', ator.condominioId)
      .select([
        'vc.id',
        'vc.usuario_id',
        'u.nome',
        'u.email_normalizado as email',
        'vc.inicio',
        'vc.fim',
      ]);
  }

  private async comFuncoes(
    tx: Transacao,
    { agora, fuso }: Momento,
    linhas: {
      id: string;
      usuario_id: string;
      nome: string;
      email: string | null;
      inicio: Date;
      fim: Date | null;
    }[],
    vencidos: { id: string }[],
  ): Promise<Vinculo[]> {
    if (!linhas.length) return [];
    const ids = linhas.map((l) => l.id);
    const unidades = await unidadesDosVinculos(tx, ids, fuso, agora);
    // O que a administradora gerencia, com ou sem acesso hoje: por isso não vem de `unidades` acima.
    let abertos = tx
      .selectFrom('vinculo_unidade as vu')
      .innerJoin('unidade as u', 'u.id', 'vu.unidade_id')
      .leftJoin('bloco as b', 'b.id', 'u.bloco_id')
      .where('vu.vinculo_condominio_id', 'in', ids)
      .where('vu.fim', 'is', null)
      .orderBy('b.nome')
      .orderBy('u.identificacao')
      .orderBy('vu.id')
      .select([
        'vu.vinculo_condominio_id',
        'vu.id as vinculo_unidade_id',
        'vu.unidade_id',
        'u.identificacao',
        'b.nome as bloco_nome',
        'vu.tipo as tipo_vinculo',
      ]);
    if (vencidos.length) {
      abertos = abertos.where(
        'vu.id',
        'not in',
        vencidos.map((v) => v.id),
      );
    }
    const vinculosDeUnidade = await abertos.execute();
    const funcionarios = await tx
      .selectFrom('funcionario')
      .where('vinculo_condominio_id', 'in', ids)
      .where('desligado_em', 'is', null)
      .where(sql<boolean>`admitido_em <= ${dataLocal(agora, fuso)}::date`)
      .select('vinculo_condominio_id')
      .execute();
    const mandatos = await tx
      .selectFrom('mandato')
      .where('vinculo_condominio_id', 'in', ids)
      .where('inicio', '<=', agora)
      .where((eb) => eb.or([eb('fim', 'is', null), eb('fim', '>', agora)]))
      .select(['vinculo_condominio_id', 'funcao'])
      .execute();

    return linhas.map((l) => {
      const de = <T extends { vinculo_condominio_id: string | null }>(itens: T[]) =>
        itens.filter((i) => i.vinculo_condominio_id === l.id);
      const tem = new Set<string>([
        ...de(unidades).map((u) => u.papel),
        ...de(funcionarios).map(() => 'funcionario'),
        ...de(mandatos).map((m) => (m.funcao.startsWith('sindico') ? 'sindico' : m.funcao)),
      ]);
      return {
        id: l.id,
        usuario_id: l.usuario_id,
        nome: l.nome,
        email: l.email!,
        funcoes: FUNCOES.filter((f) => tem.has(f)),
        inicio: l.inicio.toISOString(),
        fim: l.fim?.toISOString() ?? null,
        unidades: de(vinculosDeUnidade).map((u) => ({
          vinculo_unidade_id: u.vinculo_unidade_id,
          unidade_id: u.unidade_id,
          identificacao: u.identificacao,
          bloco_nome: u.bloco_nome,
          tipo_vinculo: u.tipo_vinculo as Vinculo['unidades'][number]['tipo_vinculo'],
        })),
      };
    });
  }
}

const FUNCOES = [
  'morador',
  'proprietario_nao_residente',
  'funcionario',
  'sindico',
  'subsindico',
  'conselho_fiscal',
];
