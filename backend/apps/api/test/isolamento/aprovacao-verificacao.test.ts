// RM-22, etapa 5: a janela do app_verificacao na transação que aprova o pedido (V202612300001). Os
// efeitos usam as funções reais de modulos/condominio, sobre a conexão do app_verificacao. Cada teste
// roda numa transação desfeita no fim, salvo os de concorrência.
import { createHash, randomUUID } from 'node:crypto';
import { Kysely } from 'kysely';
import { PostgresJSDialect } from 'kysely-postgres-js';
import type { Sql, TransactionSql as Tx } from 'postgres';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { conectar } from '../../db/scripts/ambiente.js';
import {
  carregarCenario,
  condominio,
  governanca,
  juntar,
  moradores,
  plataforma,
  type Condominio,
  type Unidade,
  type Usuario,
  uuidV5,
} from '../../db/seeds/fixtures.js';
import { sql, type DbApp, type Transacao } from '../../src/compartilhado/tenant/index.js';
import { acharOuCriarConta, vinculoVigente } from '../../src/modulos/condominio/aplicacao/conta.js';
import {
  mandatoVigente,
  SINDICOS,
} from '../../src/modulos/condominio/aplicacao/mandatos.servico.js';
import {
  abrirEpisodios,
  ateAgora,
  encerrarSemLaco,
  gravarUnidade,
  habilitar,
  meiaNoite,
  momentoDoCondominio,
  travarUnidade,
  travarVinculos,
} from '../../src/modulos/condominio/aplicacao/unidade-em-uso.js';
import { registrarConvite } from '../../src/modulos/condominio/eventos/publicados/convite-de-acesso.js';
import { abrirContexto, amb, BANCO_TESTE, disputar, resultado } from './apoio.js';

const CENARIO = 'aprovacao-rm22';
const cond = (chave: string, dados: Partial<Condominio> = {}) =>
  condominio(CENARIO, chave, { modalidade_gestao: 'autogestao_essencial', ...dados });
const [NOVO, BLOCOS, GOV, PROF, ALHEIO, CORRIDA] = [
  cond('novo'),
  cond('blocos'),
  cond('governado'),
  cond('profissional'),
  cond('alheio'),
  cond('corrida'),
];
const TRANSICAO = cond('transicao', { modalidade_gestao: 'com_administradora' });
const [VENCIDO, FUTURO] = [cond('sub-vencido'), cond('sub-futuro')];
/** Síndico profissional que tem, ou não, outro laço com o condomínio além do mandato. */
const COM_LACO = [
  { laco: 'nenhum', fecha: true },
  { laco: 'funcionario', fecha: false },
  { laco: 'desligado', fecha: true },
  { laco: 'conselho', fecha: false },
  { laco: 'reeleito', fecha: false },
  { laco: 'unidade', fecha: false },
].map((l) => ({ ...l, c: cond(`laco-${l.laco}`) }));
const condominios = [
  NOVO,
  BLOCOS,
  GOV,
  PROF,
  ALHEIO,
  CORRIDA,
  TRANSICAO,
  VENCIDO,
  FUTURO,
  ...COM_LACO.map((l) => l.c),
];
const P = plataforma(CENARIO, condominios);
const [admin, revisor] = P.usuarios as [Usuario, Usuario, Usuario];
const deBlocos = moradores(CENARIO, BLOCOS, { comBlocos: true });
const deGov = moradores(CENARIO, GOV, { comBlocos: false });
const deProf = moradores(CENARIO, PROF, { comBlocos: false });
const deAlheio = moradores(CENARIO, ALHEIO, { comBlocos: true });
const gov = governanca(CENARIO, GOV, deGov, { comSubstituicao: true });
const prof = governanca(CENARIO, PROF, deProf, { profissional: true });
const govAlheio = governanca(CENARIO, ALHEIO, deAlheio, { comSubstituicao: true });
const [dono101, dono102, inquilino102] = deBlocos.usuarios as [Usuario, Usuario, Usuario];
const unidadeAvulsa = (identificacao: string, dados: Partial<Unidade>): Unidade => ({
  id: uuidV5(`unidade:${identificacao}`, BLOCOS.id),
  condominio_id: BLOCOS.id,
  bloco_id: deBlocos.blocos[0]!.id,
  identificacao,
  fracao_ideal: null,
  situacao_ocupacao: 'desocupada',
  regularizacao_pendente: false,
  versao: 1,
  ...dados,
});
const alugadaPendente = unidadeAvulsa('104', {
  situacao_ocupacao: 'alugada',
  regularizacao_pendente: true,
});
const resididaPendente = unidadeAvulsa('105', {
  situacao_ocupacao: 'residida_pelo_proprietario',
  regularizacao_pendente: true,
});

const verificacao = conectar(amb, 'app_verificacao', BANCO_TESTE);
const outra = conectar(amb, 'app_verificacao', BANCO_TESTE);
const app = conectar(amb, 'app_user', BANCO_TESTE);
const fixtures = conectar(amb, 'fixtures', BANCO_TESTE);
beforeAll(async () => {
  await carregarCenario(amb, {
    cenario: CENARIO,
    condominios,
    ...juntar([
      deBlocos,
      deGov,
      deProf,
      deAlheio,
      gov,
      prof,
      govAlheio,
      vencido.listas,
      futuro.listas,
      ...lacos.map((l) => l.listas),
      P,
      { unidades: [alugadaPendente, resididaPendente] },
    ]),
  });
});
afterAll(async () => {
  // Os convites commitados ficariam pendentes para os testes do despachante, no mesmo banco.
  await fixtures`delete from condomifacil.evento_saida
    where condominio_id in ${fixtures(condominios.map((c) => c.id))}`;
  await Promise.all([verificacao, outra, app, fixtures].map((c) => c.end()));
});

const ROLLBACK = new Error('rollback');
const como = (tx: Tx, u: Usuario) => abrirContexto(tx, { usuario: u.id });
const desfeita = (fn: (tx: Tx) => Promise<unknown>) =>
  expect(
    verificacao.begin(async (tx) => {
      await como(tx, admin);
      await fn(tx);
      throw ROLLBACK;
    }),
  ).rejects.toBe(ROLLBACK);
const tentar = (tx: Tx, fn: (sp: Tx) => Promise<unknown>) =>
  resultado(tx.savepoint((sp) => fn(sp)));
/** Um caso num savepoint sempre desfeito, com as restrições do commit já verificadas. */
const caso = async (tx: Tx, fn: (sp: Tx) => Promise<unknown>) => {
  const r = await tentar(tx, async (sp) => {
    await fn(sp);
    await sp`set constraints all immediate`;
    throw ROLLBACK;
  });
  return r === String(ROLLBACK) ? 'ok' : r;
};
/** O Kysely do aplicativo dentro de uma transação (ou savepoint) já aberta pelo teste. */
const kysely = (tx: Tx) =>
  new Kysely<DbApp>({
    dialect: new PostgresJSDialect({
      postgres: Object.assign(() => {}, {
        reserve: () => Promise.resolve({ unsafe: tx.unsafe.bind(tx), release: () => {} }),
      }) as unknown as Sql,
    }),
  }).withSchema('condomifacil') as unknown as Transacao;

type Linha = Record<string, string | number | null>;
const inserir = (tx: Tx, tabela: string, linha: Linha) =>
  tx`insert into ${tx(`condomifacil.${tabela}`)} ${tx(linha)}`;

