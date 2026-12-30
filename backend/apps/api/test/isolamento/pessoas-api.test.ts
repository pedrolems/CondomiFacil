// RM-21, item 3, parte 2a: ListarVinculos e PreCadastrarPessoa na administradora e na autogestão.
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
import { Despachante } from '../../src/compartilhado/outbox/despachante.js';
import { MAILER } from '../../src/compartilhado/portas/index.js';
import type { OpcoesDoBanco, Transacao } from '../../src/compartilhado/tenant/index.js';
import type { CaixaDeSaidaFalsa } from '../../src/integracoes/email/caixa-de-saida-falsa.mailer.js';
import { FONTE_PAPEL_ADMINISTRADORA } from '../../src/modulos/acesso/index.js';
import { lerConfigAcesso } from '../../src/modulos/autenticacao/index.js';
import { WorkerModule } from '../../src/worker.module.js';
import { amb, bancoMigrado } from './apoio.js';

const BANCO = 'condomifacil_teste_pessoas_api';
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
const log: string[] = [];
let app: INestApplication;
let hash: string;
let n = 0;

// ---- aplicação ----
async function criarApp(limite: string) {
  const logger = new LoggerJson((l) => log.push(l));
  const modulo = ApiComBancoModule.registrar({
    acesso: lerConfigAcesso({
      JWT_SIGNING_KEY: 'j'.repeat(40),
      IDENTITY_HMAC_KEY: 'h'.repeat(40),
      JWT_ISSUER: 'condomifacil-api-teste',
      JWT_AUDIENCE: 'condomifacil-app-teste',
      CORS_ALLOWED_ORIGINS: 'http://web.exemplo.test',
      RATE_LIMIT_IP_PER_MIN: '10000',
      RATE_LIMIT_EMAIL_PER_MIN: '10000',
      ...(limite ? { RATE_LIMIT_PRE_CADASTRO_PER_MIN: limite } : {}),
    }),
    banco: opcoes('app_user'),
    bancoAutenticacao: opcoes('app_autenticacao'),
    bancoVerificacao: opcoes('app_verificacao'),
    logger,
  });
  const nova = (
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
    nova,
    lerConfig({ APP_ENV: 'dev', PORT: '3000', CORS_ALLOWED_ORIGINS: 'http://web.exemplo.test' }),
    logger,
  );
  await nova.init();
  return nova;
}
beforeAll(async () => {
  await bancoMigrado(BANCO, { marcar: true });
  hash = await argon2.hash(SENHA);
  app = await criarApp('10000');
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
  nome: string;
  vinculo: string;
  token?: string;
}
async function conta(nome?: string) {
  const email = `pessoas${++n}@exemplo.test`;
  const nomeFinal = nome ?? `Pessoa Ficticia ${n}`;
  const [u] = await fx<{ id: string }[]>`
    insert into condomifacil.usuario (nome, email_normalizado, senha_hash, estado)
    values (${nomeFinal}, ${email}, ${hash}, 'ativo') returning id`;
  return { id: u!.id, email, nome: nomeFinal };
}
async function pessoa(c: string, nome?: string): Promise<Pessoa> {
  const u = await conta(nome);
  const vinculo = randomUUID();
  await fx`insert into condomifacil.vinculo_condominio (id, condominio_id, usuario_id, inicio)
    values (${vinculo}, ${c}, ${u.id}, ${DESDE})`;
  return { ...u, vinculo };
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
function cliente(perfil: Perfil, c: string, p: Pessoa, alvo = () => app) {
  const enviar = async (metodo: 'get' | 'post', rota: string, corpo?: object, chave?: string) => {
    const t = await token(p);
    const r = request(alvo().getHttpServer())
      [metodo](`${PREFIXO[perfil]}${rota}`)
      .set('Authorization', `Bearer ${t}`)
      .set('X-Condominio-Id', c);
    if (chave !== undefined) r.set('Idempotency-Key', chave);
    return corpo ? r.send(corpo) : r;
  };
  return {
    get: (rota: string) => enviar('get', rota),
    pre: (corpo: object, chave?: string) => enviar('post', '/pre-cadastros', corpo, chave),
  };
}

/** Condomínio com quem o administra; o próprio administrador é a primeira linha da lista. */
async function cenario(perfil: Perfil = 'administradora') {
  const c = randomUUID();
  const modalidade = perfil === 'administradora' ? 'com_administradora' : 'autogestao_essencial';
  await fx`insert into condomifacil.condominio (id, nome, documento_protegido, modalidade_gestao)
    values (${c}, ${`Condomínio Fictício ${++n}`}, ${cnpjFicticio(c)}, ${modalidade})`;
  const p = await pessoa(c, 'Aaa Gestao Ficticia');
  if (perfil === 'administradora') daAdministradora.add(p.id);
  else {
    await fx`insert into condomifacil.mandato
        (condominio_id, vinculo_condominio_id, funcao, inicio, registrado_por_id)
      values (${c}, ${p.vinculo}, 'sindico_profissional', ${DESDE}, ${p.id})`;
  }
  return { c, p, ...cliente(perfil, c, p) };
}

type Situacao = 'residida_pelo_proprietario' | 'alugada' | 'desocupada';
async function unidade(c: string, situacao: Situacao = 'desocupada') {
  const u = randomUUID();
  await fx`insert into condomifacil.unidade
      (id, condominio_id, identificacao, situacao_ocupacao, regularizacao_pendente)
    values (${u}, ${c}, ${`U${++n}`}, ${situacao}, ${situacao !== 'desocupada'})`;
  return u;
}

/** Unidade residida pelo proprietário habilitado. */
async function residida(s: { c: string; p: Pessoa }) {
  const dono = await pessoa(s.c);
  const u = await unidade(s.c, 'residida_pelo_proprietario');
  const vu = randomUUID();
  await fx.begin(async (tx) => {
    await tx`insert into condomifacil.vinculo_unidade
        (id, condominio_id, vinculo_condominio_id, unidade_id, tipo, inicio)
      values (${vu}, ${s.c}, ${dono.vinculo}, ${u}, 'proprietario_representante', ${DESDE})`;
    await tx`insert into condomifacil.habilitacao_unidade
        (condominio_id, unidade_id, vinculo_unidade_id, inicio, registrado_por_id)
      values (${s.c}, ${u}, ${vu}, ${DESDE}, ${s.p.id})`;
    await tx`update condomifacil.unidade set regularizacao_pendente = false where id = ${u}`;
  });
  return { u, vu, dono };
}

/** Data civil de hoje + dias, no fuso do condomínio. */
const dia = (dias: number) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: FUSO }).format(Date.now() + dias * 86_400_000);

