// RM-22, etapa 3, entrega 2a: acesso de suporte, fluxo de ponta a ponta, concorrência e matriz de
// papéis das rotas da plataforma. Banco próprio; HTTP real com app_user. Só dados fictícios.
import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { validarAdministradora } from '@condomifacil/shared-types/administradora';
import type { TransactionSql } from 'postgres';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { conectar } from '../../db/scripts/ambiente.js';
import type { Pessoa } from './apoio-api.js';
import { amb } from './apoio.js';
import {
  ambienteDaPlataforma,
  type Verbo,
  DESDE,
  CONDOMINIOS,
  ADMINISTRADORAS,
  AUTORIZACOES,
  ACESSOS,
  MANDATOS,
} from './apoio-plataforma.js';
import { provarRevogacao } from './apoio-revogacao.js';

const BANCO = 'condomifacil_teste_plataforma_suporte_api';
const {
  fx,
  su,
  pessoa,
  atribuir,
  token,
  proximo,
  fechar,
  iniciar,
  pedir,
  op,
  codigo,
  campos,
  cnpj,
  novaAdministradora,
  entradaDeCondominio,
  cadastrar,
  novoCondominio,
  adicionar,
  suporte,
  conceder,
  encerrarAutorizacao,
  abrir,
  encerrarAcesso,
  listar,
  paginas,
  contagens,
  semGravar,
  auditoria,
  acoes,
} = ambienteDaPlataforma(BANCO);
let app: INestApplication;
let admin: Pessoa;

beforeAll(async () => {
  ({ app, admin } = await iniciar());
});
afterAll(() => fechar());