interface Pedido {
  id: string;
  c: string;
  email: string;
  nome: string;
  dados: Linha;
}
const HOJE = new Date().toISOString().slice(0, 10);
const daqui = (dias: number) => new Date(Date.now() + dias * 86_400_000);
const diaDaqui = (dias: number) => daqui(dias).toISOString().slice(0, 10);
const morador = (unidade: string, bloco: string | null = null): Linha => ({
  evento: 'primeira_habilitacao',
  mandato_funcao: 'sindico_morador',
  mandato_inicio: '2026-12-01',
  unidade_identificacao: unidade,
  unidade_bloco_nome: bloco,
});
const PROFISSIONAL: Linha = {
  evento: 'primeira_habilitacao',
  mandato_funcao: 'sindico_profissional',
  mandato_inicio: '2026-12-01',
};
const encerramento = (data: string, motivo = 'renuncia', evento = 'renuncia_ou_destituicao') => ({
  evento,
  encerramento_motivo: motivo,
  encerramento_data: data,
});
const EMERGENCIA: Linha = {
  evento: 'emergencia',
  substituicao_inicio: daqui(0).toISOString(),
  substituicao_fim_previsto: daqui(10).toISOString(),
};
const NOVA = { nome: 'Pessoa Interessada Fictícia', email: 'interessada.aprovacao@exemplo.test' };

/** Governança com o mandato do subsíndico fora da vigência e uma substituição ainda aberta. */
const subForaDaVigencia = (c: Condominio, mandato: Linha, inicio: Date) => {
  const base = moradores(CENARIO, c, { comBlocos: false });
  const g = governanca(CENARIO, c, base);
  const [sindico, sub] = g.mandatos as [(typeof g.mandatos)[0], (typeof g.mandatos)[0]];
  Object.assign(sub, mandato);
  const aberta = {
    id: randomUUID(),
    condominio_id: c.id,
    mandato_sindico_id: sindico.id,
    mandato_subsindico_id: sub.id,
    inicio: inicio.toISOString(),
    fim_previsto: daqui(20).toISOString(),
    fim: null,
    ativado_por_id: sindico.registrado_por_id,
    desativado_por_id: null,
    motivo: null,
  };
  return { sindico, sub, aberta, listas: juntar([base, g, { substituicoes: [aberta] }]) };
};
const vencido = subForaDaVigencia(VENCIDO, { fim: '2026-06-01T00:00:00Z' }, daqui(-5));
const futuro = subForaDaVigencia(FUTURO, { inicio: daqui(5).toISOString() }, daqui(10));

const lacos = COM_LACO.map(({ laco, c }) => {
  const base = moradores(CENARIO, c, { comBlocos: false });
  const g = governanca(CENARIO, c, base, { profissional: true });
  const sindico = g.mandatos[0]!;
  const desta = { condominio_id: c.id, vinculo_condominio_id: sindico.vinculo_condominio_id };
  const mandato = { ...sindico, id: randomUUID() };
  if (laco === 'reeleito') sindico.fim = daqui(30).toISOString();
  const funcionario = {
    ...desta,
    id: randomUUID(),
    setor: 'Portaria',
    empresa_nome: null,
    admitido_em: '2026-01-01',
    desligado_em: laco === 'desligado' ? '2026-02-01' : null,
  };
  const extras: Record<string, Parameters<typeof juntar>[0][0]> = {
    funcionario: { funcionarios: [funcionario] },
    desligado: { funcionarios: [funcionario] },
    conselho: { mandatos: [{ ...mandato, funcao: 'conselho_fiscal' }] },
    reeleito: { mandatos: [{ ...mandato, inicio: daqui(30).toISOString() }] },
    unidade: {
      vinculosUnidade: [
        {
          ...desta,
          id: randomUUID(),
          unidade_id: base.unidades[2]!.id, // a desocupada, que não tem dono
          tipo: 'proprietario_representante',
          inicio: '2026-01-01T00:00:00Z',
          fim: null,
          contrato_locacao_id: null,
          responsavel_vinculo_id: null,
        },
      ],
    },
  };
  return { sindico, listas: juntar([base, g, extras[laco] ?? {}]) };
});

/** Pedido com todos os comprovantes, já em análise. */
const pedir = async (
  tx: Tx,
  { id: c }: Condominio,
  dados: Linha,
  { nome, email }: { nome: string; email: string } = NOVA,
): Promise<Pedido> => {
  const id = randomUUID();
  const [{ autor }] = await tx<[{ autor: string }]>`select condomifacil.usuario_atual() as autor`;
  await inserir(tx, 'pedido_verificacao', {
    id,
    condominio_id: c,
    interessado_nome: nome,
    interessado_email: email,
    registrado_por_id: autor,
    ...dados,
  });
  const [{ tipos }] = await tx<[{ tipos: string[] }]>`
    select condomifacil.comprovantes_faltantes(${id}) as tipos`;
  for (const tipo of tipos) {
    const arquivo_id = randomUUID();
    const hash_conteudo = createHash('sha256').update(arquivo_id).digest('hex');
    await inserir(tx, 'arquivo', {
      id: arquivo_id,
      condominio_id: c,
      tipo_midia: 'application/pdf',
      tamanho_bytes: 1000,
      hash_conteudo,
    });
    await inserir(tx, 'comprovante_verificacao', {
      condominio_id: c,
      pedido_id: id,
      arquivo_id,
      tipo,
      hash_conteudo,
    });
  }
  return { id, c, email, nome, dados };
};
const pessoa = (u: Usuario) => ({ nome: u.nome, email: u.email_normalizado! });
const decidir = (tx: Tx, p: Pedido, por = admin, resultadoDela = 'aprovada', etapa = 'decisao') =>
  inserir(tx, 'decisao_verificacao', {
    condominio_id: p.c,
    pedido_id: p.id,
    etapa,
    resultado: resultadoDela,
    motivo: resultadoDela === 'recusada' ? 'Motivo fictício' : null,
    decidido_por_id: por.id,
  });
const contestar = (tx: Tx, p: Pedido) => tx`
  update condomifacil.pedido_verificacao set estado = 'em_revisao', contestado_em = now(),
    motivo_contestacao = 'Contestação fictícia' where id = ${p.id}`;