/** Unidade alugada, com inquilino habilitado e um dependente; `fim` é o fim exclusivo do contrato. */
async function alugada(s: { c: string; p: Pessoa }, fim: string | null) {
  const inquilino = await pessoa(s.c);
  const filho = await pessoa(s.c);
  const u = await unidade(s.c, 'alugada');
  const contrato = randomUUID();
  const vu = randomUUID();
  const dep = randomUUID();
  await fx.begin(async (tx) => {
    await tx`insert into condomifacil.contrato_locacao
        (id, condominio_id, unidade_id, inquilino_vinculo_id, inicio)
      values (${contrato}, ${s.c}, ${u}, ${inquilino.vinculo}, ${DESDE})`;
    await tx`insert into condomifacil.versao_locacao
        (condominio_id, contrato_locacao_id, numero, inicio_contratual, fim_contratual,
         registrado_por_id)
      values (${s.c}, ${contrato}, 1, '2025-01-01', ${fim}, ${s.p.id})`;
    await tx`insert into condomifacil.vinculo_unidade
        (id, condominio_id, vinculo_condominio_id, unidade_id, tipo, inicio, contrato_locacao_id)
      values (${vu}, ${s.c}, ${inquilino.vinculo}, ${u}, 'inquilino', ${DESDE}, ${contrato})`;
    await tx`insert into condomifacil.vinculo_unidade
        (id, condominio_id, vinculo_condominio_id, unidade_id, tipo, inicio, contrato_locacao_id,
         responsavel_vinculo_id)
      values (${dep}, ${s.c}, ${filho.vinculo}, ${u}, 'dependente', ${DESDE}, ${contrato}, ${vu})`;
    for (const v of [vu, dep]) {
      await tx`insert into condomifacil.episodio_moradia (condominio_id, vinculo_unidade_id, inicio)
        values (${s.c}, ${v}, ${DESDE})`;
    }
    await tx`insert into condomifacil.habilitacao_unidade
        (condominio_id, unidade_id, vinculo_unidade_id, inicio, registrado_por_id)
      values (${s.c}, ${u}, ${vu}, ${DESDE}, ${s.p.id})`;
    await tx`update condomifacil.unidade set regularizacao_pendente = false where id = ${u}`;
  });
  return { u, vu, dep, contrato, inquilino, filho };
}

// ---- ajudas ----
const corpo = (extra: Record<string, unknown> = {}) => {
  const i = ++n;
  return {
    nome: `Nova Ficticia ${i}`,
    email: `novo${i}@exemplo.test`,
    tipo: 'sindico',
    ...extra,
  };
};
const morador = (unidadeId: string, extra: Record<string, unknown> = {}) =>
  corpo({
    tipo: 'morador',
    unidade_id: unidadeId,
    tipo_vinculo: 'proprietario_representante',
    ...extra,
  });
const dependente = (unidadeId: string, responsavel: string) =>
  morador(unidadeId, {
    tipo_vinculo: 'dependente',
    responsavel_vinculo_unidade_id: responsavel,
  });

function conforme(perfil: Perfil, operacao: string, status: number, r: request.Response) {
  expect(r.status, JSON.stringify(r.body)).toBe(status);
  const validacao =
    perfil === 'administradora'
      ? validarAdministradora(`res_administradora${operacao}_${status}` as never, r.body)
      : validarSindico(`res_sindicoAutogestao${operacao}_${status}` as never, r.body);
  expect(validacao, operacao).toEqual({ valido: true });
  return r.body;
}
interface Vinculo {
  id: string;
  usuario_id: string;
  nome: string;
  email: string;
  funcoes: string[];
  unidades: {
    vinculo_unidade_id: string;
    unidade_id: string;
    identificacao: string;
    bloco_nome: string | null;
    tipo_vinculo: string;
  }[];
}
async function criado(r: Promise<request.Response>) {
  const res = await r;
  return conforme('administradora', 'PreCadastrarPessoa', 201, res) as Vinculo;
}
const codigo = (r: request.Response) => [r.status, r.body.codigo];
const campos = (r: request.Response) =>
  (r.body.detalhes as { campo: string }[] | undefined)?.map((d) => d.campo);

