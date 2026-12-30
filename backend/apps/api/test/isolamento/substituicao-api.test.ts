// RM-21, item 3, parte 3: obter, ativar e desativar a substituição do síndico.
// Banco próprio e descartável; o código sob teste conecta como app_user. Só dados fictícios.
import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { validarAdministradora } from '@condomifacil/shared-types/administradora';
import { validarSindico } from '@condomifacil/shared-types/sindico';
import argon2 from 'argon2';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { conectar, senha as senhaDoPapel } from '../../db/scripts/ambiente.js';
import { cnpjFicticio } from '../../db/seeds/fixtures.js';
import { ApiComBancoModule, configurarApp } from '../../src/api.module.js';
import { lerConfig } from '../../src/compartilhado/config/config.js';
import { LoggerJson } from '../../src/compartilhado/logger/index.js';
import type { OpcoesDoBanco, Transacao } from '../../src/compartilhado/tenant/index.js';
import { ContextoServico, FONTE_PAPEL_ADMINISTRADORA } from '../../src/modulos/acesso/index.js';
import { lerConfigAcesso } from '../../src/modulos/autenticacao/index.js';
import { amb, bancoMigrado } from './apoio.js';

const BANCO = 'condomifacil_teste_substituicao_api';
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
const daAdministradora = new Set<string>();
let app: INestApplication;
let hash: string;
let n = 0;
// Relógio controlado só quando o teste pede.
let instante: Date | null = null;
beforeEach(() => {
  instante = null;
});

beforeAll(async () => {
  await bancoMigrado(BANCO, { marcar: true });
  hash = await argon2.hash(SENHA);
  const logger = new LoggerJson(() => {});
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
    relogio: { agora: () => instante ?? new Date() },
    logger,
  });
  app = (
    await Test.createTestingModule({ imports: [modulo] })
      .overrideProvider(FONTE_PAPEL_ADMINISTRADORA)
      .useValue({
        // Como a fonte real, responde por condomínio: aqui, só onde a pessoa tem vínculo.
        ehDaAdministradora: async (tx: Transacao, usuarioId: string, condominioId: string) =>
          daAdministradora.has(usuarioId) &&
          (await tx
            .selectFrom('vinculo_condominio')
            .where('condominio_id', '=', condominioId)
            .where('usuario_id', '=', usuarioId)
            .select('id')
            .executeTakeFirst()) !== undefined,
      })
      .compile()
  ).createNestApplication();
  configurarApp(
    app,
    lerConfig({ APP_ENV: 'dev', PORT: '3000', CORS_ALLOWED_ORIGINS: 'http://web.exemplo.test' }),
    logger,
  );
  await app.init();
});
afterAll(async () => {
  await app.close();
  await fx.end();
  await su.end();
});

// ---- fixtures ----
interface Pessoa {
  id: string;
  email: string;
  vinculo: string;
  token?: string;
}
async function pessoa(c: string, nome = `Pessoa Ficticia ${n + 1}`): Promise<Pessoa> {
  const email = `substituicao${++n}@exemplo.test`;
  const [u] = await fx<{ id: string }[]>`
    insert into condomifacil.usuario (nome, email_normalizado, senha_hash, estado)
    values (${nome}, ${email}, ${hash}, 'ativo') returning id`;
  const vinculo = randomUUID();
  await fx`insert into condomifacil.vinculo_condominio (id, condominio_id, usuario_id, inicio)
    values (${vinculo}, ${c}, ${u!.id}, ${DESDE})`;
  return { id: u!.id, email, vinculo };
}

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

async function cenario(modalidade = 'com_administradora') {
  const c = randomUUID();
  await fx`insert into condomifacil.condominio (id, nome, documento_protegido, modalidade_gestao)
    values (${c}, ${`Condomínio Fictício ${++n}`}, ${cnpjFicticio(c)}, ${modalidade})`;
  const p = await pessoa(c, 'Gestao Ficticia');
  daAdministradora.add(p.id);
  return { c, p, ...cliente(c, p, 'administradora') };
}

