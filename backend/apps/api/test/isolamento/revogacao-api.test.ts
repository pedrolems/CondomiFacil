// RM-23: perder o papel ou o vínculo corta o acesso na requisição seguinte, nas rotas reais (RN-CD-19 e
// 28, E8, E15 sem cache, E20). Banco próprio; o código sob teste conecta como app_user.
// Já provado e não repetido aqui: 404 para recurso de outro condomínio (estrutura-api, ocupacao-api e
// funcionarios-api), 403 de mesmo corpo nas rotas do morador (consultas-api) e RLS (isolamento.test).
import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import argon2 from 'argon2';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { conectar, senha as senhaDoPapel } from '../../db/scripts/ambiente.js';
import { cnpjFicticio } from '../../db/seeds/fixtures.js';
import { ApiComBancoModule, configurarApp } from '../../src/api.module.js';
import { lerConfig } from '../../src/compartilhado/config/config.js';
import { LoggerJson } from '../../src/compartilhado/logger/index.js';
import type { OpcoesDoBanco } from '../../src/compartilhado/tenant/index.js';
import { ContextoServico } from '../../src/modulos/acesso/index.js';
import { lerConfigAcesso } from '../../src/modulos/autenticacao/index.js';
import { amb, bancoMigrado, inventario } from './apoio.js';
import { provarRevogacao, type Canal } from './apoio-revogacao.js';

const BANCO = 'condomifacil_teste_revogacao_api';
const SENHA = 'senha-correta-123';
const DESDE = '2025-01-01T00:00:00Z';

const opcoes = (papel: 'app_user' | 'app_autenticacao' | 'app_verificacao'): OpcoesDoBanco => ({
  host: amb.host,
  port: amb.porta,
  database: BANCO,
  username: papel,
  password: senhaDoPapel(papel),
  max: 4,
});

const fx = conectar(amb, 'fixtures', BANCO);
const su = conectar(amb, 'postgres', BANCO);
let app: INestApplication;
let hash: string;
let n = 0;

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
    bancoVerificacao: opcoes('app_verificacao'),
    logger: new LoggerJson(() => {}),
  });
  app = (await Test.createTestingModule({ imports: [modulo] }).compile()).createNestApplication();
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
  await su.end();
});

// ---- fixtures (só dados fictícios) ----
interface Pessoa {
  id: string;
  email: string;
  token?: string;
}
async function pessoa(): Promise<Pessoa> {
  const email = `revogacao${++n}@exemplo.test`;
  const [u] = await fx<{ id: string }[]>`
    insert into condomifacil.usuario (nome, email_normalizado, senha_hash, estado)
    values (${`Pessoa Ficticia ${n}`}, ${email}, ${hash}, 'ativo') returning id`;
  return { id: u!.id, email };
}
async function condominio() {
  const id = randomUUID();
  await fx`insert into condomifacil.condominio (id, nome, documento_protegido, modalidade_gestao)
    values (${id}, ${`Condomínio Fictício ${++n}`}, ${cnpjFicticio(id)}, 'autogestao_essencial')`;
  return id;
}
async function vinculo(c: string, p: Pessoa) {
  const id = randomUUID();
  await fx`insert into condomifacil.vinculo_condominio (id, condominio_id, usuario_id, inicio)
    values (${id}, ${c}, ${p.id}, ${DESDE})`;
  return id;
}
async function unidade(c: string, situacao = 'residida_pelo_proprietario') {
  const id = randomUUID();
  await fx`insert into condomifacil.unidade
      (id, condominio_id, identificacao, situacao_ocupacao, regularizacao_pendente)
    values (${id}, ${c}, ${`U${++n}`}, ${situacao}, ${situacao !== 'desocupada'})`;
  return id;
}
async function naUnidade(c: string, v: string, u: string) {
  const id = randomUUID();
  await fx`insert into condomifacil.vinculo_unidade
      (id, condominio_id, vinculo_condominio_id, unidade_id, tipo, inicio)
    values (${id}, ${c}, ${v}, ${u}, 'proprietario_representante', ${DESDE})`;
  return id;
}
async function mandato(c: string, v: string, funcao: string, por: Pessoa, u: string | null = null) {
  const id = randomUUID();
  await fx`insert into condomifacil.mandato
      (id, condominio_id, vinculo_condominio_id, funcao, unidade_referencia_id, inicio,
       registrado_por_id)
    values (${id}, ${c}, ${v}, ${funcao}, ${u}, ${DESDE}, ${por.id})`;
  return id;
}
/** Condomínio em autogestão com o síndico que administra e uma unidade para as rotas com id. */
async function cenario() {
  const c = await condominio();
  const sindico = await pessoa();
  const v = await vinculo(c, sindico);
  const mandatoDoSindico = await mandato(c, v, 'sindico_profissional', sindico);
  return { c, sindico, vinculo: v, mandatoDoSindico, u: await unidade(c) };
}
/** Morador de uma unidade própria. */
async function morador(c: string, p?: Pessoa, situacao?: string) {
  const quem = p ?? (await pessoa());
  const v = await vinculo(c, quem);
  const u = await unidade(c, situacao);
  return { p: quem, v, u, vu: await naUnidade(c, v, u) };
}

