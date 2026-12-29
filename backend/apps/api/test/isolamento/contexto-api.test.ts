// RM-21, item 2: guards de aceites, contexto, papel, modalidade e unidade, e comumListarContextos.
// Banco próprio e descartável; o código sob teste conecta como app_user.
import { randomUUID } from 'node:crypto';
import { Controller, Get, Req, UseGuards, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { validarComum } from '@condomifacil/shared-types';
import argon2 from 'argon2';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { conectar, senha as senhaDoPapel } from '../../db/scripts/ambiente.js';
import { cnpjFicticio } from '../../db/seeds/fixtures.js';
import { ApiComBancoModule, configurarApp } from '../../src/api.module.js';
import { lerConfig } from '../../src/compartilhado/config/config.js';
import { LoggerJson } from '../../src/compartilhado/logger/index.js';
import type { OpcoesDoBanco } from '../../src/compartilhado/tenant/index.js';
import {
  ContextoGuard,
  ContextoServico,
  Exige,
  FONTE_PAPEL_ADMINISTRADORA,
  type RequisicaoComContexto,
} from '../../src/modulos/acesso/index.js';
import { AutenticadoGuard, lerConfigAcesso } from '../../src/modulos/autenticacao/index.js';
import { amb, bancoMigrado } from './apoio.js';

const BANCO = 'condomifacil_teste_contexto_api';
const SENHA = 'senha-correta-123';

@Controller('teste')
@UseGuards(AutenticadoGuard, ContextoGuard)
class RotasDeTeste {
  @Get('sem-regra')
  semRegra() {
    return {};
  }

  @Get('morador')
  @Exige({ papeis: ['morador'], unidade: 'obrigatoria' })
  morador(@Req() r: RequisicaoComContexto) {
    return r.contexto;
  }

  @Get('proprietario')
  @Exige({ papeis: ['proprietario_nao_residente'], unidade: 'opcional' })
  proprietario(@Req() r: RequisicaoComContexto) {
    return r.contexto;
  }

  @Get('unidade')
  @Exige({ papeis: ['morador', 'proprietario_nao_residente'], unidade: 'obrigatoria' })
  unidade(@Req() r: RequisicaoComContexto) {
    return r.contexto;
  }

  @Get('suporte')
  @Exige({ papeis: ['suporte'] })
  suporte() {
    return {};
  }

  @Get('admin-plataforma')
  @Exige({ papeis: ['admin_plataforma'] })
  adminPlataforma() {
    return {};
  }

  @Get('sindico')
  @Exige({ papeis: ['sindico'] })
  sindico(@Req() r: RequisicaoComContexto) {
    return r.contexto;
  }

  @Get('substituicao')
  @Exige({ papeis: ['sindico'], semSubstituto: true })
  substituicao() {
    return {};
  }

  @Get('gestao')
  @Exige({ papeis: ['sindico'], modalidades: ['autogestao_essencial'] })
  gestao() {
    return {};
  }

  @Get('administradora')
  @Exige({ papeis: ['administradora'] })
  administradora() {
    return {};
  }
}

// Relógio controlado só quando o teste pede.
let instante: Date | null = null;
const relogio = { agora: () => instante ?? new Date() };
beforeEach(() => {
  instante = null;
});

const opcoes = (papel: 'app_user' | 'app_autenticacao'): OpcoesDoBanco => ({
  host: amb.host,
  port: amb.porta,
  database: BANCO,
  username: papel,
  password: senhaDoPapel(papel),
  max: 4,
});

const daAdministradora = new Set<string>();
let app: INestApplication;
let contextos: ContextoServico;
const fx = conectar(amb, 'fixtures', BANCO);
let hash: string;
let n = 0;

async function criarApp(administradoraDeTeste: boolean) {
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
    relogio,
    logger: new LoggerJson(() => {}),
  });
  modulo.controllers!.push(RotasDeTeste);
  let construtor = Test.createTestingModule({ imports: [modulo] });
  if (administradoraDeTeste) {
    construtor = construtor.overrideProvider(FONTE_PAPEL_ADMINISTRADORA).useValue({
      ehDaAdministradora: (_tx: unknown, usuarioId: string) =>
        Promise.resolve(daAdministradora.has(usuarioId)),
    });
  }
  const a = (await construtor.compile()).createNestApplication();
  configurarApp(
    a,
    lerConfig({ APP_ENV: 'dev', PORT: '3000', CORS_ALLOWED_ORIGINS: 'http://web.exemplo.test' }),
    new LoggerJson(() => {}),
  );
  await a.init();
  return a;
}