/** Condomínio com síndico (Sandra) e subsíndico (Bruno). */
async function comMandatos(modalidade?: string, fim: { sindico?: string; sub?: string } = {}) {
  const g = await cenario(modalidade);
  const sindico = await morador(g.c, g.p.id, 'Sandra Ficticia');
  const sub = await morador(g.c, g.p.id, 'Bruno Ficticio');
  const ms = await registrar(g, sindico, 'sindico_morador', { fim: fim.sindico });
  const mb = await registrar(g, sub, 'subsindico', { fim: fim.sub });
  return { ...g, sindico, sub, ms, mb };
}

async function enviar(
  p: Pessoa,
  c: string,
  metodo: 'get' | 'post',
  rota: string,
  corpo?: object,
  chave?: string,
) {
  const t = await token(p);
  const r = request(app.getHttpServer())
    [metodo](rota)
    .set('Authorization', `Bearer ${t}`)
    .set('X-Condominio-Id', c);
  if (chave !== undefined) r.set('Idempotency-Key', chave);
  return corpo ? r.send(corpo) : r;
}

function cliente(c: string, p: Pessoa, perfil: 'administradora' | 'sindico') {
  const rota = `/v1/${perfil}/substituicao`;
  return {
    obter: () => enviar(p, c, 'get', rota),
    ativar: (corpo: object, chave: string = randomUUID()) =>
      enviar(p, c, 'post', `${rota}/ativacao`, corpo, chave),
    desativar: (chave: string = randomUUID()) =>
      enviar(p, c, 'post', `${rota}/desativacao`, {}, chave),
  };
}

const mandatos = (g: { c: string; p: Pessoa }, rota: string, corpo: object) =>
  enviar(g.p, g.c, 'post', `/v1/administradora/mandatos${rota}`, corpo, randomUUID());

async function registrar(
  g: { c: string; p: Pessoa },
  p: Morador,
  funcao: string,
  extra: { inicio?: string; fim?: string } = {},
) {
  const r = await mandatos(g, '', {
    vinculo_condominio_id: p.vinculo,
    funcao,
    unidade_referencia_id: p.u,
    inicio: DESDE,
    ...extra,
  });
  expect(r.status, JSON.stringify(r.body)).toBe(201);
  return r.body.id as string;
}
const encerrarMandato = (g: { c: string; p: Pessoa }, id: string, fim = emDias(-0.001)) =>
  mandatos(g, `/${id}/encerramento`, { fim, encerramento_motivo: 'renuncia' });

/** Pessoa com vínculo em aberto numa unidade própria. */
async function morador(c: string, gestor: string, nome?: string) {
  const p = await pessoa(c, nome);
  const u = randomUUID();
  const vu = randomUUID();
  await fx.begin(async (tx) => {
    await tx`insert into condomifacil.unidade
        (id, condominio_id, identificacao, situacao_ocupacao, regularizacao_pendente)
      values (${u}, ${c}, ${`U${++n}`}, 'residida_pelo_proprietario', false)`;
    await tx`insert into condomifacil.vinculo_unidade
        (id, condominio_id, vinculo_condominio_id, unidade_id, tipo, inicio)
      values (${vu}, ${c}, ${p.vinculo}, ${u}, 'proprietario_representante', ${DESDE})`;
    await tx`insert into condomifacil.habilitacao_unidade
        (condominio_id, unidade_id, vinculo_unidade_id, inicio, registrado_por_id)
      values (${c}, ${u}, ${vu}, ${DESDE}, ${gestor})`;
  });
  return { ...p, u };
}
type Morador = Awaited<ReturnType<typeof morador>>;

// ---- ajudas ----
const emDias = (dias: number) => new Date(Date.now() + dias * 86_400_000).toISOString();
const periodo = (de: number | null, ate: number) => ({
  ...(de === null ? {} : { inicio: emDias(de) }),
  fim_previsto: emDias(ate),
});

type Perfil = 'administradora' | 'sindico';
function conforme(perfil: Perfil, operacao: 'Obter' | 'Ativar' | 'Desativar', r: request.Response) {
  const status = operacao === 'Ativar' ? 201 : 200;
  expect(r.status, JSON.stringify(r.body)).toBe(status);
  const validar = perfil === 'sindico' ? validarSindico : validarAdministradora;
  const validacao = validar(`res_${perfil}${operacao}Substituicao_${status}` as never, r.body);
  expect(validacao, `${perfil} ${operacao}`).toEqual({ valido: true });
  return r.body as {
    ativa: boolean;
    subsindico_disponivel: boolean;
    substituicao: null | { id: string; estado: string; inicio: string; fim: string | null };
  };
}
const codigo = (r: request.Response) => [r.status, r.body.codigo];
const campos = (r: request.Response) =>
  (r.body.detalhes as { campo: string }[] | undefined)?.map((d) => d.campo);
