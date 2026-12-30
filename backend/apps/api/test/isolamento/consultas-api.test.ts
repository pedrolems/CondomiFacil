// RM-21: consultas do morador e do proprietário não residente (RN-CD-19, D35, D36). Banco próprio e
// descartável; o código sob teste conecta como app_user. Só dados fictícios.
import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { validarMorador } from '@condomifacil/shared-types/morador';
import { validarProprietarioNaoResidente } from '@condomifacil/shared-types/proprietario-nao-residente';
import argon2 from 'argon2';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { conectar, senha as senhaDoPapel } from '../../db/scripts/ambiente.js';
import { cnpjFicticio } from '../../db/seeds/fixtures.js';
import { ApiComBancoModule, configurarApp } from '../../src/api.module.js';
import { lerConfig } from '../../src/compartilhado/config/config.js';
import { LoggerJson } from '../../src/compartilhado/logger/index.js';
import type { OpcoesDoBanco } from '../../src/compartilhado/tenant/index.js';
import { dataLocal, somarDias } from '../../src/modulos/acesso/index.js';
import { lerConfigAcesso } from '../../src/modulos/autenticacao/index.js';
import { amb, bancoMigrado } from './apoio.js';

const BANCO = 'condomifacil_teste_consultas_api';
const SENHA = 'senha-correta-123';
const DESDE = '2025-01-01T00:00:00Z';
const FUSO = 'America/Manaus';
// Relógio parado: a virada do dia não muda o resultado no meio da execução.
const AGORA = new Date();
const dia = (n: number) => somarDias(dataLocal(AGORA, FUSO), n);
/** Início do dia em Manaus (UTC-4, sem horário de verão). */
const meiaNoite = (d: string) => `${d}T04:00:00Z`;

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
    relogio: { agora: () => AGORA },
    logger,
  });
  app = (await Test.createTestingModule({ imports: [modulo] }).compile()).createNestApplication();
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
async function condominio(fuso = FUSO) {
  const id = randomUUID();
  await fx`insert into condomifacil.condominio (id, nome, documento_protegido, fuso_horario, modalidade_gestao)
    values (${id}, ${`Condomínio Fictício ${++n}`}, ${cnpjFicticio(id)}, ${fuso}, 'com_administradora')`;
  return id;
}
async function bloco(c: string, nome: string) {
  const id = randomUUID();
  await fx`insert into condomifacil.bloco (id, condominio_id, nome) values (${id}, ${c}, ${nome})`;
  return id;
}
async function pessoa(c: string) {
  const email = `consultas${++n}@exemplo.test`;
  const [u] = await fx<{ id: string }[]>`
    insert into condomifacil.usuario (nome, email_normalizado, senha_hash, estado)
    values (${`Pessoa Ficticia ${n}`}, ${email}, ${hash}, 'ativo') returning id`;
  const vinculo = randomUUID();
  await fx`insert into condomifacil.vinculo_condominio (id, condominio_id, usuario_id, inicio)
    values (${vinculo}, ${c}, ${u!.id}, ${DESDE})`;
  return { id: u!.id, email, vinculo, c };
}
type Pessoa = Awaited<ReturnType<typeof pessoa>>;

