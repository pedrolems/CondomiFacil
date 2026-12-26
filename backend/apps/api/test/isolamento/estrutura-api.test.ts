// RM-21, item 3, parte 1: blocos, portarias e unidades nas interfaces da administradora e da
// autogestão. Banco próprio e descartável; o código sob teste conecta como app_user.
import { randomUUID } from 'node:crypto';
import { RequestMethod, type INestApplication, type Type } from '@nestjs/common';
import { MetadataScanner, ModulesContainer } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { validarAdministradora } from '@condomifacil/shared-types/administradora';
import { validarSindico } from '@condomifacil/shared-types/sindico';
import argon2 from 'argon2';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { conectar, senha as senhaDoPapel } from '../../db/scripts/ambiente.js';
import { ApiComBancoModule, configurarApp } from '../../src/api.module.js';
import { lerConfig } from '../../src/compartilhado/config/config.js';
import { LoggerJson } from '../../src/compartilhado/logger/index.js';
import type { OpcoesDoBanco } from '../../src/compartilhado/tenant/index.js';
import { ContextoGuard, FONTE_PAPEL_ADMINISTRADORA } from '../../src/modulos/acesso/index.js';
import { lerConfigAcesso } from '../../src/modulos/autenticacao/index.js';
import { amb, bancoMigrado } from './apoio.js';

const BANCO = 'condomifacil_teste_estrutura_api';
const SENHA = 'senha-correta-123';

const opcoes = (papel: 'app_user' | 'app_autenticacao'): OpcoesDoBanco => ({
  host: amb.host,
  port: amb.porta,
  database: BANCO,
  username: papel,
  password: senhaDoPapel(papel),
  max: 4,
});

const fx = conectar(amb, 'fixtures', BANCO);
const daAdministradora = new Set<string>();
let app: INestApplication;
let hash: string;
let n = 0;

// ---- fixtures ----
const DESDE = '2025-01-01T00:00:00Z';
interface Pessoa {
  id: string;
  email: string;
  nome: string;
  token?: string;
}
async function pessoa(c: string) {
  const email = `estrutura${++n}@exemplo.test`;
  const nome = `Pessoa Ficticia ${n}`;
  const [u] = await fx<{ id: string }[]>`
    insert into condomifacil.usuario (nome, email_normalizado, senha_hash, estado)
    values (${nome}, ${email}, ${hash}, 'ativo') returning id`;
  const vinculo = randomUUID();
  await fx`insert into condomifacil.vinculo_condominio (id, condominio_id, usuario_id, inicio)
    values (${vinculo}, ${c}, ${u!.id}, ${DESDE})`;
  return { id: u!.id, email, nome, vinculo };
}
async function condominio(modalidade: string) {
  const id = randomUUID();
  await fx`insert into condomifacil.condominio (id, nome, modalidade_gestao)
    values (${id}, ${`Condomínio Fictício ${++n}`}, ${modalidade})`;
  return id;
}

/** Um condomínio com quem o administra pela interface pedida. */
type Perfil = 'administradora' | 'autogestao';
async function cenario(perfil: Perfil) {
  const c = await condominio(
    perfil === 'administradora' ? 'com_administradora' : 'autogestao_essencial',
  );
  const p = await pessoa(c);
  if (perfil === 'administradora') daAdministradora.add(p.id);
  else {
    await fx`insert into condomifacil.mandato
        (condominio_id, vinculo_condominio_id, funcao, inicio, registrado_por_id)
      values (${c}, ${p.vinculo}, 'sindico_profissional', ${DESDE}, ${p.id})`;
  }
  return { c, p, ...cliente(perfil, c, p) };
}

