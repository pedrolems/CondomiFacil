// RM-21, item 3, parte 3: listar e desligar funcionários na administradora e na autogestão.
// Banco próprio e descartável; o código sob teste conecta como app_user. Só dados fictícios.
import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { validarAdministradora } from '@condomifacil/shared-types/administradora';
import { validarSindico } from '@condomifacil/shared-types/sindico';
import argon2 from 'argon2';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { conectar, senha as senhaDoPapel } from '../../db/scripts/ambiente.js';
import { cnpjFicticio } from '../../db/seeds/fixtures.js';
import { ApiComBancoModule, configurarApp } from '../../src/api.module.js';
import { lerConfig } from '../../src/compartilhado/config/config.js';
import { LoggerJson } from '../../src/compartilhado/logger/index.js';
import type { OpcoesDoBanco } from '../../src/compartilhado/tenant/index.js';
import { FONTE_PAPEL_ADMINISTRADORA } from '../../src/modulos/acesso/index.js';
import { lerConfigAcesso } from '../../src/modulos/autenticacao/index.js';
import { amb, bancoMigrado } from './apoio.js';

const BANCO = 'condomifacil_teste_funcionarios_api';
const SENHA = 'senha-correta-123';
const DESDE = '2025-01-01T00:00:00Z';
const FUSO = 'America/Sao_Paulo';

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
  const email = `func${++n}@exemplo.test`;
  const [u] = await fx<{ id: string }[]>`
    insert into condomifacil.usuario (nome, email_normalizado, senha_hash, estado)
    values (${nome}, ${email}, ${hash}, 'ativo') returning id`;
  const vinculo = randomUUID();
  await fx`insert into condomifacil.vinculo_condominio (id, condominio_id, usuario_id, inicio)
    values (${vinculo}, ${c}, ${u!.id}, ${DESDE})`;
  return { id: u!.id, email, vinculo };
}

type Perfil = 'administradora' | 'autogestao';
const PREFIXO = { administradora: '/v1/administradora', autogestao: '/v1/sindico/gestao' };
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
function cliente(perfil: Perfil, c: string, p: Pessoa) {
  const enviar = async (metodo: 'get' | 'post', rota: string, corpo?: object, chave?: string) => {
    const t = await token(p);
    const r = request(app.getHttpServer())
      [metodo](`${PREFIXO[perfil]}${rota}`)
      .set('Authorization', `Bearer ${t}`)
      .set('X-Condominio-Id', c);
    if (chave !== undefined) r.set('Idempotency-Key', chave);
    return corpo ? r.send(corpo) : r;
  };
  return {
    get: (rota: string) => enviar('get', rota),
    desligar: (id: string, corpo: object, chave?: string) =>
      enviar('post', `/funcionarios/${id}/desligamento`, corpo, chave),
    cadastrar: (email: string, setor: string) =>
      enviar(
        'post',
        '/pre-cadastros',
        { nome: 'Pessoa Ficticia', email, tipo: 'funcionario', setor },
        randomUUID(),
      ),
  };
}

async function cenario(perfil: Perfil = 'administradora') {
  const c = randomUUID();
  const modalidade = perfil === 'administradora' ? 'com_administradora' : 'autogestao_essencial';
  await fx`insert into condomifacil.condominio (id, nome, documento_protegido, modalidade_gestao)
    values (${c}, ${`Condomínio Fictício ${++n}`}, ${cnpjFicticio(c)}, ${modalidade})`;
  const p = await pessoa(c, 'Gestao Ficticia');
  if (perfil === 'administradora') daAdministradora.add(p.id);
  else {
    await fx`insert into condomifacil.mandato
        (condominio_id, vinculo_condominio_id, funcao, inicio, registrado_por_id)
      values (${c}, ${p.vinculo}, 'sindico_profissional', ${DESDE}, ${p.id})`;
  }
  return { c, p, ...cliente(perfil, c, p) };
}