/** O que a entrega 5c fará na primeira habilitação, na posse e na recuperação. */
const habilitarSindico = async (tx: Tx, p: Pedido, por = admin) => {
  const k = kysely(tx);
  const { c, dados } = p;
  const ator = { condominioId: c, usuarioId: por.id, papel: 'admin_plataforma', correlacao: 'x' };
  await travarVinculos(k, c);
  const momento = await momentoDoCondominio(k, c, { agora: () => new Date() });
  const { agora, fuso } = momento;
  const conta = await acharOuCriarConta(k, p.nome, p.email);
  const vinculo = await vinculoVigente(k, ator, conta.id, agora);
  let unidade: string | null = null;
  if (dados.unidade_identificacao) {
    const nome = dados.unidade_bloco_nome as string | null;
    const blocos = await k.selectFrom('bloco').where('condominio_id', '=', c).selectAll().execute();
    if (!nome && blocos.length) throw new Error('UNIDADE_BLOCO_OBRIGATORIO');
    const bloco = nome
      ? (blocos.find((b) => b.nome === nome)?.id ??
        (
          await k
            .insertInto('bloco')
            .values({ condominio_id: c, nome })
            .returning('id')
            .executeTakeFirstOrThrow()
        ).id)
      : null;
    const identificacao = dados.unidade_identificacao as string;
    const achada = await k
      .selectFrom('unidade')
      .where('condominio_id', '=', c)
      .where('identificacao', '=', identificacao)
      .where('bloco_id', 'is not distinct from', bloco)
      .select('id')
      .executeTakeFirst();
    unidade = (
      achada ??
      (await k
        .insertInto('unidade')
        .values({ condominio_id: c, bloco_id: bloco, identificacao })
        .returning('id')
        .executeTakeFirstOrThrow())
    ).id;
    await travarUnidade(k, c, unidade);
    const dono = await k
      .selectFrom('vinculo_unidade')
      .where('unidade_id', '=', unidade)
      .where('tipo', '=', 'proprietario_representante')
      .where('fim', 'is', null)
      .select(['id', 'vinculo_condominio_id'])
      .executeTakeFirst();
    if (dono && dono.vinculo_condominio_id !== vinculo) {
      throw new Error('UNIDADE_COM_OUTRO_PROPRIETARIO');
    }
    const vu =
      dono ??
      (await k
        .insertInto('vinculo_unidade')
        .values({
          condominio_id: c,
          vinculo_condominio_id: vinculo,
          unidade_id: unidade,
          tipo: 'proprietario_representante',
          inicio: agora,
        })
        .returning('id')
        .executeTakeFirstOrThrow());
    const { situacao_ocupacao } = await k
      .selectFrom('unidade')
      .where('id', '=', unidade)
      .select('situacao_ocupacao')
      .executeTakeFirstOrThrow();
    const habilitado = await k
      .selectFrom('habilitacao_unidade')
      .where('unidade_id', '=', unidade)
      .where('fim', 'is', null)
      .select('id')
      .executeTakeFirst();
    if (!habilitado && situacao_ocupacao !== 'alugada') {
      await habilitar(k, ator, unidade, vu.id, agora);
      await abrirEpisodios(k, c, [vu.id], agora);
      await gravarUnidade(k, c, unidade, {
        situacao_ocupacao: 'residida_pelo_proprietario',
        regularizacao_pendente: false,
      });
    }
  }
  await k
    .insertInto('mandato')
    .values({
      condominio_id: c,
      vinculo_condominio_id: vinculo,
      funcao: dados.mandato_funcao as string,
      unidade_referencia_id: unidade,
      inicio: meiaNoite(dados.mandato_inicio as string, fuso),
      fim: dados.mandato_fim ? meiaNoite(dados.mandato_fim as string, fuso) : null,
      registrado_por_id: por.id,
    })
    .execute();
  await registrarConvite(k, c, vinculo);
  return { conta, vinculo, unidade };
};

/** Renúncia, destituição e vacância: como MandatosServico.encerrar, só o síndico. */
const encerrarSindico = async (tx: Tx, p: Pedido, por = admin) => {
  const k = kysely(tx);
  await travarVinculos(k, p.c);
  const { agora, fuso } = await momentoDoCondominio(k, p.c, { agora: () => new Date() });
  const sindico = await mandatoVigente(k, p.c, SINDICOS, agora);
  if (!sindico) throw new Error('SUBSTITUICAO_SEM_SINDICO');
  const motivo = p.dados.encerramento_motivo as string;
  const { fim, vinculo_condominio_id } = await k
    .updateTable('mandato')
    .set({
      fim: sql<Date>`greatest(inicio, ${meiaNoite(p.dados.encerramento_data as string, fuso)})`,
      encerramento_motivo: motivo === 'desligamento' ? 'desligamento_profissional' : motivo,
    })
    .where('id', '=', sindico.id)
    .returning(['fim', 'vinculo_condominio_id'])
    .executeTakeFirstOrThrow();
  const substituicoes = await k
    .updateTable('substituicao')
    .set({
      fim: sql<Date>`least(${ateAgora(fim!)}, fim_previsto)`,
      desativado_por_id: por.id,
    })
    .where('condominio_id', '=', p.c)
    .where('fim', 'is', null)
    .where('mandato_sindico_id', '=', sindico.id)
    .returning('id')
    .execute();
  const saida = [{ id: sindico.id, vinculo_condominio_id }];
  await encerrarSemLaco(k, p.c, saida, ateAgora(fim!), []);
  return { sindico: sindico.id, fim: fim!, substituicoes: substituicoes.map((s) => s.id) };
};

const substituir = async (tx: Tx, p: Pedido, por = admin) => {
  const k = kysely(tx);
  await travarVinculos(k, p.c);
  const agora = new Date();
  const sub = await mandatoVigente(k, p.c, ['subsindico'], agora);
  const sindico = await mandatoVigente(k, p.c, SINDICOS, agora);
  if (!sub || !sindico) throw new Error('SUBSTITUICAO_SEM_TITULAR');
  await inserir(tx, 'substituicao', {
    condominio_id: p.c,
    mandato_sindico_id: sindico.id,
    mandato_subsindico_id: sub.id,
    inicio: p.dados.substituicao_inicio!,
    fim_previsto: p.dados.substituicao_fim_previsto!,
    ativado_por_id: por.id,
  });
};

// A primeira coluna identifica a linha; usuario traz sempre os dois Admins, que não são da janela.
const JANELA = {
  usuario: 'id',
  bloco: 'id',
  unidade: 'id',
  apuracao_condominio: 'condominio_id',
  vinculo_condominio: 'id',
  vinculo_unidade: 'id',
  habilitacao_unidade: 'id',
  episodio_moradia: 'id',
  funcionario: 'vinculo_condominio_id',
  mandato: 'id',
  vigencia_sindico: 'mandato_id',
  substituicao: 'id',
} as const;
type Visto = Record<keyof typeof JANELA, string[]>;
const visto = async (tx: Tx): Promise<Visto> => {
  const v = {} as Visto;
  for (const [t, coluna] of Object.entries(JANELA) as [keyof Visto, string][]) {
    const linhas = await tx.unsafe<{ x: string }[]>(`select ${coluna} as x from condomifacil.${t}`);
    v[t] = linhas.map((l) => l.x).filter((x) => x !== admin.id && x !== revisor.id);
  }
  return v;
};
const NADA = Object.fromEntries(Object.keys(JANELA).map((t) => [t, []])) as unknown as Visto;
const ids = (linhas: { id: string }[]) => linhas.map((l) => l.id);
const contar = (v: Visto) => Object.fromEntries(Object.entries(v).map(([t, l]) => [t, l.length]));
const semRls = <T extends object>(consulta: string) => fixtures.unsafe<T[]>(consulta);

test('antes, durante e depois: só a transação que gravou a aprovação vê o caso, e só o titular que decidiu', async () => {
  const doDono = pessoa(deGov.usuarios[0]!);
  for (const [onde, dados, quem] of [
    [BLOCOS, morador('101', 'A'), pessoa(dono101)],
    [GOV, encerramento(HOJE), doDono],
    [GOV, EMERGENCIA, doDono],
  ] as const) {
    await desfeita(async (tx) => {
      expect(await visto(tx)).toEqual(NADA);
      const p = await pedir(tx, onde, dados, quem);
      expect(await visto(tx)).toEqual(NADA);
      await caso(tx, async (sp) => {
        await decidir(sp, p, admin, 'recusada');
        expect(await visto(sp)).toEqual(NADA);
        await contestar(sp, p);
        expect(await visto(sp)).toEqual(NADA);
      });
      await decidir(tx, p);
      const aberto = await visto(tx);
      expect(Object.values(aberto).flat().length).toBeGreaterThan(1);
      // O outro Admin não decidiu: nem na mesma transação, nem em outra conexão.
      await como(tx, revisor);
      expect(await visto(tx)).toEqual(NADA);
      for (const u of [admin, revisor])
        await outra.begin(async (t2) => {
          await como(t2, u);
          expect(await visto(t2)).toEqual(NADA);
        });
      await como(tx, admin);
      expect(await visto(tx)).toEqual(aberto);
    });
    await outra.begin(async (tx) => {
      await como(tx, admin);
      expect(await visto(tx)).toEqual(NADA);
    });
  }
});