const contagem = async (c: string) => {
  const [r] = await su`select
    (select count(*)::int from condomifacil.usuario) as usuarios,
    (select count(*)::int from condomifacil.vinculo_condominio where condominio_id = ${c}) as vc,
    (select count(*)::int from condomifacil.vinculo_unidade where condominio_id = ${c}) as vu,
    (select count(*)::int from condomifacil.auditoria where condominio_id = ${c}) as auditoria`;
  return r;
};
const daUnidade = (u: string) =>
  fx<{ tipo: string; vc: string; contrato: string | null; responsavel: string | null }[]>`
    select tipo, vinculo_condominio_id as vc, contrato_locacao_id as contrato,
           responsavel_vinculo_id as responsavel
    from condomifacil.vinculo_unidade where unidade_id = ${u} and fim is null order by tipo`;
const situacao = async (u: string) =>
  (
    await fx<{ s: string; h: number }[]>`
      select situacao_ocupacao as s, (select count(*)::int from condomifacil.habilitacao_unidade h
        where h.unidade_id = u.id and h.fim is null) as h
      from condomifacil.unidade u where id = ${u}`
  )[0];
const listar = async (s: { get: (r: string) => Promise<request.Response> }, q = '') => {
  const r = await s.get(`/vinculos?limite=100${q}`);
  expect(r.status, JSON.stringify(r.body)).toBe(200);
  return r.body.dados as Vinculo[];
};

// ---- testes ----
describe.each(['administradora', 'autogestao'] as const)('caminho feliz: %s', (perfil) => {
  test('cada tipo, conforme o contrato, e a lista com as funções', async () => {
    const s = await cenario(perfil);
    const livre = await unidade(s.c);
    const casa = await residida(s);
    const pre = async (b: object) =>
      conforme(perfil, 'PreCadastrarPessoa', 201, await s.pre(b)) as Vinculo;

    // Desocupada: cria o vínculo e segue desocupada, sem habilitado (C21-01).
    const dono = await pre(morador(livre));
    expect(dono.funcoes).toEqual(['proprietario_nao_residente']);
    expect(await situacao(livre)).toEqual({ s: 'desocupada', h: 0 });

    const dep = await pre(dependente(casa.u, casa.vu));
    expect(dep.funcoes).toEqual(['morador']);
    expect(await daUnidade(casa.u)).toMatchObject([
      { tipo: 'dependente', contrato: null, responsavel: casa.vu },
      { tipo: 'proprietario_representante' },
    ]);
    const [ep] = await fx`select count(*)::int as n from condomifacil.episodio_moradia e
      join condomifacil.vinculo_unidade v on v.id = e.vinculo_unidade_id
      where v.vinculo_condominio_id = ${dep.id} and e.fim is null`;
    expect(ep!.n).toBe(1);

    const func = await pre(
      corpo({ tipo: 'funcionario', setor: ' Portaria ', empresa_nome: 'Terc' }),
    );
    expect(func.funcoes).toEqual(['funcionario']);
    const [f] = await fx`select setor, empresa_nome, admitido_em::text as admitido
      from condomifacil.funcionario where vinculo_condominio_id = ${func.id}`;
    expect(f).toEqual({ setor: 'portaria', empresa_nome: 'Terc', admitido: dia(0) });

    // Sem mandato, só o vínculo com o condomínio.
    for (const tipo of ['sindico', 'subsindico', 'conselho_fiscal']) {
      expect((await pre(corpo({ tipo }))).funcoes).toEqual([]);
    }

    const lista = conforme(perfil, 'ListarVinculos', 200, await s.get('/vinculos?limite=100'));
    expect(lista.dados).toHaveLength(8);
    expect((lista.dados as Vinculo[]).find((v) => v.id === dono.id)).toEqual(dono);
    expect((await listar(s, `&unidade_id=${casa.u}`)).map((v) => v.id).sort()).toEqual(
      [dep.id, casa.dono.vinculo].sort(),
    );
  });
});

test('funções de mandato vigente aparecem pelos nomes do contrato', async () => {
  const s = await cenario('autogestao');
  expect((await listar(s))[0]!.funcoes).toEqual(['sindico']);
});

