// RM-22, etapa 3, entrega 1: papéis da administradora e do suporte pelas fontes reais, sem override.
// Banco próprio e descartável; a API conecta como app_user. Só dados fictícios.
import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { validarComum } from '@condomifacil/shared-types';
import { validarAdministradora } from '@condomifacil/shared-types/administradora';
import { validarSindico } from '@condomifacil/shared-types/sindico';
import argon2 from 'argon2';
import type { TransactionSql } from 'postgres';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { conectar, senha as senhaDoPapel } from '../../db/scripts/ambiente.js';
import { cnpjFicticio, type ModalidadeGestao, precoPlanoId } from '../../db/seeds/fixtures.js';
import { ApiComBancoModule, configurarApp } from '../../src/api.module.js';
import { lerConfig } from '../../src/compartilhado/config/config.js';
import { LoggerJson } from '../../src/compartilhado/logger/index.js';
import type { OpcoesDoBanco } from '../../src/compartilhado/tenant/index.js';
import { lerConfigAcesso } from '../../src/modulos/autenticacao/index.js';
import { amb, bancoMigrado, resultado } from './apoio.js';
import { provarRevogacao, type Canal } from './apoio-revogacao.js';

const BANCO = 'condomifacil_teste_papeis_plataforma_api';
const SENHA = 'senha-correta-123';
const DESDE = '2025-01-01T00:00:00Z';
const FUTURO = '2899-01-01T00:00:00Z';

const opcoes = (papel: 'app_user' | 'app_autenticacao'): OpcoesDoBanco => ({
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
let admin: Pessoa;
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
    logger,
  });
  app = (await Test.createTestingModule({ imports: [modulo] }).compile()).createNestApplication();
  configurarApp(
    app,
    lerConfig({ APP_ENV: 'dev', PORT: '3000', CORS_ALLOWED_ORIGINS: 'http://web.exemplo.test' }),
    logger,
  );
  await app.init();
  admin = await pessoa();
  await atribuir(admin, 'admin', null);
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
  token?: string;
}
async function pessoa(): Promise<Pessoa> {
  const email = `papeis${++n}@exemplo.test`;
  const nome = `Pessoa Ficticia ${n}`;
  const [u] = await fx<{ id: string }[]>`
    insert into condomifacil.usuario (nome, email_normalizado, senha_hash, estado)
    values (${nome}, ${email}, ${hash}, 'ativo') returning id`;
  return { id: u!.id, email, nome };
}
async function condominio(modalidade: ModalidadeGestao) {
  const id = randomUUID();
  await fx`insert into condomifacil.condominio (id, nome, documento_protegido, modalidade_gestao)
    values (${id}, ${`Condomínio Fictício ${++n}`}, ${cnpjFicticio(id)}, ${modalidade})`;
  return id;
}
async function vinculo(c: string, p: Pessoa) {
  const id = randomUUID();
  await fx`insert into condomifacil.vinculo_condominio (id, condominio_id, usuario_id, inicio)
    values (${id}, ${c}, ${p.id}, ${DESDE})`;
  return id;
}
/** Vínculo com unidade própria, habitada: dá o papel de morador. */
async function morar(c: string, p: Pessoa) {
  const [v, u, vu] = [await vinculo(c, p), randomUUID(), randomUUID()];
  await fx.begin(async (tx) => {
    await tx`insert into condomifacil.unidade
        (id, condominio_id, identificacao, situacao_ocupacao, regularizacao_pendente)
      values (${u}, ${c}, ${`U${++n}`}, 'residida_pelo_proprietario', true)`;
    await tx`insert into condomifacil.vinculo_unidade
        (id, condominio_id, vinculo_condominio_id, unidade_id, tipo, inicio)
      values (${vu}, ${c}, ${v}, ${u}, 'proprietario_representante', ${DESDE})`;
  });
  return { v, u };
}
async function novaAdministradora() {
  const id = randomUUID();
  await fx`insert into condomifacil.administradora (id, nome, documento_protegido)
    values (${id}, 'Administradora Fictícia', ${cnpjFicticio(id)})`;
  return id;
}
async function naEquipe(administradora: string, p: Pessoa) {
  await fx`insert into condomifacil.usuario_administradora (administradora_id, usuario_id, inicio)
    values (${administradora}, ${p.id}, ${DESDE})`;
}
const administrar = (c: string, administradora: string) =>
  fx`insert into condomifacil.administracao_condominio (condominio_id, administradora_id, inicio)
    values (${c}, ${administradora}, ${DESDE})`;