// ---- fixtures (papel fixtures, só em banco descartável) ----
const DESDE = '2025-01-01T00:00:00Z';
async function pessoa() {
  const email = `contexto${++n}@exemplo.test`;
  const [u] = await fx<{ id: string }[]>`
    insert into condomifacil.usuario (nome, email_normalizado, senha_hash, estado)
    values (${`Pessoa Ficticia ${n}`}, ${email}, ${hash}, 'ativo') returning id`;
  return { id: u!.id, email };
}
type Pessoa = Awaited<ReturnType<typeof pessoa>>;

async function condominio(modalidade = 'com_administradora', fuso = 'America/Manaus') {
  const id = randomUUID();
  await fx`insert into condomifacil.condominio (id, nome, documento_protegido, fuso_horario, modalidade_gestao)
    values (${id}, ${`Condomínio Fictício ${++n}`}, ${cnpjFicticio(id)}, ${fuso}, ${modalidade})`;
  return id;
}
/** Linha anterior ao RM-22, sem CNPJ nem modalidade: hoje só existe em banco que já a tinha. */
async function condominioAntigo() {
  const id = randomUUID();
  const su = conectar(amb, 'postgres', BANCO);
  try {
    await su.begin(async (tx) => {
      const restricoes = await tx<{ nome: string; def: string }[]>`
        select conname::text as nome, pg_get_constraintdef(oid) as def from pg_constraint
        where conname in ('condominio_cnpj_obrigatorio', 'condominio_modalidade_obrigatoria')`;
      expect(restricoes).toHaveLength(2);
      for (const { nome } of restricoes)
        await tx`alter table condomifacil.condominio drop constraint ${tx(nome)}`;
      await tx`insert into condomifacil.condominio (id, nome) values (${id}, 'Condomínio Antigo')`;
      for (const { nome, def } of restricoes)
        await tx.unsafe(`alter table condomifacil.condominio add constraint ${nome} ${def}`);
    });
  } finally {
    await su.end();
  }
  return id;
}
async function vinculo(c: string, p: Pessoa, fim: string | null = null) {
  const id = randomUUID();
  await fx`insert into condomifacil.vinculo_condominio (id, condominio_id, usuario_id, inicio, fim)
    values (${id}, ${c}, ${p.id}, ${DESDE}, ${fim})`;
  return id;
}
async function unidade(c: string, situacao = 'residida_pelo_proprietario') {
  const id = randomUUID();
  // regularizacao_pendente dispensa o morador habilitado, que não é o assunto aqui.
  await fx`insert into condomifacil.unidade
      (id, condominio_id, identificacao, situacao_ocupacao, regularizacao_pendente)
    values (${id}, ${c}, ${`${++n}`}, ${situacao}, true)`;
  return id;
}
async function naUnidade(
  c: string,
  v: string,
  u: string,
  tipo = 'proprietario_representante',
  extra: { contrato?: string; responsavel?: string; fim?: string } = {},
) {
  const id = randomUUID();
  await fx`insert into condomifacil.vinculo_unidade
      (id, condominio_id, vinculo_condominio_id, unidade_id, tipo, inicio, fim,
       contrato_locacao_id, responsavel_vinculo_id)
    values (${id}, ${c}, ${v}, ${u}, ${tipo}, ${DESDE}, ${extra.fim ?? null},
      ${extra.contrato ?? null}, ${extra.responsavel ?? null})`;
  return id;
}
async function versao(
  c: string,
  contrato: string,
  numero: number,
  fim: string | null,
  por: Pessoa,
) {
  await fx`insert into condomifacil.versao_locacao
      (condominio_id, contrato_locacao_id, numero, inicio_contratual, fim_contratual, registrado_por_id)
    values (${c}, ${contrato}, ${numero}, '2025-01-01', ${fim}, ${por.id})`;
}
/** Inquilino e um dependente numa unidade alugada. */
async function locacao(
  c: string,
  { encerrado, fim }: { encerrado?: string; fim?: string | null } = {},
) {
  const [inq, dep] = [await pessoa(), await pessoa()];
  const [vi, vd] = [await vinculo(c, inq), await vinculo(c, dep)];
  const u = await unidade(c, 'alugada');
  const contrato = randomUUID();
  await fx`insert into condomifacil.contrato_locacao
      (id, condominio_id, unidade_id, inquilino_vinculo_id, inicio, encerrado_em)
    values (${contrato}, ${c}, ${u}, ${vi}, ${DESDE}, ${encerrado ?? null})`;
  await versao(c, contrato, 1, fim ?? null, inq);
  const vinculoDoInquilino = await naUnidade(c, vi, u, 'inquilino', { contrato });
  await naUnidade(c, vd, u, 'dependente', { contrato, responsavel: vinculoDoInquilino });
  return { inq, dep, u, contrato, vinculoDoInquilino };
}
async function mandato(
  c: string,
  v: string,
  funcao: string,
  por: Pessoa,
  { inicio = DESDE, fim = null as string | null, u = null as string | null } = {},
) {
  const id = randomUUID();
  await fx`insert into condomifacil.mandato
      (id, condominio_id, vinculo_condominio_id, funcao, unidade_referencia_id, inicio, fim,
       registrado_por_id)
    values (${id}, ${c}, ${v}, ${funcao}, ${u}, ${inicio}, ${fim}, ${por.id})`;
  return id;
}
async function funcionario(
  c: string,
  v: string,
  setor: string,
  desligado: string | null = null,
  admitido = '2025-01-01',
) {
  await fx`insert into condomifacil.funcionario
      (condominio_id, vinculo_condominio_id, setor, admitido_em, desligado_em)
    values (${c}, ${v}, ${setor}, ${admitido}, ${desligado})`;
}
async function situacao(u: string, valor: string) {
  await fx`update condomifacil.unidade set situacao_ocupacao = ${valor} where id = ${u}`;
}
/** Condomínio com síndico profissional, subsíndico e substituição (opcional). */
async function gestao(
  modalidade: string,
  substituicao?: { inicio: string; fimPrevisto: string; retorno?: string },
) {
  const c = await condominio(modalidade);
  const [sindico, sub] = [await pessoa(), await pessoa()];
  const [vs, vb] = [await vinculo(c, sindico), await vinculo(c, sub)];
  const ms = await mandato(c, vs, 'sindico_profissional', sindico);
  const u = await unidade(c);
  await naUnidade(c, vb, u);
  const mb = await mandato(c, vb, 'subsindico', sindico, { u });
  if (substituicao) {
    await fx`insert into condomifacil.substituicao
        (condominio_id, mandato_sindico_id, mandato_subsindico_id, inicio, fim_previsto, fim,
         ativado_por_id, desativado_por_id)
      values (${c}, ${ms}, ${mb}, ${substituicao.inicio}, ${substituicao.fimPrevisto},
        ${substituicao.retorno ?? null}, ${sindico.id}, ${substituicao.retorno ? sindico.id : null})`;
  }
  return { c, sindico, sub, u };
}
const ATIVA = { inicio: DESDE, fimPrevisto: '2900-01-01T00:00:00Z' };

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
async function pedir(p: Pessoa, rota: string, c?: string, u?: string) {
  const r = request(app.getHttpServer())
    .get(rota)
    .set('Authorization', `Bearer ${await token(p)}`);
  if (c !== undefined) r.set('X-Condominio-Id', c);
  if (u !== undefined) r.set('X-Unidade-Id', u);
  return r;
}
const codigo = (r: request.Response) => [r.status, r.body.codigo];
const semRequestId = (r: request.Response) => ({ ...r.body, request_id: undefined });
const papeisDe = async (p: Pessoa, c: string) =>
  (await contextos.resolver(p.id, c))?.papeis.map((x) => x.papel) ?? null;

