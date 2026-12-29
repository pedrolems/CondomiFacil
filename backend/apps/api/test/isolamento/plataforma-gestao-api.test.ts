// RM-22, etapa 3, entrega 2b: transição de gestão e assinatura negociada. Banco próprio; HTTP real
// com app_user. Só dados fictícios.
import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import type { TransactionSql } from 'postgres';
import type request from 'supertest';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { conectar } from '../../db/scripts/ambiente.js';
import { TenantContext } from '../../src/compartilhado/tenant/index.js';
import { inicioDoProximoCiclo } from '../../src/modulos/plataforma/aplicacao/comum.js';
import type { Pessoa } from './apoio-api.js';
import { amb } from './apoio.js';
import {
  ambienteDaPlataforma,
  ADMINISTRADORAS,
  CONDOMINIOS,
  DESDE,
  MANDATOS,
} from './apoio-plataforma.js';
import { provarRevogacao } from './apoio-revogacao.js';

const BANCO = 'condomifacil_teste_plataforma_gestao_api';
const {
  fx,
  su,
  pessoa,
  token,
  fechar,
  iniciar,
  pedir,
  op,
  codigo,
  campos,
  novaAdministradora,
  novoCondominio,
  adicionar,
  semGravar,
  auditoria,
} = ambienteDaPlataforma(BANCO);
let app: INestApplication;
let admin: Pessoa;
/** Administradora de origem e de destino, cada uma com uma pessoa na equipe. */
let a: { id: string; p: Pessoa };
let b: { id: string; p: Pessoa };

async function administradoraComEquipe() {
  const { id } = await novaAdministradora();
  const p = await pessoa();
  await adicionar(id, p);
  return { id, p };
}

beforeAll(async () => {
  ({ app, admin } = await iniciar());
  a = await administradoraComEquipe();
  b = await administradoraComEquipe();
});
afterAll(() => fechar());

type Modalidade = 'com_administradora' | 'autogestao_essencial';
const COM = 'com_administradora';
const AUTO = 'autogestao_essencial';

// ---- cenário ----
const criar = (m: Modalidade) => novoCondominio(m, m === COM ? { administradora_id: a.id } : {});
async function sindico(c: string) {
  const p = await pessoa();
  const v = randomUUID();
  await fx`insert into condomifacil.vinculo_condominio (id, condominio_id, usuario_id, inicio)
    values (${v}, ${c}, ${p.id}, ${DESDE})`;
  await fx`insert into condomifacil.mandato
      (condominio_id, vinculo_condominio_id, funcao, inicio, registrado_por_id)
    values (${c}, ${v}, 'sindico_profissional', ${DESDE}, ${admin.id})`;
  return p;
}
const unidades = (c: string, n: number) =>
  su`insert into condomifacil.unidade (condominio_id, identificacao)
    select ${c}, 'U' || g from generate_series(1, ${n}::int) g`;
const entrada = (m: Modalidade, extra: object = {}) => ({
  modalidade_gestao: m,
  autoridade_solicitante: 'sindico',
  representacao_verificada: 'mandato_vigente',
  ...(m === COM && { administradora_id: b.id }),
  ...extra,
});
const transicionar = (c: string, corpo: object) =>
  op('TransicionarGestao', admin, 'post', `${CONDOMINIOS}/${c}/transicao`, corpo);
const assinar = (c: string, valor: number | null) =>
  op('AlterarAssinatura', admin, 'put', `${CONDOMINIOS}/${c}/assinatura`, {
    valor_negociado_centavos: valor,
  });
async function ok(r: Promise<request.Response>, status = 201) {
  const x = await r;
  expect(x.status, JSON.stringify(x.body)).toBe(status);
  return x.body;
}