// ---- HTTP ----
async function token(p: Pessoa) {
  if (!p.token) {
    const r = await request(app.getHttpServer())
      .post('/v1/acesso/entrar')
      .send({
        email: p.email,
        senha: SENHA,
        dispositivo: { identificador_instalacao: 'inst-teste-fixture', plataforma: 'android' },
      });
    expect(r.status).toBe(200);
    p.token = r.body.token_acesso as string;
  }
  return p.token;
}
const PREFIXO = { administradora: '/v1/administradora', autogestao: '/v1/sindico/gestao' };
function cliente(perfil: Perfil, c: string, p: Pessoa) {
  const enviar = async (
    metodo: 'get' | 'post' | 'put',
    rota: string,
    corpo?: object,
    chave?: string,
  ) => {
    const r = request(app.getHttpServer())
      [metodo](`${PREFIXO[perfil]}${rota}`)
      .set('Authorization', `Bearer ${await token(p)}`)
      .set('X-Condominio-Id', c);
    if (chave !== undefined) r.set('Idempotency-Key', chave);
    return corpo ? r.send(corpo) : r;
  };
  return {
    get: (rota: string) => enviar('get', rota),
    post: (rota: string, corpo: object, chave?: string) => enviar('post', rota, corpo, chave),
    put: (rota: string, corpo: object) => enviar('put', rota, corpo),
  };
}
const codigo = (r: request.Response) => [r.status, r.body.codigo];
const campos = (r: request.Response) =>
  (r.body.detalhes as { campo: string }[] | undefined)?.map((d) => d.campo);

function conforme(perfil: Perfil, operacao: string, status: number, r: request.Response) {
  expect(r.status, JSON.stringify(r.body)).toBe(status);
  const validacao =
    perfil === 'administradora'
      ? validarAdministradora(`res_administradora${operacao}_${status}` as never, r.body)
      : validarSindico(`res_sindicoAutogestao${operacao}_${status}` as never, r.body);
  expect(validacao, operacao).toEqual({ valido: true });
  return r.body;
}
async function criado(r: Promise<request.Response>) {
  const res = await r;
  expect(res.status, JSON.stringify(res.body)).toBe(201);
  return res.body as { id: string };
}

// ---- corridas ----
/**
 * Segura a auditoria (superusuário, só neste banco descartável): quem já escreveu fica sem commit.
 * `aguardar(n)` espera n transações paradas em algum bloqueio; ao fim de `fn`, solta todas.
 */
async function comAuditoriaTravada(fn: (aguardar: (n: number) => Promise<void>) => Promise<void>) {
  // Duas conexões: uma segura o bloqueio, a outra observa (cada `conectar` tem uma só).
  const trava = conectar(amb, 'postgres', BANCO);
  const obs = conectar(amb, 'postgres', BANCO);
  try {
    await trava.begin(async (tx) => {
      await tx`lock table condomifacil.auditoria in share mode`;
      await fn(async (n) => {
        for (let i = 0; i < 200; i++) {
          const [r] = await obs<[{ n: number }]>`select count(*)::int as n from pg_stat_activity
            where datname = ${BANCO} and wait_event_type = 'Lock'`;
          if (r.n >= n) return;
          await new Promise((ok) => setTimeout(ok, 25));
        }
        throw new Error(`não houve ${n} transações em espera`);
      });
    });
  } finally {
    await Promise.all([trava.end(), obs.end()]);
  }
}

beforeAll(async () => {
  await bancoMigrado(BANCO, { marcar: true });
  hash = await argon2.hash(SENHA);
  const modulo = ApiComBancoModule.registrar({
    acesso: lerConfigAcesso({
      JWT_SIGNING_KEY: 'j'.repeat(40),
      IDENTITY_HMAC_KEY: 'h'.repeat(40),
      JWT_ISSUER: 'condomifacil-api-teste',
      JWT_AUDIENCE: 'condomifacil-app-teste',
      CORS_ALLOWED_ORIGINS: 'http://web.exemplo.test',
      RATE_LIMIT_IP_PER_MIN: '10000',
      RATE_LIMIT_EMAIL_PER_MIN: '10000',
    }),
    banco: opcoes('app_user'),
    bancoAutenticacao: opcoes('app_autenticacao'),
    logger: new LoggerJson(() => {}),
  });
  app = (
    await Test.createTestingModule({ imports: [modulo] })
      .overrideProvider(FONTE_PAPEL_ADMINISTRADORA)
      .useValue({
        ehDaAdministradora: (_tx: unknown, usuarioId: string) =>
          Promise.resolve(daAdministradora.has(usuarioId)),
      })
      .compile()
  ).createNestApplication();
  configurarApp(
    app,
    lerConfig({ APP_ENV: 'dev', PORT: '3000', CORS_ALLOWED_ORIGINS: 'http://web.exemplo.test' }),
    new LoggerJson(() => {}),
  );
  await app.init();
});
afterAll(async () => {
  await app.close();
  await fx.end();
});

