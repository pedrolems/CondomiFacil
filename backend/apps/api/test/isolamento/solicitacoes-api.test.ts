// RM-22, etapa 4: solicitações de cadastro (RN-CD-06, RN-PL-03). Banco próprio; HTTP real com
// app_user, papel da administradora e transição reais. Só dados fictícios.
import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { validarAdministradora } from '@condomifacil/shared-types/administradora';
import { validarSindico } from '@condomifacil/shared-types/sindico';
import type { TransactionSql } from 'postgres';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { conectar } from '../../db/scripts/ambiente.js';
import type { Pessoa } from './apoio-api.js';
import { amb } from './apoio.js';
import { ambienteDaPlataforma, CONDOMINIOS, DESDE } from './apoio-plataforma.js';
import { provarRevogacao } from './apoio-revogacao.js';

const BANCO = 'condomifacil_teste_solicitacoes_api';
const log: string[] = [];
const ambiente = ambienteDaPlataforma(BANCO, (l) => log.push(l));
const { fx, su, pessoa, token, proximo, op, codigo, campos, novaAdministradora } = ambiente;
const { novoCondominio, adicionar } = ambiente;
let app: INestApplication;
let admin: Pessoa;
/** Administradora dos condomínios e a pessoa da equipe que atende. */
let adm: { id: string; p: Pessoa };

beforeAll(async () => {
  ({ app, admin } = await ambiente.iniciar());
  const { id } = await novaAdministradora();
  adm = { id, p: await pessoa() };
  await adicionar(id, adm.p);
});
afterAll(() => ambiente.fechar());

const FILA = '/v1/administradora/solicitacoes-de-cadastro';
const MINHAS = '/v1/sindico/solicitacoes';
const AVISO =
  'Esta função é do síndico. Você passa a ter acesso quando a substituição pelo subsíndico estiver ativa.';
const COM = 'com_administradora';
const AUTO = 'autogestao_essencial';

// ---- cenário ----
async function vinculo(c: string, p: Pessoa) {
  const id = randomUUID();
  await fx`insert into condomifacil.vinculo_condominio (id, condominio_id, usuario_id, inicio)
    values (${id}, ${c}, ${p.id}, ${DESDE})`;
  return id;
}
async function mandato(c: string, v: string, funcao: string, unidade: string | null = null) {
  await fx`insert into condomifacil.mandato
      (condominio_id, vinculo_condominio_id, funcao, unidade_referencia_id, inicio,
       registrado_por_id)
    values (${c}, ${v}, ${funcao}, ${unidade}, ${DESDE}, ${admin.id})`;
}
async function unidade(c: string) {
  const id = randomUUID();
  await fx`insert into condomifacil.unidade
      (id, condominio_id, identificacao, situacao_ocupacao, regularizacao_pendente)
    values (${id}, ${c}, ${`U${proximo()}`}, 'residida_pelo_proprietario', true)`;
  return id;
}
/** Condomínio com síndico profissional; a equipe de `adm` atende se for administrado. */
async function cenario(modalidade: string = COM) {
  const c = await novoCondominio(
    modalidade,
    modalidade === COM ? { administradora_id: adm.id } : {},
  );
  const sindico = await pessoa();
  await mandato(c, await vinculo(c, sindico), 'sindico_profissional');
  await Promise.all([token(sindico), token(adm.p)]);
  return { c, sindico };
}
async function subsindico(c: string) {
  const [p, u] = [await pessoa(), await unidade(c)];
  const v = await vinculo(c, p);
  await fx`insert into condomifacil.vinculo_unidade
      (condominio_id, vinculo_condominio_id, unidade_id, tipo, inicio)
    values (${c}, ${v}, ${u}, 'proprietario_representante', ${DESDE})`;
  await mandato(c, v, 'subsindico', u);
  await token(p);
  return p;
}
/** Semente direta, com o horário de envio escolhido. */
async function semear(c: string, p: Pessoa, enviada = '2026-03-01T12:00:00Z') {
  const id = randomUUID();
  await su`insert into condomifacil.solicitacao
      (id, condominio_id, solicitante_id, tipo, descricao, enviada_em)
    values (${id}, ${c}, ${p.id}, 'cadastro', 'Pedido fictício', ${enviada}::text::timestamptz)`;
  return id;
}