async function funcionario(
  c: string,
  dados: { nome?: string; setor?: string; empresa?: string; admitido?: string } = {},
) {
  const p = await pessoa(c, dados.nome);
  const id = randomUUID();
  await fx`insert into condomifacil.funcionario
      (id, condominio_id, vinculo_condominio_id, setor, empresa_nome, admitido_em)
    values (${id}, ${c}, ${p.vinculo}, ${dados.setor ?? 'portaria'}, ${dados.empresa ?? null},
      ${dados.admitido ?? '2025-01-02'})`;
  return { ...p, f: id };
}

async function moradorDe(c: string, gestor: string, vinculo: string) {
  const u = randomUUID();
  const vu = randomUUID();
  await fx.begin(async (tx) => {
    await tx`insert into condomifacil.unidade
        (id, condominio_id, identificacao, situacao_ocupacao, regularizacao_pendente)
      values (${u}, ${c}, ${`U${++n}`}, 'residida_pelo_proprietario', false)`;
    await tx`insert into condomifacil.vinculo_unidade
        (id, condominio_id, vinculo_condominio_id, unidade_id, tipo, inicio)
      values (${vu}, ${c}, ${vinculo}, ${u}, 'proprietario_representante', ${DESDE})`;
    await tx`insert into condomifacil.habilitacao_unidade
        (condominio_id, unidade_id, vinculo_unidade_id, inicio, registrado_por_id)
      values (${c}, ${u}, ${vu}, ${DESDE}, ${gestor})`;
  });
}

// ---- ajudas ----
/** Data civil de hoje + dias, no fuso dado. */
const dia = (dias: number, fuso = FUSO) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: fuso }).format(Date.now() + dias * 86_400_000);
const hoje = () => ({ desligado_em: dia(0) });

function conforme(perfil: Perfil, operacao: string, r: request.Response) {
  expect(r.status, JSON.stringify(r.body)).toBe(200);
  const validacao =
    perfil === 'administradora'
      ? validarAdministradora(`res_administradora${operacao}_200` as never, r.body)
      : validarSindico(`res_sindicoAutogestao${operacao}_200` as never, r.body);
  expect(validacao, operacao).toEqual({ valido: true });
  return r.body;
}
const codigo = (r: request.Response) => [r.status, r.body.codigo];
const campos = (r: request.Response) =>
  (r.body.detalhes as { campo: string }[] | undefined)?.map((d) => d.campo);

interface Item {
  id: string;
  nome: string;
}
const nomes = async (s: { get: (r: string) => Promise<request.Response> }, q = '') => {
  const r = await s.get(`/funcionarios?limite=100${q}`);
  expect(r.status, JSON.stringify(r.body)).toBe(200);
  return (r.body.dados as Item[]).map((i) => i.nome);
};

async function contextos(p: Pessoa) {
  const r = await request(app.getHttpServer())
    .get('/v1/eu/contextos')
    .set('Authorization', `Bearer ${await token(p)}`);
  expect(r.status).toBe(200);
  return (r.body.dados as { papeis: { papel: string }[] }[]).map((c) =>
    c.papeis.map((x) => x.papel),
  );
}

const fimDoVinculo = async (vinculo: string) =>
  (
    await su<{ fim: Date | null }[]>`
      select fim from condomifacil.vinculo_condominio where id = ${vinculo}`
  )[0]!.fim;
const desligadoEm = async (id: string) =>
  (
    await su<{ d: string | null }[]>`
      select desligado_em::text as d from condomifacil.funcionario where id = ${id}`
  )[0]!.d;
const registros = (vinculo: string) =>
  su<{ id: string; setor: string; ativo: boolean }[]>`
    select id, setor, desligado_em is null as ativo from condomifacil.funcionario
    where vinculo_condominio_id = ${vinculo} order by desligado_em is null`;