test('sem aprovação nada é gravado em nenhuma tabela da janela', async () => {
  const v = deBlocos.vinculosCondominio[0]!;
  const vu = deBlocos.vinculosUnidade[0]!;
  const base = { condominio_id: BLOCOS.id };
  const autor = { registrado_por_id: admin.id };
  const u = deBlocos.unidades[0]!.id;
  const [s, sub] = ids(gov.mandatos) as [string, string];
  const inclusoes: [string, Linha][] = [
    ['usuario', { nome: NOVA.nome, email_normalizado: NOVA.email }],
    ['bloco', { ...base, nome: 'A2' }],
    ['unidade', { ...base, bloco_id: deBlocos.blocos[0]!.id, identificacao: '101' }],
    ['vinculo_condominio', { ...base, usuario_id: dono101.id, inicio: HOJE }],
    [
      'vinculo_unidade',
      { ...base, vinculo_condominio_id: v.id, unidade_id: u, tipo: vu.tipo, inicio: HOJE },
    ],
    [
      'habilitacao_unidade',
      { ...base, unidade_id: u, vinculo_unidade_id: vu.id, inicio: HOJE, ...autor },
    ],
    ['episodio_moradia', { ...base, vinculo_unidade_id: vu.id, inicio: HOJE }],
    [
      'mandato',
      {
        ...base,
        vinculo_condominio_id: v.id,
        funcao: 'sindico_morador',
        unidade_referencia_id: u,
        inicio: HOJE,
        ...autor,
      },
    ],
    [
      'substituicao',
      {
        condominio_id: GOV.id,
        mandato_sindico_id: s,
        mandato_subsindico_id: sub,
        inicio: daqui(1).toISOString(),
        fim_previsto: daqui(2).toISOString(),
        ativado_por_id: admin.id,
      },
    ],
  ];
  const alteracoes = [
    'unidade set regularizacao_pendente = true',
    'apuracao_condominio set unidades = unidades',
    `mandato set fim = now(), encerramento_motivo = 'renuncia'`,
    'vigencia_sindico set fim = now()',
    'substituicao set fim = now(), desativado_por_id = null',
  ];
  await desfeita(async (tx) => {
    const p = await pedir(tx, BLOCOS, morador('101', 'A'), pessoa(dono101));
    for (const passo of ['em análise', 'recusada']) {
      if (passo === 'recusada') await decidir(tx, p, admin, 'recusada');
      for (const [tabela, linha] of inclusoes)
        expect(await tentar(tx, (sp) => inserir(sp, tabela, linha)), tabela).toBe('42501');
      for (const a of alteracoes)
        expect((await tx.unsafe(`update condomifacil.${a}`)).count, a).toBe(0);
    }
  });
});

test('primeira habilitação em condomínio vazio: conta, bloco e unidade nascem, e o síndico entra habilitado', async () => {
  await desfeita(async (tx) => {
    const p = await pedir(tx, NOVO, morador('302', 'Bloco B'));
    await decidir(tx, p);
    const r = await habilitarSindico(tx, p);
    expect(r.conta.criada).toBe(true);
    await tx`set constraints all immediate`;
    const v = await visto(tx);
    expect(contar(v)).toEqual({
      ...Object.fromEntries(Object.keys(JANELA).map((t) => [t, 1])),
      substituicao: 0,
      funcionario: 0,
    });
    const [estado] = await tx`
      select u.situacao_ocupacao, u.regularizacao_pendente, a.unidades, m.usuario_id, m.funcao
      from condomifacil.unidade u, condomifacil.apuracao_condominio a, condomifacil.mandato m`;
    expect(estado).toEqual({
      situacao_ocupacao: 'residida_pelo_proprietario',
      regularizacao_pendente: false,
      unidades: 1, // o gatilho achou a linha
      usuario_id: r.conta.id, // preenchido pelo gatilho
      funcao: 'sindico_morador',
    });
  });
});

test('unidade existente: desocupada e com regularização pendente são habilitadas; residida pelo próprio não muda', async () => {
  await desfeita(async (tx) => {
    for (const [unidade, bloco, quem, criaVinculo] of [
      ['103', 'B', NOVA, true],
      ['105', 'A', NOVA, true],
      ['101', 'A', pessoa(dono101), false],
    ] as const) {
      const r = await caso(tx, async (sp) => {
        const p = await pedir(sp, BLOCOS, morador(unidade, bloco), quem);
        await decidir(sp, p);
        const { conta } = await habilitarSindico(sp, p);
        expect(conta.criada).toBe(criaVinculo);
        const [u] = await sp`
          select situacao_ocupacao, regularizacao_pendente, versao from condomifacil.unidade`;
        expect(u).toEqual({
          situacao_ocupacao: 'residida_pelo_proprietario',
          regularizacao_pendente: false,
          versao: criaVinculo ? 2 : 1,
        });
        expect((await visto(sp)).habilitacao_unidade).toHaveLength(1);
      });
      expect(r, unidade).toBe('ok');
    }
  });
});

test('unidade alugada: o proprietário recebe vínculo e mandato, sem ser habilitado, com ou sem inquilino habilitado', async () => {
  await desfeita(async (tx) => {
    for (const [unidade, quem, habilitacoes, pendente] of [
      ['104', NOVA, [], true],
      ['102', pessoa(dono102), [deBlocos.habilitacoesUnidade[1]!.id], false],
    ] as const) {
      const r = await caso(tx, async (sp) => {
        const p = await pedir(sp, BLOCOS, morador(unidade, 'A'), quem);
        await decidir(sp, p);
        await habilitarSindico(sp, p);
        // Força a verificação do commit, que o vínculo sozinho não agenda.
        await sp`update condomifacil.unidade set regularizacao_pendente = regularizacao_pendente`;
        const [u] = await sp`
          select situacao_ocupacao, regularizacao_pendente from condomifacil.unidade`;
        expect(u).toEqual({ situacao_ocupacao: 'alugada', regularizacao_pendente: pendente });
        const v = await visto(sp);
        expect(v.habilitacao_unidade).toEqual(habilitacoes);
        expect(v.mandato).toHaveLength(1);
      });
      expect(r, unidade).toBe('ok');
    }
    // Habilitar o proprietário mesmo assim é recusado pela regra do commit.
    const p = await pedir(tx, BLOCOS, morador('104', 'A'));
    await decidir(tx, p);
    const { unidade } = await habilitarSindico(tx, p);
    expect(
      await caso(tx, async (sp) => {
        const [vu] = await sp<[{ id: string }]>`select id from condomifacil.vinculo_unidade`;
        await inserir(sp, 'habilitacao_unidade', {
          condominio_id: BLOCOS.id,
          unidade_id: unidade,
          vinculo_unidade_id: vu.id,
          inicio: HOJE,
          registrado_por_id: admin.id,
        });
      }),
    ).toBe('unidade_habilitado_coerente');
  });
});