// ---- HTTP ----
async function pedir(
  p: Pessoa,
  verbo: 'get' | 'post',
  rota: string,
  c: string,
  corpo?: object,
  chave: string = randomUUID(),
) {
  const r = request(app.getHttpServer())
    [verbo](rota)
    .set('Authorization', `Bearer ${await token(p)}`)
    .set('X-Condominio-Id', c)
    .set('Idempotency-Key', chave);
  return corpo === undefined ? r : r.send(corpo);
}
type Sindico = Parameters<typeof validarSindico>[0];
type Adm = Parameters<typeof validarAdministradora>[0];
/** A resposta, de sucesso ou de erro, tem de valer no esquema da operação no contrato. */
function conferir(operacao: string, r: request.Response) {
  const esquema = `res_${operacao}_${r.status}`;
  const v = operacao.startsWith('sindico')
    ? validarSindico(esquema as Sindico, r.body)
    : validarAdministradora(esquema as Adm, r.body);
  expect(v, `${esquema} ${JSON.stringify(r.body)}`).toEqual({ valido: true });
  return r;
}
const pedido = (extra: object = {}) => ({
  tipo: 'cadastro',
  descricao: 'Incluir morador fictício',
  ...extra,
});
const criar = async (p: Pessoa, c: string, corpo: object = pedido(), chave?: string) =>
  conferir('sindicoCriarSolicitacao', await pedir(p, 'post', MINHAS, c, corpo, chave));
const minhas = async (p: Pessoa, c: string, q = '') =>
  conferir('sindicoListarSolicitacoes', await pedir(p, 'get', `${MINHAS}${q}`, c));
const fila = async (c: string, q = '', p = adm.p) =>
  conferir('administradoraListarSolicitacoesDeCadastro', await pedir(p, 'get', `${FILA}${q}`, c));
const atender = async (c: string, id: string, p = adm.p, chave?: string) =>
  conferir(
    'administradoraAtenderSolicitacaoDeCadastro',
    await pedir(p, 'post', `${FILA}/${id}/atendimento`, c, undefined, chave),
  );
const recusar = async (
  c: string,
  id: string,
  corpo: object = { motivo: 'Documento ilegível.' },
  p = adm.p,
  chave?: string,
) =>
  conferir(
    'administradoraRecusarSolicitacaoDeCadastro',
    await pedir(p, 'post', `${FILA}/${id}/recusa`, c, corpo, chave),
  );
async function nova(p: Pessoa, c: string, corpo?: object) {
  const r = await criar(p, c, corpo);
  expect(r.status, JSON.stringify(r.body)).toBe(201);
  return r.body.id as string;
}
const ids = (r: request.Response) => (r.body.dados as { id: string }[]).map((d) => d.id);

// ---- observação ----
const gravados = async (c: string) =>
  (
    await su<{ linhas: string | null; auditorias: number; guardas: number }[]>`select
      (select string_agg(concat_ws(' ', id, estado), ',' order by id)
        from condomifacil.solicitacao where condominio_id = ${c}) as linhas,
      (select count(*)::int from condomifacil.auditoria where condominio_id = ${c}) as auditorias,
      (select count(*)::int from condomifacil.requisicao_idempotente
        where condominio_id = ${c}) as guardas`
  )[0]!;

