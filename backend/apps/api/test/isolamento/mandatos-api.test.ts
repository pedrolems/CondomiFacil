// RM-21, item 3, parte 3: listar, registrar e encerrar mandatos (só administradora).
// Banco próprio e descartável; o código sob teste conecta como app_user. Só dados fictícios.
import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { validarAdministradora } from '@condomifacil/shared-types/administradora';
import argon2 from 'argon2';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { conectar, senha as senhaDoPapel } from '../../db/scripts/ambiente.js';
import { cnpjFicticio } from '../../db/seeds/fixtures.js';
import { ApiComBancoModule, configurarApp } from '../../src/api.module.js';
import { lerConfig } from '../../src/compartilhado/config/config.js';
import { LoggerJson } from '../../src/compartilhado/logger/index.js';
import type { OpcoesDoBanco } from '../../src/compartilhado/tenant/index.js';
import { ContextoServico, FONTE_PAPEL_ADMINISTRADORA } from '../../src/modulos/acesso/index.js';
import { lerConfigAcesso } from '../../src/modulos/autenticacao/index.js';
import { amb, bancoMigrado } from './apoio.js';

const BANCO = 'condomifacil_teste_mandatos_api';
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
        ehDaAdministradora: (_tx: unknown, usuarioId: string) =>
          Promise.resolve(daAdministradora.has(usuarioId)),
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
  const email = `mandato${++n}@exemplo.test`;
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

async function cenario() {
  const c = randomUUID();
  await fx`insert into condomifacil.condominio (id, nome, documento_protegido, modalidade_gestao)
    values (${c}, ${`Condomínio Fictício ${++n}`}, ${cnpjFicticio(c)}, 'com_administradora')`;
  const p = await pessoa(c, 'Gestao Ficticia');
  daAdministradora.add(p.id);
  return { c, p, ...cliente(c, p) };
}
function cliente(c: string, p: Pessoa) {
  const enviar = async (metodo: 'get' | 'post', rota: string, corpo?: object, chave?: string) => {
    const t = await token(p);
    const r = request(app.getHttpServer())
      [metodo](`/v1/administradora/mandatos${rota}`)
      .set('Authorization', `Bearer ${t}`)
      .set('X-Condominio-Id', c);
    if (chave !== undefined) r.set('Idempotency-Key', chave);
    return corpo ? r.send(corpo) : r;
  };
  return {
    get: (q = '') => enviar('get', q),
    registrar: (corpo: object, chave: string = randomUUID()) => enviar('post', '', corpo, chave),
    encerrar: (id: string, corpo: object, chave: string = randomUUID()) =>
      enviar('post', `/${id}/encerramento`, corpo, chave),
  };
}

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
const entrada = (p: Pessoa, funcao: string, extra: object = {}) => ({
  vinculo_condominio_id: p.vinculo,
  funcao,
  inicio: DESDE,
  ...extra,
});
const sindicoMorador = (p: Morador, extra: object = {}) =>
  entrada(p, 'sindico_morador', { unidade_referencia_id: p.u, ...extra });
const subsindico = (p: Morador, extra: object = {}) =>
  entrada(p, 'subsindico', { unidade_referencia_id: p.u, ...extra });
const renuncia = (fim = emDias(-1)) => ({ fim, encerramento_motivo: 'renuncia' });

function conforme(operacao: string, status: 200 | 201, r: request.Response) {
  expect(r.status, JSON.stringify(r.body)).toBe(status);
  const validacao = validarAdministradora(
    `res_administradora${operacao}_${status}` as never,
    r.body,
  );
  expect(validacao, operacao).toEqual({ valido: true });
  return r.body;
}
async function criado(r: Promise<request.Response>) {
  return conforme('RegistrarMandato', 201, await r) as { id: string };
}
const codigo = (r: request.Response) => [r.status, r.body.codigo];
const campos = (r: request.Response) =>
  (r.body.detalhes as { campo: string }[] | undefined)?.map((d) => d.campo);