async function unidade(c: string, situacao: string, blocoId: string | null = null) {
  const id = randomUUID();
  const identificacao = `U${++n}`;
  await fx`insert into condomifacil.unidade
      (id, condominio_id, bloco_id, identificacao, situacao_ocupacao, regularizacao_pendente)
    values (${id}, ${c}, ${blocoId}, ${identificacao}, ${situacao}, true)`;
  return { id, identificacao };
}
async function naUnidade(
  p: Pessoa,
  u: string,
  tipo = 'proprietario_representante',
  extra: { contrato?: string; responsavel?: string; habilitado?: boolean } = {},
) {
  const id = randomUUID();
  await fx`insert into condomifacil.vinculo_unidade
      (id, condominio_id, vinculo_condominio_id, unidade_id, tipo, inicio, contrato_locacao_id,
       responsavel_vinculo_id)
    values (${id}, ${p.c}, ${p.vinculo}, ${u}, ${tipo}, ${DESDE}, ${extra.contrato ?? null},
      ${extra.responsavel ?? null})`;
  if (extra.habilitado) {
    await fx`insert into condomifacil.habilitacao_unidade
        (condominio_id, unidade_id, vinculo_unidade_id, inicio, registrado_por_id)
      values (${p.c}, ${u}, ${id}, ${DESDE}, ${p.id})`;
  }
  return id;
}
async function versao(p: Pessoa, contrato: string, numero: number, fim: string | null) {
  await fx`insert into condomifacil.versao_locacao
      (condominio_id, contrato_locacao_id, numero, inicio_contratual, fim_contratual,
       registrado_por_id)
    values (${p.c}, ${contrato}, ${numero}, '2025-01-01', ${fim}, ${p.id})`;
}
/** Contrato com inquilino habilitado e um dependente. `fim` é o fim exclusivo. */
async function contratar(u: string, c: string, fim: string | null, encerradoEm?: string) {
  const [inq, dep] = [await pessoa(c), await pessoa(c)];
  const contrato = randomUUID();
  await fx`insert into condomifacil.contrato_locacao
      (id, condominio_id, unidade_id, inquilino_vinculo_id, inicio, encerrado_em)
    values (${contrato}, ${c}, ${u}, ${inq.vinculo}, ${DESDE}, ${encerradoEm ?? null})`;
  await versao(inq, contrato, 1, fim);
  const responsavel = await naUnidade(inq, u, 'inquilino', { contrato, habilitado: !encerradoEm });
  await naUnidade(dep, u, 'dependente', { contrato, responsavel });
  return { inq, dep, contrato };
}
/** Unidade alugada com proprietário não residente. */
async function alugada(c: string, fim: string | null, encerradoEm?: string) {
  const u = await unidade(c, 'alugada');
  const dono = await pessoa(c);
  await naUnidade(dono, u.id);
  return { u, dono, ...(await contratar(u.id, c, fim, encerradoEm)) };
}

// ---- HTTP ----
const tokens = new Map<string, string>();
async function token(p: Pessoa) {
  let t = tokens.get(p.id);
  if (!t) {
    const r = await request(app.getHttpServer())
      .post('/v1/acesso/entrar')
      .send({
        email: p.email,
        senha: SENHA,
        dispositivo: { identificador_instalacao: 'inst-teste-fixture', plataforma: 'android' },
      });
    expect(r.status).toBe(200);
    tokens.set(p.id, (t = r.body.token_acesso as string));
  }
  return t;
}
async function pedir(p: Pessoa, rota: string, u?: string, c = p.c) {
  const r = request(app.getHttpServer())
    .get(`/v1/${rota}`)
    .set('Authorization', `Bearer ${await token(p)}`)
    .set('X-Condominio-Id', c);
  if (u !== undefined) r.set('X-Unidade-Id', u);
  return r;
}
const codigo = (r: request.Response) => [r.status, r.body.codigo];
function corpo(r: request.Response, valido: { valido: boolean }) {
  expect(r.status, JSON.stringify(r.body)).toBe(200);
  expect(valido, JSON.stringify(r.body)).toEqual({ valido: true });
  return r.body;
}
async function doCondominio(p: Pessoa) {
  const r = await pedir(p, 'morador/condominio');
  return corpo(r, validarMorador('res_moradorConsultarCondominio_200', r.body));
}
async function doMorador(p: Pessoa, u: string) {
  const r = await pedir(p, 'morador/unidade', u);
  return corpo(r, validarMorador('res_moradorConsultarUnidadeAtiva_200', r.body));
}
async function doDono(p: Pessoa, u: string) {
  const r = await pedir(p, 'proprietario-nao-residente/unidade', u);
  return corpo(
    r,
    validarProprietarioNaoResidente('res_proprietarioNaoResidenteConsultarUnidade_200', r.body),
  );
}
const financeiro = (ordinarias: boolean, extraordinarias: boolean) => ({
  ordinarias,
  extraordinarias,
});