describe('fluxo', () => {
  test('criar, listar, atender e recusar; o síndico vê o motivo', async () => {
    const { c, sindico } = await cenario();
    const u = await unidade(c);
    const criada = await criar(sindico, c, pedido({ unidade_id: u, descricao: '  Com pontas  ' }));
    expect(criada.status).toBe(201);
    expect(criada.body).toMatchObject({
      tipo: 'cadastro',
      unidade_id: u,
      descricao: 'Com pontas',
      estado: 'pendente',
      atendida_em: null,
      motivo_recusa: null,
    });
    expect(criada.body).not.toHaveProperty('solicitante');
    const [a, b] = [criada.body.id as string, await nova(sindico, c, pedido({ tipo: 'remocao' }))];

    const antes = await fila(c);
    expect(ids(antes)).toEqual([a, b]);
    expect(antes.body.dados[0].solicitante).toEqual({ nome: sindico.nome, papel: 'sindico' });

    const atendida = await atender(c, a);
    expect([atendida.status, atendida.body.estado]).toEqual([200, 'concluida']);
    const recusada = await recusar(c, b, { motivo: '  Documento ilegível.  ' });
    expect(recusada.body).toMatchObject({
      estado: 'recusada',
      motivo_recusa: 'Documento ilegível.',
    });
    const lista = await minhas(sindico, c);
    expect(ids(lista)).toEqual([b, a]);
    expect(lista.body.dados[0]).toMatchObject({ motivo_recusa: 'Documento ilegível.' });
    expect(lista.body.dados[0].atendida_em).not.toBeNull();
    expect(lista.body.dados[0]).not.toHaveProperty('solicitante');

    const auditoria = await su`select acao, papel_efetivo as papel
      from condomifacil.auditoria where entidade_tipo = 'solicitacao' and condominio_id = ${c}
      order by registrada_em`;
    expect(auditoria.map((x) => [x.acao, x.papel])).toEqual([
      ['solicitacao.criar', 'sindico'],
      ['solicitacao.criar', 'sindico'],
      ['solicitacao.atender', 'administradora'],
      ['solicitacao.recusar', 'administradora'],
    ]);
  });

  test('filtro de estado, ordem e páginas sem perder microssegundos', async () => {
    const { c, sindico } = await cenario();
    const esperados = [];
    for (const us of ['000001', '000002', '000003', '000004', '000005']) {
      esperados.push(await semear(c, sindico, `2026-03-01T12:00:00.${us}Z`));
    }
    await atender(c, esperados[1]!);
    expect(ids(await fila(c, '?estado=concluida'))).toEqual([esperados[1]]);
    expect(ids(await minhas(sindico, c, '?estado=concluida,recusada'))).toEqual([esperados[1]]);
    expect(ids(await fila(c, '?estado=pendente'))).toHaveLength(4);
    expect(ids(await fila(c, '?ordenar=-enviada_em'))).toEqual([...esperados].reverse());
    expect(ids(await minhas(sindico, c, '?ordenar=enviada_em'))).toEqual(esperados);

    for (const [listar, ordem] of [
      [(q: string) => fila(c, q), esperados],
      [(q: string) => minhas(sindico, c, q), [...esperados].reverse()],
    ] as const) {
      const vistos: string[] = [];
      let cursor: string | null = null;
      do {
        const r: request.Response = await listar(`?limite=2${cursor ? `&cursor=${cursor}` : ''}`);
        vistos.push(...ids(r));
        cursor = r.body.paginacao.proximo_cursor;
      } while (cursor);
      expect(vistos).toEqual(ordem);
    }
  });

  test('de e ate no fuso do condomínio, na virada do dia', async () => {
    const { c, sindico } = await cenario();
    const em = [
      '2026-03-10T02:59:59.999999Z', // 09/03 23:59 em São Paulo
      '2026-03-10T03:00:00Z',
      '2026-03-11T02:59:59.999999Z',
      '2026-03-11T03:00:00Z', // 11/03 00:00
    ];
    const s = [];
    for (const e of em) s.push(await semear(c, sindico, e));
    expect(ids(await fila(c, '?de=2026-03-10&ate=2026-03-10'))).toEqual([s[1], s[2]]);
    expect(ids(await fila(c, '?de=2026-03-10'))).toEqual(s.slice(1));
    expect(ids(await fila(c, '?ate=2026-03-09'))).toEqual([s[0]]);
  });
});