const ids = async (s: { get: (q?: string) => Promise<request.Response> }, q = '') => {
  const r = await s.get(`?limite=100${q}`);
  expect(r.status, JSON.stringify(r.body)).toBe(200);
  return (r.body.dados as { id: string }[]).map((i) => i.id);
};
const papeis = async (p: Pessoa, c: string) =>
  (await app.get(ContextoServico, { strict: false }).resolver(p.id, c))?.papeis.map(
    (x) => x.papel,
  ) ?? null;
const fimDoVinculo = async (vinculo: string) =>
  (
    await su<{ fim: Date | null }[]>`
      select fim from condomifacil.vinculo_condominio where id = ${vinculo}`
  )[0]!.fim;
const auditorias = (c: string) =>
  su<{ acao: string; motivo: string | null; depois: unknown }[]>`
    select acao, motivo, depois_sanitizado as depois from condomifacil.auditoria
    where condominio_id = ${c} order by registrada_em`;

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
  test('registra, lista e encerra conforme o contrato; auditoria sem nome', async () => {
    const s = await cenario();
    const marta = await morador(s.c, s.p.id, 'Marta Ficticia');
    const novo = await criado(s.registrar(sindicoMorador(marta)));
    const item = {
      id: novo.id,
      vinculo_condominio_id: marta.vinculo,
      nome: 'Marta Ficticia',
      funcao: 'sindico_morador',
      unidade_referencia_id: marta.u,
      inicio: new Date(DESDE).toISOString(),
      fim: null,
      encerramento_motivo: null,
    };
    expect(novo).toEqual(item);
    expect(conforme('ListarMandatos', 200, await s.get())).toEqual({
      dados: [item],
      paginacao: { proximo_cursor: null, tem_mais: false },
    });
    expect(await papeis(marta, s.c)).toEqual(['morador', 'sindico']);

    const fim = emDias(-1);
    const r = conforme('EncerrarMandato', 200, await s.encerrar(novo.id, renuncia(fim)));
    expect(r).toEqual({
      mandato: { ...item, fim, encerramento_motivo: 'renuncia' },
      subsindico_assume: false,
      alerta_sem_subsindico: true,
    });
    // Síndico morador continua morador.
    expect(await papeis(marta, s.c)).toEqual(['morador']);
    expect(await fimDoVinculo(marta.vinculo)).toBeNull();
    const registros = await auditorias(s.c);
    expect(registros.map((a) => [a.acao, a.motivo])).toEqual([
      ['mandato.registrar', null],
      ['mandato.encerrar', 'renuncia'],
    ]);
    expect(JSON.stringify(registros)).not.toContain('Marta');
  });

  test('subsíndico vigente assume; encerrar sub ou conselho não marca nada', async () => {
    const s = await cenario();
    const [a, b, cf] = [
      await morador(s.c, s.p.id),
      await morador(s.c, s.p.id),
      await morador(s.c, s.p.id),
    ];
    const ms = await criado(s.registrar(sindicoMorador(a)));
    const mb = await criado(s.registrar(subsindico(b)));
    const mc = await criado(s.registrar(entrada(cf, 'conselho_fiscal', { fim: emDias(30) })));
    const r = await s.encerrar(ms.id, renuncia());
    expect(r.body).toMatchObject({ subsindico_assume: true, alerta_sem_subsindico: false });
    expect((await s.get()).status).toBe(200);
    expect(await papeis(b, s.c)).toEqual(['morador', 'subsindico']);
    const contexto = await app.get(ContextoServico, { strict: false }).resolver(b.id, s.c);
    expect(contexto!.papeis.find((p) => p.papel === 'subsindico')!.em_substituicao).toBe(true);
    for (const id of [mb.id, mc.id]) {
      const x = await s.encerrar(id, renuncia());
      expect(x.body).toMatchObject({ subsindico_assume: false, alerta_sem_subsindico: false });
    }
  });
});