// ---- observação ----
const assinaturas = async (c: string) =>
  (
    await su`select p.codigo as plano, pp.unidades_de as faixa, s.ciclo_dia as dia,
        s.inicio, s.fim, s.fim is not distinct from s.inicio as cancelada,
        s.fim is null as aberta, now() <@ tstzrange(s.inicio, s.fim) as vigente,
        s.valor_negociado_centavos::int as valor
      from condomifacil.assinatura_condominio s
      join condomifacil.preco_plano pp on pp.id = s.preco_plano_id
      join condomifacil.plano p on p.id = pp.plano_id
      where s.condominio_id = ${c} order by s.inicio, s.fim nulls last`
  ).map((l) => ({ ...l }) as Record<string, unknown> & { inicio: Date; fim: Date | null });
const vigente = async (c: string) => (await assinaturas(c)).find((s) => s.vigente)!;
const agendada = async (c: string) =>
  (await assinaturas(c)).find((s) => s.aberta && !s.vigente && !s.cancelada);
async function estado(c: string) {
  const [x] = await su`select modalidade_gestao as modalidade,
      (select administradora_id from condomifacil.administracao_condominio
        where condominio_id = c.id and fim is null) as administradora,
      (select count(*)::int from condomifacil.transicao_gestao where condominio_id = c.id)
        as transicoes
    from condomifacil.condominio c where id = ${c}`;
  const dados = x as Record<'modalidade' | 'administradora' | 'transicoes', unknown>;
  return { ...dados, assinaturas: await assinaturas(c) };
}
/** Recusada: código do contrato e nada muda. */
async function recusa(c: string, pedido: () => Promise<request.Response>) {
  const antes = await estado(c);
  const r = await semGravar(pedido);
  expect(await estado(c)).toEqual(antes);
  return r;
}