test('outro proprietário e bloco faltando no pedido são detectados; a transação desfeita não deixa nada', async () => {
  await desfeita(async (tx) => {
    expect(
      await caso(tx, async (sp) => {
        const p = await pedir(sp, BLOCOS, morador('101', 'A'));
        await decidir(sp, p);
        await habilitarSindico(sp, p);
      }),
    ).toBe('Error: UNIDADE_COM_OUTRO_PROPRIETARIO');
    expect(await visto(tx)).toEqual(NADA);
    // Mesmo que o serviço não confira, a restrição do banco segura.
    expect(
      await caso(tx, async (sp) => {
        const p = await pedir(sp, BLOCOS, { ...PROFISSIONAL, ...morador('101', 'A') });
        await decidir(sp, p);
        const k = kysely(sp);
        const conta = await acharOuCriarConta(k, p.nome, p.email);
        const ator = { condominioId: p.c, usuarioId: admin.id, papel: 'x', correlacao: 'x' };
        await inserir(sp, 'vinculo_unidade', {
          condominio_id: p.c,
          vinculo_condominio_id: await vinculoVigente(k, ator, conta.id, new Date()),
          unidade_id: deBlocos.unidades[0]!.id,
          tipo: 'proprietario_representante',
          inicio: HOJE,
        });
      }),
    ).toBe('vinculo_unidade_proprietario_vigente');
    expect(
      await caso(tx, async (sp) => {
        const p = await pedir(sp, BLOCOS, morador('101'));
        await decidir(sp, p);
        // A 101 é do bloco A: sem o bloco no pedido, não é a unidade dele.
        expect((await visto(sp)).unidade).toEqual([]);
        await habilitarSindico(sp, p);
      }),
    ).toBe('Error: UNIDADE_BLOCO_OBRIGATORIO');
  });
});

test('síndico profissional, posse futura e recuperação; mandato vigente da mesma função é recusado', async () => {
  await desfeita(async (tx) => {
    const futura = { evento: 'posse', mandato_inicio: diaDaqui(30), mandato_fim: diaDaqui(700) };
    for (const [onde, dados, esperado] of [
      [NOVO, PROFISSIONAL, 'ok'],
      [NOVO, { ...PROFISSIONAL, evento: 'posse', mandato_inicio: diaDaqui(30) }, 'ok'],
      [NOVO, { ...morador('1'), ...futura }, 'ok'],
      [NOVO, { ...morador('1'), evento: 'recuperacao' }, 'ok'],
      [NOVO, { ...morador('1'), mandato_funcao: 'subsindico', evento: 'posse' }, 'ok'],
      [GOV, { ...morador('103'), evento: 'recuperacao' }, 'mandato_um_sindico'],
      [GOV, { ...morador('103'), ...futura }, 'mandato_um_sindico'], // o atual não tem prazo
    ] as [Condominio, Linha, string][]) {
      const r = await caso(tx, async (sp) => {
        const p = await pedir(sp, onde, dados);
        await decidir(sp, p);
        await habilitarSindico(sp, p);
        const v = await visto(sp);
        const doSindico = dados.mandato_funcao !== 'subsindico';
        expect(v.mandato).toHaveLength(1);
        expect(v.vigencia_sindico).toEqual(doSindico ? v.mandato : []);
        if (dados.mandato_funcao === 'sindico_profissional')
          expect(contar(v)).toMatchObject({ bloco: 0, unidade: 0, vinculo_unidade: 0 });
      });
      expect(r, JSON.stringify(dados)).toBe(esperado);
    }
  });
});

test('revisão que aprova abre a mesma janela, só para quem revisou', async () => {
  await desfeita(async (tx) => {
    const p = await pedir(tx, NOVO, morador('302'));
    await decidir(tx, p, admin, 'recusada');
    await contestar(tx, p);
    await como(tx, revisor);
    expect(await visto(tx)).toEqual(NADA);
    await decidir(tx, p, revisor, 'aprovada', 'revisao');
    await habilitarSindico(tx, p, revisor);
    await tx`set constraints all immediate`;
    expect((await visto(tx)).mandato).toHaveLength(1);
    await como(tx, admin); // quem recusou não ganha a janela da revisão
    expect(await visto(tx)).toEqual(NADA);
  });
});

test('encerramento, com data de hoje ou passada, fecha o mandato e as substituições abertas, sem tocar o resto', async () => {
  // Uma substituição vigente e uma agendada; o cenário já tem uma encerrada.
  const abertas = [randomUUID(), randomUUID()];
  const [sindico, sub] = gov.mandatos;
  await fixtures`insert into condomifacil.substituicao ${fixtures(
    abertas.map((id, i) => ({
      id,
      condominio_id: GOV.id,
      mandato_sindico_id: sindico!.id,
      mandato_subsindico_id: sub!.id,
      inicio: daqui(i ? 20 : -20),
      fim_previsto: daqui(i ? 30 : 10),
      ativado_por_id: sindico!.registrado_por_id,
    })),
  )}`;
  try {
    await desfeita(async (tx) => {
      for (const [data, evento, motivo] of [
        [HOJE, 'renuncia_ou_destituicao', 'renuncia'],
        [diaDaqui(-5), 'renuncia_ou_destituicao', 'destituicao'],
        [diaDaqui(-40), 'vacancia', 'renuncia'], // antes de a substituição vigente começar
        ['2025-12-01', 'vacancia', 'renuncia'], // antes do próprio mandato: fim = início
      ] as const) {
        const r = await caso(tx, async (sp) => {
          const p = await pedir(sp, GOV, encerramento(data, motivo, evento));
          await decidir(sp, p);
          const antes = await visto(sp);
          expect(antes.mandato.sort()).toEqual([sindico!.id, sub!.id].sort());
          expect(contar(antes)).toMatchObject({
            usuario: 0,
            bloco: 0,
            unidade: 0,
            vinculo_condominio: 1, // o do síndico, que é morador da 101
            vinculo_unidade: 1,
            habilitacao_unidade: 0,
            episodio_moradia: 0,
            funcionario: 0,
          });
          const e = await encerrarSindico(sp, p);
          expect(e.sindico).toBe(sindico!.id);
          expect(e.substituicoes.sort()).toEqual([...abertas].sort());
          // Tem unidade: o vínculo com o condomínio continua.
          const [v] = await sp`select fim from condomifacil.vinculo_condominio`;
          expect(v).toEqual({ fim: null });
          const [m] = await sp`
            select encerramento_motivo, fim = ${e.fim} as fechado
            from condomifacil.mandato where id = ${sindico!.id}`;
          expect(m).toEqual({ encerramento_motivo: motivo, fechado: true });
        });
        expect(r, data).toBe('ok');
      }
      // O subsíndico não é encerrado por este pedido, nem com outro motivo ou antes da data.
      const p = await pedir(tx, GOV, encerramento(HOJE));
      await decidir(tx, p);
      const fechar = (id: string, motivo: string, fim: Date) =>
        tentar(tx, async (sp) => {
          const r = await sp`
            update condomifacil.mandato set fim = ${fim}, encerramento_motivo = ${motivo}
            where id = ${id}`;
          if (!r.count) throw new Error('nenhuma linha');
        });
      expect(await fechar(sub!.id, 'renuncia', new Date())).toBe('Error: nenhuma linha');
      expect(await fechar(gov.mandatos[2]!.id, 'renuncia', new Date())).toBe(
        'Error: nenhuma linha',
      );
      expect(await fechar(sindico!.id, 'destituicao', new Date())).toBe('42501');
      expect(await fechar(sindico!.id, 'renuncia', daqui(-10))).toBe('42501');
    });
    // O síndico profissional sai pelo motivo próprio.
    await desfeita(async (tx) => {
      const p = await pedir(tx, PROF, encerramento(HOJE, 'desligamento'));
      await decidir(tx, p);
      expect((await encerrarSindico(tx, p)).sindico).toBe(prof.mandatos[0]!.id);
    });
  } finally {
    await fixtures`delete from condomifacil.substituicao where id in ${fixtures(abertas)}`;
  }
});

