// RM-22: planos, assinatura, administradoras, solicitação e transição, como app_user real.
// Cada teste roda numa transação desfeita no fim; os de concorrência usam condomínios próprios e
// deixam as linhas no banco descartável.
import { randomUUID } from 'node:crypto';
import type { TransactionSql as Tx } from 'postgres';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { conectar } from '../../db/scripts/ambiente.js';
import {
  carregarCenario,
  cnpjFicticio,
  condominio,
  governanca,
  juntar,
  type ModalidadeGestao,
  moradores,
  plataforma,
  precoPlanoId,
  usuario,
} from '../../db/seeds/fixtures.js';
import { abrirContexto, amb, BANCO_TESTE, type Contexto, disputar, resultado } from './apoio.js';

const CENARIO = 'plataforma-rm22';
const cond = (chave: string, modalidade_gestao: ModalidadeGestao) =>
  condominio(CENARIO, chave, { modalidade_gestao });
const ADM = cond('adm', 'com_administradora');
const OUTRO = cond('outro', 'com_administradora');
const AUTO = cond('auto', 'autogestao_essencial');
const VAZIO = cond('vazio', 'com_administradora'); // sem unidades nem síndico
const corrida = (n: number) => cond(`corrida-${n}`, 'com_administradora');
const C1 = corrida(1);
const C2 = corrida(2);
const C3 = corrida(3);
const C4 = corrida(4);
const C5 = corrida(5);
const C6 = corrida(6);
const C7 = corrida(7);
const IDA_E_VOLTA = cond('ida-e-volta', 'com_administradora');
const COM_GENTE = [ADM, OUTRO, AUTO, C1, C2, C3, C4, C5, C6, C7, IDA_E_VOLTA];
const TODOS = [...COM_GENTE, VAZIO];

const gente = COM_GENTE.map((c) => moradores(CENARIO, c, { comBlocos: false }));
const gestao = COM_GENTE.map((c, i) => governanca(CENARIO, c, gente[i]!));
const P = plataforma(CENARIO, TODOS);
const [admin, revisor, equipe] = P.usuarios.map((u) => u.id) as [string, string, string];
const administradora1 = P.administradoras[0]!.id;
const administradora2 = randomUUID();
const outraEquipe = usuario(CENARIO, 'outra-equipe');
const sindicoDe = (c: { id: string }) =>
  gente[COM_GENTE.findIndex((x) => x.id === c.id)]!.usuarios[0]!.id;
const DESDE = '2026-01-01T00:00:00Z';

const app = conectar(amb, 'app_user', BANCO_TESTE);
const ROLLBACK = new Error('rollback');

beforeAll(async () => {
  await carregarCenario(amb, {
    cenario: CENARIO,
    condominios: TODOS,
    ...juntar([
      ...gente,
      ...gestao,
      P,
      {
        usuarios: [outraEquipe],
        administradoras: [
          {
            id: administradora2,
            nome: 'Outra Administradora Fictícia',
            documento_protegido: cnpjFicticio(administradora2),
            encerrada_em: null,
          },
        ],
        usuariosAdministradora: [
          {
            id: randomUUID(),
            administradora_id: administradora2,
            usuario_id: outraEquipe.id,
            inicio: DESDE,
            fim: null,
          },
        ],
      },
    ]),
  });
});
afterAll(() => app.end());

const PLATAFORMA: Contexto = { usuario: admin, escopo: 'plataforma' };
const no = (c: { id: string }, pessoa: string): Contexto => ({ usuario: pessoa, condominio: c.id });
const desfeita = (ctx: Contexto, fn: (tx: Tx) => Promise<unknown>) =>
  expect(
    app.begin(async (tx) => {
      await abrirContexto(tx, ctx);
      await fn(tx);
      throw ROLLBACK;
    }),
  ).rejects.toBe(ROLLBACK);
/** Resultado do bloco com as verificações do commit antecipadas; o que falha é desfeito. */
const tentar = (tx: Tx, fn: (sp: Tx) => Promise<unknown>) =>
  resultado(
    tx.savepoint(async (sp) => {
      await fn(sp);
      await sp`set constraints all immediate`;
      await sp`set constraints all deferred`;
    }),
  );
const executar = (tx: Tx, comando: string) => tentar(tx, (sp) => sp.unsafe(comando));
type Linha = Record<string, string | number | null>;
const inserir = (tx: Tx, tabela: string, linha: Linha) =>
  tx`insert into ${tx(`condomifacil.${tabela}`)} ${tx(linha)}`;
const contar = async (tx: Tx, tabela: string) =>
  (await tx<[{ n: number }]>`select count(*)::int as n from ${tx(`condomifacil.${tabela}`)}`)[0].n;
const comitar = (ctx: Contexto, fn: (tx: Tx) => Promise<unknown>) =>
  app.begin(async (tx) => {
    await abrirContexto(tx, ctx);
    await fn(tx);
  });