describe('transição', () => {
  test.each<[Modalidade, Modalidade]>([
    [COM, AUTO],
    [COM, COM],
    [AUTO, COM],
  ])('%s -> %s', async (de, para) => {
    const c = await criar(de);
    await sindico(c);
    const antes = await assinaturas(c);
    const r = await ok(transicionar(c, entrada(para)));
    expect(r).toMatchObject({
      condominio_id: c,
      modalidade_anterior: de,
      modalidade_gestao: para,
      administradora_id: para === COM ? b.id : null,
    });
    expect(r).not.toHaveProperty('plano');
    expect(r).not.toHaveProperty('comercial_vigente_desde');
    // Plano e preço não mudam: a assinatura é a mesma.
    expect(await estado(c)).toEqual({
      modalidade: para,
      administradora: para === COM ? b.id : null,
      transicoes: 1,
      assinaturas: antes,
    });
    const [linha] = await auditoria(c).then((l) =>
      l.filter((x) => x.acao === 'condominio.transicionar_gestao'),
    );
    expect(linha!.depois).toMatchObject({
      transicao_id: r.id,
      modalidade_anterior: de,
      modalidade_gestao: para,
      autoridade_solicitante: 'sindico',
      representacao_verificada: 'mandato_vigente',
    });
    expect(JSON.stringify(linha)).not.toMatch(/exemplo\.test|Fict/);
  });

  test('cada recusa com o código do contrato, sem efeito parcial', async () => {
    const c = await criar(COM);
    const auto = await criar(AUTO);
    for (const [alvo, corpo] of [
      [c, entrada(COM, { administradora_id: a.id })],
      [auto, entrada(AUTO)],
    ] as const) {
      expect(codigo(await recusa(alvo, () => transicionar(alvo, corpo)))).toEqual([
        409,
        'MODALIDADE_JA_VIGENTE',
      ]);
    }
    const encerrada = (await novaAdministradora()).id;
    await ok(
      op('EncerrarAdministradora', admin, 'post', `${ADMINISTRADORAS}/${encerrada}/encerramento`),
      200,
    );
    for (const [corpo, status, esperado] of [
      [entrada(COM, { administradora_id: encerrada }), 409, 'ADMINISTRADORA_ESTADO_INVALIDO'],
      [entrada(COM, { administradora_id: null }), 422, 'ADMINISTRADORA_OBRIGATORIA'],
      [entrada(AUTO, { administradora_id: b.id }), 422, 'ADMINISTRADORA_NAO_PERMITIDA'],
      [entrada(AUTO), 422, 'TRANSICAO_SEM_SINDICO'],
    ] as const) {
      expect(codigo(await recusa(c, () => transicionar(c, corpo)))).toEqual([status, esperado]);
    }
    const inexistente = await recusa(c, () =>
      transicionar(c, entrada(COM, { administradora_id: randomUUID() })),
    );
    expect([inexistente.status, campos(inexistente)]).toEqual([400, ['administradora_id']]);
    for (const corpo of [
      {},
      entrada(AUTO, { autoridade_solicitante: 'morador' }),
      entrada(AUTO, { representacao_verificada: 'outra' }),
      entrada(AUTO, { representacao_verificada: 'contrato_gestao_suporte' }),
      { ...entrada(AUTO), modalidade_gestao: 'gestao_suporte' },
      entrada(AUTO, { extra: 1 }),
      entrada(COM, { administradora_id: 'x' }),
    ]) {
      expect((await recusa(c, () => transicionar(c, corpo))).status).toBe(400);
    }
    const p = await sindico(c);
    await su`insert into condomifacil.solicitacao (condominio_id, solicitante_id, tipo, descricao)
      values (${c}, ${p.id}, 'cadastro', 'Pedido fictício')`;
    expect(codigo(await recusa(c, () => transicionar(c, entrada(AUTO))))).toEqual([
      422,
      'TRANSICAO_COM_SOLICITACOES_PENDENTES',
    ]);
    const nada = randomUUID();
    expect((await transicionar(nada, entrada(AUTO))).status).toBe(404);
    expect((await assinar(nada, null)).status).toBe(404);
  });

  test('condomínio antigo: sem modalidade dá 404; sem assinatura ganha a primeira', async () => {
    const semModalidade = randomUUID();
    await su.begin(async (tx) => {
      await tx`alter table condomifacil.condominio drop constraint condominio_cnpj_obrigatorio,
        drop constraint condominio_modalidade_obrigatoria`;
      await tx`insert into condomifacil.condominio (id, nome)
        values (${semModalidade}, 'Antigo sem modalidade')`;
      await tx.unsafe(`alter table condomifacil.condominio
        add constraint condominio_cnpj_obrigatorio check (documento_protegido is not null
          and documento_protegido ~ '^[0-9A-Z]{12}[0-9]{2}$') not valid,
        add constraint condominio_modalidade_obrigatoria
          check (modalidade_gestao is not null) not valid`);
    });
    expect((await transicionar(semModalidade, entrada(AUTO))).status).toBe(404);
    expect((await assinar(semModalidade, null)).status).toBe(404);

    for (const [de, para] of [
      [AUTO, COM],
      [COM, AUTO],
    ] as const) {
      const c = await criar(de);
      await sindico(c);
      await su`delete from condomifacil.assinatura_condominio where condominio_id = ${c}`;
      expect((await recusa(c, () => assinar(c, null))).status).toBe(404);
      await ok(transicionar(c, entrada(para)));
      const [{ dia }] = (await su`select least(28, extract(day from now()
        at time zone 'America/Sao_Paulo'))::int as dia`) as unknown as [{ dia: number }];
      const [s, ...resto] = await assinaturas(c);
      expect(resto).toEqual([]);
      expect(s).toMatchObject({ plano: 'essencial', dia, aberta: true, vigente: true });
    }
  });

  test.each([
    [0, 1],
    [30, 1],
    [31, 31],
    [600, 301],
    [601, 601],
  ])('%i unidades, sem assinatura: faixa que começa em %i', async (n, faixa) => {
    const c = await criar(COM);
    await su`delete from condomifacil.assinatura_condominio where condominio_id = ${c}`;
    await unidades(c, n);
    await ok(transicionar(c, entrada(COM)));
    expect(await vigente(c)).toMatchObject({ faixa, valor: null });
  });

  test('não toca na assinatura agendada por ajuste', async () => {
    const c = await criar(COM);
    await sindico(c);
    await unidades(c, 601);
    await ok(assinar(c, 500000), 200);
    const antes = await assinaturas(c);
    await ok(transicionar(c, entrada(AUTO)));
    expect(await assinaturas(c)).toEqual(antes);
    expect(await agendada(c)).toMatchObject({ valor: 500000 });
  });
});