// ---- HTTP ----
async function entrar(p: Pessoa, instalacao = 'inst-teste-fixture') {
  const r = await request(app.getHttpServer())
    .post('/v1/acesso/entrar')
    .send({
      email: p.email,
      senha: SENHA,
      dispositivo: { identificador_instalacao: instalacao, plataforma: 'android' },
    });
  expect(r.status, JSON.stringify(r.body)).toBe(200);
  return r.body.token_acesso as string;
}
async function pedir(
  p: Pessoa,
  metodo: 'get' | 'post' | 'put' | 'delete',
  rota: string,
  { c, u, corpo }: { c?: string; u?: string; corpo?: object } = {},
) {
  p.token ??= await entrar(p);
  const r = request(app.getHttpServer())
    [metodo](`/v1${rota}`)
    .set('Authorization', `Bearer ${p.token}`)
    .set('Idempotency-Key', randomUUID());
  if (c) r.set('X-Condominio-Id', c);
  if (u) r.set('X-Unidade-Id', u);
  return corpo ? r.send(corpo) : r;
}
type Resposta = [number, string | undefined];
const codigo = async (r: Promise<request.Response>): Promise<Resposta> => {
  const res = await r;
  return [res.status, res.body.codigo];
};
const semRequestId = (r: request.Response) => ({ ...r.body, request_id: undefined });
const estado = () => inventario(BANCO);

const SEM_PERMISSAO: Resposta = [403, 'SEM_PERMISSAO'];
const VINCULO_INVALIDO: Resposta = [403, 'VINCULO_INVALIDO'];
const NAO_AUTENTICADO: Resposta = [401, 'SESSAO_EXPIRADA'];
const OK: Resposta = [200, undefined];
const CRIADO: Resposta = [201, undefined];

/** Leitura e escrita por id na URL e um cadastro que grava auditoria e evento (autogestão). */
function canaisDeGestao(p: Pessoa, c: string, u: string, negado: Resposta): Canal<Resposta>[] {
  return [
    {
      nome: 'GET unidade por id',
      acessar: () => codigo(pedir(p, 'get', `/sindico/gestao/unidades/${u}`, { c })),
      permitido: OK,
      negado,
    },
    {
      nome: 'PUT unidade por id',
      acessar: () =>
        codigo(
          pedir(p, 'put', `/sindico/gestao/unidades/${u}`, {
            c,
            corpo: { identificacao: `X${++n}` },
          }),
        ),
      permitido: OK,
      negado,
      estado,
    },
    {
      nome: 'POST pré-cadastro',
      acessar: async () => {
        const livre = await unidade(c, 'desocupada');
        const i = ++n;
        return codigo(
          pedir(p, 'post', '/sindico/gestao/pre-cadastros', {
            c,
            corpo: {
              nome: `Nova Ficticia ${i}`,
              email: `novo${i}@exemplo.test`,
              tipo: 'morador',
              unidade_id: livre,
              tipo_vinculo: 'proprietario_representante',
            },
          }),
        );
      },
      permitido: CRIADO,
      negado,
      // Sem `estado` aqui: a unidade livre muda o banco; quem usa passa `rastros`.
    },
  ];
}
/** O que o pré-cadastro grava (superusuário: conta sem RLS). A unidade livre do canal não entra. */
const rastros = async (c: string) =>
  (
    await su`select
      (select count(*)::int from condomifacil.usuario) as usuarios,
      (select count(*)::int from condomifacil.vinculo_unidade where condominio_id = ${c}) as vinculos,
      (select count(*)::int from condomifacil.auditoria where condominio_id = ${c}) as auditoria,
      (select count(*)::int from condomifacil.evento_saida where condominio_id = ${c}) as eventos,
      (select count(*)::int from condomifacil.requisicao_idempotente
        where condominio_id = ${c}) as guardas`
  )[0];