const criarCondominio = (tx: Tx, extra: Linha = {}) => {
  const id = randomUUID();
  return inserir(tx, 'condominio', {
    id,
    nome: 'Condomínio Novo (fictício)',
    documento_protegido: cnpjFicticio(id),
    modalidade_gestao: 'autogestao_essencial',
    ...extra,
  });
};
const CICLO = '2900-01-10T03:00:00Z';
const agendar = async (tx: Tx, condominioId: string, preco: string, extra: Linha = {}) => {
  await tx`update condomifacil.assinatura_condominio set fim = ${CICLO}
    where condominio_id = ${condominioId} and fim is null`;
  await inserir(tx, 'assinatura_condominio', {
    condominio_id: condominioId,
    preco_plano_id: preco,
    inicio: CICLO,
    ciclo_dia: 10,
    ...extra,
  });
};
const registrar = (tx: Tx, condominioId: string, linha: Linha) =>
  inserir(tx, 'transicao_gestao', {
    condominio_id: condominioId,
    modalidade_anterior: 'com_administradora',
    autoridade_solicitante: 'sindico',
    representacao_verificada: 'mandato_vigente',
    registrado_por_id: admin,
    ...linha,
  });
const mudarModalidade = (tx: Tx, id: string, m: ModalidadeGestao) =>
  tx`update condomifacil.condominio set modalidade_gestao = ${m} where id = ${id}`;
const encerrarAdministracao = (tx: Tx, id: string) =>
  tx`update condomifacil.administracao_condominio set fim = now()
    where condominio_id = ${id} and fim is null`;
const administrar = (tx: Tx, condominio_id: string, administradora_id: string) =>
  inserir(tx, 'administracao_condominio', { condominio_id, administradora_id, inicio: DESDE });
const trocarAdministradora = async (tx: Tx, id: string) => {
  await registrar(tx, id, {
    modalidade_nova: 'com_administradora',
    administradora_id: administradora2,
  });
  await encerrarAdministracao(tx, id);
  await administrar(tx, id, administradora2);
};
const paraAutogestao = async (tx: Tx, id: string) => {
  await registrar(tx, id, { modalidade_nova: 'autogestao_essencial' });
  await encerrarAdministracao(tx, id);
  await mudarModalidade(tx, id, 'autogestao_essencial');
};
const pedir = (tx: Tx, condominioId: string, solicitante: string, extra: Linha = {}) =>
  inserir(tx, 'solicitacao', {
    condominio_id: condominioId,
    solicitante_id: solicitante,
    tipo: 'cadastro',
    descricao: 'Pedido fictício',
    ...extra,
  });
const decidir = (tx: Tx, id: string, executor: string, motivo: string | null = null) =>
  tx`update condomifacil.solicitacao set estado = ${motivo === null ? 'concluida' : 'recusada'},
       atendida_em = clock_timestamp(), executor_id = ${executor}, motivo_recusa = ${motivo}
     where id = ${id} and estado = 'pendente'`;

// planos -----------------------------------------------------------------------------------------

test('carga de preços igual à tabela da RN 11; acima de 600 é sob consulta, com nulos', async () => {
  const linhas = await app`
    select p.codigo, p.nome, pp.unidades_de as de, pp.unidades_ate as ate,
           pp.valor_centavos::int as valor, pp.sob_consulta, pp.vigente_ate, pp.versao_migracao
    from condomifacil.preco_plano pp join condomifacil.plano p on p.id = pp.plano_id
    order by pp.unidades_de`;
  const faixas = [
    [1, 30, 9900],
    [31, 80, 17900],
    [81, 150, 29900],
    [151, 300, 49900],
    [301, 600, 79900],
    [601, null, null],
  ] as const;
  expect(linhas.map((l) => ({ ...l }))).toEqual(
    faixas.map(([de, ate, valor]) => ({
      codigo: 'essencial',
      nome: 'Essencial',
      de,
      ate,
      valor,
      sob_consulta: ate === null,
      vigente_ate: null,
      versao_migracao: '202612280002',
    })),
  );
});

test('preço: sobreposição, zero e valor nulo fora do sob consulta são recusados; app_user só lê', async () => {
  const fx = conectar(amb, 'fixtures', BANCO_TESTE);
  try {
    const incluir = (extra: Linha) =>
      resultado(
        fx.begin(async (tx) => {
          const [p] = await tx<[{ id: string }]>`
            select id from condomifacil.plano where codigo = 'essencial'`;
          await inserir(tx, 'preco_plano', {
            plano_id: p.id,
            unidades_de: 20,
            unidades_ate: 40,
            valor_centavos: 100,
            vigente_desde: '2027-01-01T00:00:00Z',
            origem: 'carga_versionada',
            versao_migracao: 'teste',
            ...extra,
          });
          throw ROLLBACK;
        }),
      );
    const passado = { vigente_desde: '2020-01-01', vigente_ate: '2021-01-01' };
    expect(await incluir({})).toBe('preco_plano_sem_sobreposicao');
    expect(await incluir(passado)).toBe(String(ROLLBACK));
    expect(await incluir({ ...passado, valor_centavos: 0 })).toMatch(/valor_centavos/);
    expect(await incluir({ ...passado, valor_centavos: null })).toBe('preco_plano_sob_consulta');
  } finally {
    await fx.end();
  }
  await desfeita(PLATAFORMA, async (tx) => {
    expect(await executar(tx, 'update condomifacil.preco_plano set valor_centavos = 1')).toBe(
      '42501',
    );
    expect(await executar(tx, 'delete from condomifacil.plano')).toBe('42501');
  });
});