beforeAll(async () => {
  await bancoMigrado(BANCO, { marcar: true });
  hash = await argon2.hash(SENHA);
  app = await criarApp(false);
  contextos = app.get(ContextoServico, { strict: false });
});
afterAll(async () => {
  await app.close();
  await fx.end();
});

describe('matriz de papéis', () => {
  test('unidade: residente, não residente, inquilino, dependente e os dois papéis', async () => {
    const c = await condominio();
    const dono = await pessoa();
    const v = await vinculo(c, dono);
    await naUnidade(c, v, await unidade(c));
    expect(await papeisDe(dono, c)).toEqual(['morador']);
    await naUnidade(c, v, await unidade(c, 'alugada'));
    expect(await papeisDe(dono, c)).toEqual(['morador', 'proprietario_nao_residente']);

    const desocupada = await pessoa();
    await naUnidade(c, await vinculo(c, desocupada), await unidade(c, 'desocupada'));
    expect(await papeisDe(desocupada, c)).toEqual(['proprietario_nao_residente']);

    const l = await locacao(c);
    expect(await papeisDe(l.inq, c)).toEqual(['morador']);
    expect(await papeisDe(l.dep, c)).toEqual(['morador']);
  });

  test('mandato vale em [inicio, fim): futuro e encerrado não', async () => {
    const c = await condominio();
    const p = await pessoa();
    await mandato(c, await vinculo(c, p), 'conselho_fiscal', p, {
      inicio: '2025-06-01T00:00:00Z',
      fim: '2025-07-01T00:00:00Z',
    });
    for (const [quando, esperado] of [
      ['2025-05-31T23:59:59.999Z', null],
      ['2025-06-01T00:00:00Z', ['conselho_fiscal']],
      ['2025-06-30T23:59:59.999Z', ['conselho_fiscal']],
      ['2025-07-01T00:00:00Z', null],
    ] as const) {
      instante = new Date(quando);
      expect(await papeisDe(p, c), quando).toEqual(esperado);
    }
  });

  test('funcionário pelo setor; desligado e vínculo encerrado não', async () => {
    const c = await condominio();
    const [porteiro, limpeza, saiu, semVinculo] = [
      await pessoa(),
      await pessoa(),
      await pessoa(),
      await pessoa(),
    ];
    await funcionario(c, await vinculo(c, porteiro), 'portaria');
    await funcionario(c, await vinculo(c, limpeza), 'limpeza');
    await funcionario(c, await vinculo(c, saiu), 'portaria', '2025-02-01');
    await funcionario(c, await vinculo(c, semVinculo, '2025-02-01T00:00:00Z'), 'portaria');
    expect(await papeisDe(porteiro, c)).toEqual(['portaria']);
    expect(await papeisDe(limpeza, c)).toEqual(['limpeza']);
    expect(await papeisDe(saiu, c)).toBeNull();
    expect(await papeisDe(semVinculo, c)).toBeNull();
  });

  test('funcionário de outro setor ou com admissão futura não tem papel', async () => {
    const c = await condominio();
    const [zelador, futuro] = [await pessoa(), await pessoa()];
    await funcionario(c, await vinculo(c, zelador), 'zeladoria');
    await funcionario(c, await vinculo(c, futuro), 'portaria', null, '2999-01-01');
    expect(await papeisDe(zelador, c)).toBeNull();
    expect(await papeisDe(futuro, c)).toBeNull();
  });

  test('síndico de um condomínio com unidade em outro não é síndico lá', async () => {
    const [a, b] = [await condominio(), await condominio()];
    const p = await pessoa();
    await mandato(a, await vinculo(a, p), 'sindico_profissional', p);
    const u = await unidade(b);
    await naUnidade(b, await vinculo(b, p), u);
    expect(await papeisDe(p, b)).toEqual(['morador']);
    expect(codigo(await pedir(p, '/teste/sindico', b))).toEqual([403, 'SEM_PERMISSAO']);
  });

  test('dependente do proprietário só enquanto o dono reside na unidade', async () => {
    const c = await condominio();
    const [dono, dep] = [await pessoa(), await pessoa()];
    const u = await unidade(c);
    const responsavel = await naUnidade(c, await vinculo(c, dono), u);
    await naUnidade(c, await vinculo(c, dep), u, 'dependente', { responsavel });
    expect(await papeisDe(dep, c)).toEqual(['morador']);
    for (const s of ['alugada', 'desocupada']) {
      await situacao(u, s);
      expect(await papeisDe(dep, c), s).toBeNull();
      expect(await contextos.listar(dep.id, 20), s).toEqual([]);
      expect(codigo(await pedir(dep, '/teste/morador', c, u)), s).toEqual([
        403,
        'VINCULO_INVALIDO',
      ]);
    }
    await situacao(u, 'residida_pelo_proprietario');
    expect(await papeisDe(dep, c)).toEqual(['morador']);
  });

  test('substituição: o sub passa como síndico só enquanto vigente, nunca na substituição', async () => {
    const ativa = await gestao('com_administradora', ATIVA);
    const ok = await pedir(ativa.sub, '/teste/sindico', ativa.c);
    expect(ok.status, JSON.stringify(ok.body)).toBe(200);
    expect(ok.body.papel).toBe('subsindico');
    expect(codigo(await pedir(ativa.sub, '/teste/substituicao', ativa.c))).toEqual([
      403,
      'SEM_PERMISSAO',
    ]);
    // O titular mantém o papel durante a substituição.
    expect((await pedir(ativa.sindico, '/teste/sindico', ativa.c)).status).toBe(200);
    expect((await pedir(ativa.sindico, '/teste/substituicao', ativa.c)).status).toBe(200);

    for (const s of [
      undefined,
      { inicio: DESDE, fimPrevisto: '2025-03-01T00:00:00Z' },
      { ...ATIVA, retorno: '2025-03-01T00:00:00Z' },
      { inicio: '2899-01-01T00:00:00Z', fimPrevisto: '2900-01-01T00:00:00Z' },
    ]) {
      const g = await gestao('com_administradora', s);
      expect(codigo(await pedir(g.sub, '/teste/sindico', g.c)), JSON.stringify(s)).toEqual([
        403,
        'SEM_PERMISSAO',
      ]);
      const r = await contextos.resolver(g.sub.id, g.c);
      expect(r!.papeis.find((p) => p.papel === 'subsindico')!.em_substituicao).toBe(false);
    }
  });

  test('D29: síndico encerrado antes do prazo, o sub assume na hora até haver outro', async () => {
    const encerrar = (c: string) =>
      fx`update condomifacil.mandato set fim = '2025-03-01', encerramento_motivo = 'renuncia'
        where condominio_id = ${c} and funcao = 'sindico_profissional'`;
    const assume = async (g: { c: string; sub: Pessoa }) =>
      (await contextos.resolver(g.sub.id, g.c))!.papeis.find((p) => p.papel === 'subsindico')!
        .em_substituicao;

    const g = await gestao('com_administradora');
    expect(await assume(g)).toBe(false);
    await encerrar(g.c);
    expect(await assume(g)).toBe(true);
    expect((await pedir(g.sub, '/teste/sindico', g.c)).body.papel).toBe('subsindico');
    expect((await pedir(g.sub, '/teste/substituicao', g.c)).status).toBe(403);

    // Um cancelado depois (período vazio) não muda qual foi o último que valeu.
    const outro = await pessoa();
    const vo = await vinculo(g.c, outro);
    await mandato(g.c, vo, 'sindico_profissional', outro, {
      inicio: '2025-04-01T00:00:00Z',
      fim: '2025-04-01T00:00:00Z',
    });
    expect(await assume(g)).toBe(true);
    // Novo síndico: futuro ainda não corta; vigente corta.
    await mandato(g.c, vo, 'sindico_profissional', outro, { inicio: '2899-01-01T00:00:00Z' });
    expect(await assume(g)).toBe(true);
    instante = new Date('2899-01-02T00:00:00Z');
    expect(await assume(g)).toBe(false);
    instante = null;

    // Cancelado sozinho, com motivo, depois de um fim natural: não dispara.
    const natural = await condominio();
    const [velho, sub] = [await pessoa(), await pessoa()];
    const [vv, vs] = [await vinculo(natural, velho), await vinculo(natural, sub)];
    await mandato(natural, vv, 'sindico_profissional', velho, { fim: '2025-03-01T00:00:00Z' });
    const u = await unidade(natural);
    await naUnidade(natural, vs, u);
    await mandato(natural, vs, 'subsindico', velho, { u });
    expect(await assume({ c: natural, sub })).toBe(false);
    await fx`insert into condomifacil.mandato
        (condominio_id, vinculo_condominio_id, funcao, inicio, fim, encerramento_motivo,
         registrado_por_id)
      values (${natural}, ${vv}, 'sindico_profissional', '2899-01-01', '2899-01-01', 'renuncia',
        ${velho.id})`;
    expect(await assume({ c: natural, sub })).toBe(false);

    const autogestao = await gestao('autogestao_essencial');
    await encerrar(autogestao.c);
    expect(await assume(autogestao)).toBe(false);
  });

  test('o papel é por condomínio', async () => {
    const [a, b] = [await condominio(), await condominio()];
    const p = await pessoa();
    await mandato(a, await vinculo(a, p), 'sindico_profissional', p);
    await funcionario(b, await vinculo(b, p), 'limpeza');
    expect(await papeisDe(p, a)).toEqual(['sindico']);
    expect(await papeisDe(p, b)).toEqual(['limpeza']);
    expect(codigo(await pedir(p, '/teste/sindico', b))).toEqual([403, 'SEM_PERMISSAO']);
  });
});