const auditorias = (c: string) =>
  su<{ acao: string; motivo: string | null; depois: unknown }[]>`
    select acao, motivo, depois_sanitizado as depois from condomifacil.auditoria where condominio_id = ${c}`;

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
describe.each(['administradora', 'autogestao'] as const)('caminho feliz: %s', (perfil) => {
  test('lista e desliga, conforme o contrato; o desligado some e perde o acesso', async () => {
    const s = await cenario(perfil);
    const porteiro = await funcionario(s.c, { nome: 'Carlos Ficticio', empresa: 'Terc Ficticia' });
    const lista = conforme(perfil, 'ListarFuncionarios', await s.get('/funcionarios'));
    const item = {
      id: porteiro.f,
      vinculo_condominio_id: porteiro.vinculo,
      nome: 'Carlos Ficticio',
      setor: 'portaria',
      empresa_nome: 'Terc Ficticia',
      admitido_em: '2025-01-02',
      desligado_em: null,
    };
    expect(lista).toEqual({
      dados: [item],
      paginacao: { proximo_cursor: null, tem_mais: false },
    });
    expect(await contextos(porteiro)).toEqual([['portaria']]);

    const r = conforme(perfil, 'DesligarFuncionario', await s.desligar(porteiro.f, hoje()));
    expect(r).toEqual({
      funcionario: { ...item, desligado_em: dia(0) },
      chamados_devolvidos_a_fila: 0,
    });
    expect(await nomes(s)).toEqual([]);
    expect(await contextos(porteiro)).toEqual([]);
    expect(Math.abs(Date.now() - (await fimDoVinculo(porteiro.vinculo))!.getTime())).toBeLessThan(
      60_000,
    );
    expect(await auditorias(s.c)).toEqual([
      {
        acao: 'funcionario.desligar',
        motivo: null,
        depois: { vinculo_condominio_id: porteiro.vinculo, desligado_em: dia(0) },
      },
    ]);
  });
});

describe('lista', () => {
  test('filtros, ordenação, cursor e parâmetros inválidos', async () => {
    const s = await cenario();
    await funcionario(s.c, { nome: 'Ana', admitido: '2025-03-01', empresa: 'Zelo 100%' });
    await funcionario(s.c, { nome: 'Bia', admitido: '2025-02-01', setor: 'limpeza' });
    await funcionario(s.c, { nome: 'Caio', admitido: '2025-02-01' });
    const anonima = await funcionario(s.c, { nome: 'Duda' });
    await fx`update condomifacil.usuario set anonimizado_em = now(),
      email_normalizado = null, senha_hash = null, estado = 'desativado' where id = ${anonima.id}`;

    expect(await nomes(s)).toEqual(['Ana', 'Bia', 'Caio']);
    expect(await nomes(s, '&ordenar=-nome')).toEqual(['Caio', 'Bia', 'Ana']);
    expect(await nomes(s, '&setor=Limpeza')).toEqual(['Bia']);
    expect(await nomes(s, '&busca=ai')).toEqual(['Caio']);
    expect(await nomes(s, '&busca=zelo')).toEqual(['Ana']);
    expect(await nomes(s, '&busca=%25')).toEqual(['Ana']);
    expect(await nomes(s, '&busca=_')).toEqual([]);

    for (const ordenar of ['nome', '-nome', 'admitido_em', '-admitido_em']) {
      const inteira = await nomes(s, `&ordenar=${ordenar}`);
      const paginada: string[] = [];
      let cursor = '';
      do {
        const r = await s.get(`/funcionarios?limite=1&ordenar=${ordenar}${cursor}`);
        paginada.push(...(r.body.dados as Item[]).map((i) => i.nome));
        const proximo = r.body.paginacao.proximo_cursor as string | null;
        cursor = proximo ? `&cursor=${proximo}` : '';
      } while (cursor);
      expect(paginada, ordenar).toEqual(inteira);
      if (ordenar === 'admitido_em') expect(inteira.at(-1)).toBe('Ana');
      if (ordenar === '-admitido_em') expect(inteira[0]).toBe('Ana');
    }

    const inexistente = Buffer.from(randomUUID()).toString('base64url');
    for (const [q, campo] of [
      ['ordenar=setor', 'ordenar'],
      ['busca=%00', 'busca'],
      ['setor=a&setor=b', 'setor'],
      ['limite=0', 'limite'],
      [`cursor=${inexistente}`, 'cursor'],
    ] as const) {
      const r = await s.get(`/funcionarios?${q}`);
      expect(r.status, q).toBe(400);
      expect(campos(r)).toContain(campo);
    }
  });
});