test.each([
  ['vencido', VENCIDO, vencido],
  ['futuro', FUTURO, futuro],
] as const)(
  'subsíndico com mandato %s: o encerramento fecha a substituição aberta; a emergência não o vê',
  async (_nome, onde, { sindico, sub, aberta }) => {
    await desfeita(async (tx) => {
      const e = await pedir(tx, onde, encerramento(HOJE));
      const r = await caso(tx, async (sp) => {
        await decidir(sp, e);
        const subs = await sp`select id from condomifacil.mandato where funcao = 'subsindico'`;
        expect(subs.map((m) => m.id)).toEqual([sub.id]);
        // Visível não é vigente: o serviço continua filtrando.
        expect(await mandatoVigente(kysely(sp), onde.id, ['subsindico'], new Date())).toBe(
          undefined,
        );
        const feito = await encerrarSindico(sp, e);
        expect(feito).toMatchObject({ sindico: sindico.id, substituicoes: [aberta.id] });
        const [s] = await sp`
          select fim is not null as fechada from condomifacil.substituicao where id = ${aberta.id}`;
        expect(s).toEqual({ fechada: true });
      });
      expect(r).toBe('ok');
      const p = await pedir(tx, onde, EMERGENCIA);
      await decidir(tx, p);
      expect((await visto(tx)).mandato).toEqual([sindico.id]);
      expect(await tentar(tx, (sp) => substituir(sp, p))).toBe('Error: SUBSTITUICAO_SEM_TITULAR');
    });
  },
);

test.each(COM_LACO.map((l, i) => ({ ...l, ...lacos[i]! })))(
  'síndico que sai, outro laço $laco: o vínculo com o condomínio fecha = $fecha',
  async ({ c, fecha, sindico }) => {
    await desfeita(async (tx) => {
      const p = await pedir(tx, c, encerramento(diaDaqui(-2), 'desligamento'));
      const vinculo = sindico.vinculo_condominio_id;
      const semDecisao = await tx`update condomifacil.vinculo_condominio set fim = now()`;
      expect(semDecisao.count).toBe(0);
      await decidir(tx, p);
      const v = await visto(tx);
      expect(v.vinculo_condominio).toEqual([vinculo]); // ninguém mais do condomínio
      expect(v.funcionario.filter((f) => f !== vinculo)).toEqual([]);
      await encerrarSindico(tx, p);
      const [depois] = await tx`
        select fim is not null as fechado from condomifacil.vinculo_condominio`;
      expect(depois).toEqual({ fechado: fecha });
    });
  },
);

test('encerramento não habilita, não abre moradia nem convida; a emergência não vê o vínculo do síndico', async () => {
  await desfeita(async (tx) => {
    await decidir(tx, await pedir(tx, GOV, encerramento(HOJE)));
    const vu = deGov.vinculosUnidade[0]!;
    const base = { condominio_id: GOV.id, vinculo_unidade_id: vu.id, inicio: HOJE };
    expect((await visto(tx)).vinculo_unidade).toEqual([vu.id]);
    expect(await caso(tx, (sp) => inserir(sp, 'episodio_moradia', base))).toBe('42501');
    const habilitacao = { ...base, unidade_id: vu.unidade_id, registrado_por_id: admin.id };
    expect(await caso(tx, (sp) => inserir(sp, 'habilitacao_unidade', habilitacao))).toBe('42501');
    expect(
      await caso(tx, (sp) => registrarConvite(kysely(sp), GOV.id, vu.vinculo_condominio_id)),
    ).toBe('42501');
  });
  await desfeita(async (tx) => {
    await decidir(tx, await pedir(tx, GOV, EMERGENCIA));
    expect(await visto(tx)).toMatchObject({
      vinculo_condominio: [],
      vinculo_unidade: [],
      funcionario: [],
    });
  });
});

test('convite: só o do interessado, só com a janela aberta', async () => {
  await desfeita(async (tx) => {
    const convidar = (c: Condominio, vinculo: string) =>
      caso(tx, (sp) => registrarConvite(kysely(sp), c.id, vinculo));
    const [, meu, doInquilino] = ids(deBlocos.vinculosCondominio) as [string, string, string];
    const p = await pedir(tx, BLOCOS, morador('102', 'A'), pessoa(dono102));
    expect(await convidar(BLOCOS, meu)).toBe('42501');
    const recusada = await caso(tx, async (sp) => {
      await decidir(sp, p, admin, 'recusada');
      await registrarConvite(kysely(sp), BLOCOS.id, meu);
    });
    expect(recusada).toBe('42501');
    await decidir(tx, p);
    expect(await convidar(BLOCOS, meu)).toBe('ok');
    expect(await convidar(BLOCOS, doInquilino)).toBe('42501');
    expect(await convidar(ALHEIO, meu)).toBe('42501');
    expect(await convidar(ALHEIO, deAlheio.vinculosCondominio[0]!.id)).toBe('42501');
    const CONVITE = 'acesso.convite_solicitado';
    const gravar = (tipo: string, carga: Record<string, string>) =>
      caso(
        tx,
        (sp) => sp`
          insert into condomifacil.evento_saida (condominio_id, tipo, entidade_referencia,
            carga_minima_restrita, chave_idempotencia)
          values (${BLOCOS.id}, ${tipo}, ${meu}, ${sp.json(carga)}, 'x')`,
      );
    expect(await gravar(CONVITE, { vinculo_condominio_id: meu })).toBe('ok');
    expect(await gravar('outro.evento', { vinculo_condominio_id: meu })).toBe('42501');
    expect(await gravar(CONVITE, { vinculo_condominio_id: doInquilino })).toBe('42501');
    expect(await gravar(CONVITE, { vinculo_condominio_id: meu, nome: 'x' })).toBe('42501');
  });
});

test('interessado já inquilino ou dependente da unidade: o tipo do vínculo dele é visível', async () => {
  await desfeita(async (tx) => {
    for (const [i, tipo] of [
      [2, 'inquilino'],
      [3, 'dependente'],
    ] as const) {
      const quem = pessoa(deBlocos.usuarios[i]!);
      const r = await caso(tx, async (sp) => {
        await decidir(sp, await pedir(sp, BLOCOS, morador('102', 'A'), quem));
        const linhas = await sp`
          select vu.tipo from condomifacil.vinculo_unidade vu
          join condomifacil.vinculo_condominio vc on vc.id = vu.vinculo_condominio_id
          where vu.fim is null`;
        expect([...linhas]).toEqual([{ tipo }]);
      });
      expect(r).toBe('ok');
    }
  });
});

test('sem síndico ou subsíndico vigente a falta é visível: o serviço recusa', async () => {
  await desfeita(async (tx) => {
    for (const [dados, efeito] of [
      [encerramento(HOJE), encerrarSindico],
      [EMERGENCIA, substituir],
    ] as const) {
      const p = await pedir(tx, BLOCOS, dados);
      await decidir(tx, p);
      expect(await tentar(tx, (sp) => efeito(sp, p))).toMatch(/SUBSTITUICAO_SEM/);
    }
  });
});