describe('guards', () => {
  test('sem token, 401; cabeçalho ausente ou inválido, 400', async () => {
    expect((await request(app.getHttpServer()).get('/teste/sindico')).status).toBe(401);
    const p = await pessoa();
    for (const c of [undefined, 'x']) {
      expect(codigo(await pedir(p, '/teste/sindico', c))).toEqual([400, 'REQUISICAO_INVALIDA']);
    }
    const c = await condominio();
    await naUnidade(c, await vinculo(c, p), await unidade(c));
    for (const u of [undefined, 'x']) {
      expect(codigo(await pedir(p, '/teste/morador', c, u))).toEqual([400, 'REQUISICAO_INVALIDA']);
    }
  });

  test('condomínio e unidade alheios ou inexistentes respondem o mesmo corpo', async () => {
    const [a, b] = [await condominio(), await condominio()];
    const [p, outro] = [await pessoa(), await pessoa()];
    const minha = await unidade(a);
    await naUnidade(a, await vinculo(a, p), minha);
    const vizinha = await unidade(a);
    const va = await vinculo(a, outro);
    await naUnidade(a, va, vizinha);
    const deFora = await unidade(b);

    const corpos = [
      await pedir(p, '/teste/morador', b, deFora),
      await pedir(p, '/teste/morador', randomUUID(), minha),
      await pedir(p, '/teste/morador', a, vizinha),
      await pedir(p, '/teste/morador', a, deFora),
      await pedir(p, '/teste/morador', a, randomUUID()),
    ];
    for (const r of corpos) {
      expect(codigo(r)).toEqual([403, 'VINCULO_INVALIDO']);
      expect(semRequestId(r)).toEqual(semRequestId(corpos[0]!));
    }
    const ok = await pedir(p, '/teste/morador', a.toUpperCase(), minha);
    expect(ok.body).toMatchObject({ condominioId: a, unidadeId: minha, papel: 'morador' });
  });

  test('rota com os dois papéis usa o da unidade pedida', async () => {
    const c = await condominio();
    const p = await pessoa();
    const v = await vinculo(c, p);
    const [mora, aluga] = [await unidade(c), await unidade(c, 'alugada')];
    await naUnidade(c, v, mora);
    await naUnidade(c, v, aluga);
    for (const [u, papel] of [
      [mora, 'morador'],
      [aluga, 'proprietario_nao_residente'],
    ] as const) {
      const r = await pedir(p, '/teste/unidade', c, u);
      expect(r.body, JSON.stringify(r.body)).toMatchObject({ unidadeId: u, papel });
    }
  });

  test('suporte e admin da plataforma: ninguém passa', async () => {
    const g = await gestao('autogestao_essencial', ATIVA);
    for (const rota of ['/teste/suporte', '/teste/admin-plataforma']) {
      expect(codigo(await pedir(g.sindico, rota, g.c)), rota).toEqual([403, 'SEM_PERMISSAO']);
    }
  });

  test('a unidade tem de dar o papel da rota', async () => {
    const c = await condominio();
    const p = await pessoa();
    const v = await vinculo(c, p);
    const [mora, aluga] = [await unidade(c), await unidade(c, 'alugada')];
    await naUnidade(c, v, mora);
    await naUnidade(c, v, aluga);
    expect(codigo(await pedir(p, '/teste/morador', c, aluga))).toEqual([403, 'VINCULO_INVALIDO']);
    expect(codigo(await pedir(p, '/teste/proprietario', c, mora))).toEqual([
      403,
      'VINCULO_INVALIDO',
    ]);
    expect((await pedir(p, '/teste/proprietario', c, aluga)).status).toBe(200);
    expect((await pedir(p, '/teste/proprietario', c)).status).toBe(200);
  });

  test('rota sem papéis declarados é recusada', async () => {
    const g = await gestao('autogestao_essencial');
    expect(codigo(await pedir(g.sindico, '/teste/sem-regra', g.c))).toEqual([403, 'SEM_PERMISSAO']);
  });

  test('modalidade: depois do papel, e nula é recusada', async () => {
    const auto = await gestao('autogestao_essencial');
    expect((await pedir(auto.sindico, '/teste/gestao', auto.c)).status).toBe(200);
    const adm = await gestao('com_administradora');
    expect(codigo(await pedir(adm.sindico, '/teste/gestao', adm.c))).toEqual([
      403,
      'MODALIDADE_NAO_PERMITE_ACAO',
    ]);
    expect(codigo(await pedir(adm.sub, '/teste/gestao', adm.c))).toEqual([403, 'SEM_PERMISSAO']);
    const c = await condominioAntigo();
    const p = await pessoa();
    await mandato(c, await vinculo(c, p), 'sindico_profissional', p);
    expect(codigo(await pedir(p, '/teste/gestao', c))).toEqual([
      403,
      'MODALIDADE_NAO_PERMITE_ACAO',
    ]);
  });

  test('administradora: nega por padrão e passa com a fonte substituída', async () => {
    const c = await condominio();
    const p = await pessoa();
    await vinculo(c, p);
    daAdministradora.add(p.id);
    expect(codigo(await pedir(p, '/teste/administradora', c))).toEqual([403, 'VINCULO_INVALIDO']);
    const padrao = app;
    app = await criarApp(true);
    tokens.clear();
    try {
      expect((await pedir(p, '/teste/administradora', c)).status).toBe(200);
    } finally {
      await app.close();
      app = padrao;
      tokens.clear();
    }
  });
});