describe('entrada', () => {
  test('criação recusada com 400, sem gravar; 1000 caracteres valem', async () => {
    const { c, sindico } = await cenario();
    const outro = await unidade((await cenario()).c);
    const antes = await gravados(c);
    for (const corpo of [
      pedido({ tipo: 'cobranca_extra' }),
      pedido({ tipo: 'cadastro_inquilino' }),
      pedido({ descricao: '' }),
      pedido({ descricao: 'a'.repeat(1001) }),
      { tipo: 'cadastro' },
    ]) {
      expect((await criar(sindico, c, corpo)).status, JSON.stringify(corpo).slice(0, 80)).toBe(400);
    }
    for (const [corpo, campo] of [
      [pedido({ descricao: '   ' }), 'descricao'],
      [pedido({ descricao: 'a\0b' }), 'descricao'],
      [pedido({ unidade_id: outro }), 'unidade_id'],
      [pedido({ unidade_id: randomUUID() }), 'unidade_id'],
    ] as const) {
      const r = await criar(sindico, c, corpo);
      expect([r.status, campos(r)]).toEqual([400, [campo]]);
    }
    expect(await gravados(c)).toEqual(antes);
    const longa = await criar(
      sindico,
      c,
      pedido({ descricao: 'a'.repeat(1000), unidade_id: null }),
    );
    expect([longa.status, longa.body.descricao.length]).toEqual([201, 1000]);
  });

  test('recusa sem motivo, filtros e cursor inválidos', async () => {
    const { c, sindico } = await cenario();
    const id = await semear(c, sindico);
    for (const corpo of [{}, { motivo: '' }, { motivo: '  ' }, { motivo: 'a'.repeat(501) }]) {
      expect((await recusar(c, id, corpo)).status).toBe(400);
    }
    expect((await fila(c, '?estado=pendente')).body.dados).toHaveLength(1);
    const alheio = Buffer.from(randomUUID()).toString('base64url');
    for (const q of [
      'estado=aberta',
      'ordenar=id',
      'de=10/03/2026',
      'ate=2026-02-30',
      `cursor=${alheio}`,
    ]) {
      expect((await fila(c, `?${q}`)).status, q).toBe(400);
    }
    expect((await minhas(sindico, c, `?cursor=${alheio}`)).status).toBe(400);
  });
});