describe('lista', () => {
  test('filtros, ordem, cursor e parâmetros inválidos', async () => {
    const s = await cenario();
    const [a, b, cf] = [
      await morador(s.c, s.p.id),
      await morador(s.c, s.p.id),
      await morador(s.c, s.p.id),
    ];
    const passado = await criado(s.registrar(sindicoMorador(a, { fim: '2025-02-01T00:00:00Z' })));
    const vigente = await criado(
      s.registrar(sindicoMorador(a, { inicio: '2025-02-01T00:00:00Z', fim: emDias(30) })),
    );
    const futuro = await criado(s.registrar(sindicoMorador(a, { inicio: emDias(60) })));
    // Mesmo início: o desempate é o id.
    const sub = await criado(s.registrar(subsindico(b)));
    const conselho = await criado(s.registrar(entrada(cf, 'conselho_fiscal')));
    const empatados = [passado.id, sub.id, conselho.id].sort().reverse();
    const todos = [futuro.id, vigente.id, ...empatados];

    expect(await ids(s)).toEqual(todos);
    expect(await ids(s, '&vigentes=false')).toEqual(todos);
    expect(await ids(s, '&vigentes=true')).toEqual(
      todos.filter((i) => i !== futuro.id && i !== passado.id),
    );
    expect(await ids(s, '&funcao=subsindico')).toEqual([sub.id]);
    expect(await ids(s, '&funcao=sindico_morador&vigentes=true')).toEqual([vigente.id]);

    const paginados: string[] = [];
    let cursor = '';
    do {
      const r = await s.get(`?limite=1${cursor}`);
      paginados.push(...(r.body.dados as { id: string }[]).map((i) => i.id));
      const proximo = r.body.paginacao.proximo_cursor as string | null;
      cursor = proximo ? `&cursor=${proximo}` : '';
    } while (cursor);
    expect(paginados).toEqual(todos);

    const inexistente = Buffer.from(randomUUID()).toString('base64url');
    for (const [q, campo] of [
      ['funcao=sindico', 'funcao'],
      ['vigentes=sim', 'vigentes'],
      ['limite=0', 'limite'],
      [`cursor=${inexistente}`, 'cursor'],
    ] as const) {
      const r = await s.get(`?${q}`);
      expect(r.status, q).toBe(400);
      expect(campos(r)).toContain(campo);
    }
  });
});