// escopo plataforma ------------------------------------------------------------------------------

const GESTAO = [
  'bloco',
  'unidade',
  'portaria',
  'portaria_bloco',
  'vinculo_condominio',
  'contrato_locacao',
  'versao_locacao',
  'vinculo_unidade',
  'episodio_moradia',
  'habilitacao_unidade',
  'mandato',
  'substituicao',
  'funcionario',
  'solicitacao',
  'parametro_condominio',
  'auditoria',
  'evento_saida',
  'requisicao_idempotente',
];
const CADASTRO = [
  'administradora',
  'usuario_administradora',
  'transicao_gestao',
  'atribuicao_plataforma',
];

test('escopo plataforma: lê os condomínios e as contagens, nada de gestão', async () => {
  await desfeita(no(ADM, sindicoDe(ADM)), async (tx) => {
    await pedir(tx, ADM.id, sindicoDe(ADM));
    await abrirContexto(tx, PLATAFORMA);
    for (const t of GESTAO) expect([t, await contar(tx, t)]).toEqual([t, 0]);
    const vistos = await tx<{ id: string }[]>`select id from condomifacil.condominio`;
    expect(vistos.map((c) => c.id)).toEqual(expect.arrayContaining(TODOS.map((c) => c.id)));
    const [a] = await tx`select unidades, solicitacoes_pendentes as pendentes
      from condomifacil.apuracao_condominio where condominio_id = ${ADM.id}`;
    expect(a).toEqual({ unidades: 3, pendentes: 1 });
  });
});

test('sem o escopo, ou com ele e um condomínio aberto, a plataforma não vale', async () => {
  const contextos: [Contexto, number][] = [
    [{ usuario: sindicoDe(ADM) }, 0],
    [{ ...no(ADM, sindicoDe(ADM)), escopo: 'plataforma' }, 1],
  ];
  for (const [ctx, condominios] of contextos)
    await desfeita(ctx, async (tx) => {
      for (const t of CADASTRO) expect([t, await contar(tx, t)]).toEqual([t, 0]);
      expect(await contar(tx, 'condominio')).toBe(condominios);
      expect(await tentar(tx, (sp) => criarCondominio(sp))).toBe('42501');
      expect((await mudarModalidade(tx, ADM.id, 'autogestao_essencial')).count).toBe(0);
    });
});

test('condominio: CNPJ e modalidade obrigatórios, formato do contrato, CNPJ único e sem DELETE', async () => {
  await desfeita(PLATAFORMA, async (tx) => {
    expect(await tentar(tx, (sp) => criarCondominio(sp))).toBe('ok');
    const casos: [Linha, string][] = [
      [{ documento_protegido: null }, 'condominio_cnpj_obrigatorio'],
      [{ documento_protegido: '12.345.678/0001-90' }, 'condominio_cnpj_obrigatorio'],
      [{ documento_protegido: 'abcdefghijkl00' }, 'condominio_cnpj_obrigatorio'],
      [{ documento_protegido: ADM.documento_protegido }, 'condominio_cnpj_unico'],
      [{ modalidade_gestao: null }, 'condominio_modalidade_obrigatoria'],
      [{ nome: 'x'.repeat(121) }, 'condominio_nome_tamanho'],
    ];
    for (const [extra, restricao] of casos)
      expect(await tentar(tx, (sp) => criarCondominio(sp, extra))).toBe(restricao);
    expect(await executar(tx, 'delete from condomifacil.condominio')).toBe('42501');
  });
});

test('projeções: acompanham unidade e mandato e não se alteram diretamente', async () => {
  const [sindico, , conselheiro] = gestao[0]!.mandatos.map((m) => m.id);
  await desfeita(no(ADM, sindicoDe(ADM)), async (tx) => {
    await inserir(tx, 'unidade', { condominio_id: ADM.id, identificacao: '900' });
    await tx`update condomifacil.mandato set fim = now(), encerramento_motivo = 'renuncia'
      where id = ${sindico!}`;
    for (const c of [
      'update condomifacil.apuracao_condominio set unidades = 0',
      'update condomifacil.vigencia_sindico set fim = null',
      `insert into condomifacil.vigencia_sindico (mandato_id, condominio_id, inicio)
         values ('${conselheiro}', '${ADM.id}', now())`,
    ])
      expect(await executar(tx, c), c).toBe('projecao_so_por_gatilho');
    await abrirContexto(tx, PLATAFORMA);
    const [r] = await tx`select a.unidades, v.fim = now() as encerrado
      from condomifacil.apuracao_condominio a
      join condomifacil.vigencia_sindico v on v.condominio_id = a.condominio_id
      where a.condominio_id = ${ADM.id}`;
    expect(r).toEqual({ unidades: 4, encerrado: true });
  });
});