describe('acesso na requisição seguinte', () => {
  const negado = [403, 'VINCULO_INVALIDO'];
  const canal = (p: Pessoa, c: string, rota: string) => ({
    nome: rota,
    acessar: async () => codigo(await pedir(p, 'get', rota, undefined, c)),
    permitido: [200, undefined],
    negado,
  });
  const GESTAO = '/v1/sindico/gestao/funcionarios';

  test('a administradora antiga perde e a nova ganha', async () => {
    const c = await criar(COM);
    const nova = canal(b.p, c, MANDATOS);
    expect(await nova.acessar()).toEqual(negado);
    await provarRevogacao(() => ok(transicionar(c, entrada(COM))), canal(a.p, c, MANDATOS));
    expect(await nova.acessar()).toEqual([200, undefined]);
  });

  test('o síndico ganha a autogestão ao entrar e perde ao sair', async () => {
    const c = await criar(COM);
    const p = await sindico(c);
    await token(p);
    const gestao = canal(p, c, GESTAO);
    const fora = await gestao.acessar();
    expect(fora[0]).toBe(403);
    await ok(transicionar(c, entrada(AUTO)));
    await provarRevogacao(() => ok(transicionar(c, entrada(COM))), { ...gestao, negado: fora });
  });
});

describe('assinatura', () => {
  test('aceita, remove e recusa conforme a faixa', async () => {
    const c = await criar(AUTO);
    await unidades(c, 600);
    const r600 = await recusa(c, () => assinar(c, 100));
    expect([r600.status, campos(r600)]).toEqual([400, ['valor_negociado_centavos']]);
    // Remover é sempre aceito.
    await ok(assinar(c, null), 200);
    await su`insert into condomifacil.unidade (condominio_id, identificacao)
      values (${c}, 'extra')`;
    for (const valor of [0, -1, 1e30]) {
      expect((await recusa(c, () => assinar(c, valor))).status).toBe(400);
    }
    for (const corpo of [{}, { valor_negociado_centavos: null, franquia_negociada: null }]) {
      const r = await recusa(c, () =>
        op('AlterarAssinatura', admin, 'put', `${CONDOMINIOS}/${c}/assinatura`, corpo),
      );
      expect(r.status).toBe(400);
    }

    const antes = await vigente(c);
    const r = await ok(assinar(c, 120000), 200);
    expect(r).toMatchObject({
      condominio_id: c,
      plano: { codigo: 'essencial' },
      ciclo_dia: antes.dia,
      valor_negociado_centavos: 120000,
    });
    const inicio = new Date(r.efetiva_a_partir_de);
    expect(await vigente(c)).toMatchObject({ fim: inicio, valor: null, faixa: antes.faixa });
    expect(await agendada(c)).toMatchObject({ inicio, valor: 120000, faixa: 1 });
    const id = (
      await su`select id from condomifacil.assinatura_condominio
      where condominio_id = ${c} and fim is null`
    )[0]!.id as string;
    const [linha] = await auditoria(id);
    expect(linha).toMatchObject({
      acao: 'assinatura.alterar',
      depois: { condominio_id: c, valor_negociado_centavos: 120000 },
    });

    // Outro ajuste recai sobre a agendada: mesma data.
    const outro = await ok(assinar(c, null), 200);
    expect(outro.efetiva_a_partir_de).toBe(r.efetiva_a_partir_de);
    expect(await agendada(c)).toMatchObject({ inicio, valor: null });
  });
});