/** undefined: sem o papel de subsíndico. */
const emSubstituicao = async (p: Pessoa, c: string) =>
  (await app.get(ContextoServico, { strict: false }).resolver(p.id, c))?.papeis.find(
    (x) => x.papel === 'subsindico',
  )?.em_substituicao;
const linhas = (c: string) =>
  su<
    { id: string; inicio: Date; fim: Date | null; fim_previsto: Date; desativado_por_id: string }[]
  >`
    select id, inicio, fim, fim_previsto, desativado_por_id from condomifacil.substituicao
    where condominio_id = ${c} order by inicio`;
const auditorias = (c: string) =>
  su<{ acao: string; motivo: string | null; depois: unknown }[]>`
    select acao, motivo, depois_sanitizado as depois from condomifacil.auditoria
    where condominio_id = ${c} and acao like 'substituicao.%' order by registrada_em`;
/** O relógio anda e os tokens antigos vencem com ele. */
function avancar(dias: number, ...pessoas: Pessoa[]) {
  instante = new Date(emDias(dias));
  for (const p of pessoas) p.token = undefined;
}

/**
 * Segura a auditoria: quem já escreveu fica sem commit. Cada pedido só sai quando o anterior está em
 * espera, e a trava é solta com todos parados.
 */
async function juntos(pedidos: (() => Promise<request.Response>)[]): Promise<request.Response[]> {
  const trava = conectar(amb, 'postgres', BANCO);
  const obs = conectar(amb, 'postgres', BANCO);
  const respostas: Promise<request.Response>[] = [];
  try {
    await trava.begin(async (tx) => {
      await tx`lock table condomifacil.auditoria in share mode`;
      for (const pedir of pedidos) {
        const resposta = pedir();
        void resposta.then(() => {});
        respostas.push(resposta);
        for (let i = 0; ; i++) {
          const [r] = await obs<[{ n: number }]>`select count(*)::int as n from pg_stat_activity
            where datname = ${BANCO} and wait_event_type = 'Lock'`;
          if (r.n >= respostas.length) break;
          if (i === 200) throw new Error('o pedido não ficou em espera');
          await new Promise((feito) => setTimeout(feito, 25));
        }
      }
    });
  } finally {
    await Promise.all([trava.end(), obs.end()]);
  }
  return Promise.all(respostas);
}