/** Condomínio administrado e uma pessoa da equipe, sem vínculo. */
async function administrado() {
  const [c, adm, p] = [
    await condominio('com_administradora'),
    await novaAdministradora(),
    await pessoa(),
  ];
  await naEquipe(adm, p);
  await administrar(c, adm);
  return { c, adm, p };
}

async function atribuir(p: Pessoa, papel: 'admin' | 'suporte', concedente: Pessoa | null) {
  const id = randomUUID();
  await fx`insert into condomifacil.atribuicao_plataforma
      (id, usuario_id, papel, inicio, concedente_usuario_id)
    values (${id}, ${p.id}, ${papel}, ${DESDE}, ${concedente?.id ?? null})`;
  return id;
}
async function suporteNovo() {
  const p = await pessoa();
  return { p, atribuicao: await atribuir(p, 'suporte', admin) };
}
async function autorizar(c: string, s: { p: Pessoa; atribuicao: string }, inicio = DESDE) {
  const id = randomUUID();
  await fx`insert into condomifacil.autorizacao_suporte
      (id, condominio_id, usuario_id, atribuicao_plataforma_id, inicio, concedido_por_id)
    values (${id}, ${c}, ${s.p.id}, ${s.atribuicao}, ${inicio}, ${admin.id})`;
  return id;
}
const abrirAcesso = (c: string, autorizacao: string) =>
  fx`insert into condomifacil.acesso_suporte (condominio_id, autorizacao_id, finalidade)
    values (${c}, ${autorizacao}, 'Atendimento fictício')`;
/** Suporte com autorização e acesso aberto num condomínio Gestão + Suporte. */
async function atendido() {
  const c = await condominio('gestao_suporte');
  const s = await suporteNovo();
  const autorizacao = await autorizar(c, s);
  await abrirAcesso(c, autorizacao);
  return { c, ...s, autorizacao };
}

const SUBSTITUICAO = '/v1/administradora/substituicao';
const ausencia = () => ({ fim_previsto: FUTURO });
/** Síndico profissional e subsíndico, para haver o que substituir; devolve o síndico. */
async function comCargos(c: string) {
  const [sindico, sub] = [await pessoa(), await pessoa()];
  const casa = await morar(c, sub);
  const cargo = (v: string, funcao: string, u: string | null) =>
    fx`insert into condomifacil.mandato
        (condominio_id, vinculo_condominio_id, funcao, unidade_referencia_id, inicio,
         registrado_por_id)
      values (${c}, ${v}, ${funcao}, ${u}, ${DESDE}, ${admin.id})`;
  await cargo(await vinculo(c, sindico), 'sindico_profissional', null);
  await cargo(casa.v, 'subsindico', casa.u);
  return sindico;
}

/** Estado que os gatilhos proíbem: só o superusuário o monta, para provar a segunda barreira. */
const semGatilhos = (fn: (tx: TransactionSql) => Promise<unknown>) =>
  su.begin(async (tx) => {
    await tx`set local session_replication_role = replica`;
    await fn(tx);
  });

const assinar = (c: string, plano: 'essencial' | 'gestao_suporte', inicio: string) =>
  fx`insert into condomifacil.assinatura_condominio
      (condominio_id, preco_plano_id, inicio, ciclo_dia)
    values (${c}, ${precoPlanoId(plano)}, ${inicio}, 10)`;