test('usuario na plataforma: equipe, plataforma e e-mail exato; morador só pelo e-mail', async () => {
  const email = 'pessoa.nova@exemplo.test';
  await desfeita({ ...PLATAFORMA, email }, async (tx) => {
    const ids = (await tx`select id from condomifacil.usuario`).map((u) => u.id);
    expect(ids).toEqual(expect.arrayContaining([admin, revisor, equipe, outraEquipe.id]));
    expect(ids).not.toContain(sindicoDe(ADM));
    const criar = (e: string) =>
      tentar(tx, (sp) =>
        inserir(sp, 'usuario', { id: randomUUID(), nome: 'Pessoa Nova', email_normalizado: e }),
      );
    expect(await criar('outro@exemplo.test')).toBe('42501');
    expect(await criar(email)).toBe('ok');
    expect(await executar(tx, 'select senha_hash from condomifacil.usuario')).toBe('42501');
  });
  const doSindico = gente[0]!.usuarios[0]!.email_normalizado!;
  await desfeita({ ...PLATAFORMA, email: doSindico }, async (tx) => {
    const r = await tx`select from condomifacil.usuario where id = ${sindicoDe(ADM)}`;
    expect(r).toHaveLength(1);
  });
});

// administradora ---------------------------------------------------------------------------------

test('equipe: descobre só os condomínios da própria administradora; encerrada a pessoa, nenhum', async () => {
  const meus = async (tx: Tx) =>
    (await tx`select condominio_id as c from condomifacil.administracao_condominio`)
      .map((l) => l.c as string)
      .sort();
  await desfeita({ usuario: equipe }, async (tx) => {
    // C1 fica de fora da comparação: o teste de concorrência troca a administradora dele.
    const daPrimeira = P.administracoes.map((a) => a.condominio_id);
    expect((await meus(tx)).filter((c) => c !== C1.id)).toEqual(
      daPrimeira.filter((c) => c !== C1.id).sort(),
    );
    const membros = await tx`select usuario_id as u from condomifacil.usuario_administradora`;
    expect(membros.map((m) => m.u)).toEqual([equipe]);
    for (const t of ['administradora', 'condominio', 'assinatura_condominio', 'unidade'])
      expect([t, await contar(tx, t)]).toEqual([t, 0]);
    expect((await encerrarAdministracao(tx, ADM.id)).count).toBe(0);
  });
  await desfeita({ usuario: outraEquipe.id }, async (tx) =>
    expect(await meus(tx)).not.toContain(ADM.id),
  );
  // Com o condomínio aberto, cada um confere só a própria participação.
  for (const [pessoa, n] of [
    [equipe, 1],
    [outraEquipe.id, 0],
  ] as const)
    await desfeita(no(ADM, pessoa), async (tx) => {
      const r = await tx`select from condomifacil.administracao_condominio ac
        join condomifacil.usuario_administradora ua using (administradora_id)
        where ac.fim is null and ua.fim is null`;
      expect(r).toHaveLength(n);
    });
  await desfeita(PLATAFORMA, async (tx) => {
    await tx`update condomifacil.usuario_administradora set fim = now()
      where usuario_id = ${equipe}`;
    await abrirContexto(tx, { usuario: equipe });
    expect(await meus(tx)).toEqual([]);
  });
});

test('administradora: CNPJ, pessoa única, sem autoconcessão; encerrar encerra a equipe e não reabre', async () => {
  await desfeita(PLATAFORMA, async (tx) => {
    const cadastrar = (documento_protegido: string) =>
      tentar(tx, (sp) => inserir(sp, 'administradora', { nome: 'Nova', documento_protegido }));
    expect(await cadastrar(cnpjFicticio(administradora1))).toBe('administradora_cnpj_unico');
    expect(await cadastrar('123')).toBe('administradora_cnpj_formato');
    const incluir = (usuario_id: string) =>
      tentar(tx, (sp) =>
        inserir(sp, 'usuario_administradora', {
          administradora_id: administradora2,
          usuario_id,
          inicio: DESDE,
        }),
      );
    expect(await incluir(outraEquipe.id)).toBe('usuario_administradora_vigente');
    expect(await incluir(admin)).toBe('42501');

    const encerrar = (sp: Tx, id: string, em: string | null = new Date(0).toISOString()) =>
      sp`update condomifacil.administradora set encerrada_em = ${em} where id = ${id}`;
    expect(await tentar(tx, (sp) => encerrar(sp, administradora1))).toBe(
      'administradora_sem_administracao_vigente',
    );
    const nova = randomUUID();
    await inserir(tx, 'administradora', {
      id: nova,
      nome: 'Terceira Fictícia',
      documento_protegido: cnpjFicticio(nova),
    });
    await inserir(tx, 'usuario_administradora', {
      administradora_id: nova,
      usuario_id: outraEquipe.id,
      inicio: DESDE,
    });
    expect((await encerrar(tx, nova)).count).toBe(1);
    const abertas = await tx`select from condomifacil.usuario_administradora
      where administradora_id = ${nova} and fim is null`;
    expect(abertas).toHaveLength(0);
    expect((await encerrar(tx, nova, null)).count).toBe(0);
    expect(await tentar(tx, (sp) => administrar(sp, VAZIO.id, nova))).toBe('administradora_ativa');
  });
});