// ---- testes ----
describe('caminho feliz', () => {
  test.each([
    ['administradora', 'com_administradora'],
    ['administradora', 'autogestao_essencial'],
    ['sindico', 'com_administradora'],
    ['sindico', 'autogestao_essencial'],
  ] as const)('%s em %s: ativa sem início, consulta e desativa', async (perfil, modalidade) => {
    const s = await comMandatos(modalidade);
    const api = cliente(s.c, perfil === 'sindico' ? s.sindico : s.p, perfil);
    const vazia = { ativa: false, subsindico_disponivel: true, substituicao: null };
    expect(conforme(perfil, 'Obter', await api.obter())).toEqual(vazia);

    const antes = Date.now();
    const fim_previsto = emDias(5);
    const r = conforme(perfil, 'Ativar', await api.ativar({ fim_previsto, motivo: 'viagem' }));
    expect(r).toEqual({
      ativa: true,
      subsindico_disponivel: true,
      substituicao: {
        id: expect.any(String),
        estado: 'vigente',
        mandato_sindico_id: s.ms,
        mandato_subsindico_id: s.mb,
        beneficiario: { vinculo_condominio_id: s.sub.vinculo, nome: 'Bruno Ficticio' },
        inicio: expect.any(String),
        fim_previsto,
        fim: null,
        ativado_por: { nome: perfil === 'sindico' ? 'Sandra Ficticia' : 'Gestao Ficticia' },
        motivo: 'viagem',
      },
    });
    expect(Math.abs(Date.parse(r.substituicao!.inicio) - antes)).toBeLessThan(60_000);
    expect(conforme(perfil, 'Obter', await api.obter())).toEqual(r);
    expect(await emSubstituicao(s.sub, s.c)).toBe(true);

    expect(conforme(perfil, 'Desativar', await api.desativar())).toEqual(vazia);
    expect(await emSubstituicao(s.sub, s.c)).toBe(false);
    const [gravada] = await linhas(s.c);
    expect(gravada!.fim).not.toBeNull();

    const registros = await auditorias(s.c);
    expect(registros.map((a) => [a.acao, a.motivo])).toEqual([
      ['substituicao.ativar', 'viagem'],
      ['substituicao.desativar', null],
    ]);
    expect(JSON.stringify(registros)).not.toMatch(/Sandra|Bruno|Gestao/);
  });

  test('agendada vira vigente e o relógio a encerra', async () => {
    const s = await comMandatos();
    const corpo = periodo(1, 3);
    const chave = randomUUID();
    const r = conforme('administradora', 'Ativar', await s.ativar(corpo, chave));
    expect(r).toMatchObject({ ativa: false, substituicao: { estado: 'agendada' } });
    expect(await emSubstituicao(s.sub, s.c)).toBe(false);

    avancar(2, s.p);
    const vigente = conforme('administradora', 'Obter', await s.obter());
    expect(vigente).toMatchObject({ ativa: true, substituicao: { estado: 'vigente' } });
    expect(await emSubstituicao(s.sub, s.c)).toBe(true);

    avancar(4, s.p);
    expect(conforme('administradora', 'Obter', await s.obter())).toMatchObject({
      ativa: false,
      substituicao: null,
    });
    expect(await emSubstituicao(s.sub, s.c)).toBe(false);
    expect(codigo(await s.desativar())).toEqual([409, 'SUBSTITUICAO_ESTADO_INVALIDO']);
    // A repetição lê de novo o mesmo registro.
    const repetida = conforme('administradora', 'Ativar', await s.ativar(corpo, chave));
    expect(repetida.substituicao).toMatchObject({ id: r.substituicao!.id, estado: 'encerrada' });
  });
});

describe('ativação recusada', () => {
  test('400 e 422', async () => {
    const s = await comMandatos('com_administradora', { sindico: emDias(30), sub: emDias(20) });
    for (const [corpo, campo] of [
      [{}, 'fim_previsto'],
      [{ fim_previsto: 'amanhã' }, 'fim_previsto'],
      [{ fim_previsto: '0001-01-01T00:00:00Z' }, 'fim_previsto'],
      [{ ...periodo(null, 5), inicio: 'ontem' }, 'inicio'],
      [{ ...periodo(null, 5), motivo: 'porque sim' }, 'motivo'],
      // Depois do fim do mandato do sub; depois do fim dos dois.
      [periodo(null, 25), 'fim_previsto'],
      [periodo(null, 40), 'fim_previsto'],
    ] as const) {
      const r = await s.ativar(corpo);
      expect(r.status, JSON.stringify(corpo)).toBe(400);
      expect(campos(r)).toContain(campo);
    }
    for (const corpo of [periodo(5, 5), periodo(5, 2), periodo(null, -1)]) {
      expect(codigo(await s.ativar(corpo))).toEqual([422, 'SUBSTITUICAO_PERIODO_INVALIDO']);
    }
    expect(await linhas(s.c)).toEqual([]);
    expect(await auditorias(s.c)).toEqual([]);
  });

  test('fim do mandato do síndico também limita', async () => {
    const s = await comMandatos('com_administradora', { sindico: emDias(10) });
    expect(campos(await s.ativar(periodo(null, 11)))).toEqual(['fim_previsto']);
    expect((await s.ativar(periodo(null, 9))).status).toBe(201);
  });

  test('sem subsíndico e sem síndico: 422', async () => {
    const s = await cenario();
    const a = await morador(s.c, s.p.id);
    const semSub = await s.ativar(periodo(null, 5));
    expect(codigo(semSub)).toEqual([422, 'SUBSTITUICAO_SEM_SUBSINDICO']);
    expect(conforme('administradora', 'Obter', await s.obter()).subsindico_disponivel).toBe(false);
    await registrar(s, a, 'subsindico');
    const semSindico = await s.ativar(periodo(null, 5));
    expect(codigo(semSindico)).toEqual([422, 'SUBSTITUICAO_SEM_SINDICO']);
    expect(semSindico.body.mensagem).toBe('O condomínio não tem síndico com mandato vigente.');
  });

  test('sobreposição: 409; períodos separados convivem', async () => {
    const s = await comMandatos();
    expect((await s.ativar(periodo(5, 10))).status).toBe(201);
    for (const corpo of [periodo(null, 6), periodo(7, 8), periodo(9, 12)]) {
      const r = await s.ativar(corpo);
      expect(codigo(r)).toEqual([409, 'SUBSTITUICAO_ESTADO_INVALIDO']);
      expect(r.body.mensagem).toBe('Já existe uma substituição agendada ou vigente neste período.');
    }
    expect((await s.ativar(periodo(null, 2))).status).toBe(201);
    expect(await linhas(s.c)).toHaveLength(2);
  });

  test('duas ativações simultâneas: um 201 e um 409', async () => {
    const s = await comMandatos();
    const doSindico = cliente(s.c, s.sindico, 'sindico');
    await token(s.sindico);
    const rs = await juntos([
      () => s.ativar(periodo(null, 5)),
      () => doSindico.ativar(periodo(null, 6)),
    ]);
    expect(rs.map(codigo)).toEqual([
      [201, undefined],
      [409, 'SUBSTITUICAO_ESTADO_INVALIDO'],
    ]);
  });
});