describe('carência do inquilino (RN-CD-21)', () => {
  const nasBordas = async (p: Pessoa, c: string, ultimo: string, primeiroRecusado: string) => {
    instante = new Date(ultimo);
    expect(await papeisDe(p, c), ultimo).toEqual(['morador']);
    instante = new Date(primeiroRecusado);
    expect(await papeisDe(p, c), primeiroRecusado).toBeNull();
    instante = null;
  };

  test('por encerramento de dia passado, no fuso do condomínio, também o dependente', async () => {
    const c = await condominio();
    // Encerrado em 30/11: gravado como o início de 01/12 em Manaus.
    // Datas depois da carga do padrão no catálogo e já passadas.
    const l = await locacao(c, { encerrado: '2026-12-01T00:00:00-04:00', fim: '2027-01-01' });
    for (const p of [l.inq, l.dep]) {
      await nasBordas(p, c, '2026-12-07T23:59:59.999-04:00', '2026-12-08T00:00:00-04:00');
    }
  });

  test('por vencimento, e a renovação restaura', async () => {
    const c = await condominio('com_administradora', 'Asia/Tokyo');
    // fim_contratual exclusivo: último dia 01/12.
    const l = await locacao(c, { fim: '2026-12-02' });
    await nasBordas(l.inq, c, '2026-12-08T23:59:59.999+09:00', '2026-12-09T00:00:00+09:00');
    await versao(c, l.contrato, 2, null, l.inq);
    instante = new Date('2026-12-09T00:00:00+09:00');
    expect(await papeisDe(l.inq, c)).toEqual(['morador']);
  });

  test('encerramento registrado depois do vencimento não amplia nem reabre', async () => {
    const c = await condominio();
    // Último dia do contrato 30/11; encerrado em 03/12 (início de 04/12 em Manaus).
    const l = await locacao(c, { encerrado: '2026-12-04T00:00:00-04:00', fim: '2026-12-01' });
    for (const p of [l.inq, l.dep]) {
      await nasBordas(p, c, '2026-12-07T23:59:59.999-04:00', '2026-12-08T00:00:00-04:00');
      instante = new Date('2026-12-10T12:00:00-04:00');
      expect(await papeisDe(p, c)).toBeNull();
      instante = null;
    }
  });

  test('a carência acaba se a unidade é desocupada, retomada ou alugada de novo', async () => {
    const c = await condominio();
    const l = await locacao(c, { encerrado: '2026-12-01T00:00:00-04:00' });
    instante = new Date('2026-12-02T12:00:00-04:00');
    for (const s of ['desocupada', 'residida_pelo_proprietario']) {
      await situacao(l.u, s);
      expect(await papeisDe(l.inq, c), s).toBeNull();
      expect(await papeisDe(l.dep, c), s).toBeNull();
    }
    await situacao(l.u, 'alugada');
    expect(await papeisDe(l.inq, c)).toEqual(['morador']);

    const novo = await pessoa();
    const v = await vinculo(c, novo);
    const contrato = randomUUID();
    await fx`insert into condomifacil.contrato_locacao
        (id, condominio_id, unidade_id, inquilino_vinculo_id, inicio)
      values (${contrato}, ${c}, ${l.u}, ${v}, '2026-12-01T00:00:00-04:00')`;
    await versao(c, contrato, 1, null, novo);
    await naUnidade(c, v, l.u, 'inquilino', { contrato });
    expect(await papeisDe(novo, c)).toEqual(['morador']);
    expect(await papeisDe(l.inq, c)).toBeNull();
    expect(await papeisDe(l.dep, c)).toBeNull();
  });

  test('dependente cai com o fim do vínculo do responsável', async () => {
    const c = await condominio();
    const l = await locacao(c);
    await fx`update condomifacil.vinculo_unidade set fim = '2025-02-01T00:00:00Z'
      where id = ${l.vinculoDoInquilino}`;
    expect(await papeisDe(l.inq, c)).toBeNull();
    expect(await papeisDe(l.dep, c)).toBeNull();
  });

  test('contrato sem versão não dá acesso', async () => {
    const c = await condominio();
    const p = await pessoa();
    const v = await vinculo(c, p);
    const u = await unidade(c, 'alugada');
    const contrato = randomUUID();
    await fx`insert into condomifacil.contrato_locacao
        (id, condominio_id, unidade_id, inquilino_vinculo_id, inicio)
      values (${contrato}, ${c}, ${u}, ${v}, ${DESDE})`;
    await naUnidade(c, v, u, 'inquilino', { contrato });
    expect(await papeisDe(p, c)).toBeNull();
    // Com versão de prazo indeterminado (fim nulo), dá.
    await versao(c, contrato, 1, null, p);
    expect(await papeisDe(p, c)).toEqual(['morador']);
  });

  test('parâmetro do condomínio', async () => {
    const c = await condominio();
    const l = await locacao(c, { fim: '2025-04-11' });
    await fx`insert into condomifacil.parametro_condominio
        (condominio_id, definicao_id, valor_json, vigente_desde, registrado_por_id)
      select ${c}, id, '0'::jsonb, ${DESDE}, ${l.inq.id} from condomifacil.parametro_definicao
      where chave = 'locacao.carencia_fim_contrato_dias'`;
    await nasBordas(l.inq, c, '2025-04-10T23:59:59.999-04:00', '2025-04-11T00:00:00-04:00');
  });

  test('vínculo com fim gravado corta na hora, e o condomínio some da lista', async () => {
    const c = await condominio();
    const p = await pessoa();
    await naUnidade(c, await vinculo(c, p), await unidade(c), undefined, {
      fim: '2025-02-01T00:00:00Z',
    });
    instante = new Date('2025-02-01T00:00:00Z');
    expect(await contextos.resolver(p.id, c)).toBeNull();
    expect(await contextos.listar(p.id, 20)).toEqual([]);
  });
});