describe('suporte', () => {
  test('concede, lista e encerra; cada recusa com o código do contrato', async () => {
    const c = await novoCondominio();
    const essencial = await novoCondominio('autogestao_essencial');
    const s = await suporte();
    const r = await conceder(s.p, c);
    expect(r.status, JSON.stringify(r.body)).toBe(201);
    expect(r.body).toMatchObject({
      usuario: { id: s.p.id, nome: s.p.nome },
      condominio_id: c,
      fim: null,
      concedido_por: { nome: admin.nome },
    });
    const [linha] = await auditoria(r.body.id);
    expect(linha).toMatchObject({ acao: 'suporte.conceder', ator_usuario_id: admin.id });
    expect(JSON.stringify(linha)).not.toContain('exemplo.test');

    const comum = await pessoa();
    const semAtribuicao = await semGravar(() => conceder(comum, c));
    const inexistente = await semGravar(() => conceder({ email: 'ninguem@exemplo.test' }, c));
    expect({ ...semAtribuicao.body, request_id: '' }).toEqual({
      ...inexistente.body,
      request_id: '',
    });
    expect(codigo(inexistente)).toEqual([422, 'USUARIO_SEM_ATRIBUICAO_DE_SUPORTE']);
    for (const [fn, status, esperado] of [
      [() => conceder(s.p, c), 409, 'AUTORIZACAO_SUPORTE_JA_EXISTE'],
      [() => conceder(s.p, essencial), 422, 'CONDOMINIO_FORA_DO_PLANO_GESTAO_SUPORTE'],
      [() => conceder(admin, c), 403, 'AUTOCONCESSAO_NAO_PERMITIDA'],
      [() => conceder(s.p, randomUUID()), 400, 'REQUISICAO_INVALIDA'],
      [() => conceder(s.p, c, { inicio: DESDE }), 400, 'REQUISICAO_INVALIDA'],
      [() => conceder(s.p, c, { outro: 1 }), 400, 'REQUISICAO_INVALIDA'],
    ] as const) {
      expect(codigo(await semGravar(fn)), esperado).toEqual([status, esperado]);
    }

    const s2 = await suporte();
    const futura = await conceder(s2.p, c, { inicio: '2899-01-01T00:00:00Z' });
    expect(futura.status).toBe(201);
    const todas = await paginas(
      'ListarAutorizacoesDeSuporte',
      `${AUTORIZACOES}?condominio_id=${c}`,
      1,
    );
    expect(todas).toEqual([futura.body.id, r.body.id]);
    const vigentes = await listar(
      'ListarAutorizacoesDeSuporte',
      `${AUTORIZACOES}?condominio_id=${c}&vigentes=true`,
    );
    expect(vigentes.dados.map((d) => d.id)).toEqual([r.body.id]);
    for (const q of ['condominio_id=abc', 'vigentes=sim']) {
      const r400 = await op('ListarAutorizacoesDeSuporte', admin, 'get', `${AUTORIZACOES}?${q}`);
      expect(r400.status, q).toBe(400);
    }

    for (const fim of [DESDE, '2899-01-01T00:00:00Z']) {
      const fora = await semGravar(() => encerrarAutorizacao(r.body.id, { fim }));
      expect(campos(fora), fim).toEqual(['fim']);
    }
    const acesso = await abrir(s.p, c);
    const fim = await encerrarAutorizacao(r.body.id);
    expect(fim.status, JSON.stringify(fim.body)).toBe(200);
    expect(fim.body.fim).not.toBeNull();
    // O acesso aberto encerra junto.
    expect(
      (
        await su`select encerrado_em is not null as fechado from condomifacil.acesso_suporte
        where id = ${acesso.body.id}`
      )[0],
    ).toEqual({ fechado: true });
    expect(await acoes(r.body.id)).toEqual(['suporte.conceder', 'suporte.encerrar']);
    expect(codigo(await semGravar(() => encerrarAutorizacao(r.body.id)))).toEqual([
      409,
      'AUTORIZACAO_ESTADO_INVALIDO',
    ]);
    // Encerrar o que não começou cancela: fim = início.
    const cancelada = await encerrarAutorizacao(futura.body.id, { fim: DESDE });
    expect(cancelada.body.fim).toBe(cancelada.body.inicio);
    for (const alvo of [randomUUID(), 'abc']) {
      expect(codigo(await encerrarAutorizacao(alvo))).toEqual([404, 'RECURSO_NAO_ENCONTRADO']);
    }
  });

  test('abre e encerra o próprio acesso; não revela condomínio; registro filtrável', async () => {
    const c = await novoCondominio();
    const s = await suporte();
    const outro = await suporte();
    const semAutorizacao = [422, 'SUPORTE_SEM_AUTORIZACAO'];
    const semNada = await semGravar(() => abrir(s.p, c));
    const inexistente = await semGravar(() => abrir(s.p, randomUUID()));
    expect(codigo(semNada)).toEqual(semAutorizacao);
    expect({ ...semNada.body, request_id: '' }).toEqual({ ...inexistente.body, request_id: '' });
    const essencial = await novoCondominio('autogestao_essencial');
    expect(codigo(await abrir(s.p, essencial))).toEqual(semAutorizacao);

    await conceder(outro.p, c, { inicio: '2899-01-01T00:00:00Z' });
    expect(codigo(await semGravar(() => abrir(outro.p, c)))).toEqual(semAutorizacao);

    const autorizacao = (await conceder(s.p, c)).body.id as string;
    for (const finalidade of ['', '   ', 'x'.repeat(501)]) {
      expect((await semGravar(() => abrir(s.p, c, finalidade))).status).toBe(400);
    }
    const auditadas = (await contagens()).auditorias;
    const r = await abrir(s.p, c, 'Finalidade reservada');
    expect(r.status, JSON.stringify(r.body)).toBe(201);
    expect(r.body).toMatchObject({
      autorizacao_id: autorizacao,
      condominio_id: c,
      encerrado_em: null,
      finalidade: 'Finalidade reservada',
      recurso_acessado: null,
    });
    expect(codigo(await semGravar(() => abrir(s.p, c)))).toEqual([409, 'ACESSO_SUPORTE_JA_ABERTO']);
    expect((await pedir(s.p, 'get', MANDATOS, undefined, c)).status).toBe(200);

    for (const [quem, alvo] of [
      [outro.p, r.body.id],
      [s.p, randomUUID()],
      [s.p, 'abc'],
    ] as const) {
      expect(codigo(await encerrarAcesso(quem, alvo))).toEqual([404, 'RECURSO_NAO_ENCONTRADO']);
    }
    const fim = await encerrarAcesso(s.p, r.body.id);
    expect(fim.status).toBe(200);
    expect(fim.body.encerrado_em).not.toBeNull();
    expect(codigo(await encerrarAcesso(s.p, r.body.id))).toEqual([409, 'ACESSO_ESTADO_INVALIDO']);
    expect(codigo(await pedir(s.p, 'get', MANDATOS, undefined, c))).toEqual([
      403,
      'VINCULO_INVALIDO',
    ]);
    const segundo = await abrir(s.p, c);
    // Acesso não vai para a auditoria: o registro é o próprio acesso_suporte.
    expect((await contagens()).auditorias).toBe(auditadas);

    const de = async (q: string) =>
      (await listar('ListarAcessosDeSuporte', `${ACESSOS}?condominio_id=${c}${q}`)).dados.map(
        (d) => d.id,
      );
    expect(await de('')).toEqual([segundo.body.id, r.body.id]);
    expect(await de('&ordenar=iniciado_em')).toEqual([r.body.id, segundo.body.id]);
    expect(await paginas('ListarAcessosDeSuporte', `${ACESSOS}?condominio_id=${c}`, 1)).toEqual([
      segundo.body.id,
      r.body.id,
    ]);
    expect(await de(`&usuario_id=${s.p.id}`)).toHaveLength(2);
    expect(await de(`&usuario_id=${outro.p.id}`)).toEqual([]);
    const [{ hoje }] = (await su`select to_char(now() at time zone 'America/Sao_Paulo',
      'YYYY-MM-DD') as hoje`) as unknown as [{ hoje: string }];
    expect(await de(`&de=${hoje}&ate=${hoje}`)).toHaveLength(2);
    expect(await de('&de=2899-01-01')).toEqual([]);
    expect(await de('&ate=2000-01-01')).toEqual([]);
    for (const q of ['de=2026-02-30', 'ate=ontem', 'usuario_id=1', 'ordenar=nome']) {
      const r400 = await op('ListarAcessosDeSuporte', admin, 'get', `${ACESSOS}?${q}`);
      expect(r400.status, q).toBe(400);
    }

    // Saiu do Gestão + Suporte: quem teve autorização ali recebe o motivo.
    await su.begin(async (tx) => {
      await tx`set local session_replication_role = replica`;
      await tx`update condomifacil.autorizacao_suporte set fim = greatest(inicio, now())
        where condominio_id = ${c} and fim is null`;
      await tx`update condomifacil.condominio set modalidade_gestao = 'autogestao_essencial'
        where id = ${c}`;
    });
    expect(codigo(await abrir(s.p, c))).toEqual([422, 'CONDOMINIO_FORA_DO_PLANO_GESTAO_SUPORTE']);
  });
});