describe('início só de hoje em diante (D33)', () => {
  // Relógio controlado em amanhã: longe da meia-noite real e com os mandatos já vigentes.
  const data = (dias: number) =>
    new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(
      Date.now() + dias * 86_400_000,
    );
  const hoje = (hora: string) => `${data(1)}T${hora}-03:00`;
  const ontem = (hora: string) => `${data(0)}T${hora}-03:00`;

  async function aoMeioDia() {
    const s = await comMandatos();
    instante = new Date(hoje('12:00:00'));
    s.p.token = undefined;
    return s;
  }

  test('dia anterior: 400 no início, antes das demais regras', async () => {
    const s = await aoMeioDia();
    for (const fim_previsto of [hoje('18:00:00'), ontem('10:00:00'), hoje('09:00:00')]) {
      const r = await s.ativar({ inicio: ontem('23:59:59'), fim_previsto });
      expect(r.status, fim_previsto).toBe(400);
      expect(campos(r)).toEqual(['inicio']);
    }
    expect(await linhas(s.c)).toEqual([]);
  });

  test('hoje mais cedo vale; fim previsto já passado no mesmo dia é 400', async () => {
    const s = await aoMeioDia();
    const passado = await s.ativar({ inicio: hoje('08:00:00'), fim_previsto: hoje('10:00:00') });
    expect(passado.status).toBe(400);
    expect(campos(passado)).toEqual(['fim_previsto']);
    const r = conforme(
      'administradora',
      'Ativar',
      await s.ativar({ inicio: hoje('00:00:00'), fim_previsto: hoje('18:00:00') }),
    );
    expect(r.substituicao).toMatchObject({ estado: 'vigente' });
  });

  test('"hoje" é o do fuso do condomínio', async () => {
    for (const [fuso, status] of [
      ['America/Sao_Paulo', 201],
      ['UTC', 400],
    ] as const) {
      const s = await comMandatos();
      await fx`update condomifacil.condominio set fuso_horario = ${fuso} where id = ${s.c}`;
      // Em São Paulo ainda é o dia anterior ao de UTC.
      instante = new Date(`${data(1)}T02:00:00Z`);
      s.p.token = undefined;
      const r = await s.ativar({
        inicio: `${data(0)}T12:00:00Z`,
        fim_previsto: `${data(2)}T12:00:00Z`,
      });
      expect(r.status, fuso).toBe(status);
      instante = null;
    }
  });
});