describe.each(['administradora', 'autogestao'] as const)('caminho feliz: %s', (perfil) => {
  test('blocos, portarias e unidades conforme o contrato', async () => {
    const { get, post, put } = await cenario(perfil);
    const bloco = conforme(perfil, 'CriarBloco', 201, await post('/blocos', { nome: 'Torre A' }));
    const outro = conforme(perfil, 'CriarBloco', 201, await post('/blocos', { nome: 'Torre B' }));
    const renomeado = conforme(
      perfil,
      'AtualizarBloco',
      200,
      await put(`/blocos/${bloco.id}`, { nome: 'Torre Azul' }),
    );
    expect(renomeado).toEqual({ id: bloco.id, nome: 'Torre Azul' });
    const blocos = conforme(perfil, 'ListarBlocos', 200, await get('/blocos'));
    expect(blocos.dados).toHaveLength(2);

    const portaria = conforme(
      perfil,
      'CriarPortaria',
      201,
      await post('/portarias', {
        nome: 'Principal',
        atende_todos_blocos: false,
        blocos_ids: [bloco.id, bloco.id.toUpperCase()],
      }),
    );
    expect(portaria.blocos_ids).toEqual([bloco.id]);
    const todos = conforme(
      perfil,
      'AtualizarPortaria',
      200,
      await put(`/portarias/${portaria.id}`, {
        nome: 'Principal',
        atende_todos_blocos: true,
        blocos_ids: [outro.id],
      }),
    );
    expect(todos.blocos_ids).toEqual([]);
    await put(`/portarias/${portaria.id}`, {
      nome: 'Fundos',
      atende_todos_blocos: false,
      blocos_ids: [outro.id],
    });
    const portarias = conforme(perfil, 'ListarPortarias', 200, await get('/portarias'));
    expect(portarias.dados).toEqual([
      { id: portaria.id, nome: 'Fundos', atende_todos_blocos: false, blocos_ids: [outro.id] },
    ]);

    const unidade = conforme(
      perfil,
      'CriarUnidade',
      201,
      await post('/unidades', { bloco_id: bloco.id, identificacao: '101', fracao_ideal: 0.0125 }),
    );
    expect(unidade).toMatchObject({
      situacao_ocupacao: 'desocupada',
      morador_habilitado: null,
      versao: 1,
      fracao_ideal: 0.0125,
    });
    const obtida = conforme(perfil, 'ObterUnidade', 200, await get(`/unidades/${unidade.id}`));
    expect(obtida).toEqual(unidade);
    // Campo ausente mantém o valor; nulo apaga.
    const alterada = conforme(
      perfil,
      'AtualizarUnidade',
      200,
      await put(`/unidades/${unidade.id}`, { identificacao: '102', versao: 1 }),
    );
    expect(alterada).toMatchObject({ identificacao: '102', fracao_ideal: 0.0125, versao: 2 });
    expect(alterada.bloco_id).toBe(bloco.id);
    const semFracao = await put(`/unidades/${unidade.id}`, {
      identificacao: '102',
      fracao_ideal: null,
    });
    expect(semFracao.body).toMatchObject({ fracao_ideal: null, versao: 3 });
    conforme(perfil, 'ListarUnidades', 200, await get('/unidades'));
  });
});