// papel de plataforma ---------------------------------------------------------------------------

test('atribuição de plataforma: cada um lê só a própria; nenhuma nasce pela API nem por autoconcessão', async () => {
  await desfeita({ usuario: revisor }, async (tx) => {
    const r = await tx`select usuario_id as u from condomifacil.atribuicao_plataforma`;
    expect(r.map((l) => l.u)).toEqual([revisor]);
  });
  await desfeita({ usuario: equipe }, async (tx) =>
    expect(await contar(tx, 'atribuicao_plataforma')).toBe(0),
  );
  const atribuicao = {
    usuario_id: equipe,
    papel: 'admin',
    inicio: DESDE,
    concedente_usuario_id: admin,
  };
  await desfeita(PLATAFORMA, async (tx) =>
    expect(await tentar(tx, (sp) => inserir(sp, 'atribuicao_plataforma', atribuicao))).toBe(
      '42501',
    ),
  );
  // As restrições valem também para a fixture, única origem da primeira atribuição (E5).
  const fx = conectar(amb, 'fixtures', BANCO_TESTE);
  try {
    const incluir = (extra: Linha) =>
      resultado(
        fx.begin(async (tx) => {
          await inserir(tx, 'atribuicao_plataforma', { ...atribuicao, ...extra });
          throw ROLLBACK;
        }),
      );
    expect(await incluir({})).toBe(String(ROLLBACK));
    expect(await incluir({ concedente_usuario_id: equipe })).toBe('atribuicao_sem_autoconcessao');
    expect(await incluir({ usuario_id: revisor })).toBe('atribuicao_plataforma_vigente');
  } finally {
    await fx.end();
  }
});

// solicitação ------------------------------------------------------------------------------------

test('solicitação: limites, quem pediu não decide, decisão única e motivo só na recusa', async () => {
  const sindico = sindicoDe(ADM);
  await desfeita(no(ADM, sindico), async (tx) => {
    const casos: [Linha, string | RegExp][] = [
      [{ descricao: '' }, /descricao/],
      [{ descricao: 'x'.repeat(1001) }, /descricao/],
      [{ tipo: 'cobranca_extra' }, /tipo/],
      [{ unidade_id: gente[1]!.unidades[0]!.id }, /unidade_id/], // de outro condomínio
      [{ solicitante_id: equipe }, '42501'],
      [{ condominio_id: OUTRO.id }, '42501'],
    ];
    for (const [extra, esperado] of casos)
      expect(await tentar(tx, (sp) => pedir(sp, ADM.id, sindico, extra))).toMatch(esperado);
    const [a, b] = [randomUUID(), randomUUID()];
    await pedir(tx, ADM.id, sindico, { id: a, descricao: 'x'.repeat(1000) });
    await pedir(tx, ADM.id, sindico, { id: b, unidade_id: gente[0]!.unidades[0]!.id });
    expect(await tentar(tx, (sp) => decidir(sp, a, sindico))).toBe('solicitacao_propria');
    expect(await tentar(tx, (sp) => decidir(sp, a, equipe))).toBe('42501'); // executor forjado
    expect(await executar(tx, "update condomifacil.solicitacao set descricao = 'x'")).toBe('42501');

    await abrirContexto(tx, no(OUTRO, equipe));
    expect(await contar(tx, 'solicitacao')).toBe(0);
    expect((await decidir(tx, a, equipe)).count).toBe(0);

    await abrirContexto(tx, no(ADM, equipe));
    expect(
      await executar(
        tx,
        `update condomifacil.solicitacao set estado = 'recusada', atendida_em = clock_timestamp(),
           executor_id = '${equipe}' where id = '${a}'`,
      ),
    ).toBe('solicitacao_motivo_so_na_recusa');
    expect(await tentar(tx, (sp) => decidir(sp, a, equipe, 'x'.repeat(501)))).toMatch(/motivo/);
    expect((await decidir(tx, a, equipe)).count).toBe(1);
    expect((await decidir(tx, b, equipe, 'Motivo fictício')).count).toBe(1);
    expect((await decidir(tx, a, equipe, 'De novo')).count).toBe(0);
    const [r] = await tx`select solicitacoes_pendentes as n from condomifacil.apuracao_condominio`;
    expect(r).toEqual({ n: 0 });
  });
  await desfeita(no(AUTO, sindicoDe(AUTO)), async (tx) =>
    expect(await tentar(tx, (sp) => pedir(sp, AUTO.id, sindicoDe(AUTO)))).toBe(
      'solicitacao_modalidade',
    ),
  );
});