test('emergência registra a substituição dos dois vigentes; o Admin que é o beneficiário não aciona', async () => {
  await desfeita(async (tx) => {
    const p = await pedir(tx, GOV, EMERGENCIA);
    await decidir(tx, p);
    expect(await caso(tx, (sp) => substituir(sp, p))).toBe('ok');
    const linha = {
      condominio_id: GOV.id,
      inicio: daqui(0).toISOString(),
      fim_previsto: daqui(1).toISOString(),
      ativado_por_id: admin.id,
    };
    const [sindico, sub, conselheiro] = gov.mandatos;
    for (const [s, b, esperado] of [
      [sub!.id, sindico!.id, 'substituicao_funcoes_dos_mandatos'],
      [sindico!.id, conselheiro!.id, '42501'], // invisível: não passa em silêncio
      [govAlheio.mandatos[0]!.id, sub!.id, '42501'],
    ] as const)
      expect(
        await caso(tx, (sp) =>
          inserir(sp, 'substituicao', {
            ...linha,
            mandato_sindico_id: s,
            mandato_subsindico_id: b,
          }),
        ),
      ).toBe(esperado);
    // A emergência não encerra mandato nem substituição.
    expect(
      (await tx`update condomifacil.mandato set fim = now(), encerramento_motivo = 'renuncia'`)
        .count,
    ).toBe(0);
  });
  // O subsíndico também é Admin da plataforma (dado só deste caso).
  const subsindico = deGov.usuarios[1]!;
  const atribuicao = randomUUID();
  await fixtures`insert into condomifacil.atribuicao_plataforma ${fixtures({
    id: atribuicao,
    usuario_id: subsindico.id,
    papel: 'admin',
    inicio: '2026-01-01T00:00:00Z',
    concedente_usuario_id: admin.id,
    concedida_em: '2026-01-01T00:00:00Z',
  })}`;
  try {
    await desfeita(async (tx) => {
      await como(tx, subsindico);
      const p = await pedir(tx, GOV, EMERGENCIA);
      await decidir(tx, p, subsindico);
      expect(await caso(tx, (sp) => substituir(sp, p, subsindico))).toBe(
        'substituicao_beneficiario_nao_aciona',
      );
    });
  } finally {
    await fixtures`delete from condomifacil.atribuicao_plataforma where id = ${atribuicao}`;
  }
});

test('com a janela aberta, outro condomínio, outra unidade e outras pessoas não aparecem nem são gravados', async () => {
  await desfeita(async (tx) => {
    const p = await pedir(tx, BLOCOS, morador('102', 'A'), pessoa(dono102));
    await decidir(tx, p);
    const [, vDono102, vInquilino, vDependente] = deBlocos.vinculosUnidade;
    expect(await visto(tx)).toEqual({
      ...NADA,
      usuario: [dono102.id],
      bloco: expect.arrayContaining(ids(deBlocos.blocos)),
      unidade: [deBlocos.unidades[1]!.id],
      apuracao_condominio: [BLOCOS.id],
      vinculo_condominio: [deBlocos.vinculosCondominio[1]!.id],
      vinculo_unidade: expect.arrayContaining([vDono102!.id, vInquilino!.id, vDependente!.id]),
      habilitacao_unidade: [deBlocos.habilitacoesUnidade[1]!.id],
    });
    // Colunas que ficam fora mesmo na janela.
    for (const c of [
      'select senha_hash from condomifacil.usuario',
      'select estado from condomifacil.usuario',
      'select contrato_locacao_id from condomifacil.vinculo_unidade',
      'select motivo from condomifacil.substituicao',
      'select registrado_por_id from condomifacil.mandato',
      'select 1 from condomifacil.contrato_locacao',
      'select 1 from condomifacil.auditoria',
      'select 1 from condomifacil.evento_saida',
      'select 1 from condomifacil.requisicao_idempotente',
    ])
      expect(await tentar(tx, (sp) => sp.unsafe(c)), c).toBe('42501');

    const base = { condominio_id: BLOCOS.id };
    const meu = deBlocos.vinculosCondominio[1]!.id;
    const [u101, u102] = deBlocos.unidades;
    const autor = { registrado_por_id: admin.id };
    const mandato = {
      ...base,
      vinculo_condominio_id: meu,
      funcao: 'sindico_morador',
      unidade_referencia_id: u102!.id,
      inicio: HOJE,
      ...autor,
    };
    const casos: [string, Linha, string][] = [
      ['mandato', mandato, 'ok'],
      ['mandato', { ...mandato, registrado_por_id: revisor.id }, '42501'],
      ['mandato', { ...mandato, funcao: 'subsindico' }, '42501'], // não é a função aprovada
      ['mandato', { ...mandato, unidade_referencia_id: u101!.id }, '42501'],
      [
        'mandato',
        { ...mandato, vinculo_condominio_id: deBlocos.vinculosCondominio[2]!.id },
        '42501',
      ],
      ['usuario', { nome: 'Outra', email_normalizado: 'outra.aprovacao@exemplo.test' }, '42501'],
      ['bloco', { ...base, nome: 'C' }, '42501'],
      ['bloco', { condominio_id: ALHEIO.id, nome: 'A' }, '42501'],
      ['unidade', { ...base, bloco_id: deBlocos.blocos[0]!.id, identificacao: '999' }, '42501'],
      [
        'unidade',
        { ...base, bloco_id: deBlocos.blocos[1]!.id, identificacao: '102' }, // outro bloco
        '42501',
      ],
      ['vinculo_condominio', { ...base, usuario_id: inquilino102.id, inicio: HOJE }, '42501'],
      [
        'vinculo_condominio',
        { condominio_id: ALHEIO.id, usuario_id: dono102.id, inicio: HOJE },
        '42501',
      ],
      [
        'vinculo_unidade',
        {
          ...base,
          vinculo_condominio_id: meu,
          unidade_id: u101!.id,
          tipo: 'proprietario_representante',
          inicio: HOJE,
        },
        '42501',
      ],
      ['episodio_moradia', { ...base, vinculo_unidade_id: vInquilino!.id, inicio: HOJE }, '42501'],
      [
        'habilitacao_unidade',
        {
          ...base,
          unidade_id: u102!.id,
          vinculo_unidade_id: vInquilino!.id,
          inicio: HOJE,
          ...autor,
        },
        '42501',
      ],
      [
        'vigencia_sindico',
        { ...base, mandato_id: randomUUID(), inicio: HOJE },
        'projecao_so_por_gatilho',
      ],
    ];
    for (const [tabela, linha, esperado] of casos)
      expect(await caso(tx, (sp) => inserir(sp, tabela, linha)), JSON.stringify(linha)).toBe(
        esperado,
      );
    expect(
      await tentar(tx, (sp) => sp`update condomifacil.apuracao_condominio set unidades = 0`),
    ).toBe('projecao_so_por_gatilho');
    expect((await tx`update condomifacil.unidade set versao = versao`).count).toBe(1);
    for (const t of Object.keys(JANELA))
      expect(await tentar(tx, (sp) => sp.unsafe(`delete from condomifacil.${t}`)), t).toBe('42501');
  });
});

test('app_user não ganha a função da janela nem outra leitura', async () => {
  await app.begin(async (tx) => {
    await abrirContexto(tx, { usuario: admin.id, escopo: 'plataforma' });
    expect(
      await tentar(tx, (sp) => sp`select condomifacil.aprovacao_em_curso(${randomUUID()})`),
    ).toBe('42501');
    expect(await tx`select 1 from condomifacil.unidade`).toHaveLength(0);
    expect(await tx`select 1 from condomifacil.mandato`).toHaveLength(0);
  });
});

const preparar = (c: Condominio, dados: Linha, quem?: { nome: string; email: string }) =>
  verificacao.begin(async (tx) => {
    await como(tx, admin);
    return pedir(tx, c, dados, quem);
  });
const estados = (...pedidos: Pedido[]) =>
  semRls<{ id: string; estado: string }>(
    `select id, estado from condomifacil.pedido_verificacao
     where id in (${pedidos.map((p) => `'${p.id}'`).join(',')})`,
  ).then((l) => pedidos.map((p) => l.find((x) => x.id === p.id)!.estado));
const [doAdmin, doRevisor] = [{ usuario: admin.id }, { usuario: revisor.id }];