describe('recusas', () => {
  test('campos por tipo: 400 sem criar nada', async () => {
    const s = await cenario();
    const u = await unidade(s.c);
    const antes = await contagem(s.c);
    const casos: [Record<string, unknown>, string][] = [
      [corpo({ tipo: 'morador', tipo_vinculo: 'dependente' }), 'unidade_id'],
      [corpo({ tipo: 'morador', unidade_id: u }), 'tipo_vinculo'],
      [morador(u, { tipo_vinculo: 'inquilino' }), 'tipo_vinculo'],
      [morador(u, { tipo_vinculo: 'dependente' }), 'responsavel_vinculo_unidade_id'],
      [dependente(u, randomUUID()), 'responsavel_vinculo_unidade_id'],
      [corpo({ tipo: 'proprietario_nao_residente' }), 'unidade_id'],
      [corpo({ empresa_nome: 'Terc' }), 'empresa_nome'],
      [corpo({ tipo: 'funcionario' }), 'setor'],
      [corpo({ nome: '   ' }), 'nome'],
      [corpo({ email: 'sem-arroba' }), 'email'],
      [morador(randomUUID()), 'unidade_id'],
    ];
    for (const [b, campo] of casos) {
      const r = await s.pre(b);
      expect(r.status, JSON.stringify([b, r.body])).toBe(400);
      expect(campos(r), campo).toContain(campo);
    }
    expect(await contagem(s.c)).toEqual(antes);
  });

  test('unidade ocupada: 422 sem conta, vínculo nem auditoria, igual com conta existente', async () => {
    const s = await cenario();
    const casa = await residida(s);
    const existente = await conta('Segredo Da Conta Ficticio');
    const antes = await contagem(s.c);
    const nova = await s.pre(morador(casa.u));
    const antiga = await s.pre(morador(casa.u, { email: existente.email }));
    for (const r of [nova, antiga]) {
      expect(codigo(r)).toEqual([422, 'UNIDADE_JA_TEM_MORADOR_HABILITADO']);
      expect(r.body.mensagem).toBe(
        'Esta unidade já tem um morador habilitado. Registre a mudança de morador antes.',
      );
    }
    expect(Object.keys(antiga.body)).toEqual(Object.keys(nova.body));
    expect(JSON.stringify(antiga.body)).not.toContain(existente.nome);
    expect(await contagem(s.c)).toEqual(antes);
  });

  test('um proprietário representante por unidade, e ninguém duas vezes na mesma unidade', async () => {
    const s = await cenario();
    const u = await unidade(s.c);
    const primeiro = morador(u);
    await criado(s.pre(primeiro));
    const antes = await contagem(s.c);
    expect(codigo(await s.pre(morador(u)))).toEqual([409, 'CONFLITO_DADO_ALTERADO']);
    expect(codigo(await s.pre(primeiro))).toEqual([409, 'CONFLITO_DADO_ALTERADO']);
    expect(await contagem(s.c)).toEqual(antes);
    const func = corpo({ tipo: 'funcionario', setor: 'limpeza' });
    await criado(s.pre(func));
    expect(codigo(await s.pre(func))).toEqual([409, 'CONFLITO_DADO_ALTERADO']);
  });

  test('dependente de proprietário não residente: 422', async () => {
    const s = await cenario();
    const u = await unidade(s.c);
    await criado(s.pre(morador(u)));
    const [vu] = await fx<{ id: string }[]>`
      select id from condomifacil.vinculo_unidade where unidade_id = ${u}`;
    const r = await s.pre(dependente(u, vu!.id));
    expect(codigo(r)).toEqual([422, 'VINCULO_PROPRIETARIO_NAO_RESIDENTE']);
  });

  test('papel sem permissão: 403 nas duas operações', async () => {
    const a = await cenario('administradora');
    const comum = await residida(a);
    const morando = cliente('administradora', a.c, comum.dono);
    for (const r of [await morando.pre(corpo()), await morando.get('/vinculos')]) {
      expect(codigo(r)).toEqual([403, 'SEM_PERMISSAO']);
    }
    // Síndico de condomínio com administradora não usa a autogestão.
    await fx`insert into condomifacil.mandato
        (condominio_id, vinculo_condominio_id, funcao, inicio, registrado_por_id)
      values (${a.c}, ${comum.dono.vinculo}, 'sindico_profissional', ${DESDE}, ${a.p.id})`;
    const sindico = cliente('autogestao', a.c, comum.dono);
    expect(codigo(await sindico.pre(corpo()))).toEqual([403, 'MODALIDADE_NAO_PERMITE_ACAO']);
  });
});