// assinatura e transição -------------------------------------------------------------------------

test('assinatura: a agendada convive com a vigente; fora da transição só muda o negociado', async () => {
  const id = ADM.id;
  const mesma = precoPlanoId();
  await desfeita(PLATAFORMA, async (tx) => {
    expect(
      await tentar(tx, (sp) =>
        inserir(sp, 'assinatura_condominio', {
          condominio_id: id,
          preco_plano_id: mesma,
          inicio: CICLO,
          ciclo_dia: 10,
        }),
      ),
    ).toBe('assinatura_condominio_uma_vigente');
    const recusas: [string, Linha, string | RegExp][] = [
      [precoPlanoId(31), {}, 'assinatura_so_valor_negociado'],
      [mesma, { ciclo_dia: 11 }, 'assinatura_so_valor_negociado'],
      [mesma, { ciclo_dia: 29 }, /ciclo_dia/],
      [mesma, { valor_negociado_centavos: 0 }, /valor_negociado/],
    ];
    for (const [preco, extra, esperado] of recusas)
      expect(await tentar(tx, (sp) => agendar(sp, id, preco, extra))).toMatch(esperado);
    const alterar = (set: string) =>
      executar(
        tx,
        `update condomifacil.assinatura_condominio set ${set}
         where condominio_id = '${id}' and fim is null`,
      );
    expect(await alterar(`fim = '${CICLO}'`)).toBe('assinatura_aberta');
    expect(await alterar('fim = now()')).toBe('42501'); // retroativo
    expect(await alterar('valor_negociado_centavos = 1')).toBe('42501');

    // A segunda substitui a agendada: cancela (período vazio) e inclui outra no mesmo ciclo.
    for (const valor of [150000, 160000])
      expect(
        await tentar(tx, (sp) => agendar(sp, id, mesma, { valor_negociado_centavos: valor })),
      ).toBe('ok');
    const valores = await tx`select valor_negociado_centavos::int as v, fim is null as aberta
      from condomifacil.assinatura_condominio
      where condominio_id = ${id} and (fim is null or now() <@ tstzrange(inicio, fim))
      order by inicio`;
    expect(valores.map((l) => ({ ...l }))).toEqual([
      { v: null, aberta: false },
      { v: 160000, aberta: true },
    ]);
  });
  await desfeita(no(ADM, sindicoDe(ADM)), async (tx) => {
    const r = await tx`select condominio_id as c from condomifacil.assinatura_condominio`;
    expect(r.map((l) => l.c)).toEqual([id]);
    expect(await tentar(tx, (sp) => agendar(sp, id, mesma))).toBe('42501');
  });
});

test('transição: modalidade e administradora só mudam por ela, completa e na mesma transação', async () => {
  const id = ADM.id;
  await desfeita(PLATAFORMA, async (tx) => {
    expect(await tentar(tx, (sp) => mudarModalidade(sp, id, 'autogestao_essencial'))).toBe(
      'gestao_so_pela_transicao',
    );
    expect(await tentar(tx, (sp) => encerrarAdministracao(sp, id))).toBe(
      'gestao_so_pela_transicao',
    );
    const auto = { modalidade_nova: 'autogestao_essencial' };
    const mesma = { modalidade_nova: 'com_administradora' };
    const casos: [Linha, string | RegExp][] = [
      [auto, 'gestao_do_condominio_coerente'], // registrada e não efetivada
      [{ ...auto, autoridade_solicitante: 'morador' }, /autoridade_solicitante/],
      [{ ...auto, representacao_verificada: 'outra' }, /representacao_verificada/],
      [{ ...auto, registrado_por_id: equipe }, '42501'],
      [
        {
          ...mesma,
          modalidade_anterior: 'autogestao_essencial',
          administradora_id: administradora2,
        },
        'transicao_gestao_sem_mudanca',
      ],
      [mesma, 'transicao_gestao_administradora'],
      [{ ...mesma, administradora_id: administradora1 }, 'transicao_gestao_sem_mudanca'],
    ];
    for (const [linha, esperado] of casos)
      expect(await tentar(tx, (sp) => registrar(sp, id, linha))).toMatch(esperado);

    expect(await tentar(tx, (sp) => trocarAdministradora(sp, id))).toBe('ok');
    expect(await executar(tx, 'update condomifacil.transicao_gestao set id = id')).toBe('42501');
    expect(await executar(tx, 'delete from condomifacil.transicao_gestao')).toBe('42501');
    await abrirContexto(tx, { usuario: equipe }); // a antiga perde na hora
    const r = await tx`select from condomifacil.administracao_condominio
      where condominio_id = ${id}`;
    expect(r).toHaveLength(0);
  });
  await desfeita(PLATAFORMA, async (tx) =>
    expect(await tentar(tx, (sp) => paraAutogestao(sp, id))).toBe('ok'),
  );
});