describe('condomínio do morador', () => {
  test('blocos por nome ou vazio, só do condomínio do cabeçalho, cobrança desligada', async () => {
    const [c, semBlocos] = [await condominio(), await condominio()];
    const b = await bloco(c, 'Bloco B');
    const a = await bloco(c, 'Bloco A');
    const [p, q] = [await pessoa(c), await pessoa(semBlocos)];
    const u = await unidade(c, 'residida_pelo_proprietario', a);
    await naUnidade(p, u.id);
    await naUnidade(q, (await unidade(semBlocos, 'residida_pelo_proprietario')).id);

    expect(await doCondominio(p)).toEqual({
      id: c,
      nome: expect.any(String),
      cobranca_ativa: false,
      meios_cobranca_aceitos: [],
      blocos: [
        { id: a, nome: 'Bloco A' },
        { id: b, nome: 'Bloco B' },
      ],
    });
    expect((await doCondominio(q)).blocos).toEqual([]);
    expect((await doMorador(p, u.id)).bloco).toBe('Bloco A');
    expect(codigo(await pedir(p, 'morador/condominio', undefined, semBlocos))).toEqual([
      403,
      'VINCULO_INVALIDO',
    ]);
  });

  test('proprietário não residente e funcionário são recusados', async () => {
    const c = await condominio();
    const [dono, porteiro] = [await pessoa(c), await pessoa(c)];
    const u = await unidade(c, 'desocupada');
    await naUnidade(dono, u.id);
    await fx`insert into condomifacil.funcionario
        (condominio_id, vinculo_condominio_id, setor, admitido_em)
      values (${c}, ${porteiro.vinculo}, 'portaria', '2025-01-01')`;
    for (const p of [dono, porteiro]) {
      expect(codigo(await pedir(p, 'morador/condominio'))).toEqual([403, 'SEM_PERMISSAO']);
      expect(codigo(await pedir(p, 'morador/unidade', u.id))).toEqual([403, 'SEM_PERMISSAO']);
    }
  });
});