describe('conta', () => {
  test('conta existente responde com a mesma forma, o nome gravado, e fica intacta', async () => {
    const s = await cenario();
    const existente = await conta('Nome Gravado Ficticio');
    const linha = () => su`select * from condomifacil.usuario where id = ${existente.id}`;
    const antes = await linha();
    const nova = await s.pre(corpo());
    const antiga = await s.pre(corpo({ email: existente.email.toUpperCase() }));
    expect([nova.status, antiga.status]).toEqual([201, 201]);
    expect(Object.keys(antiga.body)).toEqual(Object.keys(nova.body));
    expect(antiga.body).toMatchObject({
      usuario_id: existente.id,
      nome: existente.nome,
      email: existente.email,
      funcoes: [],
    });
    expect(await linha()).toEqual(antes);
    // Mesma pessoa de novo (outra unidade): reaproveita conta e vínculo.
    const u = await unidade(s.c);
    const outra = await criado(s.pre(morador(u, { email: existente.email })));
    expect(outra.id).toBe(antiga.body.id);
  });

  // O contrato (format: email) recusa espaços na borda, como no login; o resto normaliza.
  test('e-mail com maiúsculas é a mesma conta, gravada normalizada; com espaços, 400', async () => {
    const s = await cenario();
    const email = `Maiusculas${++n}@Exemplo.Test`;
    const a = await criado(s.pre(corpo({ email })));
    const b = await criado(s.pre(corpo({ email: email.toLowerCase() })));
    expect([b.id, b.usuario_id, b.nome]).toEqual([a.id, a.usuario_id, a.nome]);
    expect(a.email).toBe(email.toLowerCase());
    const r = await s.pre(corpo({ email: ` ${email} ` }));
    expect([r.status, campos(r)]).toEqual([400, ['email']]);
  });

  test('reenvio com a mesma chave: mesma resposta, uma auditoria, guarda só com o id', async () => {
    const s = await cenario();
    const u = await unidade(s.c);
    const b = morador(u);
    const chave = randomUUID();
    const um = await criado(s.pre(b, chave));
    const dois = await criado(s.pre(b, chave));
    expect(dois).toEqual(um);
    expect(um.unidades).toMatchObject([
      { unidade_id: u, bloco_nome: null, tipo_vinculo: 'proprietario_representante' },
    ]);
    expect((await contagem(s.c))!.auditoria).toBe(1);
    const [g] = await su`select resposta from condomifacil.requisicao_idempotente
      where condominio_id = ${s.c}`;
    expect(g!.resposta).toEqual({ id: um.id });
    expect(codigo(await s.pre(corpo(), chave))).toEqual([422, 'CHAVE_DE_IDEMPOTENCIA_REUTILIZADA']);
  });

  test('simultâneos com o mesmo e-mail terminam numa conta e num vínculo', async () => {
    const s = await cenario();
    const t = await cenario();
    const b = corpo();
    const rs = await Promise.all([s.pre(b), s.pre(b), s.pre(b), t.pre(b)]);
    expect(rs.map((r) => r.status)).toEqual([201, 201, 201, 201]);
    expect(new Set(rs.map((r) => r.body.usuario_id)).size).toBe(1);
    expect(new Set(rs.slice(0, 3).map((r) => r.body.id)).size).toBe(1);
  });

  test('nome e e-mail ficam fora de auditoria, outbox, guarda e log', async () => {
    const s = await cenario();
    const u = await unidade(s.c);
    const b = morador(u, { nome: 'Zzyzx Unico Ficticio', email: 'zzyzx.unico@exemplo.test' });
    const v = await criado(s.pre(b, randomUUID()));
    await listar(s, '&busca=zzyzx');
    const [a] = await su`select depois_sanitizado as d, acao from condomifacil.auditoria
      where condominio_id = ${s.c}`;
    expect(a).toEqual({
      acao: 'pessoa.pre_cadastrar',
      d: {
        usuario_id: v.usuario_id,
        unidade_id: u,
        tipo: 'morador',
        tipo_vinculo: 'proprietario_representante',
        conta_criada: true,
      },
    });
    const tudo = await su`select
      (select jsonb_agg(to_jsonb(x)) from condomifacil.auditoria x)::text as a,
      (select jsonb_agg(to_jsonb(x)) from condomifacil.evento_saida x)::text as e,
      (select jsonb_agg(to_jsonb(x)) from condomifacil.requisicao_idempotente x)::text as r`;
    const onde = `${JSON.stringify(tudo)}${log.join('')}`.toLowerCase();
    expect(onde).not.toContain('zzyzx');
  });

  test('limite de 20 por minuto, somando os dois prefixos, com Retry-After', async () => {
    const outra = await criarApp('');
    try {
      const s = await cenario('autogestao');
      const a = cliente('autogestao', s.c, s.p, () => outra);
      // O mesmo usuário também administra: o contador é um só.
      daAdministradora.add(s.p.id);
      const b = cliente('administradora', s.c, s.p, () => outra);
      for (let i = 0; i < 20; i++) {
        expect((await (i % 2 ? a : b).pre({})).status).toBe(400);
      }
      for (const c of [a, b]) {
        const r = await c.pre(corpo());
        expect(codigo(r)).toEqual([429, 'LIMITE_DE_TAXA_EXCEDIDO']);
        expect(Number(r.headers['retry-after'])).toBeGreaterThan(0);
      }
      expect((await a.get('/vinculos')).status).toBe(200);
    } finally {
      await outra.close();
    }
  });
});