describe('ciclo seguinte', () => {
  const SP = 'America/Sao_Paulo';
  test.each([
    ['hoje é o dia do ciclo', '2026-03-10T15:00:00Z', SP, 10, '2026-04-10T03:00:00Z'],
    ['véspera, 23h59 no fuso', '2026-03-10T02:59:59Z', SP, 10, '2026-03-10T03:00:00Z'],
    ['na própria meia-noite', '2026-03-10T03:00:00Z', SP, 10, '2026-04-10T03:00:00Z'],
    ['virada de mês', '2026-01-31T12:00:00Z', SP, 5, '2026-02-05T03:00:00Z'],
    ['fevereiro, dia 28', '2026-01-29T12:00:00Z', SP, 28, '2026-02-28T03:00:00Z'],
    ['virada de ano', '2026-12-29T12:00:00Z', SP, 10, '2027-01-10T03:00:00Z'],
    [
      'já é o mês seguinte no fuso',
      '2026-12-31T16:00:00Z',
      'Asia/Tokyo',
      1,
      '2027-01-31T15:00:00Z',
    ],
    [
      'ainda é o mês anterior no fuso',
      '2026-04-01T02:00:00Z',
      'America/Manaus',
      1,
      '2026-04-01T04:00:00Z',
    ],
  ])('%s', async (_, agora, fuso, dia, esperado) => {
    const inicio = await app
      .get(TenantContext)
      .executarComoPlataforma({ usuarioId: admin.id }, (tx) =>
        inicioDoProximoCiclo(tx, fuso, dia, agora),
      );
    expect(inicio).toEqual(new Date(esperado));
  });
});