test('concorrência: de duas aprovações que dão o mesmo cargo só uma efetiva, e a outra some inteira', async () => {
  const p1 = await preparar(CORRIDA, morador('10', 'Torre'));
  const p2 = await preparar(
    CORRIDA,
    { ...morador('10', 'Torre'), evento: 'posse' },
    { nome: 'Outra Pessoa Fictícia', email: 'outra.corrida@exemplo.test' },
  );
  const aprovar =
    (p: Pedido, por: Usuario) =>
    async (tx: Tx): Promise<void> => {
      await decidir(tx, p, por);
      await habilitarSindico(tx, p, por);
    };
  expect(
    await disputar(
      'app_verificacao',
      [doAdmin, aprovar(p1, admin)],
      [doRevisor, aprovar(p2, revisor)],
    ),
  ).toEqual(['ok', 'Error: UNIDADE_COM_OUTRO_PROPRIETARIO']);
  expect(await estados(p1, p2)).toEqual(['aprovada', 'em_analise']);
  // O mesmo pedido, de novo: a decisão única recusa antes de abrir a janela.
  expect(
    await resultado(
      verificacao.begin(async (tx) => {
        await como(tx, revisor);
        await aprovar(p1, revisor)(tx);
      }),
    ),
  ).toBe('pedido_verificacao_estado');
  const [n] = await semRls(`
    select (select count(*)::int from condomifacil.unidade where condominio_id = '${CORRIDA.id}') as unidades,
      (select unidades from condomifacil.apuracao_condominio where condominio_id = '${CORRIDA.id}') as apuradas,
      (select count(*)::int from condomifacil.mandato where condominio_id = '${CORRIDA.id}') as mandatos,
      (select count(*)::int from condomifacil.vigencia_sindico where condominio_id = '${CORRIDA.id}') as vigencias,
      (select count(*)::int from condomifacil.usuario where email_normalizado = '${p2.email}') as contas,
      (select count(*)::int from condomifacil.evento_saida where condominio_id = '${CORRIDA.id}') as convites`);
  expect(n).toEqual({
    unidades: 1,
    apuradas: 1,
    mandatos: 1,
    vigencias: 1,
    contas: 0,
    convites: 1,
  });
  // Depois do commit a janela fechou, até para quem aprovou.
  await verificacao.begin(async (tx) => {
    await como(tx, admin);
    expect(await visto(tx)).toEqual(NADA);
  });
});

test('concorrência: aprovação contra transição de gestão, nas duas ordens', async () => {
  const transitar = (nova: 'autogestao_essencial' | 'com_administradora') => async (tx: Tx) => {
    const autogestao = nova === 'autogestao_essencial';
    await inserir(tx, 'transicao_gestao', {
      condominio_id: TRANSICAO.id,
      modalidade_anterior: autogestao ? 'com_administradora' : 'autogestao_essencial',
      modalidade_nova: nova,
      administradora_id: autogestao ? null : P.administradoras[0]!.id,
      autoridade_solicitante: 'assembleia',
      representacao_verificada: autogestao ? 'habilitacao_aprovada' : 'contrato_administracao',
      registrado_por_id: admin.id,
    });
    await tx`update condomifacil.condominio set modalidade_gestao = ${nova}
      where id = ${TRANSICAO.id}`;
    if (autogestao)
      await tx`update condomifacil.administracao_condominio set fim = now()
        where condominio_id = ${TRANSICAO.id} and fim is null`;
    else
      await inserir(tx, 'administracao_condominio', {
        id: randomUUID(),
        condominio_id: TRANSICAO.id,
        administradora_id: P.administradoras[0]!.id,
        inicio: new Date().toISOString(),
      });
  };
  const plataformaComo = (tx: Tx) => abrirContexto(tx, { usuario: admin.id, escopo: 'plataforma' });
  const naPlataforma = (fn: (tx: Tx) => Promise<unknown>) =>
    resultado(
      app.begin(async (tx) => {
        await plataformaComo(tx);
        await fn(tx);
      }),
    );
  /** Com `primeira` parada antes do commit, inicia a segunda; devolve se ela esperou. */
  const cruzar = async (
    aprovar: (tx: Tx) => Promise<unknown>,
    transicao: (tx: Tx) => Promise<unknown>,
    primeira: 'aprovacao' | 'transicao',
  ) => {
    const abrir = {
      aprovacao: (durante?: () => Promise<void>) =>
        resultado(
          verificacao.begin(async (tx) => {
            await como(tx, admin);
            await aprovar(tx);
            await durante?.();
          }),
        ),
      transicao: (durante?: () => Promise<void>) =>
        naPlataforma(async (tx) => {
          await transicao(tx);
          await durante?.();
        }),
    };
    const segunda = primeira === 'aprovacao' ? 'transicao' : 'aprovacao';
    let depois!: Promise<string>;
    let esperou = false;
    const r1 = await abrir[primeira](async () => {
      depois = abrir[segunda]();
      esperou = await Promise.race([
        depois.then(() => false),
        new Promise<boolean>((ok) => setTimeout(() => ok(true), 1500)),
      ]);
    });
    return { [primeira]: r1, [segunda]: await depois, esperou };
  };

  const habilitando = (p: Pedido) => async (tx: Tx) => {
    await decidir(tx, p);
    await habilitarSindico(tx, p);
  };
  // 1. A aprovação cria a unidade e trava a apuração: a transição espera, relê e acha o síndico.
  const p = await preparar(TRANSICAO, morador('1'));
  expect(await cruzar(habilitando(p), transitar('autogestao_essencial'), 'aprovacao')).toEqual({
    aprovacao: 'ok',
    transicao: 'ok',
    esperou: true,
  });

  // 2. O encerramento em curso e a volta para a administradora não dependem um do outro.
  const e = await preparar(TRANSICAO, encerramento(HOJE));
  const encerrando = async (tx: Tx) => {
    await decidir(tx, e);
    await encerrarSindico(tx, e);
  };
  expect(await cruzar(encerrando, transitar('com_administradora'), 'aprovacao')).toEqual({
    aprovacao: 'ok',
    transicao: 'ok',
    esperou: false,
  });

  // 3. O profissional não tem unidade, então nada faz a transição esperar: ela não vê o síndico
  // ainda não gravado e é recusada, sem efeito.
  const posse = await preparar(TRANSICAO, {
    ...PROFISSIONAL,
    evento: 'posse',
    mandato_inicio: diaDaqui(1),
  });
  expect(await cruzar(habilitando(posse), transitar('autogestao_essencial'), 'aprovacao')).toEqual({
    aprovacao: 'ok',
    transicao: 'transicao_gestao_sem_sindico',
    esperou: false,
  });

  // 4. Na ordem inversa a aprovação espera a transição e efetiva sobre o estado novo.
  const sub = await preparar(
    TRANSICAO,
    { ...morador('2'), evento: 'posse', mandato_funcao: 'subsindico' },
    { nome: 'Subsíndica Fictícia', email: 'sub.transicao@exemplo.test' },
  );
  expect(await cruzar(habilitando(sub), transitar('autogestao_essencial'), 'transicao')).toEqual({
    aprovacao: 'ok',
    transicao: 'ok',
    esperou: true,
  });
  const [estado] = await semRls(`
    select c.modalidade_gestao, count(*)::int as mandatos,
      bool_and(m.fim is not distinct from v.fim and m.inicio = v.inicio) as projecao_certa
    from condomifacil.condominio c
    join condomifacil.mandato m on m.condominio_id = c.id
    join condomifacil.vigencia_sindico v on v.mandato_id = m.id
    where c.id = '${TRANSICAO.id}' group by 1`);
  expect(estado).toEqual({
    modalidade_gestao: 'autogestao_essencial',
    mandatos: 2,
    projecao_certa: true,
  });
});