describe('desativação', () => {
  test('vigente, agendadas e nenhuma; a mesma chave não encerra a seguinte', async () => {
    const s = await comMandatos();
    const nenhuma = await s.desativar();
    expect(codigo(nenhuma)).toEqual([409, 'SUBSTITUICAO_ESTADO_INVALIDO']);
    expect(nenhuma.body.mensagem).toBe('Não há substituição ativa para desativar.');

    const ids: string[] = [];
    for (const corpo of [periodo(20, 25), periodo(null, 5), periodo(10, 15)]) {
      ids.push(conforme('administradora', 'Ativar', await s.ativar(corpo)).substituicao!.id);
    }
    const [terceira, vigente, segunda] = ids;
    expect(conforme('administradora', 'Obter', await s.obter()).substituicao!.id).toBe(vigente);

    const chave = randomUUID();
    const primeira = conforme('administradora', 'Desativar', await s.desativar(chave));
    expect(primeira).toMatchObject({
      ativa: false,
      substituicao: { id: segunda, estado: 'agendada' },
    });
    const repetida = conforme('administradora', 'Desativar', await s.desativar(chave));
    expect(repetida).toEqual(primeira);

    const depois = conforme('administradora', 'Desativar', await s.desativar());
    expect(depois.substituicao!.id).toBe(terceira);
    expect(conforme('administradora', 'Desativar', await s.desativar()).substituicao).toBeNull();
    expect((await s.desativar()).status).toBe(409);
    for (const l of await linhas(s.c)) {
      expect(l.fim).not.toBeNull();
      // Agendada cancelada: o retorno é anterior ao início.
      if (l.id !== vigente) expect(l.fim! < l.inicio).toBe(true);
    }
    expect(await auditorias(s.c)).toHaveLength(6);
  });
});

describe('permissão e isolamento', () => {
  const recusaEscrita = async (api: ReturnType<typeof cliente>) => {
    for (const r of [await api.ativar(periodo(null, 5)), await api.desativar()]) {
      expect(codigo(r)).toEqual([403, 'SEM_PERMISSAO']);
    }
  };

  test('subsíndico consulta, mas não aciona fora, durante nem na vacância', async () => {
    const s = await comMandatos();
    const sub = cliente(s.c, s.sub, 'sindico');
    conforme('sindico', 'Obter', await sub.obter());
    await recusaEscrita(sub);
    await recusaEscrita(cliente(s.c, s.sub, 'administradora'));

    expect((await s.ativar(periodo(null, 5))).status).toBe(201);
    expect(await emSubstituicao(s.sub, s.c)).toBe(true);
    await recusaEscrita(sub);

    expect((await encerrarMandato(s, s.ms)).status).toBe(200);
    expect(await emSubstituicao(s.sub, s.c)).toBe(true);
    await recusaEscrita(sub);
    conforme('sindico', 'Obter', await sub.obter());
  });

  test('morador não vê; síndico não usa a rota da administradora', async () => {
    const s = await comMandatos();
    const comum = await morador(s.c, s.p.id);
    const api = cliente(s.c, comum, 'sindico');
    expect(codigo(await api.obter())).toEqual([403, 'SEM_PERMISSAO']);
    await recusaEscrita(api);
    const adm = cliente(s.c, s.sindico, 'administradora');
    expect(codigo(await adm.obter())).toEqual([403, 'SEM_PERMISSAO']);
    await recusaEscrita(adm);
  });

  test('quem opera como administradora e é o beneficiário: 403, sem efeito', async () => {
    const s = await comMandatos();
    daAdministradora.add(s.sub.id);
    const beneficiario = cliente(s.c, s.sub, 'administradora');
    expect(codigo(await beneficiario.ativar(periodo(null, 5)))).toEqual([403, 'SEM_PERMISSAO']);
    expect((await s.ativar(periodo(null, 5))).status).toBe(201);
    expect(codigo(await beneficiario.desativar())).toEqual([403, 'SEM_PERMISSAO']);
    const comoSub = { c: s.c, p: s.sub };
    for (const id of [s.ms, s.mb]) {
      expect(codigo(await encerrarMandato(comoSub, id))).toEqual([403, 'SEM_PERMISSAO']);
    }
    expect((await linhas(s.c)).map((l) => l.fim)).toEqual([null]);
    expect(conforme('administradora', 'Obter', await s.obter()).ativa).toBe(true);
    const mandatosAbertos = await su`select id from condomifacil.mandato
      where condominio_id = ${s.c} and fim is null`;
    expect(mandatosAbertos).toHaveLength(2);
  });

  test('outro condomínio não vaza', async () => {
    const a = await comMandatos();
    const b = await comMandatos();
    expect((await b.ativar(periodo(null, 5))).status).toBe(201);
    expect(conforme('administradora', 'Obter', await a.obter()).substituicao).toBeNull();
    expect((await a.desativar()).status).toBe(409);
    expect((await linhas(b.c))[0]!.fim).toBeNull();
    const intruso = cliente(b.c, a.p, 'administradora');
    expect(codigo(await intruso.obter())).toEqual([403, 'VINCULO_INVALIDO']);
  });
});

