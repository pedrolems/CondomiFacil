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
  ACESSOS,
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
  suporte,
  conceder,
  abrir,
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

type Modalidade = 'com_administradora' | 'autogestao_essencial' | 'gestao_suporte';
const COM = 'com_administradora';
const AUTO = 'autogestao_essencial';
const SUP = 'gestao_suporte';
const plano = (m: Modalidade) => (m === SUP ? 'gestao_suporte' : 'essencial');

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
const assinar = (c: string, valor: number | null, franquia: number | null) =>
  op('AlterarAssinatura', admin, 'put', `${CONDOMINIOS}/${c}/assinatura`, {
    valor_negociado_centavos: valor,
    franquia_negociada: franquia,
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
        s.valor_negociado_centavos::int as valor, s.franquia_negociada as franquia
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
      (select count(*)::int from condomifacil.autorizacao_suporte
        where condominio_id = c.id and fim is null) as autorizacoes,
      (select count(*)::int from condomifacil.acesso_suporte
        where condominio_id = c.id and encerrado_em is null) as acessos,
      (select count(*)::int from condomifacil.transicao_gestao where condominio_id = c.id)
        as transicoes
    from condomifacil.condominio c where id = ${c}`;
  const dados = x as Record<
    'modalidade' | 'administradora' | 'autorizacoes' | 'acessos' | 'transicoes',
    unknown
  >;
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
    [COM, SUP],
    [COM, COM],
    [AUTO, COM],
    [AUTO, SUP],
    [SUP, COM],
    [SUP, AUTO],
  ])('%s -> %s', async (de, para) => {
    const c = await criar(de);
    await sindico(c);
    if (de === SUP) {
      // Uma já começada, com acesso aberto, e uma futura, que só é cancelada.
      const atual = await suporte();
      await ok(conceder(atual.p, c));
      await ok(abrir(atual.p, c));
      await ok(conceder((await suporte()).p, c, { inicio: '2099-01-01T00:00:00Z' }));
    }
    const antes = await vigente(c);
    const r = await ok(transicionar(c, entrada(para)));
    const mudaPlano = (de === SUP) !== (para === SUP);
    expect(r).toMatchObject({
      condominio_id: c,
      modalidade_anterior: de,
      modalidade_gestao: para,
      administradora_id: para === COM ? b.id : null,
      plano: { codigo: plano(para) },
    });
    const depois = await estado(c);
    expect(depois).toMatchObject({
      modalidade: para,
      administradora: para === COM ? b.id : null,
      autorizacoes: 0,
      acessos: 0,
      transicoes: 1,
    });
    if (!mudaPlano) {
      expect(r.comercial_vigente_desde).toBeNull();
      expect(depois.assinaturas).toEqual([expect.objectContaining({ inicio: antes.inicio })]);
      expect(depois.assinaturas[0]!.aberta).toBe(true);
    } else {
      const inicio = new Date(r.comercial_vigente_desde);
      expect(inicio.getTime()).toBeGreaterThan(Date.now());
      expect(depois.assinaturas).toMatchObject([
        { plano: plano(de), vigente: true, aberta: false, fim: inicio },
        { plano: plano(para), vigente: false, aberta: true, inicio, dia: antes.dia },
      ]);
    }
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
    const sup = await criar(SUP);
    for (const [alvo, corpo] of [
      [c, entrada(COM, { administradora_id: a.id })],
      [auto, entrada(AUTO)],
      [sup, entrada(SUP)],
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
    expect((await assinar(nada, null, null)).status).toBe(404);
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
    expect((await transicionar(semModalidade, entrada(SUP))).status).toBe(404);
    expect((await assinar(semModalidade, null, null)).status).toBe(404);

    for (const [para, codigoDoPlano] of [
      [COM, 'essencial'],
      [SUP, 'gestao_suporte'],
    ] as const) {
      const c = await criar(AUTO);
      await su`delete from condomifacil.assinatura_condominio where condominio_id = ${c}`;
      expect((await recusa(c, () => assinar(c, null, null))).status).toBe(404);
      const r = await ok(transicionar(c, entrada(para)));
      const [{ dia }] = (await su`select least(28, extract(day from now()
        at time zone 'America/Sao_Paulo'))::int as dia`) as unknown as [{ dia: number }];
      const [s, ...resto] = await assinaturas(c);
      expect(resto).toEqual([]);
      expect(s).toMatchObject({ plano: codigoDoPlano, dia, aberta: true });
      expect(s!.vigente).toBe(para === COM);
      expect(r.comercial_vigente_desde === null).toBe(para === COM);
    }
  });

  test.each([
    [0, 1],
    [30, 1],
    [31, 31],
    [600, 301],
    [601, 601],
  ])('%i unidades: faixa que começa em %i', async (n, faixa) => {
    const c = await criar(COM);
    await unidades(c, n);
    await ok(transicionar(c, entrada(SUP)));
    expect(await agendada(c)).toMatchObject({ faixa, valor: null, franquia: null });
  });

  test('desfeita antes do ciclo: a agendada é trocada, a vigente não muda', async () => {
    const c = await criar(SUP);
    await sindico(c);
    await unidades(c, 601);
    await ok(assinar(c, 500000, 60), 200);
    const negociada = (await agendada(c))!;
    const ida = await ok(transicionar(c, entrada(AUTO)));
    // A agendada por ajuste é trocada na mesma data.
    expect(new Date(ida.comercial_vigente_desde)).toEqual(negociada.inicio);
    const atual = await vigente(c);
    const volta = await ok(transicionar(c, entrada(SUP)));
    expect(volta.comercial_vigente_desde).toBe(ida.comercial_vigente_desde);
    const todas = await assinaturas(c);
    expect(await vigente(c)).toEqual(atual);
    expect(
      todas
        .filter((s) => s.cancelada)
        .map((s) => s.plano)
        .sort(),
    ).toEqual(['essencial', 'gestao_suporte']);
    expect(await agendada(c)).toMatchObject({
      plano: 'gestao_suporte',
      inicio: negociada.inicio,
      valor: null,
      franquia: null,
    });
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

  test('o suporte com acesso aberto perde', async () => {
    const c = await criar(SUP);
    await sindico(c);
    const s = await suporte();
    await ok(conceder(s.p, c));
    const acesso = (await ok(abrir(s.p, c))).id as string;
    await provarRevogacao(() => ok(transicionar(c, entrada(AUTO))), canal(s.p, c, MANDATOS));
    const r = await op(
      'EncerrarContextoDeSuporte',
      s.p,
      'post',
      `${ACESSOS}/${acesso}/encerramento`,
    );
    expect(codigo(r)).toEqual([409, 'ACESSO_ESTADO_INVALIDO']);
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
  test('aceita, remove e recusa conforme faixa e plano', async () => {
    const c = await criar(SUP);
    await unidades(c, 600);
    for (const [valor, franquia, campo] of [
      [100, null, 'valor_negociado_centavos'],
      [null, 10, 'franquia_negociada'],
    ] as const) {
      const r = await recusa(c, () => assinar(c, valor, franquia));
      expect([r.status, campos(r)]).toEqual([400, [campo]]);
    }
    // Remover é sempre aceito.
    await ok(assinar(c, null, null), 200);
    await su`insert into condomifacil.unidade (condominio_id, identificacao)
      values (${c}, 'extra')`;
    for (const [valor, franquia] of [
      [0, null],
      [-1, null],
      [1e30, null],
      [null, 0],
      [null, 3_000_000_000],
    ] as const) {
      expect((await recusa(c, () => assinar(c, valor, franquia))).status).toBe(400);
    }
    const semCampo = await recusa(c, () =>
      op('AlterarAssinatura', admin, 'put', `${CONDOMINIOS}/${c}/assinatura`, {}),
    );
    expect(semCampo.status).toBe(400);

    const antes = await vigente(c);
    const r = await ok(assinar(c, 120000, 40), 200);
    expect(r).toMatchObject({
      condominio_id: c,
      plano: { codigo: 'gestao_suporte' },
      ciclo_dia: antes.dia,
      valor_negociado_centavos: 120000,
      franquia_negociada: 40,
    });
    const inicio = new Date(r.efetiva_a_partir_de);
    expect(await vigente(c)).toMatchObject({ fim: inicio, valor: null, faixa: antes.faixa });
    expect(await agendada(c)).toMatchObject({ inicio, valor: 120000, franquia: 40, faixa: 1 });
    const id = (
      await su`select id from condomifacil.assinatura_condominio
      where condominio_id = ${c} and fim is null`
    )[0]!.id as string;
    const [linha] = await auditoria(id);
    expect(linha).toMatchObject({
      acao: 'assinatura.alterar',
      depois: { condominio_id: c, valor_negociado_centavos: 120000, franquia_negociada: 40 },
    });

    // Outro ajuste recai sobre a agendada: mesma data.
    const outro = await ok(assinar(c, null, null), 200);
    expect(outro.efetiva_a_partir_de).toBe(r.efetiva_a_partir_de);
    expect(await agendada(c)).toMatchObject({ inicio, valor: null, franquia: null });
  });

  test('sobre a agendada por transição, sem perder a troca de plano', async () => {
    const c = await criar(SUP);
    await sindico(c);
    await unidades(c, 601);
    const t = await ok(transicionar(c, entrada(AUTO)));
    const franquia = await recusa(c, () => assinar(c, null, 20));
    expect([franquia.status, campos(franquia)]).toEqual([400, ['franquia_negociada']]);
    const r = await ok(assinar(c, 90000, null), 200);
    expect(r).toMatchObject({
      plano: { codigo: 'essencial' },
      efetiva_a_partir_de: t.comercial_vigente_desde,
    });
    expect(await vigente(c)).toMatchObject({ plano: 'gestao_suporte', aberta: false });
    expect(await agendada(c)).toMatchObject({ plano: 'essencial', valor: 90000 });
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
  const travaDoSuporte = (tx: TransactionSql, c: string) =>
    tx`select pg_advisory_xact_lock(hashtextextended(${`suporte:${c}`}, 0))`;

  // Os mesmos comandos que a API executa, pela outra conexão.
  async function transicaoPorFora(tx: TransactionSql, c: string, de: Modalidade, para: Modalidade) {
    await travaDoSuporte(tx, c);
    const muda = (de === SUP) !== (para === SUP);
    const [{ ciclo }] = (await tx`select coalesce((select inicio
        from condomifacil.assinatura_condominio
        where condominio_id = ${c} and fim is null and inicio > now()),
        '2900-01-10T03:00:00Z') as ciclo`) as unknown as [{ ciclo: Date }];
    await tx`insert into condomifacil.transicao_gestao (condominio_id, modalidade_anterior,
        modalidade_nova, administradora_id, autoridade_solicitante, representacao_verificada,
        comercial_vigente_desde, registrado_por_id)
      values (${c}, ${de}, ${para}, ${para === COM ? b.id : null}, 'sindico', 'mandato_vigente',
        ${muda ? ciclo : null}, ${admin.id})`;
    await tx`update condomifacil.condominio set modalidade_gestao = ${para} where id = ${c}`;
    await tx`update condomifacil.administracao_condominio set fim = now()
      where condominio_id = ${c} and fim is null`;
    if (para === COM) {
      await tx`insert into condomifacil.administracao_condominio
        (condominio_id, administradora_id, inicio) values (${c}, ${b.id}, now())`;
    }
    await tx`update condomifacil.autorizacao_suporte set fim = now()
      where condominio_id = ${c} and fim is null`;
    if (muda) await ajustePorFora(tx, c, plano(para), ciclo);
  }
  async function ajustePorFora(tx: TransactionSql, c: string, codigoDoPlano: string, ciclo: Date) {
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
      where p.codigo = ${codigoDoPlano} and pp.unidades_de = 1`;
  }
  const CICLO = new Date('2900-01-10T03:00:00Z');

  test('duas transições iguais: uma vence', async () => {
    for (let rodada = 0; rodada < 3; rodada++) {
      const c = await criar(COM);
      const r = await Promise.all([1, 2].map(() => transicionar(c, entrada(SUP))));
      expect(r.map((x) => x.status).sort()).toEqual([201, 409]);
      expect(r.find((x) => x.status === 409)!.body.codigo).toBe('MODALIDADE_JA_VIGENTE');
      expect((await estado(c)).transicoes).toBe(1);
    }
    const c = await criar(COM);
    const r = await durante(
      (tx) => transicaoPorFora(tx, c, COM, SUP),
      () => transicionar(c, entrada(SUP)),
    );
    expect(codigo(r)).toEqual([409, 'MODALIDADE_JA_VIGENTE']);
  });

  async function autorizado() {
    const c = await criar(SUP);
    await sindico(c);
    const s = await suporte();
    const autorizacao = (await ok(conceder(s.p, c))).id as string;
    await token(s.p);
    return { c, s, autorizacao };
  }

  test('o acesso abre primeiro: a transição espera e o encerra', async () => {
    const { c, autorizacao } = await autorizado();
    const r = await durante(
      async (tx) => {
        await travaDoSuporte(tx, c);
        await tx`insert into condomifacil.acesso_suporte (condominio_id, autorizacao_id, finalidade)
          values (${c}, ${autorizacao}, 'Atendimento fictício')`;
      },
      () => transicionar(c.toUpperCase(), entrada(AUTO)),
    );
    expect(r.status, JSON.stringify(r.body)).toBe(201);
    expect(await estado(c)).toMatchObject({ autorizacoes: 0, acessos: 0 });
  });

  test('a transição vem primeiro: abrir acesso é negado', async () => {
    const { c, s } = await autorizado();
    const r = await durante(
      (tx) => transicaoPorFora(tx, c, SUP, AUTO),
      () => abrir(s.p, c),
    );
    expect(codigo(r)).toEqual([422, 'SUPORTE_SEM_AUTORIZACAO']);
    expect((await estado(c)).acessos).toBe(0);
  });

  test('a concessão vem primeiro: a transição a encerra', async () => {
    const c = await criar(SUP);
    await sindico(c);
    const s = await suporte();
    const r = await durante(
      async (tx) => {
        await travaDoSuporte(tx, c);
        await tx`insert into condomifacil.autorizacao_suporte
            (condominio_id, usuario_id, atribuicao_plataforma_id, inicio, concedido_por_id)
          values (${c}, ${s.p.id}, ${s.atribuicao}, now(), ${admin.id})`;
      },
      () => transicionar(c, entrada(AUTO)),
    );
    expect(r.status, JSON.stringify(r.body)).toBe(201);
    expect((await estado(c)).autorizacoes).toBe(0);
  });

  test('a transição vem primeiro: conceder é recusado', async () => {
    const c = await criar(SUP);
    await sindico(c);
    const s = await suporte();
    const r = await durante(
      (tx) => transicaoPorFora(tx, c, SUP, AUTO),
      () => conceder(s.p, c),
    );
    expect(codigo(r)).toEqual([422, 'CONDOMINIO_FORA_DO_PLANO_GESTAO_SUPORTE']);
    expect((await estado(c)).autorizacoes).toBe(0);
  });

  test('a transição vem primeiro: o ajuste recai sobre a agendada dela', async () => {
    const c = await criar(SUP);
    await sindico(c);
    const r = await durante(
      (tx) => transicaoPorFora(tx, c, SUP, AUTO),
      () => assinar(c, null, null),
    );
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect(r.body).toMatchObject({ plano: { codigo: 'essencial' } });
    expect(new Date(r.body.efetiva_a_partir_de)).toEqual(CICLO);
  });

  test('o ajuste vem primeiro: a transição troca a agendada dele', async () => {
    const c = await criar(SUP);
    await sindico(c);
    const r = await durante(
      (tx) => ajustePorFora(tx, c, 'gestao_suporte', CICLO),
      () => transicionar(c, entrada(AUTO)),
    );
    expect(r.status, JSON.stringify(r.body)).toBe(201);
    expect(new Date(r.body.comercial_vigente_desde)).toEqual(CICLO);
    expect(await agendada(c)).toMatchObject({ plano: 'essencial' });
  });

  test('dois ajustes: os dois valem, um de cada vez', async () => {
    const c = await criar(SUP);
    const r = await durante(
      (tx) => ajustePorFora(tx, c, 'gestao_suporte', CICLO),
      () => assinar(c, null, null),
    );
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect(new Date(r.body.efetiva_a_partir_de)).toEqual(CICLO);
    const dois = await Promise.all([assinar(c, null, null), assinar(c, null, null)]);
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