describe('locação', () => {
  const NA_CARENCIA =
    'O inquilino ainda está no prazo de carência. Antes, desocupe a unidade, cadastre um novo contrato ou registre o retorno do proprietário.';

  test('contrato vigente: proprietário morador é recusado, não residente e dependente entram', async () => {
    const s = await cenario();
    const a = await alugada(s, null);
    expect(codigo(await s.pre(morador(a.u)))).toEqual([422, 'UNIDADE_JA_TEM_MORADOR_HABILITADO']);
    const dep = await criado(s.pre(dependente(a.u, a.vu)));
    expect(dep.funcoes).toEqual(['morador']);
    const dono = await criado(
      s.pre(corpo({ tipo: 'proprietario_nao_residente', unidade_id: a.u })),
    );
    expect(dono.funcoes).toEqual(['proprietario_nao_residente']);
    const linhas = await daUnidade(a.u);
    expect(linhas.find((l) => l.vc === dep.id)).toMatchObject({
      contrato: a.contrato,
      responsavel: a.vu,
    });
    expect(await situacao(a.u)).toEqual({ s: 'alugada', h: 1 });
  });

  test('na carência: outro morador responsável é recusado; proprietário não residente entra', async () => {
    const s = await cenario();
    const a = await alugada(s, dia(-1));
    const r = await s.pre(morador(a.u));
    expect([...codigo(r), r.body.mensagem]).toEqual([
      422,
      'UNIDADE_JA_TEM_MORADOR_HABILITADO',
      NA_CARENCIA,
    ]);
    // D22 e decisão de 26/12/2026: vale para quem já tem conta.
    const { email } = await conta();
    await criado(s.pre(corpo({ tipo: 'proprietario_nao_residente', unidade_id: a.u, email })));
    expect(await situacao(a.u)).toEqual({ s: 'alugada', h: 1 });
    const inq = (await listar(s)).find((v) => v.id === a.inquilino.vinculo)!;
    expect(inq.funcoes).toEqual(['morador']);
  });

  test('depois da carência, o GET não grava e esconde quem a D6 tiraria', async () => {
    const s = await cenario();
    const a = await alugada(s, dia(-30));
    const antes = await daUnidade(a.u);
    const lista = await listar(s);
    const ids = lista.map((v) => v.id);
    expect(ids).not.toContain(a.inquilino.vinculo);
    expect(ids).not.toContain(a.filho.vinculo);
    expect(await listar(s, `&unidade_id=${a.u}`)).toEqual([]);
    expect(await daUnidade(a.u)).toEqual(antes);
  });

  test('além da carência, fica na lista quem tem outro laço, e a paginação não muda', async () => {
    const s = await cenario();
    const a = await alugada(s, dia(-30));
    const outroLaco = await alugada(s, dia(-30));
    const casa = await unidade(s.c);
    await fx`insert into condomifacil.vinculo_unidade
        (condominio_id, vinculo_condominio_id, unidade_id, tipo, inicio)
      values (${s.c}, ${outroLaco.inquilino.vinculo}, ${casa}, 'proprietario_representante',
        ${DESDE})`;
    await fx`insert into condomifacil.funcionario
        (condominio_id, vinculo_condominio_id, setor, admitido_em)
      values (${s.c}, ${outroLaco.filho.vinculo}, 'limpeza', '2025-01-01')`;
    await fx`insert into condomifacil.mandato
        (condominio_id, vinculo_condominio_id, funcao, inicio, registrado_por_id)
      values (${s.c}, ${a.filho.vinculo}, 'sindico_profissional', ${DESDE}, ${s.p.id})`;
    const semFuncao = await criado(s.pre(corpo({ tipo: 'conselho_fiscal' })));

    const itens: string[] = [];
    let cursor = '';
    for (;;) {
      const r = await s.get(`/vinculos?limite=2${cursor}`);
      expect(r.status, JSON.stringify(r.body)).toBe(200);
      itens.push(...(r.body.dados as Vinculo[]).map((v) => v.id));
      if (!r.body.paginacao.tem_mais) break;
      // Página incompleta só no fim.
      expect(r.body.dados).toHaveLength(2);
      cursor = `&cursor=${r.body.paginacao.proximo_cursor}`;
    }
    expect(itens.sort()).toEqual(
      [
        s.p.vinculo,
        semFuncao.id,
        a.filho.vinculo,
        outroLaco.inquilino.vinculo,
        outroLaco.filho.vinculo,
      ].sort(),
    );
    // A unidade alugada vencida não vem, mesmo para quem segue na lista.
    const lista = await listar(s);
    const unidadesDe = (id: string) => lista.find((v) => v.id === id)!.unidades;
    expect(unidadesDe(outroLaco.inquilino.vinculo).map((x) => x.unidade_id)).toEqual([casa]);
    expect(unidadesDe(outroLaco.filho.vinculo)).toEqual([]);
    expect(unidadesDe(a.filho.vinculo)).toEqual([]);
  });

  test('além da carência, as unidades mostram o que a D6 gravaria, sem gravar', async () => {
    const s = await cenario();
    const fora = await alugada(s, dia(-30));
    const naCarencia = await alugada(s, dia(-1));
    const antes = await daUnidade(fora.u);
    const vaga = {
      situacao_ocupacao: 'desocupada',
      regularizacao_pendente: false,
      morador_habilitado: null,
    };

    const uma = await s.get(`/unidades/${fora.u}`);
    expect(conforme('administradora', 'ObterUnidade', 200, uma)).toMatchObject(vaga);

    const filtrar = async (q: string) => {
      const r = await s.get(`/unidades${q}`);
      expect(r.status, JSON.stringify(r.body)).toBe(200);
      return r.body.dados as { id: string; morador_habilitado: unknown }[];
    };
    expect(await filtrar('?situacao_ocupacao=desocupada')).toMatchObject([{ ...vaga, id: fora.u }]);
    const alugadas = await filtrar('?situacao_ocupacao=alugada');
    expect(alugadas.map((u) => u.id)).toEqual([naCarencia.u]);
    expect(alugadas[0]!.morador_habilitado).toMatchObject({ nome: naCarencia.inquilino.nome });
    expect((await filtrar('')).find((u) => u.id === fora.u)).toMatchObject(vaga);

    expect(await daUnidade(fora.u)).toEqual(antes);
    expect(await situacao(fora.u)).toEqual({ s: 'alugada', h: 1 });
  });

  test('depois da carência, a ação na unidade grava a saída com a data do fim da carência', async () => {
    const s = await cenario();
    const a = await alugada(s, dia(-30));
    // O dependente tem outra função: o vínculo dele com o condomínio fica.
    await fx`insert into condomifacil.funcionario
        (condominio_id, vinculo_condominio_id, setor, admitido_em)
      values (${s.c}, ${a.filho.vinculo}, 'limpeza', '2025-01-01')`;
    const dono = await criado(s.pre(morador(a.u)));
    expect(await situacao(a.u)).toEqual({ s: 'desocupada', h: 0 });
    expect((await daUnidade(a.u)).map((l) => l.vc)).toEqual([dono.id]);
    // Fim contratual exclusivo dia(-30): último dia dia(-31), carência de 7, saída em dia(-23).
    const local = (d: string) => `${d} 00:00:00`;
    const [r] = await su`select
      (select (fim at time zone ${FUSO})::text from condomifacil.vinculo_unidade
        where id = ${a.vu}) as vu,
      (select (fim at time zone ${FUSO})::text from condomifacil.episodio_moradia
        where vinculo_unidade_id = ${a.dep}) as episodio,
      (select (fim at time zone ${FUSO})::text from condomifacil.habilitacao_unidade
        where vinculo_unidade_id = ${a.vu}) as habilitacao,
      (select (encerrado_em at time zone ${FUSO})::text from condomifacil.contrato_locacao
        where id = ${a.contrato}) as contrato,
      (select (fim at time zone ${FUSO})::text from condomifacil.vinculo_condominio
        where id = ${a.inquilino.vinculo}) as inquilino,
      (select fim from condomifacil.vinculo_condominio where id = ${a.filho.vinculo}) as filho`;
    expect(r).toEqual({
      vu: local(dia(-23)),
      episodio: local(dia(-23)),
      habilitacao: local(dia(-23)),
      contrato: local(dia(-30)),
      inquilino: local(dia(-23)),
      filho: null,
    });
    expect((await listar(s)).map((v) => v.id)).not.toContain(a.inquilino.vinculo);
    const acoes = await su`select acao from condomifacil.auditoria where condominio_id = ${s.c}`;
    expect(acoes.map((l) => l.acao).sort()).toEqual([
      'locacao.saida_por_carencia',
      'pessoa.pre_cadastrar',
    ]);
  });

  test('recusa depois da carência desfaz também a saída', async () => {
    const s = await cenario();
    const a = await alugada(s, dia(-30));
    const antes = await contagem(s.c);
    expect((await s.pre(dependente(a.u, a.vu))).status).toBe(400);
    expect(await contagem(s.c)).toEqual(antes);
    expect(await situacao(a.u)).toEqual({ s: 'alugada', h: 1 });
  });
});