describe('papel perdido', () => {
  test('mandato de síndico encerrado: segue morador e síndico no outro condomínio', async () => {
    const a = await cenario();
    const b = await cenario();
    const m = await morador(a.c);
    // O síndico do cenário sai de cena (mandato cancelado) para o morador assumir.
    await fx`update condomifacil.mandato set fim = inicio, encerramento_motivo = 'renuncia'
      where id = ${a.mandatoDoSindico}`;
    const id = await mandato(a.c, m.v, 'sindico_morador', a.sindico, m.u);
    await fx`update condomifacil.mandato set fim = inicio, encerramento_motivo = 'renuncia'
      where id = ${b.mandatoDoSindico}`;
    await mandato(b.c, await vinculo(b.c, m.p), 'sindico_profissional', b.sindico);
    const [ler, escrever, cadastrar] = canaisDeGestao(m.p, a.c, a.u, SEM_PERMISSAO);
    // Sem rota real para encerrar (administradora negada até o RM-22): grava como o serviço grava.
    await provarRevogacao(
      () => fx`update condomifacil.mandato set fim = '2025-03-01', encerramento_motivo = 'renuncia'
        where id = ${id}`,
      ler!,
      escrever!,
      { ...cadastrar!, estado: () => rastros(a.c) },
    );
    expect(await codigo(pedir(m.p, 'get', '/morador/unidade', { c: a.c, u: m.u }))).toEqual(OK);
    expect(await codigo(pedir(m.p, 'get', `/sindico/gestao/unidades/${b.u}`, { c: b.c }))).toEqual(
      OK,
    );
  });

  test('substituição terminada: o subsíndico deixa de ser síndico', async () => {
    const s = await cenario();
    const sub = await morador(s.c);
    const mb = await mandato(s.c, sub.v, 'subsindico', s.sindico, sub.u);
    await fx`insert into condomifacil.substituicao
        (condominio_id, mandato_sindico_id, mandato_subsindico_id, inicio, fim_previsto,
         ativado_por_id)
      values (${s.c}, ${s.mandatoDoSindico}, ${mb}, ${DESDE}, '2900-01-01', ${s.sindico.id})`;

    const [ler, escrever, cadastrar] = canaisDeGestao(sub.p, s.c, s.u, SEM_PERMISSAO);
    await provarRevogacao(
      async () =>
        expect(
          await codigo(
            pedir(s.sindico, 'post', '/sindico/substituicao/desativacao', { c: s.c, corpo: {} }),
          ),
        ).toEqual(OK),
      ler!,
      escrever!,
      { ...cadastrar!, estado: () => rastros(s.c) },
    );
    expect(await codigo(pedir(sub.p, 'get', '/sindico/substituicao', { c: s.c }))).toEqual(OK);
    expect(await codigo(pedir(sub.p, 'get', '/morador/unidade', { c: s.c, u: sub.u }))).toEqual(OK);
    expect(await codigo(pedir(s.sindico, 'get', `/sindico/gestao/unidades/${s.u}`, s))).toEqual(OK);
  });

  test('funcionário desligado pela rota real perde o condomínio e mantém o outro', async () => {
    const [a, b] = [await cenario(), await cenario()];
    const p = await pessoa();
    const ids: string[] = [];
    for (const [c, setor] of [
      [a.c, 'portaria'],
      [b.c, 'limpeza'],
    ] as const) {
      const [f] = await fx<{ id: string }[]>`insert into condomifacil.funcionario
          (condominio_id, vinculo_condominio_id, setor, admitido_em)
        values (${c}, ${await vinculo(c, p)}, ${setor}, '2025-01-01') returning id`;
      ids.push(f!.id);
    }
    const contextos = app.get(ContextoServico, { strict: false });
    const hoje = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format();
    const doA = [a.c, ['portaria']];
    const doB = [b.c, ['limpeza']];
    const ordenados = [doA, doB].sort((x, y) => String(x[0]).localeCompare(String(y[0])));

    // Não há rota de portaria ou limpeza ainda: os canais são a lista do titular e o contexto.
    await provarRevogacao<unknown>(
      async () =>
        expect(
          await codigo(
            pedir(a.sindico, 'post', `/sindico/gestao/funcionarios/${ids[0]}/desligamento`, {
              c: a.c,
              corpo: { desligado_em: hoje },
            }),
          ),
        ).toEqual(OK),
      {
        nome: 'GET /v1/eu/contextos',
        acessar: async () =>
          (await pedir(p, 'get', '/eu/contextos')).body.dados.map(
            (d: { condominio_id: string; papeis: { papel: string }[] }) => [
              d.condominio_id,
              d.papeis.map((x) => x.papel),
            ],
          ),
        permitido: ordenados,
        negado: [doB],
      },
      {
        nome: 'contexto do condomínio',
        acessar: async () =>
          (await contextos.resolver(p.id, a.c))?.papeis.map((x) => x.papel) ?? null,
        permitido: ['portaria'],
        negado: null,
      },
    );
  });
});