describe('acesso', () => {
  test('autogestão: o síndico vê a modalidade; a antiga administradora, o vínculo', async () => {
    const { c, sindico } = await cenario(AUTO);
    for (const r of [await minhas(sindico, c), await criar(sindico, c)]) {
      expect(codigo(r)).toEqual([403, 'MODALIDADE_NAO_PERMITE_ACAO']);
    }
    const de = await cenario();
    const t = await op('TransicionarGestao', admin, 'post', `${CONDOMINIOS}/${de.c}/transicao`, {
      modalidade_gestao: AUTO,
      autoridade_solicitante: 'sindico',
      representacao_verificada: 'mandato_vigente',
    });
    expect(t.status, JSON.stringify(t.body)).toBe(201);
    for (const r of [
      await fila(de.c),
      await atender(de.c, randomUUID()),
      await recusar(de.c, randomUUID()),
    ]) {
      expect(codigo(r)).toEqual([403, 'VINCULO_INVALIDO']);
    }
  });

  test('subsíndico: aviso fora da substituição; dentro, envia como subsindico', async () => {
    const { c, sindico } = await cenario();
    const sub = await subsindico(c);
    const antes = await gravados(c);
    for (const r of [await minhas(sub, c), await criar(sub, c)]) {
      expect([...codigo(r), r.body.mensagem]).toEqual([403, 'SEM_PERMISSAO', AVISO]);
    }
    expect(await gravados(c)).toEqual(antes);
    const substituicao = (ato: string, corpo: object) =>
      pedir(sindico, 'post', `/v1/sindico/substituicao/${ato}`, c, corpo);
    const ativa = await substituicao('ativacao', { fim_previsto: '2899-01-01T00:00:00Z' });
    expect(ativa.status, JSON.stringify(ativa.body)).toBe(201);
    const id = await nova(sub, c);
    expect(ids(await minhas(sub, c))).toEqual([id]);

    await provarRevogacao(
      async () => expect((await substituicao('desativacao', {})).status).toBe(200),
      {
        nome: 'lista do substituto',
        acessar: async () => codigo(await minhas(sub, c)),
        permitido: [200, undefined],
        negado: [403, 'SEM_PERMISSAO'],
      },
    );
    // O papel é o do envio, mesmo com a substituição já encerrada.
    expect((await fila(c)).body.dados[0].solicitante).toEqual({
      nome: sub.nome,
      papel: 'subsindico',
    });
  });

  test('outro condomínio, inexistente e identificador malformado: 404', async () => {
    const { c, sindico } = await cenario();
    const outro = await cenario();
    const alheia = await semear(outro.c, outro.sindico);
    for (const id of [alheia, randomUUID(), 'x']) {
      expect(codigo(await atender(c, id))).toEqual([404, 'RECURSO_NAO_ENCONTRADO']);
      expect(codigo(await recusar(c, id))).toEqual([404, 'RECURSO_NAO_ENCONTRADO']);
    }
    expect(ids(await fila(c))).toEqual([]);
    expect(codigo(await minhas(sindico, outro.c))).toEqual([403, 'VINCULO_INVALIDO']);
    expect(codigo(await fila(c, '', sindico))).toEqual([403, 'SEM_PERMISSAO']);
  });

  test('quem tem os dois papéis não decide o próprio pedido, nem depois de decidido', async () => {
    const c = await novoCondominio(COM, { administradora_id: adm.id });
    const p = await pessoa();
    await adicionar(adm.id, p);
    await mandato(c, await vinculo(c, p), 'sindico_profissional');
    const id = await nova(p, c);
    const PROPRIA = [403, 'SOLICITACAO_PROPRIA'];
    const r = await atender(c, id, p);
    expect([...codigo(r), r.body.mensagem]).toEqual([
      ...PROPRIA,
      'Quem enviou a solicitação não pode atendê-la nem recusá-la.',
    ]);
    expect(codigo(await recusar(c, id, undefined, p))).toEqual(PROPRIA);
    expect((await atender(c, id)).status).toBe(200);
    expect(codigo(await atender(c, id, p))).toEqual(PROPRIA);
    for (const x of [await atender(c, id), await recusar(c, id)]) {
      expect([...codigo(x), x.body.mensagem]).toEqual([
        409,
        'SOLICITACAO_ESTADO_INVALIDO',
        'Esta solicitação já foi atendida ou recusada.',
      ]);
    }
  });

  test('o síndico que deixa o cargo perde na requisição seguinte', async () => {
    const { c, sindico } = await cenario();
    const canal = (nome: string, acessar: () => Promise<request.Response>, permitido: number) => ({
      nome,
      acessar: async () => (await acessar()).status,
      permitido,
      negado: 403,
      estado: () => gravados(c),
    });
    await provarRevogacao(
      () => su`update condomifacil.mandato set fim = now(), encerramento_motivo = 'renuncia'
        where condominio_id = ${c}`,
      canal('lista', () => minhas(sindico, c), 200),
      canal('envio', () => criar(sindico, c), 201),
    );
  });

  test('quem sai da equipe perde a fila na requisição seguinte', async () => {
    const { c, sindico } = await cenario();
    const p = await pessoa();
    await adicionar(adm.id, p);
    const [a, b] = [await semear(c, sindico), await semear(c, sindico)];
    const canal = (nome: string, acessar: () => Promise<request.Response>) => ({
      nome,
      acessar: async () => (await acessar()).status,
      permitido: 200,
      negado: 403,
      estado: () => gravados(c),
    });
    await provarRevogacao(
      () => su`update condomifacil.usuario_administradora set fim = now()
        where usuario_id = ${p.id}`,
      canal('fila', () => fila(c, '', p)),
      canal('atendimento', () => atender(c, a, p)),
      canal('recusa', () => recusar(c, b, undefined, p)),
    );
  });
});

describe('idempotência', () => {
  test('repetir não duplica e devolve o estado atual; outro corpo, 422', async () => {
    const { c, sindico } = await cenario();
    const chave = randomUUID();
    const primeira = await criar(sindico, c, pedido(), chave);
    const id = primeira.body.id as string;
    const doAtendimento = randomUUID();
    expect((await atender(c, id, adm.p, doAtendimento)).status).toBe(200);
    const antes = await gravados(c);

    const repetida = await criar(sindico, c, pedido(), chave);
    expect([repetida.status, repetida.body.id, repetida.body.estado]).toEqual([
      201,
      id,
      'concluida',
    ]);
    const outraVez = await atender(c, id, adm.p, doAtendimento);
    expect([outraVez.status, outraVez.body.estado]).toEqual([200, 'concluida']);
    expect(codigo(await criar(sindico, c, pedido({ tipo: 'alteracao' }), chave))).toEqual([
      422,
      'CHAVE_DE_IDEMPOTENCIA_REUTILIZADA',
    ]);
    expect(await gravados(c)).toEqual(antes);

    const b = await semear(c, sindico);
    const daRecusa = randomUUID();
    expect((await recusar(c, b, { motivo: 'Um' }, adm.p, daRecusa)).status).toBe(200);
    expect((await recusar(c, b, { motivo: 'Um' }, adm.p, daRecusa)).body.motivo_recusa).toBe('Um');
    expect(codigo(await recusar(c, b, { motivo: 'Dois' }, adm.p, daRecusa))).toEqual([
      422,
      'CHAVE_DE_IDEMPOTENCIA_REUTILIZADA',
    ]);
    // A mesma chave noutro ato também é recusada.
    expect(codigo(await atender(c, b, adm.p, daRecusa))).toEqual([
      422,
      'CHAVE_DE_IDEMPOTENCIA_REUTILIZADA',
    ]);
  });
});