describe('lista', () => {
  test('cada pessoa com todas as unidades não encerradas, por bloco e identificação', async () => {
    const s = await cenario();
    const casa = await residida(s);
    const outra = await unidade(s.c);
    const [bloco] = await fx<{ id: string }[]>`
      insert into condomifacil.bloco (condominio_id, nome) values (${s.c}, 'Bloco A') returning id`;
    await fx`update condomifacil.unidade set bloco_id = ${bloco!.id} where id = ${casa.u}`;
    await criado(s.pre(morador(outra, { email: casa.dono.email })));
    const func = await criado(s.pre(corpo({ tipo: 'funcionario', setor: 'limpeza' })));

    const lista = conforme('administradora', 'ListarVinculos', 200, await s.get('/vinculos'));
    const de = (id: string) => (lista.dados as Vinculo[]).find((v) => v.id === id)!.unidades;
    expect(de(func.id)).toEqual([]);
    expect(de(casa.dono.vinculo)).toMatchObject([
      { vinculo_unidade_id: casa.vu, unidade_id: casa.u, bloco_nome: 'Bloco A' },
      { unidade_id: outra, bloco_nome: null },
    ]);
    // O filtro escolhe a pessoa, não recorta as unidades dela.
    const [filtrado] = await listar(s, `&unidade_id=${outra}`);
    expect(filtrado!.unidades).toEqual(de(casa.dono.vinculo));
  });

  test('busca literal, ordenação, cursor, só vigentes e sem anonimizados', async () => {
    const s = await cenario();
    const nomes = ['Bia_1', 'Bia%2', 'Caio', 'Caio', 'Dora'];
    for (const nome of nomes) await pessoa(s.c, nome);
    const saiu = await pessoa(s.c, 'Saiu');
    await fx`update condomifacil.vinculo_condominio set fim = now() where id = ${saiu.vinculo}`;
    const anonima = await pessoa(s.c, 'Anonima');
    await su`update condomifacil.usuario
      set anonimizado_em = now(), email_normalizado = null, senha_hash = null,
        estado = 'desativado'
      where id = ${anonima.id}`;

    const percorrer = async (ordenar: string) => {
      const itens: Vinculo[] = [];
      let cursor = '';
      for (;;) {
        const r = await s.get(`/vinculos?limite=2&ordenar=${ordenar}${cursor}`);
        expect(r.status, JSON.stringify(r.body)).toBe(200);
        itens.push(...(r.body.dados as Vinculo[]));
        if (!r.body.paginacao.tem_mais) return itens;
        cursor = `&cursor=${r.body.paginacao.proximo_cursor}`;
      }
    };
    const crescente = await percorrer('nome');
    expect(new Set(crescente.map((v) => v.id)).size).toBe(6);
    expect(crescente.map((v) => v.nome).sort()).toEqual([...nomes, 'Aaa Gestao Ficticia'].sort());
    expect(await percorrer('-nome')).toEqual([...crescente].reverse());

    const busca = async (q: string) => (await listar(s, `&busca=${q}`)).map((v) => v.nome);
    expect(await busca('_')).toEqual(['Bia_1']);
    expect(await busca('%25')).toEqual(['Bia%2']);
    expect(await busca('%5C')).toEqual([]);
    expect(await busca('cAIo')).toEqual(['Caio', 'Caio']);
    expect(await busca(saiu.email)).toEqual([]);
    expect(await busca(crescente[1]!.email.toUpperCase())).toEqual([crescente[1]!.nome]);
    expect((await s.get('/vinculos?ordenar=email')).status).toBe(400);
    expect((await s.get('/vinculos?unidade_id=x')).status).toBe(400);
  });

  test('isolamento: A não vê, não filtra, não pagina nem escreve no que é de B', async () => {
    const a = await cenario();
    const b = await cenario();
    const casa = await residida(b);
    const daB = await listar(b);
    expect((await listar(a)).map((v) => v.id)).toEqual([a.p.vinculo]);
    expect(await listar(a, `&busca=${casa.dono.email}`)).toEqual([]);
    expect(await listar(a, `&unidade_id=${casa.u}`)).toEqual([]);
    const cursor = Buffer.from(daB[0]!.id).toString('base64url');
    expect((await a.get(`/vinculos?cursor=${cursor}`)).status).toBe(400);
    for (const corpoB of [morador(casa.u), dependente(casa.u, casa.vu)]) {
      const r = await a.pre(corpoB);
      expect([r.status, campos(r)]).toEqual([400, ['unidade_id']]);
    }
    expect((await cliente('administradora', b.c, a.p).get('/vinculos')).status).toBe(403);
    // A mesma conta nos dois condomínios só mostra a unidade daquele em que se está.
    const u = await unidade(a.c);
    const emA = await criado(a.pre(morador(u, { email: casa.dono.email })));
    const naLista = (await listar(a)).find((v) => v.id === emA.id)!;
    for (const v of [emA, naLista]) expect(v.unidades.map((x) => x.unidade_id)).toEqual([u]);
  });
});