describe('ponta a ponta só por HTTP', () => {
  const escrever = async (p: Pessoa, c: string) => {
    const nada = await pedir(p, 'get', MANDATOS, undefined, c);
    if (nada.status === 200) {
      expect(validarAdministradora('res_administradoraListarMandatos_200', nada.body)).toEqual({
        valido: true,
      });
    }
    return codigo(nada);
  };
  const negado = [403, 'VINCULO_INVALIDO'];

  test('administradora, equipe e condomínio: a equipe opera e perde o acesso ao sair', async () => {
    const adm = await novaAdministradora();
    const p = await pessoa();
    const membro = (await adicionar(adm.id, p)).body.id as string;
    const c = await novoCondominio('com_administradora', { administradora_id: adm.id });
    await provarRevogacao(
      () =>
        op(
          'EncerrarPessoaDaEquipe',
          admin,
          'post',
          `${ADMINISTRADORAS}/${adm.id}/equipe/${membro}/encerramento`,
        ),
      { nome: 'mandatos', acessar: () => escrever(p, c), permitido: [200, undefined], negado },
    );
  });

  test('suporte: concede, abre, opera, encerra o acesso e a autorização', async () => {
    const c = await novoCondominio();
    const s = await suporte();
    const autorizacao = (await conceder(s.p, c)).body.id as string;
    expect(await escrever(s.p, c)).toEqual(negado);
    const canal = {
      nome: 'mandatos',
      acessar: () => escrever(s.p, c),
      permitido: [200, undefined],
      negado,
    };
    const acesso = (await abrir(s.p, c)).body.id as string;
    await provarRevogacao(() => encerrarAcesso(s.p, acesso), canal);
    await abrir(s.p, c);
    await provarRevogacao(() => encerrarAutorizacao(autorizacao), canal);
    expect(codigo(await abrir(s.p, c))).toEqual([422, 'SUPORTE_SEM_AUTORIZACAO']);
  });
});