test('transição não muda faixa, ciclo nem valor da assinatura, e exige uma aberta no commit', async () => {
  await desfeita(PLATAFORMA, async (tx) => {
    const trocas: [string, Linha][] = [
      [precoPlanoId(31), {}],
      [precoPlanoId(), { ciclo_dia: 11 }],
      [precoPlanoId(), { valor_negociado_centavos: 150000 }],
    ];
    for (const [preco, extra] of trocas)
      expect(
        await tentar(tx, async (sp) => {
          await paraAutogestao(sp, ADM.id);
          await agendar(sp, ADM.id, preco, extra);
        }),
      ).toBe('assinatura_so_valor_negociado');
    expect(
      await tentar(tx, async (sp) => {
        await paraAutogestao(sp, ADM.id);
        await sp`update condomifacil.assinatura_condominio set fim = ${CICLO}
          where condominio_id = ${ADM.id}`;
      }),
    ).toBe('assinatura_aberta');
  });
});

test('transição de condomínio antigo, sem assinatura: exige a primeira na mesma transação', async () => {
  const id = randomUUID();
  await desfeita(PLATAFORMA, async (tx) => {
    await criarCondominio(tx, { id });
    const adotar = (comAssinatura: boolean) =>
      tentar(tx, async (sp) => {
        await registrar(sp, id, {
          modalidade_anterior: 'autogestao_essencial',
          modalidade_nova: 'com_administradora',
          administradora_id: administradora2,
        });
        await mudarModalidade(sp, id, 'com_administradora');
        await administrar(sp, id, administradora2);
        if (comAssinatura)
          await sp`insert into condomifacil.assinatura_condominio
              (condominio_id, preco_plano_id, inicio, ciclo_dia)
            values (${id}, ${precoPlanoId(81)}, now(), 15)`;
      });
    expect(await adotar(false)).toBe('assinatura_aberta');
    expect(await adotar(true)).toBe('ok');
  });
});

test('transição para autogestão: recusada com solicitação pendente e sem síndico', async () => {
  await desfeita(no(ADM, sindicoDe(ADM)), async (tx) => {
    await pedir(tx, ADM.id, sindicoDe(ADM));
    await abrirContexto(tx, PLATAFORMA);
    expect(await tentar(tx, (sp) => paraAutogestao(sp, ADM.id))).toBe(
      'transicao_gestao_solicitacoes_pendentes',
    );
    expect(await tentar(tx, (sp) => paraAutogestao(sp, VAZIO.id))).toBe(
      'transicao_gestao_sem_sindico',
    );
  });
});

// concorrência (transações commitadas em duas conexões) ------------------------------------------

test('concorrência: uma transição e uma administração vigente por condomínio', async () => {
  const trocar = (tx: Tx) => trocarAdministradora(tx, C1.id);
  expect(await disputar('app_user', [PLATAFORMA, trocar], [PLATAFORMA, trocar])).toEqual([
    'ok',
    'transicao_gestao_sem_mudanca',
  ]);
  const id = randomUUID();
  await comitar(PLATAFORMA, (tx) =>
    criarCondominio(tx, { id, modalidade_gestao: 'com_administradora' }),
  );
  const nascer = (tx: Tx) => administrar(tx, id, administradora1);
  expect(await disputar('app_user', [PLATAFORMA, nascer], [PLATAFORMA, nascer])).toEqual([
    'ok',
    'administracao_condominio_vigente',
  ]);
});

test('concorrência: uma decisão por solicitação; pedido e transição nunca deixam pendente na autogestão', async () => {
  const pedido = randomUUID();
  const s2 = sindicoDe(C2);
  await comitar(no(C2, s2), (tx) => pedir(tx, C2.id, s2, { id: pedido }));
  const afetadas: number[] = [];
  const decisao = async (tx: Tx) => {
    afetadas.push((await decidir(tx, pedido, equipe)).count);
  };
  const daEquipe = no(C2, equipe);
  expect(await disputar('app_user', [daEquipe, decisao], [daEquipe, decisao])).toEqual([
    'ok',
    'ok',
  ]);
  expect(afetadas).toEqual([1, 0]);

  const transicao = (c: { id: string }) =>
    [PLATAFORMA, (tx: Tx) => paraAutogestao(tx, c.id)] as [Contexto, (tx: Tx) => Promise<void>];
  const envio = (c: { id: string }) =>
    [no(c, sindicoDe(c)), (tx: Tx) => pedir(tx, c.id, sindicoDe(c))] as [
      Contexto,
      (tx: Tx) => Promise<unknown>,
    ];
  expect(await disputar('app_user', transicao(C3), envio(C3))).toEqual([
    'ok',
    'solicitacao_modalidade',
  ]);
  expect(await disputar('app_user', envio(C4), transicao(C4))).toEqual([
    'ok',
    'transicao_gestao_solicitacoes_pendentes',
  ]);
});