describe('mandato encerrado', () => {
  test.each(['ms', 'mb'] as const)(
    'encerrar %s fecha a vigente e a agendada, na menor data',
    async (qual) => {
      const s = await comMandatos();
      // Começou há dias: a API só aceita de hoje em diante (D33), então entra por fixture.
      await fx`insert into condomifacil.substituicao
          (condominio_id, mandato_sindico_id, mandato_subsindico_id, inicio, fim_previsto,
           ativado_por_id)
        values (${s.c}, ${s.ms}, ${s.mb}, ${emDias(-3)}, ${emDias(5)}, ${s.p.id})`;
      expect((await s.ativar(periodo(10, 15))).status).toBe(201);
      const fim = emDias(-1);
      expect((await encerrarMandato(s, s[qual], fim)).status).toBe(200);
      const fechadas = await linhas(s.c);
      expect(fechadas.map((l) => [l.fim?.toISOString(), l.desativado_por_id])).toEqual([
        [fim, s.p.id],
        [fim, s.p.id],
      ]);
      expect(conforme('administradora', 'Obter', await s.obter()).substituicao).toBeNull();
      const [registro] = await su<{ depois: { substituicoes_encerradas: string[] } }[]>`
        select depois_sanitizado as depois from condomifacil.auditoria
        where condominio_id = ${s.c} and acao = 'mandato.encerrar'`;
      expect(JSON.stringify(registro!.depois)).toContain(fechadas[0]!.id);
      expect(JSON.stringify(registro!.depois)).toContain(fechadas[1]!.id);
    },
  );

  test.each([
    ['outra pessoa', false],
    ['o antigo subsíndico', true],
  ])('o período fica livre para o novo síndico (%s)', async (_nome, eraSub) => {
    const s = await comMandatos();
    expect((await s.ativar(periodo(null, 30))).status).toBe(201);
    expect((await encerrarMandato(s, s.ms)).status).toBe(200);
    let novo = await morador(s.c, s.p.id);
    let sub: Morador = s.sub;
    if (eraSub) {
      expect((await encerrarMandato(s, s.mb)).status).toBe(200);
      [novo, sub] = [s.sub, novo];
      await registrar(s, sub, 'subsindico', { inicio: emDias(-0.0005) });
    }
    await registrar(s, novo, 'sindico_morador', { inicio: emDias(-0.0005) });
    const r = conforme(
      'sindico',
      'Ativar',
      await cliente(s.c, novo, 'sindico').ativar(periodo(null, 10)),
    );
    expect(r.substituicao).toMatchObject({ estado: 'vigente' });
    expect(await emSubstituicao(sub, s.c)).toBe(true);
  });
});