describe('concorrência: um vence, o outro recebe o 409 do contrato', () => {
  /** `auditados`: quantas linhas o único vencedor deixa (os atos do suporte não auditam). */
  async function disputa(
    fn: () => Promise<request.Response>,
    sucesso: number,
    esperado: string,
    auditados = 1,
  ): Promise<void> {
    const antes = (await contagens()).auditorias;
    const r = await Promise.all([fn(), fn()]);
    expect(r.map((x) => x.status).sort()).toEqual([sucesso, 409]);
    expect(r.find((x) => x.status === 409)!.body.codigo).toBe(esperado);
    expect((await contagens()).auditorias - antes).toBe(auditados);
  }

  test.each([1, 2, 3])('rodada %i', async () => {
    const entrada = entradaDeCondominio('gestao_suporte');
    await disputa(() => cadastrar(entrada), 201, 'CONDOMINIO_JA_CADASTRADO');

    const documento = cnpj();
    await disputa(
      () =>
        op('CadastrarAdministradora', admin, 'post', ADMINISTRADORAS, { nome: 'Gêmea', documento }),
      201,
      'ADMINISTRADORA_JA_EXISTE',
    );

    const adm = await novaAdministradora();
    const nova = { nome: 'Disputada', email: `disputa${proximo()}@exemplo.test` };
    const contas = (await contagens()).usuarios;
    await disputa(() => adicionar(adm.id, nova), 201, 'PESSOA_JA_NA_EQUIPE');
    expect((await contagens()).usuarios).toBe(contas + 1);
    const [m] = await su`select id from condomifacil.usuario_administradora
      where administradora_id = ${adm.id}`;
    await disputa(
      () =>
        op(
          'EncerrarPessoaDaEquipe',
          admin,
          'post',
          `${ADMINISTRADORAS}/${adm.id}/equipe/${m!.id}/encerramento`,
        ),
      200,
      'EQUIPE_ESTADO_INVALIDO',
    );
    await disputa(
      () =>
        op('EncerrarAdministradora', admin, 'post', `${ADMINISTRADORAS}/${adm.id}/encerramento`),
      200,
      'ADMINISTRADORA_ESTADO_INVALIDO',
    );

    const c = await novoCondominio();
    const s = await suporte();
    await disputa(() => conceder(s.p, c), 201, 'AUTORIZACAO_SUPORTE_JA_EXISTE');
    await token(s.p);
    await disputa(() => abrir(s.p, c), 201, 'ACESSO_SUPORTE_JA_ABERTO', 0);
    const [a] = await su`select id, autorizacao_id from condomifacil.acesso_suporte
      where condominio_id = ${c}`;
    await disputa(() => encerrarAcesso(s.p, a!.id), 200, 'ACESSO_ESTADO_INVALIDO', 0);
    await disputa(() => encerrarAutorizacao(a!.autorizacao_id), 200, 'AUTORIZACAO_ESTADO_INVALIDO');
  });
});