describe('vínculo perdido', () => {
  const sair = (s: { c: string; sindico: Pessoa }, u: string, vu: string) => async () =>
    expect(
      await codigo(
        pedir(s.sindico, 'post', `/sindico/gestao/unidades/${u}/mudancas-de-morador`, {
          c: s.c,
          corpo: { vinculo_unidade_id: vu, saida_em: new Date().toISOString() },
        }),
      ),
    ).toEqual(CRIADO);

  test.each([
    ['morador', 'residida_pelo_proprietario'],
    ['proprietario-nao-residente', 'alugada'],
  ])('com a unidade (%s): a outra unidade continua', async (perfil, situacao) => {
    const s = await cenario();
    const m = await morador(s.c, undefined, situacao);
    const outra = await unidade(s.c, situacao);
    await naUnidade(s.c, m.v, outra);
    const ler = (u: string) => codigo(pedir(m.p, 'get', `/${perfil}/unidade`, { c: s.c, u }));

    await provarRevogacao(sair(s, m.u, m.vu), {
      nome: `GET /${perfil}/unidade`,
      acessar: () => ler(m.u),
      permitido: OK,
      negado: VINCULO_INVALIDO,
    });
    expect(await ler(outra)).toEqual(OK);
  });

  test('com o condomínio inteiro: mesmo corpo de um inexistente; o outro continua', async () => {
    const [a, b] = [await cenario(), await cenario()];
    const m = await morador(a.c);
    await morador(b.c, m.p);
    const ler = (c: string) => pedir(m.p, 'get', '/morador/condominio', { c });

    await provarRevogacao(sair(a, m.u, m.vu), {
      nome: 'GET /morador/condominio',
      acessar: () => codigo(ler(a.c)),
      permitido: OK,
      negado: VINCULO_INVALIDO,
    });
    expect(semRequestId(await ler(a.c))).toEqual(semRequestId(await ler(randomUUID())));
    expect(await codigo(ler(b.c))).toEqual(OK);
    const lista = (await pedir(m.p, 'get', '/eu/contextos')).body.dados;
    expect(lista.map((d: { condominio_id: string }) => d.condominio_id)).toEqual([b.c]);
  });

  test('com o condomínio inteiro: o síndico perde leitura e escrita, mesmo com mandato', async () => {
    const s = await cenario();
    const [ler, escrever, cadastrar] = canaisDeGestao(s.sindico, s.c, s.u, VINCULO_INVALIDO);
    await provarRevogacao(
      () => fx`update condomifacil.vinculo_condominio set fim = now() - interval '1 minute'
        where id = ${s.vinculo}`,
      ler!,
      escrever!,
      { ...cadastrar!, estado: () => rastros(s.c) },
    );
  });
});

describe('sessão revogada', () => {
  test.each(['sair', 'encerrar pela outra sessão'])(
    '%s: 401 na leitura e na escrita',
    async (como) => {
      const s = await cenario();
      const outra: Pessoa = { ...s.sindico, token: await entrar(s.sindico, 'inst-teste-segunda') };
      s.sindico.token = await entrar(s.sindico);

      await provarRevogacao(
        async () => {
          if (como === 'sair') {
            const r = await pedir(s.sindico, 'post', '/acesso/sair', { corpo: {} });
            expect(r.status, JSON.stringify(r.body)).toBe(204);
          } else {
            const lista = (await pedir(s.sindico, 'get', '/eu/sessoes')).body.dados;
            const atual = (lista as { id: string; atual: boolean }[]).find((x) => x.atual)!;
            expect((await pedir(outra, 'delete', `/eu/sessoes/${atual.id}`)).status).toBe(204);
          }
        },
        ...canaisDeGestao(s.sindico, s.c, s.u, NAO_AUTENTICADO).map((canal) =>
          canal.nome === 'POST pré-cadastro' ? { ...canal, estado: () => rastros(s.c) } : canal,
        ),
      );
      expect(await codigo(pedir(outra, 'get', `/sindico/gestao/unidades/${s.u}`, s))).toEqual(OK);
    },
  );
});

describe('X-Condominio-Id forjado', () => {
  test('condomínio alheio ou inexistente: 403 de mesmo corpo, na leitura e na escrita (E8)', async () => {
    const [a, b] = [await cenario(), await cenario()];
    a.sindico.token = await entrar(a.sindico);
    const antes = await estado();
    for (const [metodo, corpo] of [
      ['get', undefined],
      ['put', { identificacao: 'Invasor' }],
    ] as const) {
      const rota = `/sindico/gestao/unidades/${b.u}`;
      const alheio = await pedir(a.sindico, metodo, rota, { c: b.c, corpo });
      const nenhum = await pedir(a.sindico, metodo, rota, { c: randomUUID(), corpo });
      expect([alheio.status, alheio.body.codigo], metodo).toEqual(VINCULO_INVALIDO);
      expect(semRequestId(alheio), metodo).toEqual(semRequestId(nenhum));
    }
    expect(await estado()).toEqual(antes);
  });
});