describe('concorrência', () => {
  /**
   * Outra conexão faz o papel da requisição concorrente: trava, escreve e só confirma depois que o
   * banco acusa o pedido esperando (ou que ele respondeu sem esperar).
   */
  async function durante(
    concorrente: (tx: TransactionSql) => Promise<unknown>,
    pedido: () => Promise<request.Response>,
  ) {
    await token(admin);
    const outra = conectar(amb, 'postgres', BANCO, 1);
    let resposta!: Promise<request.Response>;
    let esperou = false;
    try {
      await outra.begin(async (tx) => {
        await concorrente(tx);
        let respondeu = false;
        resposta = pedido();
        void resposta.then(() => (respondeu = true));
        for (let i = 0; !respondeu && !esperou; i++) {
          if (i === 200) throw new Error('o pedido não esperou nem respondeu');
          const [r] = await su<[{ n: number }]>`select count(*)::int as n from pg_locks l
            join pg_stat_activity x on x.pid = l.pid
            where x.datname = ${BANCO} and not l.granted`;
          esperou = r.n > 0;
          if (!esperou) await new Promise((fim) => setTimeout(fim, 25));
        }
      });
    } finally {
      await outra.end();
    }
    const r = await resposta;
    expect(esperou, 'o pedido não esperou a trava').toBe(true);
    return r;
  }
  // Os mesmos comandos que a API executa, pela outra conexão.
  async function transicaoPorFora(tx: TransactionSql, c: string, de: Modalidade, para: Modalidade) {
    await tx`insert into condomifacil.transicao_gestao (condominio_id, modalidade_anterior,
        modalidade_nova, administradora_id, autoridade_solicitante, representacao_verificada,
        registrado_por_id)
      values (${c}, ${de}, ${para}, ${para === COM ? b.id : null}, 'sindico', 'mandato_vigente',
        ${admin.id})`;
    await tx`update condomifacil.condominio set modalidade_gestao = ${para} where id = ${c}`;
    await tx`update condomifacil.administracao_condominio set fim = now()
      where condominio_id = ${c} and fim is null`;
    if (para === COM) {
      await tx`insert into condomifacil.administracao_condominio
        (condominio_id, administradora_id, inicio) values (${c}, ${b.id}, now())`;
    }
  }
  async function ajustePorFora(tx: TransactionSql, c: string, ciclo: Date) {
    await tx`select from condomifacil.condominio where id = ${c} for no key update`;
    await tx`update condomifacil.assinatura_condominio
      set fim = case when inicio > now() then inicio else ${ciclo} end
      where condominio_id = ${c} and fim is null`;
    await tx`insert into condomifacil.assinatura_condominio
        (condominio_id, preco_plano_id, inicio, ciclo_dia)
      select ${c}, pp.id, ${ciclo},
        (select ciclo_dia from condomifacil.assinatura_condominio
         where condominio_id = ${c} limit 1) from condomifacil.preco_plano pp
      join condomifacil.plano p on p.id = pp.plano_id
      where p.codigo = 'essencial' and pp.unidades_de = 1`;
  }
  const CICLO = new Date('2900-01-10T03:00:00Z');

  test('duas transições iguais: uma vence', async () => {
    for (let rodada = 0; rodada < 3; rodada++) {
      const c = await criar(COM);
      await sindico(c);
      const r = await Promise.all([1, 2].map(() => transicionar(c, entrada(AUTO))));
      expect(r.map((x) => x.status).sort()).toEqual([201, 409]);
      expect(r.find((x) => x.status === 409)!.body.codigo).toBe('MODALIDADE_JA_VIGENTE');
      expect((await estado(c)).transicoes).toBe(1);
    }
    const c = await criar(COM);
    await sindico(c);
    const r = await durante(
      (tx) => transicaoPorFora(tx, c, COM, AUTO),
      () => transicionar(c, entrada(AUTO)),
    );
    expect(codigo(r)).toEqual([409, 'MODALIDADE_JA_VIGENTE']);
  });

  test('a transição vem primeiro: o ajuste espera e agenda no ciclo seguinte', async () => {
    const c = await criar(COM);
    await sindico(c);
    const r = await durante(
      (tx) => transicaoPorFora(tx, c, COM, AUTO),
      () => assinar(c, null),
    );
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect(await agendada(c)).toMatchObject({ inicio: new Date(r.body.efetiva_a_partir_de) });
    expect(await estado(c)).toMatchObject({ modalidade: AUTO, transicoes: 1 });
  });

  test('o ajuste vem primeiro: a transição espera e preserva a agendada', async () => {
    const c = await criar(COM);
    await sindico(c);
    const r = await durante(
      (tx) => ajustePorFora(tx, c, CICLO),
      () => transicionar(c, entrada(AUTO)),
    );
    expect(r.status, JSON.stringify(r.body)).toBe(201);
    expect(await agendada(c)).toMatchObject({ plano: 'essencial', inicio: CICLO });
  });

  test('dois ajustes: os dois valem, um de cada vez', async () => {
    const c = await criar(AUTO);
    const r = await durante(
      (tx) => ajustePorFora(tx, c, CICLO),
      () => assinar(c, null),
    );
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect(new Date(r.body.efetiva_a_partir_de)).toEqual(CICLO);
    const dois = await Promise.all([assinar(c, null), assinar(c, null)]);
    expect(dois.map((x) => x.status)).toEqual([200, 200]);
  });

  test('a administradora de destino é encerrada antes: conflito, sem efeito', async () => {
    const c = await criar(COM);
    const destino = (await novaAdministradora()).id;
    const r = await durante(
      (tx) => tx`update condomifacil.administradora set encerrada_em = now() where id = ${destino}`,
      () => transicionar(c, entrada(COM, { administradora_id: destino })),
    );
    expect(codigo(r)).toEqual([409, 'ADMINISTRADORA_ESTADO_INVALIDO']);
    expect(await estado(c)).toMatchObject({ administradora: a.id, transicoes: 0 });
  });

  test('a transição vem antes: a administradora de destino não encerra', async () => {
    const c = await criar(COM);
    const destino = (await novaAdministradora()).id;
    const r = await durante(
      async (tx) => {
        await tx`insert into condomifacil.transicao_gestao (condominio_id, modalidade_anterior,
            modalidade_nova, administradora_id, autoridade_solicitante, representacao_verificada,
            registrado_por_id)
          values (${c}, ${COM}, ${COM}, ${destino}, 'sindico', 'mandato_vigente', ${admin.id})`;
        await tx`update condomifacil.administracao_condominio set fim = now()
          where condominio_id = ${c} and fim is null`;
        await tx`insert into condomifacil.administracao_condominio
          (condominio_id, administradora_id, inicio) values (${c}, ${destino}, now())`;
      },
      () =>
        op('EncerrarAdministradora', admin, 'post', `${ADMINISTRADORAS}/${destino}/encerramento`),
    );
    expect(codigo(r)).toEqual([422, 'ADMINISTRADORA_COM_ADMINISTRACAO_VIGENTE']);
  });
});