describe('o mandato do síndico acaba entre o guard e o ato', () => {
  /** Os registros que uma ativação grava. */
  const gravados = async (c: string) => {
    const [r] = await su<[Record<string, number>]>`select
      (select count(*)::int from condomifacil.substituicao where condominio_id = ${c}) as substituicao,
      (select count(*)::int from condomifacil.auditoria
        where condominio_id = ${c} and acao like 'substituicao.%') as auditoria,
      (select count(*)::int from condomifacil.evento_saida where condominio_id = ${c}) as eventos,
      (select count(*)::int from condomifacil.requisicao_idempotente
        where condominio_id = ${c} and chave = ${CHAVE}) as chaves`;
    return r;
  };
  const CHAVE = '0b1c2d3e-0000-4000-8000-000000000001';

  /** A trava dos vínculos fica com outra conexão até o relógio passar do fim do mandato. */
  async function cruzando(c: string, pedir: () => Promise<request.Response>) {
    const trava = conectar(amb, 'postgres', BANCO);
    let resposta!: Promise<request.Response>;
    try {
      await trava.begin(async (tx) => {
        await tx`select pg_advisory_xact_lock(hashtextextended(${`vinculos:${c}`}, 0))`;
        resposta = pedir();
        void resposta.then(() => {});
        for (let i = 0; ; i++) {
          const [r] = await su<[{ n: number }]>`select count(*)::int as n from pg_stat_activity
            where datname = ${BANCO} and wait_event = 'advisory'`;
          if (r.n) break;
          if (i === 200) throw new Error('o pedido não ficou em espera');
          await new Promise((feito) => setTimeout(feito, 25));
        }
        instante = new Date(emDias(2));
      });
    } finally {
      await trava.end();
    }
    return resposta;
  }

  test.each([
    ['com sucessor', true],
    ['sem sucessor', false],
  ])('%s: 403 sem gravar nada', async (_nome, sucessor) => {
    const fim = emDias(1);
    const s = await comMandatos('com_administradora', { sindico: fim });
    if (sucessor) {
      const novo = await morador(s.c, s.p.id);
      await registrar(s, novo, 'sindico_morador', { inicio: fim });
    }
    await token(s.sindico);
    const antes = await gravados(s.c);
    const antigo = cliente(s.c, s.sindico, 'sindico');
    const r = await cruzando(s.c, () => antigo.ativar(periodo(null, 5), CHAVE));
    expect(codigo(r)).toEqual([403, 'SEM_PERMISSAO']);
    expect(await gravados(s.c)).toEqual(antes);
    expect(antes).toMatchObject({ substituicao: 0, auditoria: 0, chaves: 0 });

    // A administradora segue como antes.
    s.p.token = undefined;
    const daGestao = await s.ativar(periodo(null, 5));
    expect(codigo(daGestao)).toEqual(
      sucessor ? [201, undefined] : [422, 'SUBSTITUICAO_SEM_SINDICO'],
    );
  });

  /** A e o sucessor B (a partir de `fim`), com uma substituição aberta ligada a `mandato`. */
  async function comSucessor(mandato: 'anterior' | 'sucessor') {
    const fim = emDias(1);
    const s = await comMandatos('com_administradora', { sindico: fim });
    const novo = await morador(s.c, s.p.id);
    const msB = await registrar(s, novo, 'sindico_morador', { inicio: fim });
    await fx`insert into condomifacil.substituicao
        (condominio_id, mandato_sindico_id, mandato_subsindico_id, inicio, fim_previsto,
         ativado_por_id)
      values (${s.c}, ${mandato === 'anterior' ? s.ms : msB}, ${s.mb}, ${fim}, ${emDias(5)},
        ${s.p.id})`;
    return { ...s, novo, fim };
  }

  test('desativação do antigo: 403 e a substituição do sucessor fica', async () => {
    const s = await comSucessor('sucessor');
    await token(s.sindico);
    const antes = await gravados(s.c);
    const antigo = cliente(s.c, s.sindico, 'sindico');
    const r = await cruzando(s.c, () => antigo.desativar(CHAVE));
    expect(codigo(r)).toEqual([403, 'SEM_PERMISSAO']);
    expect(await gravados(s.c)).toEqual(antes);
    expect(antes).toMatchObject({ substituicao: 1, auditoria: 0, chaves: 0 });
    expect((await linhas(s.c))[0]).toMatchObject({ fim: null, desativado_por_id: null });

    s.p.token = undefined;
    expect((await s.desativar()).status).toBe(200);
  });

  test.each(['anterior', 'sucessor'] as const)(
    'o síndico vigente desativa a ligada ao mandato %s',
    async (mandato) => {
      const s = await comSucessor(mandato);
      avancar(2, s.novo);
      conforme('sindico', 'Desativar', await cliente(s.c, s.novo, 'sindico').desativar());
      expect((await linhas(s.c))[0]).toMatchObject({ desativado_por_id: s.novo.id });
    },
  );
});