describe('registro', () => {
  test('400 no campo: vínculo, unidade e datas; 422 profissional com unidade', async () => {
    const s = await cenario();
    const outro = await cenario();
    const a = await morador(s.c, s.p.id);
    const b = await morador(s.c, s.p.id);
    const deFora = await morador(outro.c, outro.p.id);
    const saiu = await pessoa(s.c);
    await fx`update condomifacil.vinculo_condominio set fim = now() where id = ${saiu.vinculo}`;

    for (const p of [{ ...a, vinculo: randomUUID() }, deFora, saiu]) {
      const r = await s.registrar(entrada(p, 'conselho_fiscal'));
      expect(r.status).toBe(400);
      expect(campos(r)).toEqual(['vinculo_condominio_id']);
    }
    const corpos = [];
    for (const funcao of ['sindico_morador', 'subsindico', 'conselho_fiscal']) {
      for (const u of [b.u, deFora.u, randomUUID()]) {
        const r = await s.registrar(entrada(a, funcao, { unidade_referencia_id: u }));
        expect(r.status, funcao).toBe(400);
        corpos.push({ ...r.body, request_id: undefined });
      }
    }
    for (const corpo of corpos) expect(corpo).toEqual(corpos[0]);
    expect(campos({ body: corpos[0] } as request.Response)).toEqual(['unidade_referencia_id']);
    for (const funcao of ['sindico_morador', 'subsindico']) {
      const r = await s.registrar(entrada(a, funcao));
      expect(campos(r)).toEqual(['unidade_referencia_id']);
    }
    for (const [extra, campo] of [
      [{ fim: DESDE }, 'fim'],
      [{ fim: '2024-01-01T00:00:00Z' }, 'fim'],
      [{ fim: '0001-01-01T00:00:00Z' }, 'fim'],
      [{ inicio: 'ontem' }, 'inicio'],
      [{ funcao: 'zelador' }, 'funcao'],
    ] as const) {
      const r = await s.registrar(entrada(a, 'conselho_fiscal', extra));
      expect(r.status, JSON.stringify(extra)).toBe(400);
      expect(campos(r)).toContain(campo);
    }
    const prof = await s.registrar(
      entrada(a, 'sindico_profissional', { unidade_referencia_id: a.u }),
    );
    expect(codigo(prof)).toEqual([422, 'MANDATO_PROFISSIONAL_SEM_UNIDADE']);
    expect(await ids(s)).toEqual([]);
    expect(await auditorias(s.c)).toEqual([]);
  });

  test('sobreposição: 409; mesma unidade nos dois cargos: 422', async () => {
    const s = await cenario();
    const [a, b, d] = [
      await morador(s.c, s.p.id),
      await morador(s.c, s.p.id),
      await morador(s.c, s.p.id),
    ];
    await criado(s.registrar(sindicoMorador(a)));
    expect(codigo(await s.registrar(subsindico(a)))).toEqual([
      422,
      'MANDATO_SINDICO_SUBSINDICO_MESMA_UNIDADE',
    ]);
    await criado(s.registrar(subsindico(b)));
    await criado(s.registrar(entrada(a, 'conselho_fiscal')));
    await criado(s.registrar(entrada(b, 'conselho_fiscal')));
    for (const corpo of [
      sindicoMorador(d),
      entrada(d, 'sindico_profissional', { inicio: emDias(10) }),
      subsindico(d),
      entrada(a, 'conselho_fiscal'),
    ]) {
      expect(codigo(await s.registrar(corpo))).toEqual([409, 'MANDATO_VIGENTE_JA_EXISTE']);
    }
    expect(await ids(s)).toHaveLength(4);
  });

  test('início futuro só dá papel quando chega', async () => {
    const s = await cenario();
    const a = await morador(s.c, s.p.id);
    await criado(s.registrar(sindicoMorador(a, { inicio: emDias(10) })));
    expect(await papeis(a, s.c)).toEqual(['morador']);
    instante = new Date(emDias(11));
    expect(await papeis(a, s.c)).toEqual(['morador', 'sindico']);
  });

  test('dois registros simultâneos do mesmo cargo: um 201 e um 409', async () => {
    const s = await cenario();
    const [a, b] = [await morador(s.c, s.p.id), await morador(s.c, s.p.id)];
    await token(s.p);
    const rs = await juntos([
      () => s.registrar(sindicoMorador(a)),
      () => s.registrar(sindicoMorador(b)),
    ]);
    expect(rs.map(codigo)).toEqual([
      [201, undefined],
      [409, 'MANDATO_VIGENTE_JA_EXISTE'],
    ]);
  });

  test('a mesma chave repete registro e encerramento sem novo efeito', async () => {
    const s = await cenario();
    const a = await morador(s.c, s.p.id);
    const [c1, c2] = [randomUUID(), randomUUID()];
    const primeiro = await s.registrar(sindicoMorador(a), c1);
    const repetido = await s.registrar(sindicoMorador(a), c1);
    expect(repetido.status).toBe(201);
    expect(repetido.body).toEqual(primeiro.body);
    expect(codigo(await s.registrar(subsindico(a), c1))).toEqual([
      422,
      'CHAVE_DE_IDEMPOTENCIA_REUTILIZADA',
    ]);
    const corpo = renuncia();
    const fim = await s.encerrar(primeiro.body.id as string, corpo, c2);
    const outraVez = await s.encerrar(primeiro.body.id as string, corpo, c2);
    expect(outraVez.status).toBe(200);
    expect(outraVez.body).toEqual(fim.body);
    expect(await auditorias(s.c)).toHaveLength(2);
    const guardas = await su`select resposta from condomifacil.requisicao_idempotente
      where chave in (${c1}, ${c2})`;
    expect(guardas.map((g) => g.resposta)).toEqual([
      { id: primeiro.body.id },
      { id: primeiro.body.id },
    ]);
  });
});