describe('erros', () => {
  test('bloco: nome repetido e nome inválido', async () => {
    const { get, post, put } = await cenario('administradora');
    await criado(post('/blocos', { nome: 'A' }));
    const b = await criado(post('/blocos', { nome: 'B' }));
    for (const r of [
      await post('/blocos', { nome: 'A' }),
      await put(`/blocos/${b.id}`, { nome: 'A' }),
    ]) {
      expect(codigo(r)).toEqual([409, 'BLOCO_NOME_JA_EXISTE']);
      expect(r.body.mensagem).toBe('Já existe um bloco com este nome.');
    }
    for (const corpo of [
      {},
      { nome: '  ' },
      { nome: 'x'.repeat(201) },
      { nome: 'a\0' },
      { nome: 1 },
    ]) {
      const r = await post('/blocos', corpo);
      expect(codigo(r), JSON.stringify(corpo)).toEqual([400, 'REQUISICAO_INVALIDA']);
      expect(campos(r)).toEqual(['nome']);
    }
    expect((await get('/blocos')).body.dados).toHaveLength(2);
  });

  test('espaço nas pontas não cria outro nome nem outra identificação', async () => {
    const { get, post, put } = await cenario('administradora');
    const bloco = await criado(post('/blocos', { nome: ' A ' }));
    expect((await get('/blocos')).body.dados).toEqual([{ id: bloco.id, nome: 'A' }]);
    expect(codigo(await post('/blocos', { nome: 'A ' }))).toEqual([409, 'BLOCO_NOME_JA_EXISTE']);
    await criado(post('/unidades', { bloco_id: bloco.id, identificacao: '101' }));
    const outra = await criado(post('/unidades', { bloco_id: bloco.id, identificacao: '102' }));
    for (const r of [
      await post('/unidades', { bloco_id: bloco.id, identificacao: '101 ' }),
      await put(`/unidades/${outra.id}`, { identificacao: '\t101' }),
    ]) {
      expect(codigo(r)).toEqual([409, 'UNIDADE_IDENTIFICACAO_JA_EXISTE']);
    }
    const p = await post('/portarias', { nome: ' P ', atende_todos_blocos: true });
    expect(p.body.nome).toBe('P');
  });

  test('portaria sem bloco', async () => {
    const { get, post } = await cenario('administradora');
    for (const blocos_ids of [undefined, []]) {
      const r = await post('/portarias', { nome: 'P', atende_todos_blocos: false, blocos_ids });
      expect(codigo(r)).toEqual([422, 'PORTARIA_SEM_BLOCO']);
    }
    expect((await get('/portarias')).body.dados).toEqual([]);
  });

  test('unidade: bloco obrigatório, identificação repetida e fração', async () => {
    const { post, put } = await cenario('autogestao');
    const solta = await criado(post('/unidades', { identificacao: '1' }));
    const repetida = await post('/unidades', { identificacao: '1' });
    expect(codigo(repetida)).toEqual([409, 'UNIDADE_IDENTIFICACAO_JA_EXISTE']);

    const bloco = await criado(post('/blocos', { nome: 'A' }));
    for (const r of [
      await post('/unidades', { identificacao: '2' }),
      await put(`/unidades/${solta.id}`, { identificacao: '1' }),
    ]) {
      expect(codigo(r)).toEqual([422, 'UNIDADE_BLOCO_OBRIGATORIO']);
    }
    await criado(post('/unidades', { bloco_id: bloco.id, identificacao: '1' }));
    const dois = await criado(post('/unidades', { bloco_id: bloco.id, identificacao: '2' }));
    for (const r of [
      await post('/unidades', { bloco_id: bloco.id, identificacao: '1' }),
      await put(`/unidades/${dois.id}`, { identificacao: '1' }),
    ]) {
      expect(codigo(r)).toEqual([409, 'UNIDADE_IDENTIFICACAO_JA_EXISTE']);
    }
    for (const fracao_ideal of [0, -1]) {
      const r = await post('/unidades', { bloco_id: bloco.id, identificacao: '9', fracao_ideal });
      expect(campos(r)).toEqual(['fracao_ideal']);
    }
  });

  test('PUT com versão velha não altera', async () => {
    const { get, post, put } = await cenario('administradora');
    const u = await criado(post('/unidades', { identificacao: '1' }));
    expect((await put(`/unidades/${u.id}`, { identificacao: '2', versao: 1 })).status).toBe(200);
    const r = await put(`/unidades/${u.id}`, { identificacao: '3', versao: 1 });
    expect(codigo(r)).toEqual([409, 'CONFLITO_DADO_ALTERADO']);
    expect((await get(`/unidades/${u.id}`)).body).toMatchObject({ identificacao: '2', versao: 2 });
  });

  test('filtro inválido dá 400', async () => {
    const { get } = await cenario('administradora');
    for (const q of [
      `bloco_id=${randomUUID()}&sem_bloco=true`,
      'bloco_id=x',
      'sem_bloco=sim',
      'situacao_ocupacao=vazia',
      'situacao_ocupacao=',
      'ordenar=nome',
      'busca=a&busca=b',
      'limite=0',
      'cursor=abc',
      `cursor=${Buffer.from(randomUUID()).toString('base64url')}`,
    ]) {
      expect(codigo(await get(`/unidades?${q}`)), q).toEqual([400, 'REQUISICAO_INVALIDA']);
    }
  });
});