describe('unidade do morador', () => {
  test('proprietário residente e dependente dele', async () => {
    const c = await condominio();
    const [dono, dep] = [await pessoa(c), await pessoa(c)];
    const u = await unidade(c, 'residida_pelo_proprietario');
    const responsavel = await naUnidade(dono, u.id, undefined, { habilitado: true });
    await naUnidade(dep, u.id, 'dependente', { responsavel });
    const base = {
      id: u.id,
      identificacao: u.identificacao,
      bloco: null,
      situacao_ocupacao: 'residida_pelo_proprietario',
      contrato_fim: null,
      contrato_vence_em_dias: null,
    };
    expect(await doMorador(dono, u.id)).toEqual({
      ...base,
      meu_vinculo: 'proprietario_representante',
      morador_habilitado: true,
      responsavel_financeiro: financeiro(true, true),
    });
    expect(await doMorador(dep, u.id)).toEqual({
      ...base,
      meu_vinculo: 'dependente',
      morador_habilitado: false,
      responsavel_financeiro: financeiro(false, false),
    });
  });

  test('inquilino e dependente dele: fim inclusivo, renovação e prazo indeterminado', async () => {
    const c = await condominio();
    const a = await alugada(c, dia(100));
    expect(await doMorador(a.inq, a.u.id)).toEqual({
      id: a.u.id,
      identificacao: a.u.identificacao,
      bloco: null,
      situacao_ocupacao: 'alugada',
      meu_vinculo: 'inquilino',
      morador_habilitado: true,
      contrato_fim: dia(99),
      contrato_vence_em_dias: 99,
      responsavel_financeiro: financeiro(true, false),
    });
    expect(await doMorador(a.dep, a.u.id)).toMatchObject({
      meu_vinculo: 'dependente',
      morador_habilitado: false,
      contrato_fim: dia(99),
      contrato_vence_em_dias: 99,
      responsavel_financeiro: financeiro(false, false),
    });

    await versao(a.inq, a.contrato, 2, dia(200));
    expect((await doMorador(a.inq, a.u.id)).contrato_fim).toBe(dia(199));
    expect((await doDono(a.dono, a.u.id)).contrato_fim).toBe(dia(199));

    await versao(a.inq, a.contrato, 3, null);
    expect(await doMorador(a.inq, a.u.id)).toMatchObject({
      contrato_fim: null,
      contrato_vence_em_dias: null,
    });
    expect(await doDono(a.dono, a.u.id)).toMatchObject({
      contrato_inicio: '2025-01-01',
      contrato_fim: null,
      contrato_vence_em_dias: null,
    });
  });

  // 25 horas entre os dois fusos: a data de hoje nunca coincide.
  test.each(['Pacific/Kiritimati', 'Pacific/Pago_Pago'])(
    'dias até o vencimento contados no fuso do condomínio (%s)',
    async (fuso) => {
      const hoje = dataLocal(AGORA, fuso);
      const a = await alugada(await condominio(fuso), somarDias(hoje, 11));
      expect((await doMorador(a.inq, a.u.id)).contrato_vence_em_dias).toBe(10);
      expect((await doDono(a.dono, a.u.id)).contrato_vence_em_dias).toBe(10);
    },
  );

  test('cada rota só aceita a unidade do seu papel', async () => {
    const c = await condominio();
    const p = await pessoa(c);
    const casa = await unidade(c, 'residida_pelo_proprietario');
    const outra = await unidade(c, 'desocupada');
    await naUnidade(p, casa.id);
    await naUnidade(p, outra.id);
    expect((await doMorador(p, casa.id)).id).toBe(casa.id);
    expect((await doDono(p, outra.id)).id).toBe(outra.id);
    expect(codigo(await pedir(p, 'morador/unidade', outra.id))).toEqual([403, 'VINCULO_INVALIDO']);
    expect(codigo(await pedir(p, 'proprietario-nao-residente/unidade', casa.id))).toEqual([
      403,
      'VINCULO_INVALIDO',
    ]);
  });
});

describe('unidade do proprietário não residente', () => {
  test('alugada: só as chaves do contrato da API, nada do inquilino', async () => {
    const a = await alugada(await condominio(), dia(31));
    expect(await doDono(a.dono, a.u.id)).toStrictEqual({
      id: a.u.id,
      identificacao: a.u.identificacao,
      bloco: null,
      situacao_ocupacao: 'alugada',
      contrato_inicio: '2025-01-01',
      contrato_fim: dia(30),
      contrato_vence_em_dias: 30,
    });
  });

  test('desocupada', async () => {
    const c = await condominio();
    const dono = await pessoa(c);
    const u = await unidade(c, 'desocupada');
    await naUnidade(dono, u.id);
    expect(await doDono(dono, u.id)).toMatchObject({
      situacao_ocupacao: 'desocupada',
      contrato_inicio: null,
      contrato_fim: null,
      contrato_vence_em_dias: null,
    });
  });

  test.each([
    ['no último dia', dia(1), undefined, dia(0), 0],
    ['vencido, na carência', dia(-2), undefined, dia(-3), null],
    ['encerrado antes do vencimento', dia(100), meiaNoite(dia(-1)), dia(-2), null],
    ['encerrado depois do vencimento', dia(-3), meiaNoite(dia(-1)), dia(-4), null],
  ])('%s: data real, sem contagem negativa (D35)', async (_, fim, encerrado, esperado, falta) => {
    const a = await alugada(await condominio(), fim, encerrado);
    expect(await doDono(a.dono, a.u.id)).toMatchObject({
      situacao_ocupacao: 'alugada',
      contrato_fim: esperado,
      contrato_vence_em_dias: falta,
    });
    for (const p of [a.inq, a.dep]) {
      expect(await doMorador(p, a.u.id)).toMatchObject({
        contrato_fim: esperado,
        contrato_vence_em_dias: falta,
      });
    }
  });

  test('além da carência sem saída gravada: desocupada, e a consulta não grava (D6)', async () => {
    const c = await condominio();
    const a = await alugada(c, dia(-30));
    const retrato = async () =>
      (
        await su`select
          (select row_to_json(u) from condomifacil.unidade u where id = ${a.u.id}) as unidade,
          (select json_agg(v order by id) from condomifacil.vinculo_unidade v
            where unidade_id = ${a.u.id}) as vinculos,
          (select row_to_json(l) from condomifacil.contrato_locacao l
            where id = ${a.contrato}) as contrato,
          (select count(*)::int from condomifacil.auditoria where condominio_id = ${c}) as auditoria`
      )[0];
    const antes = await retrato();
    expect(await doDono(a.dono, a.u.id)).toMatchObject({
      situacao_ocupacao: 'desocupada',
      contrato_inicio: null,
      contrato_fim: null,
      contrato_vence_em_dias: null,
    });
    await doCondominio(await residente(c));
    expect(codigo(await pedir(a.inq, 'morador/unidade', a.u.id))[0]).toBe(403);
    expect(await retrato()).toEqual(antes);
  });

  test('contrato novo vale sobre o encerrado', async () => {
    const c = await condominio();
    const a = await alugada(c, dia(100), meiaNoite(dia(-1)));
    const novo = await contratar(a.u.id, c, dia(50));
    expect((await doDono(a.dono, a.u.id)).contrato_fim).toBe(dia(49));
    expect((await doMorador(novo.inq, a.u.id)).contrato_fim).toBe(dia(49));
  });
});