describe('desligamento', () => {
  test('quem também é morador ou tem mandato continua entrando, sem a portaria', async () => {
    const s = await cenario();
    const morador = await funcionario(s.c);
    await moradorDe(s.c, s.p.id, morador.vinculo);
    const conselheiro = await funcionario(s.c);
    await fx`insert into condomifacil.mandato
        (condominio_id, vinculo_condominio_id, funcao, inicio, registrado_por_id)
      values (${s.c}, ${conselheiro.vinculo}, 'conselho_fiscal', ${DESDE}, ${s.p.id})`;
    for (const [p, papel] of [
      [morador, 'morador'],
      [conselheiro, 'conselho_fiscal'],
    ] as const) {
      expect((await contextos(p))[0]).toContain('portaria');
      expect((await s.desligar(p.f, hoje())).status).toBe(200);
      expect(await contextos(p)).toEqual([[papel]]);
      expect(await fimDoVinculo(p.vinculo)).toBeNull();
    }
  });

  test('datas: futura, anterior à admissão, dia passado e inválida', async () => {
    const s = await cenario();
    const f = await funcionario(s.c, { admitido: dia(-10) });
    const futura = await s.desligar(f.f, { desligado_em: dia(1) });
    expect(codigo(futura)).toEqual([422, 'DATA_FUTURA_NAO_PERMITIDA']);
    expect(futura.body.mensagem).toBe('A data não pode ser futura.');
    for (const desligado_em of [dia(-11), '0001-01-01', '2025-02-30', 'ontem']) {
      const r = await s.desligar(f.f, { desligado_em });
      expect(r.status, desligado_em).toBe(400);
      expect(campos(r)).toContain('desligado_em');
    }
    expect(await desligadoEm(f.f)).toBeNull();
    expect(await auditorias(s.c)).toEqual([]);

    expect((await s.desligar(f.f, { desligado_em: dia(-3) })).status).toBe(200);
    const [r] = await su<{ certo: boolean }[]>`
      select fim = (${dia(-2)}::date)::timestamp at time zone ${FUSO} as certo
      from condomifacil.vinculo_condominio where id = ${f.vinculo}`;
    expect(r!.certo).toBe(true);
  });

  test('"hoje" é o do fuso do condomínio', async () => {
    // Kiritimati (+14) está sempre um dia ou dois à frente de Pago Pago (-11).
    const adiante = dia(0, 'Pacific/Kiritimati');
    for (const [fuso, status] of [
      ['Pacific/Pago_Pago', 422],
      ['Pacific/Kiritimati', 200],
    ] as const) {
      const s = await cenario();
      await fx`update condomifacil.condominio set fuso_horario = ${fuso} where id = ${s.c}`;
      const f = await funcionario(s.c);
      expect((await s.desligar(f.f, { desligado_em: adiante })).status, fuso).toBe(status);
    }
  });

  test('já desligado: 409; a mesma chave repete sem novo efeito', async () => {
    const s = await cenario();
    const f = await funcionario(s.c);
    const chave = randomUUID();
    const primeira = await s.desligar(f.f, hoje(), chave);
    const repetida = await s.desligar(f.f, hoje(), chave);
    expect(repetida.status).toBe(200);
    expect(repetida.body).toEqual(primeira.body);
    expect(codigo(await s.desligar(f.f, { desligado_em: dia(-1) }, chave))).toEqual([
      422,
      'CHAVE_DE_IDEMPOTENCIA_REUTILIZADA',
    ]);
    expect(codigo(await s.desligar(f.f, hoje()))).toEqual([409, 'CONFLITO_DADO_ALTERADO']);
    expect(await auditorias(s.c)).toHaveLength(1);
    const [g] = await su`select resposta from condomifacil.requisicao_idempotente
      where chave = ${chave}`;
    expect(g!.resposta).toEqual({ id: f.f });
  });

  test('dois desligamentos simultâneos: um 200 e um 409', async () => {
    const s = await cenario();
    const f = await funcionario(s.c);
    const rs = await juntos([
      () => s.desligar(f.f, hoje(), randomUUID()),
      () => s.desligar(f.f, hoje(), randomUUID()),
    ]);
    expect(rs.map((r) => r.status)).toEqual([200, 409]);
    expect(await auditorias(s.c)).toHaveLength(1);
  });

  test('motivo: código da lista vai para a auditoria; texto livre é recusado', async () => {
    const s = await cenario();
    const f = await funcionario(s.c);
    const livre = await s.desligar(f.f, { ...hoje(), motivo: 'Saiu porque sim' });
    expect(livre.status).toBe(400);
    expect(campos(livre)).toContain('motivo');
    expect((await s.desligar(f.f, { ...hoje(), motivo: 'dispensa' })).status).toBe(200);
    expect((await auditorias(s.c)).map((a) => a.motivo)).toEqual(['dispensa']);
  });
});