describe('isolamento entre condomínios', () => {
  test('listar, obter, atualizar e referenciar bloco alheio', async () => {
    const a = await cenario('administradora');
    const b = await cenario('autogestao');
    const bloco = await criado(a.post('/blocos', { nome: 'Só de A' }));
    const portaria = await criado(a.post('/portarias', { nome: 'P', atende_todos_blocos: true }));
    const unidade = await criado(a.post('/unidades', { bloco_id: bloco.id, identificacao: '1' }));

    for (const rota of ['/blocos', '/portarias', '/unidades', `/unidades?bloco_id=${bloco.id}`]) {
      expect((await b.get(rota)).body.dados, rota).toEqual([]);
    }
    for (const id of [unidade.id, randomUUID(), 'x']) {
      expect(codigo(await b.get(`/unidades/${id}`))).toEqual([404, 'RECURSO_NAO_ENCONTRADO']);
    }
    for (const [rota, corpo] of [
      [`/blocos/${bloco.id}`, { nome: 'X' }],
      [`/portarias/${portaria.id}`, { nome: 'X', atende_todos_blocos: true }],
      [`/unidades/${unidade.id}`, { identificacao: 'X' }],
      [`/blocos/${randomUUID()}`, { nome: 'X' }],
      ['/portarias/x', { nome: 'X', atende_todos_blocos: true }],
      [`/unidades/${randomUUID()}`, { identificacao: 'X' }],
    ] as const) {
      expect(codigo(await b.put(rota, corpo)), rota).toEqual([404, 'RECURSO_NAO_ENCONTRADO']);
    }

    // Bloco alheio, inexistente ou no formato urn: a mesma resposta.
    const minha = await criado(b.post('/portarias', { nome: 'Q', atende_todos_blocos: true }));
    const solta = await criado(b.post('/unidades', { identificacao: '1' }));
    for (const id of [bloco.id, randomUUID(), `urn:uuid:${bloco.id}`]) {
      const corpo = { nome: 'Q', atende_todos_blocos: false, blocos_ids: [id] };
      for (const r of [
        await b.post('/portarias', corpo),
        await b.put(`/portarias/${minha.id}`, corpo),
      ]) {
        expect(codigo(r), id).toEqual([400, 'REQUISICAO_INVALIDA']);
        expect(campos(r)).toEqual(['blocos_ids']);
      }
      const comBloco = { bloco_id: id, identificacao: '2' };
      for (const r of [
        await b.post('/unidades', comBloco),
        await b.put(`/unidades/${solta.id}`, comBloco),
      ]) {
        expect(codigo(r), id).toEqual([400, 'REQUISICAO_INVALIDA']);
        expect(campos(r)).toEqual(['bloco_id']);
      }
    }
    expect((await b.get('/portarias')).body.dados).toHaveLength(1);
    expect((await a.get(`/unidades/${unidade.id}`)).body).toMatchObject({ versao: 1 });
  });
});

describe('acesso', () => {
  test('morador e síndico fora da autogestão são recusados', async () => {
    const c = await condominio('com_administradora');
    const morador = await pessoa(c);
    const u = randomUUID();
    await fx`insert into condomifacil.unidade
        (id, condominio_id, identificacao, situacao_ocupacao, regularizacao_pendente)
      values (${u}, ${c}, '1', 'residida_pelo_proprietario', true)`;
    await fx`insert into condomifacil.vinculo_unidade
        (condominio_id, vinculo_condominio_id, unidade_id, tipo, inicio)
      values (${c}, ${morador.vinculo}, ${u}, 'proprietario_representante', ${DESDE})`;
    const sindico = await pessoa(c);
    await fx`insert into condomifacil.mandato
        (condominio_id, vinculo_condominio_id, funcao, inicio, registrado_por_id)
      values (${c}, ${sindico.vinculo}, 'sindico_profissional', ${DESDE}, ${sindico.id})`;

    for (const perfil of ['administradora', 'autogestao'] as const) {
      const m = cliente(perfil, c, morador);
      for (const r of [await m.get('/unidades'), await m.post('/blocos', { nome: 'A' })]) {
        expect(codigo(r), perfil).toEqual([403, 'SEM_PERMISSAO']);
      }
    }
    const s = cliente('autogestao', c, sindico);
    for (const r of [await s.get('/blocos'), await s.post('/unidades', { identificacao: '2' })]) {
      expect(codigo(r)).toEqual([403, 'MODALIDADE_NAO_PERMITE_ACAO']);
    }
  });
});