async function residente(c: string) {
  const p = await pessoa(c);
  await naUnidade(p, (await unidade(c, 'residida_pelo_proprietario')).id);
  return p;
}

describe('recusas', () => {
  const rotas = ['morador/unidade', 'proprietario-nao-residente/unidade'] as const;

  test('unidade alheia, inexistente e de outro condomínio têm o mesmo corpo', async () => {
    const [c, outroCondominio] = [await condominio(), await condominio()];
    const p = await pessoa(c);
    await naUnidade(p, (await unidade(c, 'residida_pelo_proprietario')).id);
    await naUnidade(p, (await unidade(c, 'desocupada')).id);
    const alheia = (await unidade(c, 'desocupada')).id;
    const deFora = (await unidade(outroCondominio, 'desocupada')).id;
    for (const rota of rotas) {
      const corpos = [];
      for (const u of [alheia, randomUUID(), deFora]) {
        const r = await pedir(p, rota, u);
        expect(codigo(r), rota).toEqual([403, 'VINCULO_INVALIDO']);
        corpos.push({ ...r.body, request_id: undefined });
      }
      expect(corpos[1]).toEqual(corpos[0]);
      expect(corpos[2]).toEqual(corpos[0]);
      expect((await pedir(p, rota)).status).toBe(400);
      expect((await request(app.getHttpServer()).get(`/v1/${rota}`)).status).toBe(401);
    }
    expect((await request(app.getHttpServer()).get('/v1/morador/condominio')).status).toBe(401);
  });

  // Por último: o documento é global e fica pendente para todos.
  test('aceite pendente: 403 nas três', async () => {
    const p = await residente(await condominio());
    await token(p);
    await fx.begin(async (tx) => {
      const [d] = await tx<{ id: string }[]>`
        insert into condomifacil.documento (tipo, titulo)
        values ('termos_de_uso', 'Termos fictícios') returning id`;
      await tx`insert into condomifacil.documento_versao
          (documento_id, numero, conteudo_texto, publicado_em, vigente_desde)
        values (${d!.id}, 1, 'Texto fictício', ${DESDE}, ${DESDE})`;
    });
    for (const rota of ['morador/condominio', ...rotas]) {
      expect(codigo(await pedir(p, rota, randomUUID())), rota).toEqual([403, 'ACEITES_PENDENTES']);
    }
  });
});
