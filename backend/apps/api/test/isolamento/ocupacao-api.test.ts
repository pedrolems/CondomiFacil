// RM-21, item 3, parte 2b: morador habilitado, mudança, desocupação, retorno do proprietário e
// contratos de locação, na administradora e na autogestão. Banco próprio e descartável; o código sob
// teste conecta como app_user. Só dados fictícios.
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
import { lerConfigAcesso, RELOGIO } from '../../src/modulos/autenticacao/index.js';
import { amb, bancoMigrado } from './apoio.js';

const BANCO = 'condomifacil_teste_ocupacao_api';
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
/** Quanto o relógio da API está atrás do relógio do banco. */
let atrasoMs = 0;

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
      .overrideProvider(RELOGIO)
      .useValue({ agora: () => new Date(Date.now() - atrasoMs) })
      .overrideProvider(FONTE_PAPEL_ADMINISTRADORA)
      .useValue({
        ehDaAdministradora: (_tx: unknown, usuarioId: string) =>
          Promise.resolve(daAdministradora.has(usuarioId)),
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
  const enviar = async (
    metodo: 'get' | 'post' | 'put',
    rota: string,
    corpo?: object,
    chave?: string,
  ) => {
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
    post: (rota: string, corpo: object, chave?: string) => enviar('post', rota, corpo, chave),
    put: (rota: string, corpo: object) => enviar('put', rota, corpo),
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
function conforme(perfil: Perfil, operacao: string, status: number, r: request.Response) {
  expect(r.status, JSON.stringify(r.body)).toBe(status);
  const validacao =
    perfil === 'administradora'
      ? validarAdministradora(`res_administradora${operacao}_${status}` as never, r.body)
      : validarSindico(`res_sindicoAutogestao${operacao}_${status}` as never, r.body);
  expect(validacao, operacao).toEqual({ valido: true });
  return r.body;
}
const erro = (r: request.Response) => [r.status, r.body.codigo, r.body.mensagem];
const campos = (r: request.Response) =>
  (r.body.detalhes as { campo: string }[] | undefined)?.map((d) => d.campo);
function ok(r: request.Response, status = 200) {
  expect(r.status, JSON.stringify(r.body)).toBe(status);
  return r.body;
}
type Cenario = Awaited<ReturnType<typeof cenario>>;
const meiaNoite = (d: string) => `${d} 00:00:00`;
const agoraIso = () => new Date().toISOString();

const gente = () => {
  const i = ++n;
  return { nome: `Qwxk Ficticio ${i}`, email: `locacao${i}@exemplo.test` };
};
const contratoDe = (extra: Record<string, unknown> = {}) => ({
  inquilino: gente(),
  inicio_contratual: dia(-10),
  fim_contratual: dia(100),
  ...extra,
});
const cadastrar = (s: Cenario, u: string, corpo: object, chave?: string) =>
  s.post(`/unidades/${u}/contratos-de-locacao`, corpo, chave);
const mudanca = (s: Cenario, u: string, vu: string, saida = agoraIso(), chave?: string) =>
  s.post(`/unidades/${u}/mudancas-de-morador`, { vinculo_unidade_id: vu, saida_em: saida }, chave);
const mudancaCom = (s: Cenario, u: string, vu: string, motivo: string | null) =>
  s.post(`/unidades/${u}/mudancas-de-morador`, {
    vinculo_unidade_id: vu,
    saida_em: agoraIso(),
    motivo,
  });
const motivos = async (c: string, acao: string) =>
  (
    await su<{ motivo: string | null }[]>`select motivo from condomifacil.auditoria
      where condominio_id = ${c} and acao = ${acao} order by motivo nulls last`
  ).map((l) => l.motivo);
const desocupar = (s: Cenario, u: string, desde = agoraIso()) =>
  s.post(`/unidades/${u}/desocupacao`, { desde });
const retorno = (s: Cenario, u: string, vu: string, extra: object = {}) =>
  s.post(`/unidades/${u}/retorno-do-proprietario`, { vinculo_unidade_id: vu, ...extra });
const habilitar = (s: Cenario, u: string, vu: string, extra: object = {}) =>
  s.put(`/unidades/${u}/morador-habilitado`, { vinculo_unidade_id: vu, ...extra });
const renovar = (s: Cenario, id: string, fim: string | null) =>
  s.post(`/contratos-de-locacao/${id}/renovacao`, { fim_contratual: fim });
const encerrar = (s: Cenario, id: string, em: string, extra: object = {}) =>
  s.post(`/contratos-de-locacao/${id}/encerramento`, { encerrado_em: em, ...extra });

const abertos = async (u: string) =>
  fx<{ id: string; tipo: string; vc: string }[]>`
    select id, tipo, vinculo_condominio_id as vc from condomifacil.vinculo_unidade
    where unidade_id = ${u} and fim is null order by tipo, id`;
const estado = async (u: string) =>
  (
    await fx<{ s: string; p: boolean; h: string | null; episodios: number }[]>`
      select situacao_ocupacao as s, regularizacao_pendente as p,
        (select vinculo_unidade_id from condomifacil.habilitacao_unidade h
          where h.unidade_id = u.id and h.fim is null) as h,
        (select count(*)::int from condomifacil.episodio_moradia e
          join condomifacil.vinculo_unidade v on v.id = e.vinculo_unidade_id
          where v.unidade_id = u.id and e.fim is null) as episodios
      from condomifacil.unidade u where id = ${u}`
  )[0]!;
const episodios = async (vu: string) =>
  (
    await fx<{ n: number }[]>`select count(*)::int as n from condomifacil.episodio_moradia
      where vinculo_unidade_id = ${vu}`
  )[0]!.n;
const encerradoEm = async (contrato: string) =>
  (
    await su<{ em: string | null }[]>`select (encerrado_em at time zone ${FUSO})::text as em
      from condomifacil.contrato_locacao where id = ${contrato}`
  )[0]!.em;
const fimDoVinculo = async (vu: string) =>
  (
    await su<{ em: Date | null }[]>`select fim as em from condomifacil.vinculo_unidade
      where id = ${vu}`
  )[0]!.em;
const auditorias = async (c: string) =>
  (
    await su<{ acao: string }[]>`select acao from condomifacil.auditoria
      where condominio_id = ${c}`
  )
    .map((l) => l.acao)
    .sort();

/** Unidades que a pessoa acessa pela API, hoje. */
async function acesso(p: { email: string }) {
  const pessoa = { ...p } as Pessoa;
  const r = await request(app.getHttpServer())
    .get('/v1/eu/contextos')
    .set('Authorization', `Bearer ${await token(pessoa)}`);
  return (ok(r).dados as { unidades: { unidade_id: string }[] }[]).flatMap((c) =>
    c.unidades.map((u) => u.unidade_id),
  );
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

/** Residida pelo proprietário com um dependente dele. */
async function residida(s: { c: string; p: Pessoa }) {
  const dono = await pessoa(s.c);
  const filho = await pessoa(s.c);
  const u = await unidade(s.c, 'residida_pelo_proprietario');
  const vu = randomUUID();
  const dep = randomUUID();
  await fx.begin(async (tx) => {
    await tx`insert into condomifacil.vinculo_unidade
        (id, condominio_id, vinculo_condominio_id, unidade_id, tipo, inicio)
      values (${vu}, ${s.c}, ${dono.vinculo}, ${u}, 'proprietario_representante', ${DESDE})`;
    await tx`insert into condomifacil.vinculo_unidade
        (id, condominio_id, vinculo_condominio_id, unidade_id, tipo, inicio, responsavel_vinculo_id)
      values (${dep}, ${s.c}, ${filho.vinculo}, ${u}, 'dependente', ${DESDE}, ${vu})`;
    for (const v of [vu, dep]) {
      await tx`insert into condomifacil.episodio_moradia (condominio_id, vinculo_unidade_id, inicio)
        values (${s.c}, ${v}, ${DESDE})`;
    }
    await tx`insert into condomifacil.habilitacao_unidade
        (condominio_id, unidade_id, vinculo_unidade_id, inicio, registrado_por_id)
      values (${s.c}, ${u}, ${vu}, ${DESDE}, ${s.p.id})`;
    await tx`update condomifacil.unidade set regularizacao_pendente = false where id = ${u}`;
  });
  return { u, vu, dep, dono, filho };
}

const pick = ({ nome, email }: { nome: string; email: string }) => ({ nome, email });
/** Proprietário não residente da unidade; devolve o vínculo com ela. */
async function criarDono(s: { c: string }, u: string) {
  const dono = await pessoa(s.c);
  const id = randomUUID();
  await fx`insert into condomifacil.vinculo_unidade
      (id, condominio_id, vinculo_condominio_id, unidade_id, tipo, inicio)
    values (${id}, ${s.c}, ${dono.vinculo}, ${u}, 'proprietario_representante', ${DESDE})`;
  return id;
}

// ---- testes ----
describe.each(['administradora', 'autogestao'] as const)('caminho feliz: %s', (perfil) => {
  test('do contrato ao retorno do proprietário, conforme o contrato da API', async () => {
    const s = await cenario(perfil);
    const casa = await residida(s);
    const inquilino = await conta('Qwxk Inquilino Ficticio');
    const filho = await conta();
    expect(await acesso(casa.filho)).toEqual([casa.u]);

    const c = conforme(
      perfil,
      'CadastrarContratoDeLocacao',
      201,
      await cadastrar(
        s,
        casa.u,
        contratoDe({ inquilino: pick(inquilino), dependentes: [pick(filho)] }),
      ),
    );
    expect(c).toMatchObject({
      unidade_id: casa.u,
      inquilino_nome: inquilino.nome,
      inicio_contratual: dia(-10),
      fim_contratual: dia(100),
      versao_numero: 1,
      encerrado_em: null,
    });
    const linhas = await abertos(casa.u);
    expect(linhas.map((l) => l.tipo)).toEqual([
      'dependente',
      'dependente',
      'inquilino',
      'proprietario_representante',
    ]);
    const vu = linhas.find((l) => l.tipo === 'inquilino')!;
    expect(c.inquilino_vinculo_id).toBe(vu.vc);
    expect(await estado(casa.u)).toEqual({ s: 'alugada', p: false, h: vu.id, episodios: 2 });
    expect(await acesso(inquilino)).toEqual([casa.u]);
    expect(await acesso(filho)).toEqual([casa.u]);
    // D14: o dependente do proprietário perde o acesso, sem perder o vínculo.
    expect(await acesso(casa.filho)).toEqual([]);

    const lista = conforme(
      perfil,
      'ListarContratosDeLocacao',
      200,
      await s.get(`/contratos-de-locacao?unidade_id=${casa.u}`),
    );
    expect(lista.dados).toEqual([c]);

    const renovado = conforme(
      perfil,
      'RenovarContratoDeLocacao',
      200,
      // O campo saiu do contrato: um cliente antigo que ainda o envie é atendido, sem gravá-lo.
      await s.post(`/contratos-de-locacao/${c.id}/renovacao`, {
        fim_contratual: dia(400),
        motivo: 'Texto livre fictício',
      }),
    );
    expect(renovado).toEqual({ ...c, fim_contratual: dia(400), versao_numero: 2 });
    expect(await motivos(s.c, 'contrato.renovar')).toEqual([null]);
    expect(
      await su`select motivo from condomifacil.versao_locacao
        where contrato_locacao_id = ${c.id} and numero = 2`,
    ).toEqual([{ motivo: null }]);
    expect(ok(await renovar(s, c.id, null)).fim_contratual).toBeNull();

    const m = conforme(perfil, 'RegistrarMudancaDeMorador', 201, await mudanca(s, casa.u, vu.id));
    expect(m).toEqual({
      unidade_id: casa.u,
      acesso_desativado: true,
      reservas_futuras_canceladas: 0,
      visitas_recorrentes_encerradas: 0,
      unidade_sem_morador_habilitado: true,
    });
    // D4 e D11: corta na hora, com o dependente, e encerra o contrato no dia.
    expect(await acesso(inquilino)).toEqual([]);
    expect(await acesso(filho)).toEqual([]);
    expect(await estado(casa.u)).toEqual({ s: 'alugada', p: true, h: null, episodios: 0 });
    expect(ok(await s.get('/contratos-de-locacao')).dados[0].encerrado_em).toBe(dia(0));
    const [vc] = await su`select fim from condomifacil.vinculo_condominio where id = ${vu.vc}`;
    expect(vc!.fim).not.toBeNull();

    const r = conforme(
      perfil,
      'RegistrarRetornoDoProprietario',
      200,
      await retorno(s, casa.u, casa.vu),
    );
    expect(r.morador_habilitado.vinculo_unidade_id).toBe(casa.vu);
    expect(await estado(casa.u)).toEqual({
      s: 'residida_pelo_proprietario',
      p: false,
      h: casa.vu,
      episodios: 2,
    });
    // RN-CD-25: período novo, sem reabrir o anterior.
    expect([await episodios(casa.vu), await episodios(casa.dep)]).toEqual([2, 2]);
    expect(await acesso(casa.filho)).toEqual([casa.u]);

    // O proprietário sai e entra de novo pelo pré-cadastro: fica pendente até ser habilitado.
    ok(await mudanca(s, casa.u, casa.vu), 201);
    expect(await estado(casa.u)).toMatchObject({ p: true, h: null, episodios: 0 });
    ok(
      await s.post('/pre-cadastros', {
        ...pick(casa.dono),
        tipo: 'morador',
        unidade_id: casa.u,
        tipo_vinculo: 'proprietario_representante',
      }),
      201,
    );
    const [novo] = await abertos(casa.u);
    const h = conforme(
      perfil,
      'DefinirMoradorHabilitado',
      200,
      await habilitar(s, casa.u, novo!.id),
    );
    expect(h.morador_habilitado.vinculo_unidade_id).toBe(novo!.id);
    expect(await estado(casa.u)).toMatchObject({ p: false, h: novo!.id, episodios: 1 });
    const antes = await auditorias(s.c);
    expect(ok(await habilitar(s, casa.u, novo!.id))).toEqual(h);
    expect(ok(await retorno(s, casa.u, novo!.id))).toEqual(h);
    expect(await auditorias(s.c)).toEqual(antes);

    const d = conforme(perfil, 'MarcarUnidadeDesocupada', 200, await desocupar(s, casa.u));
    expect(d).toMatchObject({ situacao_ocupacao: 'desocupada', morador_habilitado: null });
    expect(await estado(casa.u)).toEqual({ s: 'desocupada', p: false, h: null, episodios: 0 });
    // O vínculo do proprietário continua, como não residente.
    expect((await abertos(casa.u)).map((l) => l.id)).toEqual([novo!.id]);
    const depois = await auditorias(s.c);
    expect(ok(await desocupar(s, casa.u))).toEqual(d);
    expect(await auditorias(s.c)).toEqual(depois);
  });

  test('os ids da lista registram a saída do dependente e o retorno do proprietário', async () => {
    const s = await cenario(perfil);
    const casa = await residida(s);
    ok(await desocupar(s, casa.u));
    const lista = ok(await s.get('/vinculos?limite=100')).dados as {
      id: string;
      unidades: { vinculo_unidade_id: string }[];
    }[];
    const daLista = (p: Pessoa) =>
      lista.find((v) => v.id === p.vinculo)!.unidades[0]!.vinculo_unidade_id;
    ok(await mudanca(s, casa.u, daLista(casa.filho)), 201);
    ok(await retorno(s, casa.u, daLista(casa.dono)));
    expect((await abertos(casa.u)).map((l) => l.id)).toEqual([casa.vu]);
    expect(await estado(casa.u)).toMatchObject({ s: 'residida_pelo_proprietario', h: casa.vu });
  });

  test('motivo da mudança é código de lista fechada, opcional', async () => {
    const s = await cenario(perfil);
    const a = await alugada(s, null);
    const casa = await residida(s);
    const livre = await mudancaCom(s, a.u, a.vu, 'Texto livre fictício');
    expect([livre.status, campos(livre)]).toEqual([400, expect.arrayContaining(['motivo'])]);
    expect(await auditorias(s.c)).toEqual([]);
    expect(await fimDoVinculo(a.vu)).toBeNull();
    ok(await mudancaCom(s, a.u, a.dep, 'cadastro_errado'), 201);
    ok(await mudancaCom(s, a.u, a.vu, null), 201);
    ok(await mudanca(s, casa.u, casa.dep), 201);
    expect(await motivos(s.c, 'unidade.registrar_mudanca')).toEqual([
      'cadastro_errado',
      null,
      null,
    ]);
  });

  test('motivo do encerramento é código de lista fechada, opcional', async () => {
    const s = await cenario(perfil);
    const [a, b, c] = [await alugada(s, null), await alugada(s, null), await alugada(s, null)];
    const livre = await encerrar(s, a.contrato, dia(0), { motivo: 'Texto livre fictício' });
    expect([livre.status, campos(livre)]).toEqual([400, expect.arrayContaining(['motivo'])]);
    expect(await auditorias(s.c)).toEqual([]);
    expect(await encerradoEm(a.contrato)).toBeNull();
    ok(await encerrar(s, a.contrato, dia(0), { motivo: 'saida_antecipada' }));
    ok(await encerrar(s, b.contrato, dia(0), { motivo: null }));
    ok(await encerrar(s, c.contrato, dia(0)));
    expect(await motivos(s.c, 'contrato.encerrar')).toEqual(['saida_antecipada', null, null]);
  });

  test('encerramento mantém o inquilino habilitado e com acesso na carência', async () => {
    const s = await cenario(perfil);
    const casa = await residida(s);
    const inquilino = await conta();
    const c = ok(await cadastrar(s, casa.u, contratoDe({ inquilino: pick(inquilino) })), 201);
    const e = conforme(perfil, 'EncerrarContratoDeLocacao', 200, await encerrar(s, c.id, dia(-1)));
    expect(e.encerrado_em).toBe(dia(-1));
    // Virada de dia: grava o início do dia seguinte no fuso do condomínio.
    expect(await encerradoEm(c.id)).toBe(meiaNoite(dia(0)));
    expect(await acesso(inquilino)).toEqual([casa.u]);
    expect((await estado(casa.u)).s).toBe('alugada');
  });
});

describe('recusas', () => {
  test('morador habilitado: desocupada, vínculo errado e data futura', async () => {
    const s = await cenario();
    const casa = await residida(s);
    const vaga = await unidade(s.c);
    expect(erro(await habilitar(s, vaga, casa.vu))).toEqual([
      422,
      'UNIDADE_DESOCUPADA_SEM_MORADOR_HABILITADO',
      'Unidade desocupada não tem morador habilitado. Cadastre o inquilino ou o retorno do proprietário primeiro.',
    ]);
    const a = await alugada(s, null);
    for (const vu of [casa.dep, a.vu, randomUUID()]) {
      const r = await habilitar(s, casa.u, vu);
      expect([r.status, campos(r)]).toEqual([400, ['vinculo_unidade_id']]);
    }
    const futura = await habilitar(s, casa.u, casa.vu, {
      inicio: new Date(Date.now() + 3_600_000).toISOString(),
    });
    expect(erro(futura)).toEqual([422, 'DATA_FUTURA_NAO_PERMITIDA', 'A data não pode ser futura.']);
    expect(await auditorias(s.c)).toEqual([]);
  });

  test('mudança: já saiu, data futura, antes do contrato e vínculo de outra unidade', async () => {
    const s = await cenario();
    const casa = await residida(s);
    const a = await alugada(s, null);
    const fora = await mudanca(s, a.u, casa.vu);
    expect([fora.status, campos(fora)]).toEqual([400, ['vinculo_unidade_id']]);
    const futura = new Date(Date.now() + 3_600_000).toISOString();
    expect((await mudanca(s, casa.u, casa.vu, futura)).body.codigo).toBe(
      'DATA_FUTURA_NAO_PERMITIDA',
    );
    expect(erro(await mudanca(s, a.u, a.vu, '2024-12-31T12:00:00-03:00'))).toEqual([
      422,
      'CONTRATO_DATAS_INVALIDAS',
      'A data de saída não pode ser anterior à de início do contrato.',
    ]);
    // Dependente sozinho não mexe no habilitado.
    expect(ok(await mudanca(s, casa.u, casa.dep), 201).unidade_sem_morador_habilitado).toBe(false);
    expect(erro(await mudanca(s, casa.u, casa.dep))).toEqual([
      409,
      'VINCULO_ESTADO_INVALIDO',
      'Este morador já saiu da unidade.',
    ]);
    expect(await estado(a.u)).toMatchObject({ h: a.vu, episodios: 2 });
  });

  test('mudança de quem a D6 acabou de tirar: 409 e a saída fica gravada', async () => {
    const s = await cenario();
    const a = await alugada(s, dia(-30));
    expect((await mudanca(s, a.u, a.vu)).body.codigo).toBe('VINCULO_ESTADO_INVALIDO');
    expect(await estado(a.u)).toMatchObject({ s: 'desocupada', h: null });
    expect(await auditorias(s.c)).toEqual(['locacao.saida_por_carencia']);
  });

  test('contrato vigente impede desocupar, retornar e cadastrar outro', async () => {
    const s = await cenario();
    const a = await alugada(s, dia(1));
    const dono = await criarDono(s, a.u);
    expect(erro(await desocupar(s, a.u))).toEqual([
      422,
      'UNIDADE_COM_CONTRATO_ATIVO',
      'Encerre o contrato de locação antes de marcar a unidade como desocupada.',
    ]);
    expect(erro(await retorno(s, a.u, dono))).toEqual([
      422,
      'UNIDADE_COM_INQUILINO_ATIVO',
      'Encerre o contrato do inquilino antes do retorno do proprietário.',
    ]);
    expect(erro(await cadastrar(s, a.u, contratoDe()))).toEqual([
      409,
      'CONTRATO_ATIVO_JA_EXISTE',
      'Esta unidade já tem um contrato de locação ativo.',
    ]);
    const r = await retorno(s, a.u, a.vu);
    expect([r.status, campos(r)]).toEqual([400, ['vinculo_unidade_id']]);
  });

  test('cadastro: datas, e-mail repetido e quem já está na unidade', async () => {
    const s = await cenario();
    const casa = await residida(s);
    const antes = await abertos(casa.u);
    expect(erro(await cadastrar(s, casa.u, contratoDe({ fim_contratual: dia(-11) })))).toEqual([
      422,
      'CONTRATO_DATAS_INVALIDAS',
      'A data de fim do contrato não pode ser anterior à de início.',
    ]);
    const eu = gente();
    const repetido = await cadastrar(
      s,
      casa.u,
      contratoDe({ inquilino: eu, dependentes: [{ ...eu, email: eu.email.toUpperCase() }] }),
    );
    expect([repetido.status, campos(repetido)]).toEqual([400, ['dependentes.0.email']]);
    for (const extra of [{ inquilino: pick(casa.dono) }, { dependentes: [pick(casa.filho)] }]) {
      expect((await cadastrar(s, casa.u, contratoDe(extra))).body.codigo).toBe(
        'CONFLITO_DADO_ALTERADO',
      );
    }
    expect(
      (await cadastrar(s, casa.u, contratoDe({ inicio_contratual: '2026-02-30' }))).status,
    ).toBe(400);
    expect(await abertos(casa.u)).toEqual(antes);
    expect(await estado(casa.u)).toMatchObject({ s: 'residida_pelo_proprietario', h: casa.vu });
    expect(await auditorias(s.c)).toEqual([]);
  });

  test('renovar: encerrado, carência vencida e datas', async () => {
    const s = await cenario();
    const a = await alugada(s, dia(-1));
    const passado = await renovar(s, a.contrato, dia(-1));
    expect(erro(passado)).toEqual([
      422,
      'CONTRATO_DATAS_INVALIDAS',
      'A nova data de fim não pode estar no passado.',
    ]);
    expect((await renovar(s, a.contrato, '2024-12-31')).body.mensagem).toBe(
      'A data de fim do contrato não pode ser anterior à de início.',
    );
    // D12: vencido dentro da carência se renova.
    expect(ok(await renovar(s, a.contrato, dia(30))).versao_numero).toBe(2);

    const velho = await alugada(s, dia(-30));
    expect(erro(await renovar(s, velho.contrato, dia(30)))).toEqual([
      409,
      'CONTRATO_ESTADO_INVALIDO',
      'O prazo para renovar este contrato terminou. Cadastre um contrato novo.',
    ]);
    expect(await encerradoEm(velho.contrato)).toBeNull();

    ok(await encerrar(s, a.contrato, dia(0)));
    for (const r of [
      await renovar(s, a.contrato, dia(60)),
      await encerrar(s, a.contrato, dia(0)),
    ]) {
      expect(erro(r)).toEqual([409, 'CONTRATO_ESTADO_INVALIDO', 'Este contrato já foi encerrado.']);
    }
  });

  test('encerrar: data futura e anterior ao início', async () => {
    const s = await cenario();
    const a = await alugada(s, null);
    expect((await encerrar(s, a.contrato, dia(1))).body.codigo).toBe('DATA_FUTURA_NAO_PERMITIDA');
    expect(erro(await encerrar(s, a.contrato, '2024-12-31'))).toEqual([
      422,
      'CONTRATO_DATAS_INVALIDAS',
      'A data de encerramento não pode ser anterior à de início do contrato.',
    ]);
    // No próprio dia: grava o instante atual, lido como hoje.
    expect(ok(await encerrar(s, a.contrato, dia(0))).encerrado_em).toBe(dia(0));
  });
});

describe('carência e contrato vencido', () => {
  test('D10 e D5: desocupar encerra no vencimento e corta a carência agora', async () => {
    const s = await cenario();
    const a = await alugada(s, dia(-1));
    expect(await acesso(a.inquilino)).toEqual([a.u]);
    ok(await desocupar(s, a.u));
    expect(await encerradoEm(a.contrato)).toBe(meiaNoite(dia(-1)));
    expect(await abertos(a.u)).toEqual([]);
    expect(await estado(a.u)).toEqual({ s: 'desocupada', p: false, h: null, episodios: 0 });
    expect(Date.now() - (await fimDoVinculo(a.vu))!.getTime()).toBeLessThan(60_000);
    expect(await acesso(a.inquilino)).toEqual([]);
  });

  test('retorno e contrato novo durante a carência; o mesmo inquilino mantém o vínculo', async () => {
    const s = await cenario();
    const a = await alugada(s, dia(-1));
    const dono = await criarDono(s, a.u);
    ok(await retorno(s, a.u, dono));
    expect((await abertos(a.u)).map((l) => l.id)).toEqual([dono]);
    expect(await encerradoEm(a.contrato)).toBe(meiaNoite(dia(-1)));

    const b = await alugada(s, dia(-1));
    const c = ok(
      await cadastrar(
        s,
        b.u,
        contratoDe({ inquilino: pick(b.inquilino), dependentes: [pick(b.filho)] }),
      ),
      201,
    );
    expect(c.inquilino_vinculo_id).toBe(b.inquilino.vinculo);
    expect(await encerradoEm(b.contrato)).toBe(meiaNoite(dia(-1)));
    expect((await abertos(b.u)).map((l) => l.id)).not.toContain(b.vu);
    expect(await estado(b.u)).toMatchObject({ s: 'alugada', p: false, episodios: 2 });
    const [v] = await su`select fim from condomifacil.vinculo_condominio
      where id = ${b.inquilino.vinculo}`;
    expect(v!.fim).toBeNull();
    const lista = ok(await s.get(`/contratos-de-locacao?unidade_id=${b.u}&limite=1`));
    const resto = ok(
      await s.get(
        `/contratos-de-locacao?unidade_id=${b.u}&limite=1&cursor=${lista.paginacao.proximo_cursor}`,
      ),
    );
    expect([lista.dados[0].id, resto.dados[0].id, resto.paginacao.tem_mais]).toEqual([
      c.id,
      b.contrato,
      false,
    ]);
  });

  test('D13 e D6: encerrar já além da carência grava a saída na mesma ação', async () => {
    const s = await cenario();
    const a = await alugada(s, null);
    expect(ok(await encerrar(s, a.contrato, dia(-20))).encerrado_em).toBe(dia(-20));
    expect(await estado(a.u)).toEqual({ s: 'desocupada', p: false, h: null, episodios: 0 });
    expect(await auditorias(s.c)).toEqual(['contrato.encerrar', 'locacao.saida_por_carencia']);
    // Vencido há muito e encerrado com atraso: conta o vencimento.
    const b = await alugada(s, dia(-30));
    expect(ok(await encerrar(s, b.contrato, dia(-2))).encerrado_em).toBe(dia(-2));
    expect(await estado(b.u)).toMatchObject({ s: 'desocupada' });
    expect(await acesso(b.inquilino)).toEqual([]);
  });

  test('D11 e D16: a mudança encerra o contrato no dia da saída ou no do vencimento', async () => {
    const s = await cenario();
    const a = await alugada(s, null);
    // 23h30 no condomínio já é o dia seguinte em UTC.
    ok(await mudanca(s, a.u, a.vu, `${dia(-3)}T23:30:00-03:00`), 201);
    expect(await encerradoEm(a.contrato)).toBe(meiaNoite(dia(-2)));
    expect(ok(await s.get(`/contratos-de-locacao?unidade_id=${a.u}`)).dados[0].encerrado_em).toBe(
      dia(-3),
    );
    const b = await alugada(s, dia(-3));
    ok(await mudanca(s, b.u, b.vu, `${dia(-1)}T12:00:00-03:00`), 201);
    expect(await encerradoEm(b.contrato)).toBe(meiaNoite(dia(-3)));
    expect((await fimDoVinculo(b.vu))!.toISOString()).toBe(
      new Date(`${dia(-1)}T12:00:00-03:00`).toISOString(),
    );
    expect(await fimDoVinculo(b.dep)).toEqual(await fimDoVinculo(b.vu));
  });

  test('datas passadas no retorno não sobrepõem o que veio antes', async () => {
    const s = await cenario();
    const casa = await residida(s);
    ok(await desocupar(s, casa.u, `${dia(-5)}T12:00:00-03:00`));
    const antiga = `${dia(-40)}T12:00:00-03:00`;
    const r = ok(await retorno(s, casa.u, casa.vu, { inicio: antiga }));
    expect(r.morador_habilitado.inicio).toBe(new Date(`${dia(-5)}T12:00:00-03:00`).toISOString());
    // Desocupar antes do início da linha não a deixa negativa.
    ok(await desocupar(s, casa.u, antiga));
    ok(await retorno(s, casa.u, casa.vu, { inicio: `${dia(-1)}T12:00:00-03:00` }));
  });

  test('retorno com data anterior à saída do inquilino: moradia começa com a habilitação', async () => {
    const s = await cenario();
    const a = await alugada(s, dia(-1));
    const dono = await criarDono(s, a.u);
    const filho = await pessoa(s.c);
    await fx`insert into condomifacil.vinculo_unidade
        (condominio_id, vinculo_condominio_id, unidade_id, tipo, inicio, responsavel_vinculo_id)
      values (${s.c}, ${filho.vinculo}, ${a.u}, 'dependente', ${DESDE}, ${dono})`;
    ok(await retorno(s, a.u, dono, { inicio: `${dia(-5)}T12:00:00-03:00` }));
    const inicios = await su<{ habilitado: string; inicio: string }[]>`
      select (h.inicio at time zone ${FUSO})::text as habilitado,
        (e.inicio at time zone ${FUSO})::text as inicio
      from condomifacil.episodio_moradia e
      join condomifacil.vinculo_unidade v on v.id = e.vinculo_unidade_id
      join condomifacil.habilitacao_unidade h on h.unidade_id = v.unidade_id and h.fim is null
      where v.unidade_id = ${a.u} and e.fim is null`;
    const saida = meiaNoite(dia(-1));
    expect([...inicios]).toEqual([
      { habilitado: saida, inicio: saida },
      { habilitado: saida, inicio: saida },
    ]);
  });
});

describe('datas do cadastro de contrato (decisão de 27/12/2026)', () => {
  test('início amanhã é recusado sem gravar; hoje é aceito e a mudança desfaz na hora', async () => {
    const s = await cenario();
    const casa = await residida(s);
    const antes = [await abertos(casa.u), await estado(casa.u)];
    const inquilino = gente();
    const amanha = contratoDe({ inquilino, inicio_contratual: dia(1) });
    expect(erro(await cadastrar(s, casa.u, amanha))).toEqual([
      422,
      'DATA_FUTURA_NAO_PERMITIDA',
      'A data não pode ser futura.',
    ]);
    expect([await abertos(casa.u), await estado(casa.u)]).toEqual(antes);
    expect(await auditorias(s.c)).toEqual([]);
    const [gravado] = await su`select
      (select count(*)::int from condomifacil.contrato_locacao where condominio_id = ${s.c}) as c,
      (select count(*)::int from condomifacil.evento_saida where condominio_id = ${s.c}) as e`;
    expect(gravado).toEqual({ c: 0, e: 0 });

    ok(await cadastrar(s, casa.u, contratoDe({ inicio_contratual: dia(0) })), 201);
    const vu = (await abertos(casa.u)).find((l) => l.tipo === 'inquilino')!;
    ok(await mudanca(s, casa.u, vu.id), 201);
    expect((await abertos(casa.u)).map((l) => l.id)).not.toContain(vu.id);
    expect(await estado(casa.u)).toMatchObject({ h: null, episodios: 0 });
    ok(await cadastrar(s, casa.u, contratoDe()), 201);
  });

  test('fim ontem é recusado sem gravar; fim hoje é aceito', async () => {
    const s = await cenario();
    const u = await unidade(s.c);
    expect(erro(await cadastrar(s, u, contratoDe({ fim_contratual: dia(-1) })))).toEqual([
      422,
      'CONTRATO_DATAS_INVALIDAS',
      'A data de fim do contrato não pode estar no passado.',
    ]);
    expect(await abertos(u)).toEqual([]);
    expect(await auditorias(s.c)).toEqual([]);
    const c = ok(await cadastrar(s, u, contratoDe({ fim_contratual: dia(0) })), 201);
    expect(c.fim_contratual).toBe(dia(0));
  });

  // UTC+14 e UTC-11: o "hoje" dos dois nunca é o mesmo dia, em qualquer hora do teste.
  test('hoje é o dia no fuso do condomínio, e o reenvio em outro dia não é recusado', async () => {
    const [adiante, atras] = ['Pacific/Kiritimati', 'Pacific/Pago_Pago'];
    const hojeEm = (timeZone: string) =>
      new Intl.DateTimeFormat('en-CA', { timeZone }).format(Date.now());
    const s = await cenario();
    const fuso = (f: string) =>
      fx`update condomifacil.condominio set fuso_horario = ${f} where id = ${s.c}`;
    const u = await unidade(s.c);
    const corpo = contratoDe({ inicio_contratual: hojeEm(adiante), fim_contratual: null });
    await fuso(atras);
    expect((await cadastrar(s, u, corpo)).body.codigo).toBe('DATA_FUTURA_NAO_PERMITIDA');
    await fuso(adiante);
    const passado = contratoDe({ fim_contratual: hojeEm(atras) });
    expect((await cadastrar(s, u, passado)).body.codigo).toBe('CONTRATO_DATAS_INVALIDAS');
    const chave = randomUUID();
    const um = ok(await cadastrar(s, u, corpo, chave), 201);
    await fuso(atras);
    expect(ok(await cadastrar(s, u, corpo, chave), 201)).toEqual(um);
  });
});

describe('simultâneos, reenvio e dados pessoais', () => {
  test('dois contratos na mesma unidade: um só', async () => {
    const s = await cenario();
    const u = await unidade(s.c);
    await token(s.p);
    const rs = await juntos([
      () => cadastrar(s, u, contratoDe()),
      () => cadastrar(s, u, contratoDe()),
    ]);
    expect(rs.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(rs.find((r) => r.status === 409)!.body.codigo).toBe('CONTRATO_ATIVO_JA_EXISTE');
    expect(await abertos(u)).toHaveLength(1);
  });

  test('duas trocas de habilitado na mesma unidade: a segunda é conflito', async () => {
    const s = await cenario();
    const casa = await residida(s);
    await fx.begin(async (tx) => {
      await tx`update condomifacil.habilitacao_unidade set fim = now() where unidade_id = ${casa.u}`;
      await tx`update condomifacil.unidade set regularizacao_pendente = true where id = ${casa.u}`;
    });
    await token(s.p);
    const rs = await juntos([
      () => habilitar(s, casa.u, casa.vu),
      () => habilitar(s, casa.u, casa.vu),
    ]);
    expect(rs.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(rs.find((r) => r.status === 409)!.body.codigo).toBe('CONFLITO_DADO_ALTERADO');
  });

  // O "agora" do pré-cadastro tem de ser lido depois do bloqueio: antes dele, o período novo
  // começaria dentro do que a outra ação acabou de encerrar (500).
  test('pré-cadastro que espera o bloqueio da unidade não sobrepõe a moradia encerrada', async () => {
    const s = await cenario();
    const casa = await residida(s);
    await token(s.p);
    const obs = conectar(amb, 'postgres', BANCO);
    let pedido: Promise<request.Response> | undefined;
    atrasoMs = 50;
    try {
      await fx.begin(async (tx) => {
        await tx`select id from condomifacil.unidade where id = ${casa.u} for update`;
        pedido = s.post('/pre-cadastros', {
          ...pick(casa.filho),
          tipo: 'morador',
          unidade_id: casa.u,
          tipo_vinculo: 'dependente',
          responsavel_vinculo_unidade_id: casa.vu,
        });
        void pedido.then(() => {});
        for (let i = 0; ; i++) {
          const [r] = await obs<[{ n: number }]>`select count(*)::int as n from pg_stat_activity
            where datname = ${BANCO} and wait_event_type = 'Lock'`;
          if (r.n >= 1) break;
          if (i === 200) throw new Error('o pré-cadastro não esperou a unidade');
          await new Promise((feito) => setTimeout(feito, 25));
        }
        await tx`update condomifacil.episodio_moradia set fim = clock_timestamp()
          where vinculo_unidade_id = ${casa.dep}`;
        await tx`update condomifacil.vinculo_unidade set fim = clock_timestamp()
          where id = ${casa.dep}`;
      });
    } finally {
      await obs.end();
      await pedido?.catch(() => {});
      atrasoMs = 0;
    }
    ok(await pedido!, 201);
    expect((await estado(casa.u)).episodios).toBe(2);
  });

  /** A mesma pessoa como dependente em outra unidade residida. */
  async function tambemEm(s: Cenario, casa: { vu: string; u: string }, vc: string) {
    const id = randomUUID();
    await fx`insert into condomifacil.vinculo_unidade
        (id, condominio_id, vinculo_condominio_id, unidade_id, tipo, inicio, responsavel_vinculo_id)
      values (${id}, ${s.c}, ${vc}, ${casa.u}, 'dependente', ${DESDE}, ${casa.vu})`;
    return id;
  }
  const lacos = async (vc: string) =>
    (
      await su<{ encerrado: boolean; unidades: number }[]>`
        select fim is not null as encerrado, (select count(*)::int
          from condomifacil.vinculo_unidade v
          where v.vinculo_condominio_id = c.id and v.fim is null) as unidades
        from condomifacil.vinculo_condominio c where id = ${vc}`
    )[0];

  test('pré-cadastro em uma unidade e saída em outra: o vínculo com o condomínio fica', async () => {
    const s = await cenario();
    const casa = await residida(s);
    const vaga = await unidade(s.c);
    await token(s.p);
    const rs = await juntos([
      () =>
        s.post('/pre-cadastros', {
          ...pick(casa.filho),
          tipo: 'morador',
          unidade_id: vaga,
          tipo_vinculo: 'proprietario_representante',
        }),
      () => mudanca(s, casa.u, casa.dep),
    ]);
    expect(rs.map((r) => r.status)).toEqual([201, 201]);
    expect(await lacos(casa.filho.vinculo)).toEqual({ encerrado: false, unidades: 1 });
  });

  test('duas saídas da mesma pessoa em unidades diferentes encerram o vínculo', async () => {
    const s = await cenario();
    const um = await residida(s);
    const dois = await residida(s);
    const la = await tambemEm(s, dois, um.filho.vinculo);
    await token(s.p);
    const rs = await juntos([() => mudanca(s, um.u, um.dep), () => mudanca(s, dois.u, la)]);
    expect(rs.map((r) => r.status)).toEqual([201, 201]);
    expect(await lacos(um.filho.vinculo)).toEqual({ encerrado: true, unidades: 0 });
  });

  test('inquilinos vencidos trocam de unidade em pedidos simultâneos, sem deadlock', async () => {
    const s = await cenario();
    const a = await alugada(s, dia(-30));
    const b = await alugada(s, dia(-30));
    await token(s.p);
    const rs = await juntos([
      () => cadastrar(s, a.u, contratoDe({ inquilino: pick(b.inquilino) })),
      () => cadastrar(s, b.u, contratoDe({ inquilino: pick(a.inquilino) })),
    ]);
    expect(rs.map((r) => r.status)).toEqual([201, 201]);
    for (const p of [a.inquilino, b.inquilino]) {
      const [l] = await su<{ n: number }[]>`select count(*)::int as n
        from condomifacil.vinculo_unidade v
        join condomifacil.vinculo_condominio c on c.id = v.vinculo_condominio_id
        where c.usuario_id = ${p.id} and v.fim is null and c.fim is null`;
      expect(l!.n).toBe(1);
    }
  });

  test('repetir a mudança que a D6 recusou devolve o mesmo 409, sem novo efeito', async () => {
    const s = await cenario();
    const a = await alugada(s, dia(-30));
    const chave = randomUUID();
    const saida = agoraIso();
    const primeira = await mudanca(s, a.u, a.vu, saida, chave);
    const antes = [await estado(a.u), await fimDoVinculo(a.vu), await auditorias(s.c)];
    const segunda = await mudanca(s, a.u, a.vu, saida, chave);
    for (const r of [primeira, segunda]) {
      expect([r.status, r.body.codigo]).toEqual([409, 'VINCULO_ESTADO_INVALIDO']);
    }
    expect([await estado(a.u), await fimDoVinculo(a.vu), await auditorias(s.c)]).toEqual(antes);
  });

  test('renovar e encerrar o mesmo contrato ao mesmo tempo: estado coerente', async () => {
    const s = await cenario();
    const a = await alugada(s, dia(30));
    await token(s.p);
    const [r, e] = await juntos([
      () => renovar(s, a.contrato, dia(60)),
      () => encerrar(s, a.contrato, dia(0)),
    ]);
    // Encerrar sempre vale; renovar só se pegou a unidade antes.
    expect(e!.status, JSON.stringify(e!.body)).toBe(200);
    expect([200, 409]).toContain(r!.status);
    if (r!.status === 409) expect(r!.body.codigo).toBe('CONTRATO_ESTADO_INVALIDO');
    const [c] = ok(await s.get(`/contratos-de-locacao?unidade_id=${a.u}`)).dados;
    expect([c.encerrado_em, c.versao_numero]).toEqual([dia(0), r!.status === 200 ? 2 : 1]);
  });

  test('reenvio com a mesma chave não repete; nome e e-mail só no banco da pessoa', async () => {
    log.length = 0;
    const s = await cenario();
    const u = await unidade(s.c);
    const corpo = contratoDe({ dependentes: [gente()] });
    const chave = randomUUID();
    const um = ok(await cadastrar(s, u, corpo, chave), 201);
    expect(ok(await cadastrar(s, u, corpo, chave), 201)).toEqual(um);
    expect((await cadastrar(s, u, contratoDe(), chave)).body.codigo).toBe(
      'CHAVE_DE_IDEMPOTENCIA_REUTILIZADA',
    );
    const [vu] = (await abertos(u)).filter((l) => l.tipo === 'inquilino');
    const saida = agoraIso();
    const m = randomUUID();
    const primeira = ok(await mudanca(s, u, vu!.id, saida, m), 201);
    expect(ok(await mudanca(s, u, vu!.id, saida, m), 201)).toEqual(primeira);
    expect(await auditorias(s.c)).toEqual(['contrato.cadastrar', 'unidade.registrar_mudanca']);
    const tudo = await su`select
      (select jsonb_agg(to_jsonb(x)) from condomifacil.auditoria x
        where condominio_id = ${s.c})::text as a,
      (select jsonb_agg(to_jsonb(x)) from condomifacil.evento_saida x)::text as e,
      (select jsonb_agg(to_jsonb(x)) from condomifacil.requisicao_idempotente x
        where condominio_id = ${s.c})::text as r`;
    const onde = `${JSON.stringify(tudo)}${log.join('')}`.toLowerCase();
    expect(onde).not.toContain('qwxk');
    expect(onde).not.toContain('@exemplo.test');
    expect(onde).toContain(um.id);
  });

  test('contrato registra um convite por pessoa, só na primeira vez', async () => {
    const s = await cenario();
    const u = await unidade(s.c);
    const b = contratoDe({ dependentes: [gente(), gente()] });
    const chave = randomUUID();
    ok(await cadastrar(s, u, b, chave), 201);
    ok(await cadastrar(s, u, b, chave), 201);
    expect((await cadastrar(s, u, contratoDe())).status).toBe(409);
    const eventos = await su`select entidade_referencia as ref, carga_minima_restrita as carga
      from condomifacil.evento_saida
      where condominio_id = ${s.c} and tipo = 'acesso.convite_solicitado'`;
    const vinculos = (await abertos(u)).map((v) => v.vc).sort();
    expect(eventos.map((e) => e.ref).sort()).toEqual(vinculos);
    for (const e of eventos) expect(e.carga).toEqual({ vinculo_condominio_id: e.ref });
  });

  test('o cadastro de contrato gasta o limite do pré-cadastro, uma vez por pessoa', async () => {
    const outra = await criarApp('');
    try {
      const s = await cenario();
      const a = cliente('administradora', s.c, s.p, () => outra);
      const u = await unidade(s.c);
      const dependentes = Array.from({ length: 19 }, gente);
      ok(await a.post(`/unidades/${u}/contratos-de-locacao`, contratoDe({ dependentes })), 201);
      const r = await a.post('/pre-cadastros', { ...gente(), tipo: 'sindico' });
      expect([r.status, r.body.codigo]).toEqual([429, 'LIMITE_DE_TAXA_EXCEDIDO']);
    } finally {
      await outra.close();
    }
  });

  test('mais de 20 pessoas é 400 e não gasta o limite', async () => {
    const outra = await criarApp('');
    try {
      const s = await cenario();
      const a = cliente('administradora', s.c, s.p, () => outra);
      const u = await unidade(s.c);
      const com = (n: number) =>
        a.post(
          `/unidades/${u}/contratos-de-locacao`,
          contratoDe({ dependentes: Array.from({ length: n }, gente) }),
        );
      ok(await a.post('/pre-cadastros', { ...gente(), tipo: 'sindico' }), 201);
      for (const r of [await com(20), await com(20)]) {
        expect([r.status, campos(r)]).toEqual([400, ['dependentes']]);
      }
      // Restam 19 do limite de 20: os pedidos acima não contaram.
      ok(await com(18), 201);
      expect((await com(19)).status).toBe(429);
      // Acima do teto continua 400, mesmo com o limite esgotado.
      expect((await com(20)).status).toBe(400);
    } finally {
      await outra.close();
    }
  });
});

describe('acesso', () => {
  test('A não age na unidade nem no contrato de B', async () => {
    const a = await cenario();
    const b = await cenario();
    const casa = await alugada(b, null);
    const daCasa = await abertos(casa.u);
    for (const r of [
      await habilitar(a, casa.u, casa.vu),
      await mudanca(a, casa.u, casa.vu),
      await desocupar(a, casa.u),
      await retorno(a, casa.u, casa.vu),
      await cadastrar(a, casa.u, contratoDe()),
      await renovar(a, casa.contrato, null),
      await encerrar(a, casa.contrato, dia(0)),
    ]) {
      expect([r.status, r.body.codigo]).toEqual([404, 'RECURSO_NAO_ENCONTRADO']);
    }
    expect(ok(await a.get(`/contratos-de-locacao?unidade_id=${casa.u}`)).dados).toEqual([]);
    const cursor = Buffer.from(casa.contrato).toString('base64url');
    expect((await a.get(`/contratos-de-locacao?cursor=${cursor}`)).status).toBe(400);
    expect(await abertos(casa.u)).toEqual(daCasa);
    expect(await auditorias(b.c)).toEqual([]);
  });

  test('morador não usa nenhuma das oito rotas; síndico com administradora, só leitura de 403', async () => {
    const a = await cenario();
    const casa = await residida(a);
    const morando = { ...a, ...cliente('administradora', a.c, casa.dono) };
    const x = randomUUID();
    for (const r of [
      await habilitar(morando, casa.u, casa.vu),
      await mudanca(morando, casa.u, casa.vu),
      await desocupar(morando, casa.u),
      await retorno(morando, casa.u, casa.vu),
      await morando.get('/contratos-de-locacao'),
      await cadastrar(morando, casa.u, contratoDe()),
      await renovar(morando, x, null),
      await encerrar(morando, x, dia(0)),
    ]) {
      expect([r.status, r.body.codigo]).toEqual([403, 'SEM_PERMISSAO']);
    }
    await fx`insert into condomifacil.mandato
        (condominio_id, vinculo_condominio_id, funcao, inicio, registrado_por_id)
      values (${a.c}, ${casa.dono.vinculo}, 'sindico_profissional', ${DESDE}, ${a.p.id})`;
    const sindico = cliente('autogestao', a.c, casa.dono);
    expect((await sindico.get('/contratos-de-locacao')).body.codigo).toBe(
      'MODALIDADE_NAO_PERMITE_ACAO',
    );
  });
});