describe('idempotência', () => {
  test('mesma chave repete sem novo efeito; corpo diferente dá 422; erro não é guardado', async () => {
    const { get, post } = await cenario('administradora');
    for (const [rota, corpo, diferente] of [
      ['/blocos', { nome: 'A' }, { nome: 'B' }],
      [
        '/portarias',
        { nome: 'P', atende_todos_blocos: true },
        { nome: 'Q', atende_todos_blocos: true },
      ],
    ] as const) {
      const chave = randomUUID();
      const primeira = await post(rota, corpo, chave);
      const segunda = await post(rota, corpo, chave);
      expect([primeira.status, segunda.status]).toEqual([201, 201]);
      expect(segunda.body).toEqual(primeira.body);
      expect(codigo(await post(rota, diferente, chave))).toEqual([
        422,
        'CHAVE_DE_IDEMPOTENCIA_REUTILIZADA',
      ]);
      expect((await get(rota)).body.dados).toHaveLength(1);
    }

    const chave = randomUUID();
    const semBloco = { identificacao: '1' };
    expect((await post('/unidades', semBloco, chave)).status).toBe(422);
    const bloco = (await get('/blocos')).body.dados[0].id as string;
    const comBloco = { bloco_id: bloco, identificacao: '1' };
    const u = await criado(post('/unidades', comBloco, chave));
    expect((await criado(post('/unidades', comBloco, chave))).id).toBe(u.id);

    for (const ruim of ['', 'x'.repeat(256)]) {
      const r = await post('/blocos', { nome: 'Z' }, ruim);
      expect(codigo(r)).toEqual([400, 'REQUISICAO_INVALIDA']);
      expect(campos(r)).toEqual(['Idempotency-Key']);
    }
  });
});

describe('concorrência', () => {
  test.each([
    ['/blocos', 'bloco.criar', { nome: 'A' }],
    ['/unidades', 'unidade.criar', { identificacao: '1' }],
  ] as const)('mesma chave ao mesmo tempo em %s: um só efeito', async (rota, acao, corpo) => {
    const { c, get, post } = await cenario('administradora');
    expect((await get(rota)).status).toBe(200); // entra antes de travar
    const chave = randomUUID();
    let pedidos: Promise<request.Response>[] = [];
    // 4 é o teto do pool: todas ficam dentro da transação antes de a primeira fazer commit.
    await comAuditoriaTravada(async (aguardar) => {
      pedidos = Array.from({ length: 4 }, () => post(rota, corpo, chave));
      await aguardar(4);
    });
    const respostas = await Promise.all(pedidos);
    expect(respostas.map((r) => r.status)).toEqual([201, 201, 201, 201]);
    expect(new Set(respostas.map((r) => r.body.id)).size).toBe(1);
    expect((await get(rota)).body.dados).toHaveLength(1);
    const [a] = await fx<[{ n: number }]>`select count(*)::int as n from condomifacil.auditoria
      where condominio_id = ${c} and acao = ${acao}`;
    expect(a.n).toBe(1);
  });

  test('unidade sem bloco enviada durante a criação do primeiro bloco espera e é recusada', async () => {
    const { get, post } = await cenario('administradora');
    expect((await get('/blocos')).status).toBe(200);
    let bloco!: Promise<request.Response>;
    let unidade!: Promise<request.Response>;
    await comAuditoriaTravada(async (aguardar) => {
      bloco = post('/blocos', { nome: 'A' });
      await aguardar(1);
      unidade = post('/unidades', { identificacao: '1' });
      await aguardar(2);
    });
    expect((await bloco).status).toBe(201);
    expect(codigo(await unidade)).toEqual([422, 'UNIDADE_BLOCO_OBRIGATORIO']);
    expect((await get('/unidades')).body.dados).toEqual([]);
  });
});