describe('abrir acesso e encerrar autorização ao mesmo tempo', () => {
  /**
   * Outra conexão faz o papel da requisição concorrente: pega a trava, escreve e só confirma depois
   * que o banco acusa o pedido esperando por ela (ou que ele respondeu sem esperar).
   */
  async function durante(
    c: string,
    concorrente: (tx: TransactionSql) => Promise<unknown>,
    pedido: () => Promise<request.Response>,
  ) {
    const outra = conectar(amb, 'postgres', BANCO, 1);
    let resposta!: Promise<request.Response>;
    let esperou = false;
    try {
      await outra.begin(async (tx) => {
        await tx`select pg_advisory_xact_lock(hashtextextended(${`suporte:${c}`}, 0))`;
        await concorrente(tx);
        let respondeu = false;
        resposta = pedido();
        void resposta.then(() => (respondeu = true));
        for (let i = 0; !respondeu && !esperou; i++) {
          if (i === 200) throw new Error('o pedido não esperou nem respondeu');
          const [r] = await su<[{ n: number }]>`select count(*)::int as n from pg_locks l
            join pg_stat_activity a on a.pid = l.pid
            where a.datname = ${BANCO} and l.locktype = 'advisory' and not l.granted`;
          esperou = r.n > 0;
          if (!esperou) await new Promise((ok) => setTimeout(ok, 25));
        }
      });
    } finally {
      await outra.end();
    }
    return { r: await resposta, esperou };
  }
  const acessos = (c: string) =>
    su`select encerrado_em is null as aberto from condomifacil.acesso_suporte
      where condominio_id = ${c}`;
  async function autorizado() {
    const c = await novoCondominio();
    const s = await suporte();
    const autorizacao = (await conceder(s.p, c)).body.id as string;
    await token(s.p);
    return { c, s, autorizacao };
  }

  test('o encerramento confirma primeiro: abrir é negado e não sobra acesso', async () => {
    const { c, s, autorizacao } = await autorizado();
    const { r, esperou } = await durante(
      c,
      (tx) => tx`update condomifacil.autorizacao_suporte set fim = now() where id = ${autorizacao}`,
      // Maiúsculas na rota: a chave da trava é a mesma.
      () => abrir(s.p, c.toUpperCase()),
    );
    expect(codigo(r)).toEqual([422, 'SUPORTE_SEM_AUTORIZACAO']);
    expect(await acessos(c)).toEqual([]);
    expect(esperou).toBe(true);
  });

  test('a abertura confirma primeiro: encerrar fecha também o acesso', async () => {
    const { c, autorizacao } = await autorizado();
    const { r, esperou } = await durante(
      c,
      (tx) => tx`insert into condomifacil.acesso_suporte (condominio_id, autorizacao_id, finalidade)
        values (${c}, ${autorizacao}, 'Atendimento fictício')`,
      () => encerrarAutorizacao(autorizacao),
    );
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect(await acessos(c)).toEqual([{ aberto: false }]);
    expect(esperou).toBe(true);
  });
});