// US-AD-01: convite de primeiro acesso, pelo worker real (app_user e caixa de saída falsa).
describe('convite de primeiro acesso', () => {
  let worker: Awaited<ReturnType<typeof criarWorker>>;
  const criarWorker = () =>
    Test.createTestingModule({
      imports: [WorkerModule.registrar(opcoes('app_user'))],
    }).compile();
  beforeAll(async () => {
    worker = await criarWorker();
    await worker.init();
  });
  afterAll(async () => {
    await worker.close();
  });

  const despachar = async () => {
    const despachante = worker.get(Despachante);
    while ((await despachante.executarUmaVez()) > 0);
  };
  const recebidos = (email: string) =>
    worker.get<CaixaDeSaidaFalsa>(MAILER).enviados.filter((m) => m.para === email);
  const eventos = (c: string) =>
    su<{ tipo: string; ref: string; carga: object; publicado: boolean }[]>`
      select tipo, entidade_referencia as ref, carga_minima_restrita as carga,
             publicado_em is not null as publicado
      from condomifacil.evento_saida where condominio_id = ${c} order by criado_em`;
  const nomeDe = async (c: string) =>
    (await su`select nome from condomifacil.condominio where id = ${c}`)[0]!.nome as string;

  test('um evento só com ids e um e-mail literal; a repetição com a mesma chave não reenvia', async () => {
    const s = await cenario();
    const b = corpo();
    const chave = randomUUID();
    const v = await criado(s.pre(b, chave));
    await criado(s.pre(b, chave));
    expect(await eventos(s.c)).toEqual([
      {
        tipo: 'acesso.convite_solicitado',
        ref: v.id,
        carga: { vinculo_condominio_id: v.id },
        publicado: false,
      },
    ]);
    await despachar();
    await despachar();
    expect(recebidos(b.email)).toEqual([
      {
        para: b.email,
        assunto: 'Seu acesso ao CondomiFacil',
        texto: `Olá! O condomínio ${await nomeDe(s.c)} cadastrou você no CondomiFacil. Para ativar seu acesso, abra o app, informe este e-mail e peça o código de 6 dígitos. Se você não reconhece este cadastro, ignore esta mensagem.`,
      },
    ]);
    expect((await eventos(s.c))[0]!.publicado).toBe(true);
  });

  test('conta ativa não recebe; a pré-cadastrada antes, por outro condomínio, recebe', async () => {
    const s = await cenario();
    const outro = await cenario();
    const ativa = await conta();
    await criado(s.pre(corpo({ email: ativa.email })));
    const antiga = corpo();
    await criado(outro.pre(antiga));
    await despachar();
    await criado(s.pre(corpo({ email: antiga.email })));
    await despachar();
    expect(recebidos(ativa.email)).toEqual([]);
    expect(recebidos(antiga.email)).toHaveLength(2);
    expect(recebidos(antiga.email)[1]!.texto).toContain(await nomeDe(s.c));
    // O evento existe nos dois casos: o cadastro não revela quem já tem conta.
    expect((await eventos(s.c)).map((e) => e.publicado)).toEqual([true, true]);
  });

  test('cadastro recusado não deixa evento', async () => {
    const s = await cenario();
    const casa = await residida(s);
    expect((await s.pre(morador(casa.u))).status).toBe(422);
    expect(await eventos(s.c)).toEqual([]);
  });

  test('conta ativada ou vínculo encerrado antes do envio: nada é enviado, sem erro', async () => {
    const s = await cenario();
    const ativou = corpo();
    const saiu = corpo();
    await criado(s.pre(ativou));
    const v = await criado(s.pre(saiu));
    await su`update condomifacil.usuario set estado = 'ativo', senha_hash = ${hash}
      where email_normalizado = ${ativou.email}`;
    await fx`update condomifacil.vinculo_condominio set fim = now() where id = ${v.id}`;
    await despachar();
    expect(recebidos(ativou.email)).toEqual([]);
    expect(recebidos(saiu.email)).toEqual([]);
    expect((await eventos(s.c)).map((e) => e.publicado)).toEqual([true, true]);
  });

  test('falha do Mailer deixa o evento pendente, sem e-mail no erro', async () => {
    const s = await cenario();
    const b = corpo();
    await criado(s.pre(b));
    const mailer = worker.get<CaixaDeSaidaFalsa>(MAILER);
    mailer.enviar = () => Promise.reject(new Error(`falhou para ${b.email}`));
    try {
      await worker.get(Despachante).executarUmaVez();
    } finally {
      delete (mailer as Partial<CaixaDeSaidaFalsa>).enviar;
    }
    const [e] = await su`select publicado_em, tentativas, ultimo_erro_sanitizado as erro
      from condomifacil.evento_saida where condominio_id = ${s.c}`;
    expect(e).toMatchObject({ publicado_em: null, tentativas: 1, erro: 'Error' });
    await despachar();
    expect(recebidos(b.email)).toHaveLength(1);
  });
});