describe('novo cadastro depois do desligamento', () => {
  async function desligadoQueMora() {
    const s = await cenario();
    const p = await funcionario(s.c);
    await moradorDe(s.c, s.p.id, p.vinculo);
    expect((await s.desligar(p.f, hoje())).status).toBe(200);
    expect(await contextos(p)).toEqual([['morador']]);
    return { s, p };
  }

  test('volta em outro setor com registro novo, que pode ser desligado; ativo repetido: 409', async () => {
    const { s, p } = await desligadoQueMora();
    const r = await s.cadastrar(p.email, 'limpeza');
    expect(r.status, JSON.stringify(r.body)).toBe(201);
    expect(r.body.id).toBe(p.vinculo);
    expect(await contextos(p)).toEqual([['morador', 'limpeza']]);
    const linhas = await registros(p.vinculo);
    expect(linhas).toEqual([
      { id: p.f, setor: 'portaria', ativo: false },
      { id: expect.any(String), setor: 'limpeza', ativo: true },
    ]);

    expect(codigo(await s.cadastrar(p.email, 'portaria'))).toEqual([409, 'CONFLITO_DADO_ALTERADO']);
    expect(await registros(p.vinculo)).toEqual(linhas);

    expect((await s.desligar(linhas[1]!.id, hoje())).status).toBe(200);
    expect(await contextos(p)).toEqual([['morador']]);
    expect((await registros(p.vinculo)).map((l) => l.ativo)).toEqual([false, false]);
  });

  test('dois cadastros simultâneos: um 201 e um 409, com um só ativo', async () => {
    const { s, p } = await desligadoQueMora();
    const rs = await juntos([
      () => s.cadastrar(p.email, 'limpeza'),
      () => s.cadastrar(p.email, 'portaria'),
    ]);
    expect(rs.map((r) => r.status)).toEqual([201, 409]);
    expect((await registros(p.vinculo)).map((l) => l.ativo)).toEqual([false, true]);
  });
});

describe('isolamento e permissão', () => {
  test('outro condomínio: 404, e a lista não vaza', async () => {
    const a = await cenario();
    const b = await cenario();
    const deB = await funcionario(b.c, { nome: 'Do Outro Condominio' });
    expect(await nomes(a)).toEqual([]);
    for (const id of [deB.f, randomUUID(), 'x']) {
      expect((await a.desligar(id, hoje())).status).toBe(404);
    }
    const cursor = Buffer.from(deB.f).toString('base64url');
    expect((await a.get(`/funcionarios?cursor=${cursor}`)).status).toBe(400);
    expect(await desligadoEm(deB.f)).toBeNull();
  });

  test('papel sem permissão e modalidade errada: 403 nas duas operações', async () => {
    const a = await cenario('administradora');
    const porteiro = await funcionario(a.c);
    const comum = cliente('administradora', a.c, porteiro);
    for (const r of [await comum.get('/funcionarios'), await comum.desligar(porteiro.f, hoje())]) {
      expect(codigo(r)).toEqual([403, 'SEM_PERMISSAO']);
    }
    // Síndico de condomínio com administradora não usa a autogestão.
    await fx`insert into condomifacil.mandato
        (condominio_id, vinculo_condominio_id, funcao, inicio, registrado_por_id)
      values (${a.c}, ${porteiro.vinculo}, 'sindico_profissional', ${DESDE}, ${a.p.id})`;
    const sindico = cliente('autogestao', a.c, porteiro);
    for (const r of [
      await sindico.get('/funcionarios'),
      await sindico.desligar(porteiro.f, hoje()),
    ]) {
      expect(codigo(r)).toEqual([403, 'MODALIDADE_NAO_PERMITE_ACAO']);
    }
    expect(await desligadoEm(porteiro.f)).toBeNull();
  });
});