describe('encerramento', () => {
  test('400, 422 e 409', async () => {
    const s = await cenario();
    const a = await morador(s.c, s.p.id);
    const m = await criado(s.registrar(sindicoMorador(a, { fim: emDias(30) })));
    const futura = await s.encerrar(m.id, renuncia(emDias(1)));
    expect(codigo(futura)).toEqual([422, 'DATA_FUTURA_NAO_PERMITIDA']);
    for (const [corpo, campo] of [
      [renuncia('2024-12-31T00:00:00Z'), 'fim'],
      [renuncia('ontem'), 'fim'],
      [{ fim: emDias(-1), encerramento_motivo: 'porque sim' }, 'encerramento_motivo'],
      [{ fim: emDias(-1) }, 'encerramento_motivo'],
    ] as const) {
      const r = await s.encerrar(m.id, corpo);
      expect(r.status, JSON.stringify(corpo)).toBe(400);
      expect(campos(r)).toContain(campo);
    }
    expect((await s.encerrar(m.id, renuncia())).status).toBe(200);
    const vencido = await criado(
      s.registrar(entrada(a, 'conselho_fiscal', { fim: '2025-02-01T00:00:00Z' })),
    );
    for (const id of [m.id, vencido.id]) {
      const r = await s.encerrar(id, renuncia());
      expect(codigo(r)).toEqual([409, 'MANDATO_ESTADO_INVALIDO']);
      expect(r.body.mensagem).toBe('Este mandato já foi encerrado.');
    }
  });

  test('o que não começou é cancelado: fim = início, sem função e com o período livre', async () => {
    const s = await cenario();
    const profissional = await pessoa(s.c);
    const b = await morador(s.c, s.p.id);
    await criado(s.registrar(subsindico(b)));
    const inicio = emDias(10);
    const m = await criado(
      s.registrar(entrada(profissional, 'sindico_profissional', { inicio, fim: emDias(90) })),
    );
    expect(codigo(await s.encerrar(m.id, renuncia(emDias(1))))).toEqual([
      422,
      'DATA_FUTURA_NAO_PERMITIDA',
    ]);
    const r = conforme('EncerrarMandato', 200, await s.encerrar(m.id, renuncia()));
    expect(r).toMatchObject({
      mandato: { inicio, fim: inicio, encerramento_motivo: 'renuncia' },
      subsindico_assume: false,
      alerta_sem_subsindico: false,
    });
    expect(
      Math.abs(Date.now() - (await fimDoVinculo(profissional.vinculo))!.getTime()),
    ).toBeLessThan(60_000);
    expect(codigo(await s.encerrar(m.id, renuncia()))).toEqual([409, 'MANDATO_ESTADO_INVALIDO']);
    instante = new Date(emDias(11));
    expect(await papeis(profissional, s.c)).toBeNull();
    instante = null;
    const novo = await pessoa(s.c);
    await criado(s.registrar(entrada(novo, 'sindico_profissional', { inicio, fim: emDias(90) })));
    expect(await ids(s)).toContain(m.id);
  });

  test('profissional encerrado perde o acesso', async () => {
    const s = await cenario();
    const profissional = await pessoa(s.c);
    const m = await criado(s.registrar(entrada(profissional, 'sindico_profissional')));
    expect(await papeis(profissional, s.c)).toEqual(['sindico']);
    const r = await s.encerrar(m.id, {
      fim: emDias(-1),
      encerramento_motivo: 'desligamento_profissional',
    });
    expect(r.status).toBe(200);
    expect(await papeis(profissional, s.c)).toBeNull();
    expect(await fimDoVinculo(profissional.vinculo)).not.toBeNull();
  });
});

describe('isolamento e permissão', () => {
  test('outro condomínio: 404 e a lista não vaza', async () => {
    const a = await cenario();
    const b = await cenario();
    const deB = await criado(b.registrar(entrada(await pessoa(b.c), 'sindico_profissional')));
    expect(await ids(a)).toEqual([]);
    for (const id of [deB.id, randomUUID(), 'x']) {
      expect((await a.encerrar(id, renuncia())).status).toBe(404);
    }
    const cursor = Buffer.from(deB.id).toString('base64url');
    expect((await a.get(`?cursor=${cursor}`)).status).toBe(400);
  });

  test('morador e síndico: 403 nas três operações', async () => {
    const s = await cenario();
    const a = await morador(s.c, s.p.id);
    const recusado = async () => {
      const comum = cliente(s.c, a);
      for (const r of [
        await comum.get(),
        await comum.registrar(entrada(a, 'conselho_fiscal')),
        await comum.encerrar(randomUUID(), renuncia()),
      ]) {
        expect(codigo(r)).toEqual([403, 'SEM_PERMISSAO']);
      }
    };
    await recusado();
    await criado(s.registrar(sindicoMorador(a)));
    await recusado();
  });
});