test('concorrência: administradora em encerramento não recebe pessoa', async () => {
  const id = randomUUID();
  await comitar(PLATAFORMA, (tx) =>
    inserir(tx, 'administradora', {
      id,
      nome: 'Encerrando',
      documento_protegido: cnpjFicticio(id),
    }),
  );
  expect(
    await disputar(
      'app_user',
      [
        PLATAFORMA,
        (tx) => tx`update condomifacil.administradora set encerrada_em = now() where id = ${id}`,
      ],
      [
        PLATAFORMA,
        (tx) =>
          inserir(tx, 'usuario_administradora', {
            administradora_id: id,
            usuario_id: equipe,
            inicio: DESDE,
          }),
      ],
    ),
  ).toEqual(['ok', 'administradora_ativa']);
});

test('concorrência: transição para autogestão espera o fim do único mandato e é recusada', async () => {
  const sindico = sindicoDe(C5);
  const encerrar = async (tx: Tx) => {
    const r = await tx`update condomifacil.mandato set fim = now(), encerramento_motivo = 'renuncia'
      where funcao in ('sindico_morador', 'sindico_profissional')`;
    expect(r.count).toBe(1);
  };
  expect(
    await disputar(
      'app_user',
      [no(C5, sindico), encerrar],
      [PLATAFORMA, (tx) => paraAutogestao(tx, C5.id)],
    ),
  ).toEqual(['ok', 'transicao_gestao_sem_sindico']);
});

test('concorrência: incluir unidades e transicionar não gera impasse, nas duas ordens', async () => {
  const incluir = (c: { id: string }, identificacao: string) => (tx: Tx) =>
    inserir(tx, 'unidade', { condominio_id: c.id, identificacao });
  // A inclusão na frente segura a apuração; a transição segura o condomínio e espera; a primeira
  // volta a precisar dos dois.
  expect(
    await disputar(
      'app_user',
      [no(C6, sindicoDe(C6)), incluir(C6, '901')],
      [PLATAFORMA, (tx) => paraAutogestao(tx, C6.id)],
      incluir(C6, '902'),
    ),
  ).toEqual(['ok', 'ok']);
  // A transição na frente segura os dois; a outra já referencia o condomínio (bloco) e espera a
  // apuração, enquanto a transição volta a gravar o condomínio.
  expect(
    await disputar(
      'app_user',
      [PLATAFORMA, (tx) => registrar(tx, C7.id, { modalidade_nova: 'autogestao_essencial' })],
      [
        no(C7, sindicoDe(C7)),
        async (tx) => {
          await inserir(tx, 'bloco', { condominio_id: C7.id, nome: 'Bloco Novo' });
          await incluir(C7, '901')(tx);
        },
      ],
      async (tx) => {
        await encerrarAdministracao(tx, C7.id);
        await mudarModalidade(tx, C7.id, 'autogestao_essencial');
      },
    ),
  ).toEqual(['ok', 'ok']);
  await desfeita(PLATAFORMA, async (tx) => {
    const r = await tx`select unidades as n from condomifacil.apuracao_condominio
      where condominio_id in ${tx([C6.id, C7.id])} order by unidades`;
    expect(r.map((l) => l.n)).toEqual([4, 5]);
  });
});

test('ida e volta antes do ciclo: a vigente e a agendada por ajuste não mudam', async () => {
  const id = IDA_E_VOLTA.id;
  const assinaturas = async () => {
    let linhas: unknown[] = [];
    await desfeita(PLATAFORMA, async (tx) => {
      linhas = (
        await tx`select * from condomifacil.assinatura_condominio
          where condominio_id = ${id} order by inicio`
      ).map((l) => ({ ...l }));
    });
    return linhas;
  };
  // Cada passo é uma transação própria, como na API.
  await comitar(PLATAFORMA, (tx) =>
    agendar(tx, id, precoPlanoId(), { valor_negociado_centavos: 150000 }),
  );
  const antes = await assinaturas();
  expect(antes).toHaveLength(2);
  await comitar(PLATAFORMA, (tx) => paraAutogestao(tx, id));
  expect(await assinaturas()).toEqual(antes);
  await comitar(PLATAFORMA, async (tx) => {
    await registrar(tx, id, {
      modalidade_anterior: 'autogestao_essencial',
      modalidade_nova: 'com_administradora',
      administradora_id: administradora1,
    });
    await mudarModalidade(tx, id, 'com_administradora');
    await administrar(tx, id, administradora1);
  });
  expect(await assinaturas()).toEqual(antes);
});