describe('lista de unidades', () => {
  test('pagina nas duas ordens sem repetir nem pular, e filtra', async () => {
    const { c, get, post } = await cenario('administradora');
    const bloco = await criado(post('/blocos', { nome: 'A' }));
    const outro = await criado(post('/blocos', { nome: 'B' }));
    // Identificações iguais em blocos diferentes forçam o desempate por id.
    for (const identificacao of ['101', '102', '50%', 'a_b', 'axb']) {
      await criado(post('/unidades', { bloco_id: bloco.id, identificacao }));
    }
    for (const identificacao of ['101', '102']) {
      await criado(post('/unidades', { bloco_id: outro.id, identificacao }));
    }
    await fx`insert into condomifacil.unidade
        (condominio_id, identificacao, situacao_ocupacao, regularizacao_pendente)
      values (${c}, 'sem', 'alugada', true)`;

    interface Item {
      id: string;
      identificacao: string;
    }
    const percorrer = async (ordenar: string) => {
      const itens: Item[] = [];
      let cursor = '';
      for (;;) {
        const r = await get(`/unidades?limite=3&ordenar=${ordenar}${cursor}`);
        expect(r.status, JSON.stringify(r.body)).toBe(200);
        itens.push(...(r.body.dados as Item[]));
        if (!r.body.paginacao.tem_mais) return itens;
        cursor = `&cursor=${r.body.paginacao.proximo_cursor}`;
      }
    };
    const crescente = await percorrer('identificacao');
    expect(new Set(crescente.map((i) => i.id)).size).toBe(8);
    expect(await percorrer('-identificacao')).toEqual([...crescente].reverse());

    const nomes = async (q: string) =>
      ((await get(`/unidades?${q}`)).body.dados as Item[]).map((i) => i.identificacao);
    expect(await nomes('busca=_')).toEqual(['a_b']);
    expect(await nomes('busca=%25')).toEqual(['50%']);
    expect(await nomes('busca=%5C')).toEqual([]);
    expect(await nomes('busca=A_B')).toEqual(['a_b']);
    expect(await nomes('sem_bloco=true')).toEqual(['sem']);
    expect(await nomes(`bloco_id=${outro.id}`)).toEqual(['101', '102']);
    expect(await nomes('situacao_ocupacao=alugada,residida_pelo_proprietario')).toEqual(['sem']);
    expect(await nomes('situacao_ocupacao=desocupada&sem_bloco=false')).toHaveLength(7);
  });

  test('morador habilitado vem com o nome, só no próprio condomínio (D20)', async () => {
    const s = await cenario('autogestao');
    const morador = await pessoa(s.c);
    const habitar = async (p: typeof morador, identificacao: string) => {
      const u = randomUUID();
      const vu = randomUUID();
      await fx.begin(async (tx) => {
        await tx`insert into condomifacil.unidade
            (id, condominio_id, identificacao, situacao_ocupacao, regularizacao_pendente)
          values (${u}, ${s.c}, ${identificacao}, 'residida_pelo_proprietario', true)`;
        await tx`insert into condomifacil.vinculo_unidade
            (id, condominio_id, vinculo_condominio_id, unidade_id, tipo, inicio)
          values (${vu}, ${s.c}, ${p.vinculo}, ${u}, 'proprietario_representante', ${DESDE})`;
        await tx`insert into condomifacil.habilitacao_unidade
            (condominio_id, unidade_id, vinculo_unidade_id, inicio, registrado_por_id)
          values (${s.c}, ${u}, ${vu}, ${DESDE}, ${s.p.id})`;
      });
      return { u, vu };
    };
    const doSindico = await habitar(s.p as typeof morador, '1');
    const deOutro = await habitar(morador, '2');

    const proprio = conforme(
      'autogestao',
      'ObterUnidade',
      200,
      await s.get(`/unidades/${doSindico.u}`),
    );
    expect(proprio.morador_habilitado).toMatchObject({
      vinculo_unidade_id: doSindico.vu,
      vinculo_condominio_id: s.p.vinculo,
      nome: s.p.nome,
      tipo: 'proprietario_representante',
    });
    const alheio = conforme(
      'autogestao',
      'ObterUnidade',
      200,
      await s.get(`/unidades/${deOutro.u}`),
    );
    expect(alheio.morador_habilitado).toMatchObject({
      vinculo_unidade_id: deOutro.vu,
      nome: morador.nome,
    });

    // Outro condomínio: nem a unidade nem o nome.
    const b = await cenario('autogestao');
    const negado = await b.get(`/unidades/${deOutro.u}`);
    expect(negado.status).toBe(404);
    expect(JSON.stringify(negado.body)).not.toContain(morador.nome);
  });
});