describe('matriz de papéis', () => {
  const id = randomUUID();
  const DO_ADMIN: [Verbo, string][] = [
    ['get', CONDOMINIOS],
    ['post', CONDOMINIOS],
    ['get', `${CONDOMINIOS}/${id}`],
    ['put', `${CONDOMINIOS}/${id}`],
    ['put', `${CONDOMINIOS}/${id}/assinatura`],
    ['post', `${CONDOMINIOS}/${id}/transicao`],
    ['get', ADMINISTRADORAS],
    ['post', ADMINISTRADORAS],
    ['post', `${ADMINISTRADORAS}/${id}/encerramento`],
    ['get', `${ADMINISTRADORAS}/${id}/equipe`],
    ['post', `${ADMINISTRADORAS}/${id}/equipe`],
    ['post', `${ADMINISTRADORAS}/${id}/equipe/${id}/encerramento`],
    ['get', AUTORIZACOES],
    ['post', AUTORIZACOES],
    ['post', `${AUTORIZACOES}/${id}/encerramento`],
    ['get', ACESSOS],
  ];
  const DO_SUPORTE: [Verbo, string][] = [
    ['post', `${CONDOMINIOS}/${id}/contexto-suporte`],
    ['post', `${ACESSOS}/${id}/encerramento`],
  ];
  const negadas = async (p: Pessoa, rotas: [Verbo, string][], area: string) => {
    for (const [verbo, rota] of rotas) {
      const r = await semGravar(() => pedir(p, verbo, rota, verbo === 'get' ? undefined : {}));
      expect([r.status, r.body.codigo, r.body.mensagem], `${verbo} ${rota}`).toEqual([
        403,
        'SEM_PERMISSAO',
        `Esta área é só para ${area} da plataforma.`,
      ]);
    }
  };

  test('sem atribuição, administradora e síndico não entram em nenhuma rota', async () => {
    const adm = await novaAdministradora();
    const daEquipe = await pessoa();
    await adicionar(adm.id, daEquipe);
    const c = await novoCondominio('autogestao_essencial');
    const sindico = await pessoa();
    const v = randomUUID();
    await fx`insert into condomifacil.vinculo_condominio (id, condominio_id, usuario_id, inicio)
      values (${v}, ${c}, ${sindico.id}, ${DESDE})`;
    await fx`insert into condomifacil.mandato
        (condominio_id, vinculo_condominio_id, funcao, inicio, registrado_por_id)
      values (${c}, ${v}, 'sindico_profissional', ${DESDE}, ${admin.id})`;
    for (const p of [await pessoa(), daEquipe, sindico]) {
      await negadas(p, DO_ADMIN, 'admin');
      await negadas(p, DO_SUPORTE, 'suporte');
    }
    await negadas((await suporte()).p, DO_ADMIN, 'admin');
    await negadas(admin, DO_SUPORTE, 'suporte');
  });

  test('sem token, 401', async () => {
    for (const [verbo, rota] of [...DO_ADMIN, ...DO_SUPORTE]) {
      const r = await request(app.getHttpServer())[verbo](rota);
      expect(codigo(r), rota).toEqual([401, 'SESSAO_EXPIRADA']);
    }
  });

  test('atribuição encerrada vale na requisição seguinte', async () => {
    const outro = await pessoa();
    const comoAdmin = await atribuir(outro, 'admin', admin);
    const s = await suporte();
    const c = await novoCondominio();
    await conceder(s.p, c);
    const acesso = (await abrir(s.p, c)).body.id as string;
    const fim = (a: string) => () =>
      su`update condomifacil.atribuicao_plataforma set fim = now() where id = ${a}`;
    const nega = [403, 'SEM_PERMISSAO'];
    await provarRevogacao(fim(comoAdmin), {
      nome: 'admin',
      acessar: async () => codigo(await pedir(outro, 'get', CONDOMINIOS)),
      permitido: [200, undefined],
      negado: nega,
    });
    await provarRevogacao(fim(s.atribuicao), {
      nome: 'suporte',
      // Acesso de outra pessoa: passa pelo guard e dá 404; sem atribuição, 403.
      acessar: async () => codigo(await encerrarAcesso(s.p, randomUUID())),
      permitido: [404, 'RECURSO_NAO_ENCONTRADO'],
      negado: nega,
    });
    expect(codigo(await encerrarAcesso(s.p, acesso))).toEqual(nega);
  });

  // Por último: o documento global passa a exigir aceite de todos.
  test('aceite pendente barra antes da atribuição', async () => {
    const s = await suporte();
    await token(admin);
    await token(s.p);
    await fx.begin(async (tx) => {
      const [d] = await tx<{ id: string }[]>`
        insert into condomifacil.documento (tipo, titulo)
        values ('termos_de_uso', 'Termos fictícios') returning id`;
      await tx`insert into condomifacil.documento_versao
          (documento_id, numero, conteudo_texto, publicado_em, vigente_desde)
        values (${d!.id}, 1, 'Texto fictício', ${DESDE}, ${DESDE})`;
    });
    for (const [p, rotas] of [
      [admin, DO_ADMIN],
      [s.p, DO_SUPORTE],
    ] as const) {
      for (const [verbo, rota] of rotas) {
        const r = await semGravar(() => pedir(p, verbo, rota, verbo === 'get' ? undefined : {}));
        expect(codigo(r), rota).toEqual([403, 'ACEITES_PENDENTES']);
      }
    }
  });
});