describe('comumListarContextos', () => {
  test('forma do contrato, isolamento entre usuários e paginação', async () => {
    const p = await pessoa();
    const meus: string[] = [];
    for (let i = 0; i < 3; i++) {
      const c = await condominio();
      meus.push(c);
      await naUnidade(c, await vinculo(c, p), await unidade(c));
    }
    await vinculo(await condominio(), p); // sem papel: fora
    const semModalidade = await condominioAntigo();
    await naUnidade(semModalidade, await vinculo(semModalidade, p), await unidade(semModalidade));
    const alheio = await condominio();
    await naUnidade(alheio, await vinculo(alheio, await pessoa()), await unidade(alheio));

    const vistos: string[] = [];
    let cursor = '';
    for (let pagina = 0; pagina < 2; pagina++) {
      const r = await pedir(p, `/v1/eu/contextos?limite=2${cursor}`);
      expect(r.status, JSON.stringify(r.body)).toBe(200);
      expect(validarComum('res_comumListarContextos_200', r.body)).toEqual({ valido: true });
      vistos.push(...r.body.dados.map((d: { condominio_id: string }) => d.condominio_id));
      expect(r.body.paginacao.tem_mais).toBe(pagina === 0);
      cursor = `&cursor=${r.body.paginacao.proximo_cursor}`;
    }
    expect(vistos).toEqual([...meus].sort());
  });

  test('fuso do condomínio e papel de cada unidade', async () => {
    const p = await pessoa();
    const esperado: Record<string, string> = {};
    for (const fuso of ['America/Manaus', 'Asia/Tokyo']) {
      const c = await condominio('com_administradora', fuso);
      esperado[c] = fuso;
      await naUnidade(c, await vinculo(c, p), await unidade(c));
    }
    const c = await condominio();
    esperado[c] = 'America/Manaus';
    const v = await vinculo(c, p);
    const [casa, alugada] = [await unidade(c), await unidade(c, 'alugada')];
    await naUnidade(c, v, casa);
    await naUnidade(c, v, alugada);

    const r = await pedir(p, '/v1/eu/contextos');
    expect(validarComum('res_comumListarContextos_200', r.body)).toEqual({ valido: true });
    const dados = r.body.dados as {
      condominio_id: string;
      fuso_horario: string;
      unidades: { unidade_id: string; papel: string }[];
    }[];
    expect(Object.fromEntries(dados.map((d) => [d.condominio_id, d.fuso_horario]))).toEqual(
      esperado,
    );
    const unidades = dados.find((d) => d.condominio_id === c)!.unidades;
    expect(Object.fromEntries(unidades.map((u) => [u.unidade_id, u.papel]))).toEqual({
      [casa]: 'morador',
      [alugada]: 'proprietario_nao_residente',
    });
  });
});

// Por último: o documento é global e fica pendente para todos.
describe('aceite pendente (RN-CD-03)', () => {
  test('vence o contexto inválido; as rotas liberadas seguem abertas', async () => {
    const p = await pessoa();
    await token(p);
    await fx.begin(async (tx) => {
      const [d] = await tx<{ id: string }[]>`
        insert into condomifacil.documento (tipo, titulo)
        values ('termos_de_uso', 'Termos fictícios') returning id`;
      await tx`insert into condomifacil.documento_versao
          (documento_id, numero, conteudo_texto, publicado_em, vigente_desde)
        values (${d!.id}, 1, 'Texto fictício', ${DESDE}, ${DESDE})`;
    });
    for (const [rota, c] of [
      ['/teste/sindico', randomUUID()],
      ['/teste/sem-regra', undefined],
      ['/v1/eu/contextos', undefined],
    ] as const) {
      expect(codigo(await pedir(p, rota, c)), rota).toEqual([403, 'ACEITES_PENDENTES']);
    }
    for (const rota of ['/v1/eu', '/v1/eu/sessoes', '/v1/acesso/aceites', '/v1/saude']) {
      expect((await pedir(p, rota)).status, rota).toBe(200);
    }
  });
});