describe('auditoria', () => {
  test('toda escrita grava uma linha, com papel e id da requisição', async () => {
    const { c, p, post, put } = await cenario('autogestao');
    const bloco = await post('/blocos', { nome: 'A' });
    const id = bloco.body.id as string;
    await put(`/blocos/${id}`, { nome: 'B' });
    const portaria = await criado(post('/portarias', { nome: 'P', atende_todos_blocos: true }));
    await put(`/portarias/${portaria.id}`, { nome: 'Q', atende_todos_blocos: true });
    const u = await criado(post('/unidades', { bloco_id: id, identificacao: '1' }));
    await put(`/unidades/${u.id}`, { identificacao: '2' });
    await put(`/unidades/${u.id}`, { identificacao: '3', versao: 99 });

    const linhas = await fx<Record<string, string>[]>`
      select acao, papel_efetivo, ator_usuario_id, correlacao_operacao,
             antes_sanitizado::text as antes, depois_sanitizado::text as depois
      from condomifacil.auditoria where condominio_id = ${c}`;
    expect(linhas.map((l) => l.acao).sort()).toEqual(
      ['bloco', 'portaria', 'unidade'].flatMap((e) => [`${e}.atualizar`, `${e}.criar`]),
    );
    for (const l of linhas) {
      expect(l).toMatchObject({ papel_efetivo: 'sindico', ator_usuario_id: p.id });
      expect(`${l.antes}${l.depois}`).not.toContain(p.nome);
    }
    // Renomear guarda o valor antigo e o novo (sob `identificacao`, que o sanitizador não apaga).
    for (const [acao, antes, depois] of [
      ['bloco.atualizar', 'A', 'B'],
      ['portaria.atualizar', 'P', 'Q'],
    ] as const) {
      const l = linhas.find((x) => x.acao === acao)!;
      expect(JSON.parse(l.antes!).identificacao, acao).toBe(antes);
      expect(JSON.parse(l.depois!).identificacao, acao).toBe(depois);
    }
    expect(linhas.find((l) => l.acao === 'bloco.criar')!.correlacao_operacao).toBe(
      bloco.headers['x-request-id'],
    );
  });
});

describe('rotas', () => {
  test('toda rota /v1 exige contexto e regra, salvo as exceções', () => {
    const EXCECOES = ['v1/saude', 'v1/acesso', 'v1/eu'];
    const scanner = new MetadataScanner();
    const protegidas: string[] = [];
    const soltas: string[] = [];
    for (const modulo of app.get(ModulesContainer).values()) {
      for (const { metatype } of modulo.controllers.values()) {
        const classe = metatype as Type;
        const base = String(Reflect.getMetadata('path', classe)).replace(/^\//, '');
        for (const nome of scanner.getAllMethodNames(classe.prototype)) {
          const metodo = (classe.prototype as Record<string, object>)[nome]!;
          const verbo = Reflect.getMetadata('method', metodo) as RequestMethod | undefined;
          if (verbo === undefined) continue;
          const caminho = `${base}/${String(Reflect.getMetadata('path', metodo))}`;
          const rota = `${RequestMethod[verbo]} ${caminho}`;
          const guards = [classe, metodo].flatMap(
            (alvo) => (Reflect.getMetadata('__guards__', alvo) as unknown[] | undefined) ?? [],
          );
          const regra =
            Reflect.getMetadata('regra_de_acesso', metodo) ??
            Reflect.getMetadata('regra_de_acesso', classe);
          if (guards.includes(ContextoGuard) && regra) protegidas.push(rota);
          else if (!EXCECOES.some((e) => caminho === e || caminho.startsWith(`${e}/`))) {
            soltas.push(rota);
          }
        }
      }
    }
    expect(soltas).toEqual([]);
    expect(protegidas).toHaveLength(40);
  });
});