/** Transição completa, na mesma transação, com os gatilhos ligados. */
async function transitar(
  c: string,
  de: ModalidadeGestao,
  para: ModalidadeGestao,
  administradora: string | null = null,
) {
  const comercial = [de, para].includes('gestao_suporte')
    ? new Date(Date.now() + 30 * 86_400_000)
    : null;
  await su.begin(async (tx) => {
    await tx`insert into condomifacil.transicao_gestao
        (condominio_id, modalidade_anterior, modalidade_nova, administradora_id,
         autoridade_solicitante, representacao_verificada, comercial_vigente_desde,
         registrado_por_id)
      values (${c}, ${de}, ${para}, ${administradora}, 'assembleia', 'habilitacao_aprovada',
        ${comercial}, ${admin.id})`;
    await tx`update condomifacil.condominio set modalidade_gestao = ${para} where id = ${c}`;
    await tx`update condomifacil.administracao_condominio set fim = now()
      where condominio_id = ${c} and fim is null`;
    if (administradora) {
      await tx`insert into condomifacil.administracao_condominio
          (condominio_id, administradora_id, inicio)
        values (${c}, ${administradora}, now())`;
    }
    if (comercial) {
      await tx`update condomifacil.assinatura_condominio set fim = ${comercial}
        where condominio_id = ${c} and fim is null`;
      await tx`insert into condomifacil.assinatura_condominio
          (condominio_id, preco_plano_id, inicio, ciclo_dia)
        values (${c}, ${precoPlanoId(para === 'gestao_suporte' ? 'gestao_suporte' : 'essencial')},
          ${comercial}, 10)`;
    }
    await tx`update condomifacil.autorizacao_suporte set fim = now()
      where condominio_id = ${c} and fim is null`;
  });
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
async function pedir(p: Pessoa, rota: string, c?: string, u?: string) {
  const r = request(app.getHttpServer())
    .get(rota)
    .set('Authorization', `Bearer ${await token(p)}`);
  if (c) r.set('X-Condominio-Id', c);
  if (u) r.set('X-Unidade-Id', u);
  return r;
}
const MANDATOS = '/v1/administradora/mandatos';
const escrever = async (
  p: Pessoa,
  c: string,
  rota: string,
  corpo: object,
  chave: string = randomUUID(),
) =>
  request(app.getHttpServer())
    .post(rota)
    .set('Authorization', `Bearer ${await token(p)}`)
    .set('X-Condominio-Id', c)
    .set('Idempotency-Key', chave)
    .send(corpo);
const conselheiro = (vinculoId: string) => ({
  vinculo_condominio_id: vinculoId,
  funcao: 'conselho_fiscal',
  inicio: DESDE,
});
const codigo = (r: request.Response) => [r.status, r.body.codigo];

interface Contexto {
  condominio_id: string;
  vinculo_condominio_id: string | null;
  papeis: { papel: string }[];
  unidades: unknown[];
}
async function contextos(p: Pessoa, q = '') {
  const r = await pedir(p, `/v1/eu/contextos${q}`);
  expect(r.status, JSON.stringify(r.body)).toBe(200);
  expect(validarComum('res_comumListarContextos_200', r.body)).toEqual({ valido: true });
  return r.body as { dados: Contexto[]; paginacao: { proximo_cursor: string | null } };
}
const resumo = async (p: Pessoa) =>
  (await contextos(p)).dados.map((d) => ({
    condominio: d.condominio_id,
    vinculo: d.vinculo_condominio_id,
    papeis: d.papeis.map((x) => x.papel),
    unidades: d.unidades.length,
  }));
const soComo = (c: string, papel: string) => ({
  condominio: c,
  vinculo: null,
  papeis: [papel],
  unidades: 0,
});

const gravados = async (c: string) =>
  (
    await su<
      {
        mandatos: number;
        abertos: number;
        substituicoes: string | null;
        auditorias: number;
        guardas: number;
      }[]
    >`
      select
        (select string_agg(concat(id, ' ', fim), ',' order by id)
          from condomifacil.substituicao where condominio_id = ${c}) as substituicoes,
        (select count(*)::int from condomifacil.mandato where condominio_id = ${c}) as mandatos,
        (select count(*)::int from condomifacil.mandato
          where condominio_id = ${c} and encerramento_motivo is null) as abertos,
        (select count(*)::int from condomifacil.auditoria where condominio_id = ${c}) as auditorias,
        (select count(*)::int from condomifacil.requisicao_idempotente
          where condominio_id = ${c}) as guardas`
  )[0]!;

describe('suporte', () => {
  test('autorizado sem acesso aparece na lista e não opera; com acesso, lê e escreve', async () => {
    const c = await condominio('gestao_suporte');
    const s = await suporteNovo();
    const autorizacao = await autorizar(c, s);
    expect(await resumo(s.p)).toEqual([soComo(c, 'suporte')]);
    expect(codigo(await pedir(s.p, MANDATOS, c))).toEqual([403, 'VINCULO_INVALIDO']);

    await abrirAcesso(c, autorizacao);
    expect((await pedir(s.p, MANDATOS, c)).status).toBe(200);
    const alvo = await vinculo(c, await pessoa());
    expect((await escrever(s.p, c, MANDATOS, conselheiro(alvo))).status).toBe(201);
    expect(await resumo(s.p)).toEqual([soComo(c, 'suporte')]);
  });

  test('autorização futura não aparece nem opera, mesmo com acesso gravado', async () => {
    const c = await condominio('gestao_suporte');
    const s = await suporteNovo();
    await abrirAcesso(c, await autorizar(c, s, FUTURO));
    expect(await resumo(s.p)).toEqual([]);
    expect(codigo(await pedir(s.p, MANDATOS, c))).toEqual([403, 'VINCULO_INVALIDO']);
  });

  test('só em gestao_suporte: o banco recusa a autorização nas outras e a API também nega', async () => {
    const s = await suporteNovo();
    for (const modalidade of ['com_administradora', 'autogestao_essencial'] as const) {
      const c = await condominio(modalidade);
      expect(await resultado(autorizar(c, s)), modalidade).toBe('autorizacao_suporte_modalidade');
      const id = randomUUID();
      await semGatilhos(async (tx) => {
        await tx`insert into condomifacil.autorizacao_suporte
            (id, condominio_id, usuario_id, atribuicao_plataforma_id, inicio, concedido_por_id)
          values (${id}, ${c}, ${s.p.id}, ${s.atribuicao}, ${DESDE}, ${admin.id})`;
        await tx`insert into condomifacil.acesso_suporte (condominio_id, autorizacao_id, finalidade)
          values (${c}, ${id}, 'Forçado no teste')`;
      });
      expect(codigo(await pedir(s.p, MANDATOS, c)), modalidade).toEqual([403, 'VINCULO_INVALIDO']);
    }
    expect(await resumo(s.p)).toEqual([]);
  });

  test('o Admin da plataforma não aparece nem opera', async () => {
    const { c } = await atendido();
    expect(await resumo(admin)).toEqual([]);
    expect(codigo(await pedir(admin, MANDATOS, c))).toEqual([403, 'VINCULO_INVALIDO']);
  });
});

describe('administradora', () => {
  test('opera só no que administra, sem cruzar dados', async () => {
    const a = await administrado();
    const b = await administrado();
    const segundo = await condominio('com_administradora');
    await administrar(segundo, a.adm);

    expect(await resumo(a.p)).toEqual(
      [a.c, segundo].sort().map((c) => soComo(c, 'administradora')),
    );
    const alvo = await vinculo(a.c, await pessoa());
    const r = await escrever(a.p, a.c, MANDATOS, conselheiro(alvo));
    expect(r.status, JSON.stringify(r.body)).toBe(201);
    expect((await pedir(a.p, MANDATOS, a.c)).body.dados).toHaveLength(1);
    expect((await pedir(a.p, MANDATOS, segundo)).body.dados).toEqual([]);
    const encerrar = await escrever(a.p, segundo, `${MANDATOS}/${r.body.id}/encerramento`, {
      fim: DESDE,
      encerramento_motivo: 'renuncia',
    });
    expect(encerrar.status).toBe(404);

    expect(codigo(await pedir(a.p, MANDATOS, b.c))).toEqual([403, 'VINCULO_INVALIDO']);
    expect(codigo(await escrever(a.p, b.c, MANDATOS, conselheiro(alvo)))).toEqual([
      403,
      'VINCULO_INVALIDO',
    ]);
    expect(await gravados(b.c)).toMatchObject({ mandatos: 0, auditorias: 0 });
  });

  test('só em com_administradora: o banco recusa a administração nas outras e a API nega', async () => {
    const { adm, p } = await administrado();
    for (const modalidade of ['autogestao_essencial', 'gestao_suporte'] as const) {
      const c = await condominio(modalidade);
      expect(await resultado(administrar(c, adm)), modalidade).toBe('gestao_so_pela_transicao');
      await semGatilhos(
        (tx) => tx`insert into condomifacil.administracao_condominio
            (condominio_id, administradora_id, inicio) values (${c}, ${adm}, ${DESDE})`,
      );
      expect(codigo(await pedir(p, MANDATOS, c)), modalidade).toEqual([403, 'VINCULO_INVALIDO']);
    }
    expect(await resumo(p)).toHaveLength(1);
  });
});

describe('quem também mora no condomínio', () => {
  test('acumula os papéis e mantém o vínculo', async () => {
    const a = await administrado();
    const casa = await morar(a.c, a.p);
    expect(await resumo(a.p)).toEqual([
      { condominio: a.c, vinculo: casa.v, papeis: ['morador', 'administradora'], unidades: 1 },
    ]);
    expect((await pedir(a.p, MANDATOS, a.c)).status).toBe(200);
    expect((await pedir(a.p, '/v1/morador/unidade', a.c, casa.u)).status).toBe(200);

    const c = await condominio('gestao_suporte');
    const s = await suporteNovo();
    const autorizacao = await autorizar(c, s);
    const lar = await morar(c, s.p);
    expect(await resumo(s.p)).toEqual([
      { condominio: c, vinculo: lar.v, papeis: ['morador', 'suporte'], unidades: 1 },
    ]);
    // Sem acesso aberto o guard só enxerga o morador.
    expect(codigo(await pedir(s.p, MANDATOS, c))).toEqual([403, 'SEM_PERMISSAO']);
    expect((await pedir(s.p, '/v1/morador/unidade', c, lar.u)).status).toBe(200);
    await abrirAcesso(c, autorizacao);
    expect((await pedir(s.p, MANDATOS, c)).status).toBe(200);
  });
});

describe('perda de acesso vale na requisição seguinte', () => {
  async function provar(p: Pessoa, c: string, revogar: () => Promise<unknown>) {
    const alvos = [await vinculo(c, await pessoa()), await vinculo(c, await pessoa())];
    const negado = [403, 'VINCULO_INVALIDO'];
    const estado = () => gravados(c);
    const leitura: Canal<unknown> = {
      nome: 'leitura',
      acessar: async () => codigo(await pedir(p, MANDATOS, c)),
      permitido: [200, undefined],
      negado,
      estado,
    };
    const escrita: Canal<unknown> = {
      nome: 'escrita',
      acessar: async () => codigo(await escrever(p, c, MANDATOS, conselheiro(alvos.pop()!))),
      permitido: [201, undefined],
      negado,
      estado,
    };
    await provarRevogacao(revogar, leitura, escrita);
  }
  const listados = async (p: Pessoa) => (await resumo(p)).map((x) => x.condominio);

  test('administração encerrada (troca de administradora) e administradora encerrada', async () => {
    const a = await administrado();
    await assinar(a.c, 'essencial', DESDE);
    const [nova, outra] = [await novaAdministradora(), await pessoa()];
    await naEquipe(nova, outra);
    // Encerrar a administradora com administração vigente é recusado: só depois da troca.
    const encerrar = () =>
      su`update condomifacil.administradora set encerrada_em = now() where id = ${a.adm}`;
    expect(await resultado(encerrar())).toBe('administradora_sem_administracao_vigente');
    await provar(a.p, a.c, () => transitar(a.c, 'com_administradora', 'com_administradora', nova));
    expect(await listados(a.p)).toEqual([]);
    expect((await pedir(outra, MANDATOS, a.c)).status).toBe(200);
    await encerrar();
    expect(codigo(await pedir(a.p, MANDATOS, a.c))).toEqual([403, 'VINCULO_INVALIDO']);
  });

  test('pessoa desligada da equipe', async () => {
    const a = await administrado();
    await provar(
      a.p,
      a.c,
      () => su`update condomifacil.usuario_administradora set fim = now()
        where usuario_id = ${a.p.id}`,
    );
    expect(await listados(a.p)).toEqual([]);
  });

  test('saída para a autogestão', async () => {
    const a = await administrado();
    await assinar(a.c, 'essencial', DESDE);
    const sindico = await vinculo(a.c, await pessoa());
    await fx`insert into condomifacil.mandato
        (condominio_id, vinculo_condominio_id, funcao, inicio, registrado_por_id)
      values (${a.c}, ${sindico}, 'sindico_profissional', ${DESDE}, ${admin.id})`;
    await provar(a.p, a.c, () => transitar(a.c, 'com_administradora', 'autogestao_essencial'));
    expect(await listados(a.p)).toEqual([]);
  });

  test('autorização encerrada', async () => {
    const s = await atendido();
    await provar(
      s.p,
      s.c,
      () => su`update condomifacil.autorizacao_suporte set fim = now()
        where id = ${s.autorizacao}`,
    );
    expect(await listados(s.p)).toEqual([]);
  });

  test('acesso encerrado: continua na lista, sem operar', async () => {
    const s = await atendido();
    await provar(
      s.p,
      s.c,
      () => su`update condomifacil.acesso_suporte set encerrado_em = now()
        where autorizacao_id = ${s.autorizacao}`,
    );
    expect(await listados(s.p)).toEqual([s.c]);
  });

  test('atribuição de suporte encerrada, com autorização e acesso ainda abertos', async () => {
    const s = await atendido();
    await provar(
      s.p,
      s.c,
      () => su`update condomifacil.atribuicao_plataforma set fim = now()
        where id = ${s.atribuicao}`,
    );
    expect(await listados(s.p)).toEqual([]);
  });

  test('saída do Gestão + Suporte', async () => {
    const s = await atendido();
    await assinar(s.c, 'gestao_suporte', DESDE);
    const adm = await novaAdministradora();
    await provar(s.p, s.c, () => transitar(s.c, 'gestao_suporte', 'com_administradora', adm));
    expect(await listados(s.p)).toEqual([]);
  });
});

test('lista paginada com origens misturadas, sem repetir nem pular', async () => {
  const p = await pessoa();
  const adm = await novaAdministradora();
  await naEquipe(adm, p);
  const s = { p, atribuicao: await atribuir(p, 'suporte', admin) };
  const esperados: string[] = [];
  for (let i = 0; i < 3; i++) {
    const morador = await condominio('autogestao_essencial');
    await morar(morador, p);
    const gerido = await condominio('com_administradora');
    await administrar(gerido, adm);
    const atende = await condominio('gestao_suporte');
    await autorizar(atende, s);
    esperados.push(morador, gerido, atende);
  }
  // Duas origens no mesmo condomínio: aparece uma vez.
  const ambos = await condominio('com_administradora');
  await administrar(ambos, adm);
  await morar(ambos, p);
  // Candidato sem papel (só o vínculo): não ocupa lugar na página.
  await vinculo(await condominio('com_administradora'), p);
  esperados.push(ambos);
  esperados.sort();

  for (const limite of [1, 3, 10]) {
    const vistos: string[] = [];
    let cursor: string | null = '';
    while (cursor !== null) {
      const r: Awaited<ReturnType<typeof contextos>> = await contextos(
        p,
        `?limite=${limite}${cursor && `&cursor=${cursor}`}`,
      );
      expect(r.dados.length).toBeLessThanOrEqual(limite);
      vistos.push(...r.dados.map((d) => d.condominio_id));
      cursor = r.paginacao.proximo_cursor;
    }
    expect(vistos, `limite ${limite}`).toEqual(esperados);
  }
});

describe('mandatos: o papel perdido na espera da trava não grava', () => {
  /** Segura a trava de vínculos, deixa o pedido passar pelo guard, revoga e solta. */
  async function durante(
    c: string,
    pedido: () => Promise<request.Response>,
    revogar: () => Promise<unknown>,
  ) {
    const trava = conectar(amb, 'postgres', BANCO, 1);
    let resposta!: Promise<request.Response>;
    try {
      await trava.begin(async (tx) => {
        await tx`select pg_advisory_xact_lock(hashtextextended(${`vinculos:${c}`}, 0))`;
        resposta = pedido();
        void resposta.then(() => {});
        for (let i = 0; ; i++) {
          const [r] = await su<[{ n: number }]>`select count(*)::int as n from pg_stat_activity
            where datname = ${BANCO} and wait_event_type = 'Lock'`;
          if (r.n > 0) break;
          if (i === 200) throw new Error('o pedido não ficou em espera');
          await new Promise((ok) => setTimeout(ok, 25));
        }
        await revogar();
      });
    } finally {
      await trava.end();
    }
    return resposta;
  }

  const cenarios = {
    administradora: async () => {
      const a = await administrado();
      const revogar = () =>
        su`update condomifacil.usuario_administradora set fim = now() where usuario_id = ${a.p.id}`;
      return { p: a.p, c: a.c, revogar };
    },
    suporte: async () => {
      const s = await atendido();
      const revogar = () =>
        su`update condomifacil.acesso_suporte set encerrado_em = now()
          where autorizacao_id = ${s.autorizacao}`;
      return { p: s.p, c: s.c, revogar };
    },
  };

  for (const [papel, montar] of Object.entries(cenarios)) {
    test(`${papel}: registrar`, async () => {
      const { p, c, revogar } = await montar();
      const alvo = await vinculo(c, await pessoa());
      await token(p);
      const antes = await gravados(c);
      const r = await durante(c, () => escrever(p, c, MANDATOS, conselheiro(alvo)), revogar);
      expect(codigo(r)).toEqual([403, 'SEM_PERMISSAO']);
      expect(await gravados(c)).toEqual(antes);
    });

    test(`${papel}: encerrar`, async () => {
      const { p, c, revogar } = await montar();
      const alvo = await vinculo(c, await pessoa());
      const m = await escrever(p, c, MANDATOS, conselheiro(alvo));
      expect(m.status).toBe(201);
      const antes = await gravados(c);
      const r = await durante(
        c,
        () =>
          escrever(p, c, `${MANDATOS}/${m.body.id}/encerramento`, {
            fim: DESDE,
            encerramento_motivo: 'renuncia',
          }),
        revogar,
      );
      expect(codigo(r)).toEqual([403, 'SEM_PERMISSAO']);
      expect(await gravados(c)).toEqual(antes);
    });

    test(`${papel}: ativar substituição`, async () => {
      const { p, c, revogar } = await montar();
      await comCargos(c);
      await token(p);
      const antes = await gravados(c);
      const r = await durante(
        c,
        () => escrever(p, c, `${SUBSTITUICAO}/ativacao`, ausencia()),
        revogar,
      );
      expect(codigo(r)).toEqual([403, 'SEM_PERMISSAO']);
      expect(await gravados(c)).toEqual(antes);
    });

    test(`${papel}: desativar substituição`, async () => {
      const { p, c, revogar } = await montar();
      await comCargos(c);
      expect((await escrever(p, c, `${SUBSTITUICAO}/ativacao`, ausencia())).status).toBe(201);
      const antes = await gravados(c);
      const r = await durante(c, () => escrever(p, c, `${SUBSTITUICAO}/desativacao`, {}), revogar);
      expect(codigo(r)).toEqual([403, 'SEM_PERMISSAO']);
      expect(await gravados(c)).toEqual(antes);
    });
  }
});

describe('substituição ativada por quem não tem vínculo', () => {
  for (const papel of ['administradora', 'suporte'] as const) {
    test(`${papel}: o síndico e quem ativou leem o nome, e desativa`, async () => {
      const { p, c } = papel === 'suporte' ? await atendido() : await administrado();
      const sindico = await comCargos(c);
      const ativada = await escrever(p, c, `${SUBSTITUICAO}/ativacao`, ausencia());
      expect(ativada.status, JSON.stringify(ativada.body)).toBe(201);

      const daGestao = await pedir(p, SUBSTITUICAO, c);
      const doSindico = await pedir(sindico, '/v1/sindico/substituicao', c);
      for (const [r, validacao] of [
        [daGestao, validarAdministradora('res_administradoraObterSubstituicao_200', daGestao.body)],
        [doSindico, validarSindico('res_sindicoObterSubstituicao_200', doSindico.body)],
      ] as const) {
        expect(r.status, JSON.stringify(r.body)).toBe(200);
        expect(validacao).toEqual({ valido: true });
        expect(r.body.substituicao.ativado_por).toEqual({ nome: p.nome });
        expect(JSON.stringify(r.body)).not.toContain(p.email);
      }

      expect((await escrever(p, c, `${SUBSTITUICAO}/desativacao`, {})).status).toBe(200);
      expect((await pedir(sindico, '/v1/sindico/substituicao', c)).status).toBe(200);
    });
  }
});

describe('demais rotas da administradora por quem não tem vínculo', () => {
  const dia = (dias: number) =>
    new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(
      new Date(Date.now() + dias * 86_400_000),
    );
  const nova = () => {
    const i = ++n;
    return { nome: `Qwxk Ficticio ${i}`, email: `rota${i}@exemplo.test` };
  };
  const aberto = async (u: string, tipo: string) =>
    (
      await su<{ id: string }[]>`select id from condomifacil.vinculo_unidade
        where unidade_id = ${u} and tipo = ${tipo} and fim is null`
    )[0]!.id;

  for (const papel of ['administradora', 'suporte'] as const) {
    test(`${papel}: escreve e lê de volta em estrutura, pessoas, ocupação e funcionários`, async () => {
      const { p, c } = papel === 'suporte' ? await atendido() : await administrado();

      const conforme = (operacao: string, status: number, r: request.Response) => {
        expect(r.status, `${operacao} ${JSON.stringify(r.body)}`).toBe(status);
        const validar = validarAdministradora(
          `res_administradora${operacao}_${status}` as never,
          r.body,
        );
        expect(validar, operacao).toEqual({ valido: true });
        return r.body;
      };
      const ler = async (operacao: string, rota: string) =>
        conforme(operacao, 200, await pedir(p, `/v1/administradora${rota}`, c));
      const lista = async (operacao: string, rota: string) =>
        (await ler(operacao, rota)).dados as Record<string, unknown>[];
      const postar = async (operacao: string, status: number, rota: string, corpo: object) =>
        conforme(operacao, status, await escrever(p, c, `/v1/administradora${rota}`, corpo));
      const substituir = async (operacao: string, rota: string, corpo: object) =>
        conforme(
          operacao,
          200,
          await request(app.getHttpServer())
            .put(`/v1/administradora${rota}`)
            .set('Authorization', `Bearer ${await token(p)}`)
            .set('X-Condominio-Id', c)
            .send(corpo),
        );

      // Estrutura.
      const bloco = await postar('CriarBloco', 201, '/blocos', { nome: 'A' });
      await substituir('AtualizarBloco', `/blocos/${bloco.id}`, { nome: 'Azul' });
      expect(await lista('ListarBlocos', '/blocos')).toEqual([{ id: bloco.id, nome: 'Azul' }]);
      const portaria = await postar('CriarPortaria', 201, '/portarias', {
        nome: 'P',
        atende_todos_blocos: true,
      });
      await substituir('AtualizarPortaria', `/portarias/${portaria.id}`, {
        nome: 'Q',
        atende_todos_blocos: true,
      });
      expect(await lista('ListarPortarias', '/portarias')).toMatchObject([{ nome: 'Q' }]);
      const unidade = await postar('CriarUnidade', 201, '/unidades', {
        bloco_id: bloco.id,
        identificacao: '101',
      });
      const u = unidade.id as string;
      await substituir('AtualizarUnidade', `/unidades/${u}`, { identificacao: '102' });
      expect(await ler('ObterUnidade', `/unidades/${u}`)).toMatchObject({ identificacao: '102' });
      expect(await lista('ListarUnidades', '/unidades')).toHaveLength(1);

      // Pessoas.
      const dono = nova();
      await postar('PreCadastrarPessoa', 201, '/pre-cadastros', {
        ...dono,
        tipo: 'morador',
        unidade_id: u,
        tipo_vinculo: 'proprietario_representante',
      });
      const porteiro = nova();
      await postar('PreCadastrarPessoa', 201, '/pre-cadastros', {
        ...porteiro,
        tipo: 'funcionario',
        setor: 'portaria',
      });
      const nomes = (await lista('ListarVinculos', '/vinculos')).map((v) => v.nome);
      expect(nomes).toEqual(expect.arrayContaining([dono.nome, porteiro.nome]));

      // Funcionários.
      const [f] = await lista('ListarFuncionarios', '/funcionarios');
      expect(f).toMatchObject({ nome: porteiro.nome, desligado_em: null });
      const saida = await postar(
        'DesligarFuncionario',
        200,
        `/funcionarios/${f!.id}/desligamento`,
        { desligado_em: f!.admitido_em },
      );
      expect(saida.funcionario).toMatchObject({
        nome: porteiro.nome,
        desligado_em: f!.admitido_em,
      });
      // A lista é só de quem não foi desligado.
      expect(await lista('ListarFuncionarios', '/funcionarios')).toEqual([]);

      // Ocupação e locação.
      const [inquilino, dependente] = [nova(), nova()];
      const contrato = await postar(
        'CadastrarContratoDeLocacao',
        201,
        `/unidades/${u}/contratos-de-locacao`,
        {
          inquilino,
          dependentes: [dependente],
          inicio_contratual: dia(-10),
          fim_contratual: dia(100),
        },
      );
      const contratos = () => lista('ListarContratosDeLocacao', '/contratos-de-locacao');
      expect(await contratos()).toMatchObject([
        { id: contrato.id, inquilino_nome: inquilino.nome },
      ]);
      await postar(
        'RenovarContratoDeLocacao',
        200,
        `/contratos-de-locacao/${contrato.id}/renovacao`,
        { fim_contratual: dia(200) },
      );
      expect(await contratos()).toMatchObject([{ versao_numero: 2, fim_contratual: dia(200) }]);
      await substituir('DefinirMoradorHabilitado', `/unidades/${u}/morador-habilitado`, {
        vinculo_unidade_id: await aberto(u, 'inquilino'),
      });
      await postar('RegistrarMudancaDeMorador', 201, `/unidades/${u}/mudancas-de-morador`, {
        vinculo_unidade_id: await aberto(u, 'dependente'),
        saida_em: new Date().toISOString(),
      });
      await postar(
        'EncerrarContratoDeLocacao',
        200,
        `/contratos-de-locacao/${contrato.id}/encerramento`,
        { encerrado_em: dia(0) },
      );
      expect((await contratos())[0]!.encerrado_em).not.toBeNull();
      await postar(
        'RegistrarRetornoDoProprietario',
        200,
        `/unidades/${u}/retorno-do-proprietario`,
        { vinculo_unidade_id: await aberto(u, 'proprietario_representante') },
      );
      expect(await ler('ObterUnidade', `/unidades/${u}`)).toMatchObject({
        situacao_ocupacao: 'residida_pelo_proprietario',
      });
      await postar('MarcarUnidadeDesocupada', 200, `/unidades/${u}/desocupacao`, {
        desde: new Date().toISOString(),
      });
      expect(await ler('ObterUnidade', `/unidades/${u}`)).toMatchObject({
        situacao_ocupacao: 'desocupada',
      });
      expect((await lista('ListarVinculos', '/vinculos')).map((v) => v.nome)).toContain(dono.nome);
    });
  }
});