describe('concorrência', () => {
  /**
   * Outra conexão abre uma transação (`abrir`); os pedidos partem e ela só confirma depois que o
   * banco acusa todos esperando. `parados` roda com eles ainda esperando.
   */
  async function durante(
    abrir: (tx: TransactionSql) => Promise<unknown>,
    pedidos: (() => Promise<request.Response>)[],
    parados?: () => Promise<unknown>,
  ) {
    const outra = conectar(amb, 'postgres', BANCO, 1);
    const respostas: Promise<request.Response>[] = [];
    try {
      await outra.begin(async (tx) => {
        await abrir(tx);
        let respondidos = 0;
        for (const p of pedidos) {
          const r = p();
          respostas.push(r);
          void r.then(() => respondidos++);
        }
        for (let i = 0; ; i++) {
          const [r] = await su<[{ n: number }]>`select count(distinct l.pid)::int as n
            from pg_locks l join pg_stat_activity x on x.pid = l.pid
            where x.datname = ${BANCO} and not l.granted`;
          if (r.n === pedidos.length) break;
          if (respondidos || i === 200) throw new Error('os pedidos não esperaram a trava');
          await new Promise((ok) => setTimeout(ok, 25));
        }
        await parados?.();
      });
    } finally {
      await outra.end();
    }
    return Promise.all(respostas);
  }
  const travaDeVinculos = (c: string) => (tx: TransactionSql) =>
    tx`select pg_advisory_xact_lock(hashtextextended(${`vinculos:${c}`}, 0))`;
  /** Os mesmos comandos que a API executa na transição para a autogestão. */
  const paraAutogestao = (c: string) => async (tx: TransactionSql) => {
    await tx`insert into condomifacil.transicao_gestao (condominio_id, modalidade_anterior,
        modalidade_nova, autoridade_solicitante, representacao_verificada, registrado_por_id)
      values (${c}, ${COM}, ${AUTO}, 'sindico', 'mandato_vigente', ${admin.id})`;
    await tx`update condomifacil.condominio set modalidade_gestao = ${AUTO} where id = ${c}`;
    await tx`update condomifacil.administracao_condominio set fim = now()
      where condominio_id = ${c} and fim is null`;
  };

  test('duas decisões simultâneas geram uma só', async () => {
    const { c, sindico } = await cenario();
    const id = await semear(c, sindico);
    const r = await durante(travaDeVinculos(c), [() => atender(c, id), () => recusar(c, id)]);
    expect(r.map((x) => x.status).sort()).toEqual([200, 409]);
    expect((await gravados(c)).auditorias).toBe(1);
  });

  test('decidida por outra conexão durante o pedido: 409, sem auditoria', async () => {
    const { c, sindico } = await cenario();
    const id = await semear(c, sindico);
    const [r] = await durante(
      (tx) => tx`update condomifacil.solicitacao set estado = 'concluida',
        atendida_em = clock_timestamp(), executor_id = ${admin.id} where id = ${id}`,
      [() => atender(c, id)],
    );
    expect(codigo(r!)).toEqual([409, 'SOLICITACAO_ESTADO_INVALIDO']);
    expect((await gravados(c)).auditorias).toBe(0);
  });

  test('papel perdido na espera da trava não grava', async () => {
    const { c, sindico } = await cenario();
    const p = await pessoa();
    await adicionar(adm.id, p);
    await token(p);
    const id = await semear(c, sindico);
    const antes = await gravados(c);
    const r = await durante(
      travaDeVinculos(c),
      [() => atender(c, id, p), () => recusar(c, id, undefined, p)],
      () => su`update condomifacil.usuario_administradora set fim = now()
        where usuario_id = ${p.id}`,
    );
    expect(r.map(codigo)).toEqual([
      [403, 'SEM_PERMISSAO'],
      [403, 'SEM_PERMISSAO'],
    ]);
    const [envio] = await durante(
      travaDeVinculos(c),
      [() => criar(sindico, c)],
      () => su`update condomifacil.mandato set fim = now(), encerramento_motivo = 'renuncia'
        where condominio_id = ${c}`,
    );
    expect(codigo(envio!)).toEqual([403, 'SEM_PERMISSAO']);
    expect(await gravados(c)).toEqual(antes);
  });

  test('substituição encerrada na espera: o subsíndico recebe o aviso e nada grava', async () => {
    const { c } = await cenario();
    const sub = await subsindico(c);
    await su`insert into condomifacil.substituicao (condominio_id, mandato_sindico_id,
        mandato_subsindico_id, inicio, fim_previsto, ativado_por_id)
      select ${c}, s.id, b.id, now() - interval '1 hour', now() + interval '1 day', ${admin.id}
      from condomifacil.mandato s, condomifacil.mandato b
      where s.condominio_id = ${c} and s.funcao = 'sindico_profissional'
        and b.condominio_id = ${c} and b.funcao = 'subsindico'`;
    const antes = await gravados(c);
    const [r] = await durante(
      travaDeVinculos(c),
      [() => criar(sub, c)],
      () => su`update condomifacil.substituicao set fim = now(), desativado_por_id = ${admin.id}
        where condominio_id = ${c}`,
    );
    expect([...codigo(r!), r!.body.mensagem]).toEqual([403, 'SEM_PERMISSAO', AVISO]);
    expect(await gravados(c)).toEqual(antes);
  });

  test('transição confirmada na espera da trava: modalidade, sem gravar', async () => {
    const { c, sindico } = await cenario();
    const antes = await gravados(c);
    const [r] = await durante(travaDeVinculos(c), [() => criar(sindico, c)], () =>
      su.begin(paraAutogestao(c)),
    );
    expect(codigo(r!)).toEqual([403, 'MODALIDADE_NAO_PERMITE_ACAO']);
    expect(await gravados(c)).toEqual(antes);
  });

  test('criar com a transição em aberto espera e é recusado', async () => {
    const { c, sindico } = await cenario();
    const antes = await gravados(c);
    const [r] = await durante(paraAutogestao(c), [() => criar(sindico, c)]);
    expect(codigo(r!)).toEqual([403, 'MODALIDADE_NAO_PERMITE_ACAO']);
    expect(await gravados(c)).toEqual(antes);
  });

  test('transição com a criação sem commit espera e vê a pendência', async () => {
    const { c, sindico } = await cenario();
    await token(admin);
    const [r] = await durante(
      (tx) => tx`insert into condomifacil.solicitacao
          (condominio_id, solicitante_id, tipo, descricao)
        values (${c}, ${sindico.id}, 'cadastro', 'Pedido fictício')`,
      [
        () =>
          op('TransicionarGestao', admin, 'post', `${CONDOMINIOS}/${c}/transicao`, {
            modalidade_gestao: AUTO,
            autoridade_solicitante: 'sindico',
            representacao_verificada: 'mandato_vigente',
          }),
      ],
    );
    expect(codigo(r!)).toEqual([422, 'TRANSICAO_COM_SOLICITACOES_PENDENTES']);
  });
});

describe('privacidade', () => {
  test('descrição e motivo não vão para auditoria, guarda nem log', async () => {
    const { c, sindico } = await cenario();
    const [descricao, motivo] = ['DESCRICAO-RESERVADA-7f3a', 'MOTIVO-RESERVADO-9c1b'];
    const id = await nova(sindico, c, pedido({ descricao }));
    expect((await recusar(c, id, { motivo })).body.motivo_recusa).toBe(motivo);
    await minhas(sindico, c);
    const guardado = await su`
      select to_jsonb(a)::text as t from condomifacil.auditoria a where condominio_id = ${c}
      union all select to_jsonb(r)::text from condomifacil.requisicao_idempotente r
        where condominio_id = ${c}`;
    expect(guardado).toHaveLength(4);
    const tudo = guardado.map((x) => x.t as string).join() + log.join();
    expect(log.join()).toContain('solicitacoes-de-cadastro');
    expect(tudo).not.toContain(descricao);
    expect(tudo).not.toContain(motivo);
  });
});
