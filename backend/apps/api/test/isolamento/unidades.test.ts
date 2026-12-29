// RM-21: estrutura (bloco, unidade, portaria), vínculos, locação, episódios e habilitação, como
// app_user real. Cada teste roda numa transação desfeita no fim, salvo a carga inicial e os testes
// de concorrência, que criam as próprias unidades e as deixam no banco descartável.
import { randomUUID } from 'node:crypto';
import type { TransactionSql as Tx } from 'postgres';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { conectar } from '../../db/scripts/ambiente.js';
import { carregarCenario, condominio, juntar, moradores } from '../../db/seeds/fixtures.js';
import { amb, BANCO_TESTE } from './apoio.js';

const CENARIO = 'unidades-rm21';
const A = condominio(CENARIO, 'a', { nome: 'Condomínio Unidades A (fictício)' });
const B = condominio(CENARIO, 'b', { nome: 'Condomínio Unidades B (fictício)' });
const mA = moradores(CENARIO, A, { comBlocos: true });
const mB = moradores(CENARIO, B, { comBlocos: true });
const [residida, alugada, desocupada] = mA.unidades.map((u) => u.id) as [string, string, string];
const [vDono101, , vInquilino, vDependente] = mA.vinculosUnidade.map((v) => v.id) as string[];
const [pDono101, pDono102, pInquilino, pDependente] = mA.vinculosCondominio.map(
  (v) => v.id,
) as string[];
const contrato = mA.contratosLocacao[0]!.id;
const titular = mA.usuarios[0]!.id;
const DEPOIS = '2026-06-01T00:00:00Z';

const TABELAS = {
  bloco: mA.blocos.length,
  unidade: mA.unidades.length,
  portaria: mA.portarias.length,
  portaria_bloco: mA.portariaBlocos.length,
  vinculo_condominio: mA.vinculosCondominio.length,
  contrato_locacao: mA.contratosLocacao.length,
  versao_locacao: mA.versoesLocacao.length,
  vinculo_unidade: mA.vinculosUnidade.length,
  episodio_moradia: mA.episodiosMoradia.length,
  habilitacao_unidade: mA.habilitacoesUnidade.length,
};

const app = conectar(amb, 'app_user', BANCO_TESTE);
const ROLLBACK = new Error('rollback');

beforeAll(async () => {
  expect(['carregado', 'ja-pronto']).toContain(
    await carregarCenario(amb, { cenario: CENARIO, condominios: [A, B], ...juntar([mA, mB]) }),
  );
});
afterAll(() => app.end());

const contexto = (tx: Tx, usuario: string, cond: string) =>
  tx`select set_config('app.usuario_id', ${usuario}, true), set_config('app.condominio_id', ${cond}, true)`;

/** Transação desfeita no fim, no contexto do condomínio A salvo outro contexto. */
const desfeita = (fn: (tx: Tx) => Promise<unknown>, usuario = titular, cond = A.id) =>
  expect(
    app.begin(async (tx) => {
      await contexto(tx, usuario, cond);
      await fn(tx);
      throw ROLLBACK;
    }),
  ).rejects.toBe(ROLLBACK);

/** Falha esperada num savepoint; `restricao` confere também o nome da constraint. */
const falha = (tx: Tx, code: string, q: (sp: Tx) => Promise<unknown>, restricao?: string) =>
  expect(tx.savepoint((sp) => q(sp))).rejects.toMatchObject(
    restricao ? { code, constraint_name: restricao } : { code },
  );

/** Antecipa as verificações do commit. */
const verificar = async (tx: Tx) => {
  await tx`set constraints all immediate`;
  await tx`set constraints all deferred`;
};
const falhaNoCommit = (tx: Tx, restricao: string, q: (sp: Tx) => Promise<unknown>) =>
  falha(
    tx,
    '23514',
    async (sp) => {
      await q(sp); // a escrita passa; quem recusa é a verificação diferida
      await verificar(sp);
    },
    restricao,
  );

type Linha = Record<string, string | number | boolean | null>;
const inserir = (tx: Tx, tabela: string, linha: Linha) =>
  tx`insert into ${tx(`condomifacil.${tabela}`)} ${tx({ condominio_id: A.id, ...linha })}`;
const habilitar = (tx: Tx, unidade_id: string, vinculo_unidade_id: string, extra: Linha = {}) =>
  inserir(tx, 'habilitacao_unidade', {
    unidade_id,
    vinculo_unidade_id,
    inicio: DEPOIS,
    registrado_por_id: titular,
    ...extra,
  });
const encerrarHabilitacao = (tx: Tx, unidade: string) =>
  tx`update condomifacil.habilitacao_unidade set fim = ${DEPOIS}
    where unidade_id = ${unidade} and fim is null`;
const ocupar = (tx: Tx, unidade: string, situacao: string, pendente = false) =>
  tx`update condomifacil.unidade
    set situacao_ocupacao = ${situacao}, regularizacao_pendente = ${pendente} where id = ${unidade}`;

const HABILITADO = 'unidade_habilitado_coerente';

// isolamento e privilégios -----------------------------------------------------------------------

test('isolamento: em cada tabela, A vê só A, B vê só B e sem contexto nada aparece', async () => {
  for (const [tabela, n] of Object.entries(TABELAS)) {
    const donos = (tx: Tx) =>
      tx<{ condominio_id: string }[]>`select condominio_id from ${tx(`condomifacil.${tabela}`)}`;
    for (const c of [A, B]) {
      await desfeita(
        async (tx) => {
          const linhas = await donos(tx);
          expect([tabela, linhas.length]).toEqual([tabela, n]);
          expect(linhas.every((l) => l.condominio_id === c.id)).toBe(true);
        },
        titular,
        c.id,
      );
    }
    await desfeita(async (tx) => expect(await donos(tx)).toHaveLength(0), '', '');
  }
});

test('escrita em outro condomínio: INSERT com condominio_id de B é 42501; UPDATE e DELETE em B não alcançam linha', async () => {
  const linhas: Record<string, Linha> = {
    bloco: { nome: 'X' },
    unidade: { identificacao: 'X' },
    portaria: { nome: 'X', atende_todos_blocos: true },
    portaria_bloco: { portaria_id: mB.portarias[1]!.id, bloco_id: mB.blocos[0]!.id },
    vinculo_condominio: { usuario_id: titular, inicio: DEPOIS },
    contrato_locacao: {
      unidade_id: mB.unidades[2]!.id,
      inquilino_vinculo_id: mB.vinculosCondominio[2]!.id,
      inicio: DEPOIS,
    },
    versao_locacao: {
      contrato_locacao_id: mB.contratosLocacao[0]!.id,
      numero: 2,
      inicio_contratual: '2026-06-01',
      registrado_por_id: titular,
    },
    vinculo_unidade: {
      vinculo_condominio_id: mB.vinculosCondominio[0]!.id,
      unidade_id: mB.unidades[2]!.id,
      tipo: 'proprietario_representante',
      inicio: DEPOIS,
    },
    episodio_moradia: { vinculo_unidade_id: mB.vinculosUnidade[1]!.id, inicio: DEPOIS },
    habilitacao_unidade: {
      unidade_id: mB.unidades[2]!.id,
      vinculo_unidade_id: mB.vinculosUnidade[0]!.id,
      inicio: DEPOIS,
      registrado_por_id: titular,
    },
  };
  expect(Object.keys(linhas)).toEqual(Object.keys(TABELAS));
  await desfeita(async (tx) => {
    for (const [tabela, linha] of Object.entries(linhas))
      await falha(tx, '42501', (sp) => inserir(sp, tabela, { condominio_id: B.id, ...linha }));
    const alteracoes = {
      bloco: "nome = 'X'",
      unidade: "identificacao = 'X'",
      portaria: "nome = 'X'",
      vinculo_condominio: 'fim = now()',
      contrato_locacao: 'encerrado_em = now()',
      vinculo_unidade: 'fim = now()',
      episodio_moradia: 'fim = now()',
      habilitacao_unidade: 'fim = now()',
    };
    for (const [tabela, set] of Object.entries(alteracoes)) {
      const r = await tx.unsafe(
        `update condomifacil.${tabela} set ${set} where condominio_id = $1`,
        [B.id],
      );
      expect([tabela, r.count]).toEqual([tabela, 0]);
    }
    const r = await tx`delete from condomifacil.portaria_bloco where condominio_id = ${B.id}`;
    expect(r.count).toBe(0);
  });
});

test('sem DELETE (exceto portaria_bloco) e UPDATE só nas colunas que mudam; app_user só lê condominio', async () => {
  await desfeita(async (tx) => {
    for (const tabela of Object.keys(TABELAS).filter((t) => t !== 'portaria_bloco'))
      await falha(tx, '42501', (sp) => sp`delete from ${sp(`condomifacil.${tabela}`)}`);
    const proibidas = [
      'bloco set condominio_id = condominio_id',
      'unidade set condominio_id = condominio_id',
      'portaria_bloco set bloco_id = bloco_id',
      'vinculo_condominio set usuario_id = usuario_id',
      'contrato_locacao set inquilino_vinculo_id = inquilino_vinculo_id',
      'versao_locacao set fim_contratual = null',
      "vinculo_unidade set tipo = 'inquilino'",
      'episodio_moradia set inicio = inicio',
      'habilitacao_unidade set vinculo_unidade_id = vinculo_unidade_id',
    ];
    for (const p of proibidas)
      await falha(tx, '42501', (sp) => sp.unsafe(`update condomifacil.${p}`));
    // RM-22: o grant existe para o escopo 'plataforma'; com condomínio aberto nenhuma linha casa.
    const r =
      await tx`update condomifacil.condominio set modalidade_gestao = 'autogestao_essencial'`;
    expect(r.count).toBe(0);
  });
});

test('autor do registro é o titular da transação em versao_locacao e habilitacao_unidade', async () => {
  const outro = mA.usuarios[1]!.id;
  await desfeita(async (tx) => {
    const versao = (sp: Tx, autor: string) =>
      inserir(sp, 'versao_locacao', {
        contrato_locacao_id: contrato,
        numero: 2,
        inicio_contratual: '2026-01-01',
        registrado_por_id: autor,
      });
    await falha(tx, '42501', (sp) => versao(sp, outro));
    await versao(tx, titular);
    await falha(tx, '23505', (sp) => versao(sp, titular)); // número repetido no contrato
    await encerrarHabilitacao(tx, residida);
    await falha(tx, '42501', (sp) =>
      habilitar(sp, residida, vDono101!, { registrado_por_id: outro }),
    );
  });
});

test('titular lê só os próprios vinculo_condominio sem condomínio aberto; isso não amplia nada em outro condomínio nem dá escrita', async () => {
  const meuEmB = randomUUID();
  const fx = conectar(amb, 'fixtures', BANCO_TESTE);
  try {
    // A mesma pessoa ganha vínculo também em B.
    await fx`insert into condomifacil.vinculo_condominio (id, condominio_id, usuario_id, inicio, fim)
      values (${meuEmB}, ${B.id}, ${titular}, ${DEPOIS}, ${DEPOIS})`;
    const vistos = async (tx: Tx) =>
      (await tx<{ id: string }[]>`select id from condomifacil.vinculo_condominio`).map((r) => r.id);
    await desfeita(
      async (tx) => {
        expect((await vistos(tx)).sort()).toEqual([pDono101!, meuEmB].sort());
        const r = await tx`update condomifacil.vinculo_condominio set fim = now()`;
        expect(r.count).toBe(0);
        await falha(tx, '42501', (sp) =>
          inserir(sp, 'vinculo_condominio', { usuario_id: titular, inicio: DEPOIS }),
        );
        for (const t of Object.keys(TABELAS).filter((x) => x !== 'vinculo_condominio'))
          expect(await tx`select 1 from ${tx(`condomifacil.${t}`)}`).toHaveLength(0);
      },
      titular,
      '',
    );
    await desfeita(async (tx) => expect(await vistos(tx)).not.toContain(meuEmB)); // A aberto
  } finally {
    await fx`delete from condomifacil.vinculo_condominio where id = ${meuEmB}`;
    await fx.end();
  }
});

// estrutura --------------------------------------------------------------------------------------

test('FK composta: referência a linha de outro condomínio é 23503', async () => {
  const [bBloco, bUnidade] = [mB.blocos[0]!.id, mB.unidades[2]!.id];
  const [bVinculo, bVinculoUnidade] = [mB.vinculosCondominio[0]!.id, mB.vinculosUnidade[0]!.id];
  const casos: [string, Linha][] = [
    ['unidade', { identificacao: '900', bloco_id: bBloco }],
    ['portaria_bloco', { portaria_id: mA.portarias[1]!.id, bloco_id: bBloco }],
    ['portaria_bloco', { portaria_id: mB.portarias[1]!.id, bloco_id: mA.blocos[0]!.id }],
    [
      'contrato_locacao',
      { unidade_id: bUnidade, inquilino_vinculo_id: pInquilino!, inicio: DEPOIS },
    ],
    [
      'contrato_locacao',
      { unidade_id: desocupada, inquilino_vinculo_id: bVinculo, inicio: DEPOIS },
    ],
    [
      'versao_locacao',
      {
        contrato_locacao_id: mB.contratosLocacao[0]!.id,
        numero: 9,
        inicio_contratual: '2026-01-01',
        registrado_por_id: titular,
      },
    ],
    [
      'vinculo_unidade',
      {
        vinculo_condominio_id: bVinculo,
        unidade_id: desocupada,
        tipo: 'proprietario_representante',
        inicio: DEPOIS,
      },
    ],
    [
      'vinculo_unidade',
      {
        vinculo_condominio_id: pDono101!,
        unidade_id: bUnidade,
        tipo: 'proprietario_representante',
        inicio: DEPOIS,
      },
    ],
    ['episodio_moradia', { vinculo_unidade_id: bVinculoUnidade, inicio: DEPOIS }],
    [
      'habilitacao_unidade',
      {
        unidade_id: desocupada,
        vinculo_unidade_id: bVinculoUnidade,
        inicio: DEPOIS,
        registrado_por_id: titular,
      },
    ],
  ];
  await desfeita(async (tx) => {
    for (const [tabela, linha] of casos)
      await falha(tx, '23503', (sp) => inserir(sp, tabela, linha));
    // Vínculo do mesmo condomínio, mas de outra unidade.
    await falha(tx, '23503', (sp) => habilitar(sp, desocupada, vDono101!));
  });
});

test('unidade: aceita sem bloco; identificação repetida é 23505 com ou sem bloco; fração positiva', async () => {
  await desfeita(async (tx) => {
    const [blocoA, blocoB] = mA.blocos.map((b) => b.id) as [string, string];
    await inserir(tx, 'unidade', { identificacao: '101' }); // sem bloco não colide com A-101
    await falha(tx, '23505', (sp) => inserir(sp, 'unidade', { identificacao: '101' }));
    await falha(tx, '23505', (sp) =>
      inserir(sp, 'unidade', { identificacao: '101', bloco_id: blocoA }),
    );
    await inserir(tx, 'unidade', {
      identificacao: '101',
      bloco_id: blocoB,
      fracao_ideal: '0.0125',
    });
    await falha(tx, '23505', (sp) => inserir(sp, 'bloco', { nome: 'A' }));
    for (const fracao_ideal of ['0', '-1', 'NaN', 'Infinity'])
      await falha(tx, '23514', (sp) =>
        inserir(sp, 'unidade', { identificacao: 'fracao', fracao_ideal }),
      );
    const [u] = await tx`select situacao_ocupacao, regularizacao_pendente, versao
      from condomifacil.unidade where identificacao = '101' and bloco_id is null`;
    expect(u).toEqual({
      situacao_ocupacao: 'desocupada',
      regularizacao_pendente: false,
      versao: 1,
    });
    await verificar(tx);
  });
});

test('portaria: sem bloco é recusada no commit; a que atende todos não tem associação; troca de blocos na mesma transação', async () => {
  const REGRA = 'portaria_blocos_coerentes';
  const [blocoA, blocoB] = mA.blocos.map((b) => b.id) as [string, string];
  const [principal, doBlocoB] = mA.portarias.map((p) => p.id) as [string, string];
  await expect(
    app.begin(async (tx) => {
      await contexto(tx, titular, A.id);
      await inserir(tx, 'portaria', { nome: 'Sem bloco', atende_todos_blocos: false });
    }),
  ).rejects.toMatchObject({ code: '23514', constraint_name: REGRA });
  await desfeita(async (tx) => {
    await falhaNoCommit(tx, REGRA, (sp) =>
      inserir(sp, 'portaria_bloco', { portaria_id: principal, bloco_id: blocoA }),
    );
    await falhaNoCommit(
      tx,
      REGRA,
      (sp) => sp`delete from condomifacil.portaria_bloco where portaria_id = ${doBlocoB}`,
    );
    await falhaNoCommit(
      tx,
      REGRA,
      (sp) =>
        sp`update condomifacil.portaria set atende_todos_blocos = true where id = ${doBlocoB}`,
    );
    await tx`delete from condomifacil.portaria_bloco where portaria_id = ${doBlocoB} and bloco_id = ${blocoB}`;
    await inserir(tx, 'portaria_bloco', { portaria_id: doBlocoB, bloco_id: blocoA });
    await verificar(tx);
  });
});

// vínculos e locação -----------------------------------------------------------------------------

test('um vigente por pessoa no condomínio, um contrato ativo e um proprietário representante por unidade', async () => {
  await desfeita(async (tx) => {
    await falha(tx, '23505', (sp) =>
      inserir(sp, 'vinculo_condominio', { usuario_id: titular, inicio: DEPOIS }),
    );
    await falha(tx, '23505', (sp) =>
      inserir(sp, 'contrato_locacao', {
        unidade_id: alugada,
        inquilino_vinculo_id: pDependente!,
        inicio: DEPOIS,
      }),
    );
    const dono = (sp: Tx) =>
      inserir(sp, 'vinculo_unidade', {
        vinculo_condominio_id: pDono102!,
        unidade_id: residida,
        tipo: 'proprietario_representante',
        inicio: DEPOIS,
      });
    await falha(tx, '23505', dono, 'vinculo_unidade_proprietario_vigente');
    await tx`update condomifacil.vinculo_unidade set fim = ${DEPOIS} where id = ${vDono101!}`;
    await dono(tx); // venda: o anterior encerrou
  });
});

test('fim de vigência no futuro é recusado: deixaria dois vigentes ao mesmo tempo', async () => {
  await desfeita(async (tx) => {
    for (const [tabela, coluna] of [
      ['vinculo_condominio', 'fim'],
      ['contrato_locacao', 'encerrado_em'],
      ['vinculo_unidade', 'fim'],
      ['episodio_moradia', 'fim'],
      ['habilitacao_unidade', 'fim'],
    ])
      await falha(
        tx,
        '23514',
        (sp) => sp.unsafe(`update condomifacil.${tabela} set ${coluna} = now() + interval '1 day'`),
        'fim_nao_futuro',
      );
  });
});

test('inquilino: exige contrato, da mesma unidade e com ele como inquilino', async () => {
  await desfeita(async (tx) => {
    const inquilino = (sp: Tx, extra: Linha) =>
      inserir(sp, 'vinculo_unidade', {
        vinculo_condominio_id: pInquilino!,
        unidade_id: alugada,
        tipo: 'inquilino',
        inicio: DEPOIS,
        contrato_locacao_id: contrato,
        ...extra,
      });
    await falha(tx, '23514', (sp) => inquilino(sp, { contrato_locacao_id: null }));
    await falha(
      tx,
      '23503',
      (sp) => inquilino(sp, { vinculo_condominio_id: pDependente! }), // diverge do contrato
      'vinculo_unidade_inquilino_do_contrato',
    );
    await falha(tx, '23503', (sp) => inquilino(sp, { unidade_id: desocupada }));
    await inquilino(tx, {});
  });
});

test('dependente: responsável da mesma unidade, que não seja dependente, com o mesmo contrato', async () => {
  const REGRA = 'vinculo_unidade_responsavel_valido';
  await desfeita(async (tx) => {
    const dependente = (sp: Tx, extra: Linha) =>
      inserir(sp, 'vinculo_unidade', {
        vinculo_condominio_id: pDependente!,
        unidade_id: alugada,
        tipo: 'dependente',
        inicio: DEPOIS,
        contrato_locacao_id: contrato,
        responsavel_vinculo_id: vInquilino!,
        ...extra,
      });
    await falha(tx, '23514', (sp) => dependente(sp, { responsavel_vinculo_id: null }));
    await falha(tx, '23514', (sp) => dependente(sp, { contrato_locacao_id: null }), REGRA);
    await falha(
      tx,
      '23514',
      (sp) => dependente(sp, { responsavel_vinculo_id: vDependente! }),
      REGRA,
    );
    await falha(
      tx,
      '23503',
      (sp) => dependente(sp, { responsavel_vinculo_id: vDono101!, contrato_locacao_id: null }), // outra unidade
      'vinculo_unidade_responsavel_mesma_unidade',
    );
    await dependente(tx, {});
    await dependente(tx, {
      unidade_id: residida,
      responsavel_vinculo_id: vDono101!,
      contrato_locacao_id: null,
    });
  });
});

test('versão da locação e vigências encerradas são imutáveis; fim contratual é exclusivo', async () => {
  await desfeita(async (tx) => {
    await falha(tx, '42501', (sp) => sp`update condomifacil.versao_locacao set motivo = 'x'`);
    await falha(tx, '23514', (sp) =>
      inserir(sp, 'versao_locacao', {
        contrato_locacao_id: contrato,
        numero: 2,
        inicio_contratual: '2026-01-01',
        fim_contratual: '2026-01-01',
        registrado_por_id: titular,
      }),
    );
    for (const [tabela, coluna] of [
      ['vinculo_condominio', 'fim'],
      ['contrato_locacao', 'encerrado_em'],
      ['vinculo_unidade', 'fim'],
      ['episodio_moradia', 'fim'],
      ['habilitacao_unidade', 'fim'],
    ]) {
      const encerrar = (valor: string) =>
        tx.unsafe(`update condomifacil.${tabela} set ${coluna} = ${valor}`);
      expect((await encerrar('now()')).count).toBeGreaterThan(0);
      expect([tabela, (await encerrar('null')).count]).toEqual([tabela, 0]);
    }
  });
});

test('episódio: retorno cria episódio novo; sobreposição da mesma pessoa na unidade é recusada, inclusive por outro vínculo', async () => {
  const REGRA = 'episodio_moradia_sem_sobreposicao';
  await desfeita(async (tx) => {
    const episodio = (sp: Tx, inicio: string, vinculo = vDono101!) =>
      inserir(sp, 'episodio_moradia', { vinculo_unidade_id: vinculo, inicio });
    await falha(tx, '23P01', (sp) => episodio(sp, DEPOIS), REGRA);
    await tx`update condomifacil.episodio_moradia set fim = ${DEPOIS} where vinculo_unidade_id = ${vDono101!}`;
    await falha(tx, '23P01', (sp) => episodio(sp, '2026-05-31T00:00:00Z'), REGRA);
    await episodio(tx, DEPOIS); // [inicio, fim): começa no instante em que o anterior termina
    const outroVinculo = randomUUID();
    await inserir(tx, 'vinculo_unidade', {
      id: outroVinculo,
      vinculo_condominio_id: pDono101!,
      unidade_id: residida,
      tipo: 'dependente',
      inicio: DEPOIS,
      responsavel_vinculo_id: vDono101!,
    });
    await falha(tx, '23P01', (sp) => episodio(sp, DEPOIS, outroVinculo), REGRA);
  });
});

// invariante do habilitado -----------------------------------------------------------------------

test('habilitado: desocupada não tem; ocupada tem um, ou nenhum com regularização pendente', async () => {
  await desfeita(async (tx) => {
    await verificar(tx); // a carga é coerente
    await falhaNoCommit(tx, HABILITADO, (sp) => ocupar(sp, residida, 'desocupada'));
    await falhaNoCommit(tx, HABILITADO, (sp) => encerrarHabilitacao(sp, residida));
    await falhaNoCommit(tx, HABILITADO, (sp) => ocupar(sp, desocupada, 'alugada'));
    await falhaNoCommit(tx, HABILITADO, (sp) =>
      inserir(sp, 'unidade', { identificacao: 'nova', situacao_ocupacao: 'alugada' }),
    );
    await falha(tx, '23505', (sp) => habilitar(sp, residida, vDono101!)); // dois vigentes

    // Ocupada sem habilitado, com pendência; regularizar sem habilitar volta a falhar.
    await tx.savepoint(async (sp) => {
      await ocupar(sp, desocupada, 'alugada', true);
      await encerrarHabilitacao(sp, residida);
      await ocupar(sp, residida, 'residida_pelo_proprietario', true);
      await verificar(sp);
      await falhaNoCommit(sp, HABILITADO, (s) => ocupar(s, residida, 'residida_pelo_proprietario'));
    });
    // Troca completa na mesma transação.
    await encerrarHabilitacao(tx, alugada);
    await ocupar(tx, alugada, 'desocupada');
    await verificar(tx);
  });
});

test('habilitado: só proprietário na residida e inquilino na alugada, com vínculo vigente e início já ocorrido; nunca dependente', async () => {
  const [, vDono102] = mA.vinculosUnidade.map((v) => v.id);
  await desfeita(async (tx) => {
    for (const v of [vDependente!, vDono102!])
      await falhaNoCommit(tx, HABILITADO, async (sp) => {
        await encerrarHabilitacao(sp, alugada);
        await habilitar(sp, alugada, v);
      });
    // Dependente nem em período já encerrado.
    await falhaNoCommit(tx, HABILITADO, async (sp) => {
      await encerrarHabilitacao(sp, alugada);
      await habilitar(sp, alugada, vDependente!, { fim: '2026-07-01T00:00:00Z' });
      await ocupar(sp, alugada, 'desocupada');
    });
    await falhaNoCommit(tx, HABILITADO, async (sp) => {
      await encerrarHabilitacao(sp, residida);
      await habilitar(sp, residida, vDono101!, { inicio: '2999-01-01T00:00:00Z' });
    });
    // Período sobreposto ao anterior, ainda que só um esteja vigente.
    await falhaNoCommit(tx, HABILITADO, async (sp) => {
      await encerrarHabilitacao(sp, residida);
      await habilitar(sp, residida, vDono101!, { inicio: '2026-05-01T00:00:00Z' });
    });
    await falhaNoCommit(
      tx,
      HABILITADO,
      (sp) => sp`update condomifacil.vinculo_unidade set fim = now() where id = ${vDono101!}`,
    );
    await encerrarHabilitacao(tx, residida);
    await habilitar(tx, residida, vDono101!);
    await verificar(tx);
  });
});

test('trocar o contexto antes do commit não pula a verificação', async () => {
  await expect(
    app.begin(async (tx) => {
      await contexto(tx, titular, A.id);
      await ocupar(tx, residida, 'desocupada');
      await contexto(tx, titular, B.id);
    }),
  ).rejects.toMatchObject({ code: '23514', constraint_name: HABILITADO });
});

// concorrência (transações commitadas em duas conexões) -------------------------------------------

type Passo = (tx: Tx) => Promise<unknown>;
type Isolamento = 'read committed' | 'repeatable read';

/**
 * t1 e t2 abertas ao mesmo tempo, com snapshot tomado antes de qualquer escrita; t1 escreve e
 * segura o bloqueio até o banco acusar t2 esperando por ela; só então commita. Devolve o código de erro de cada uma ("ok" se commitou).
 */
async function corrida(p1: Passo, p2: Passo, nivel: Isolamento): Promise<[string, string]> {
  const c1 = conectar(amb, 'app_user', BANCO_TESTE, 1);
  const c2 = conectar(amb, 'app_user', BANCO_TESTE, 1);
  const su = conectar(amb, 'postgres', BANCO_TESTE, 1);
  const resultado = (p: Promise<unknown>) =>
    p.then(
      () => 'ok',
      (e: { code?: string }) => e.code ?? String(e),
    );
  const sinal = () => {
    let ok!: () => void;
    return { espera: new Promise<void>((r) => (ok = r)), avisar: () => ok() };
  };
  const [t2Aberta, t1Escreveu] = [sinal(), sinal()];
  const abrir = async (tx: Tx) => {
    await contexto(tx, titular, A.id);
    return (await tx<[{ pid: number }]>`select pg_backend_pid() as pid`)[0].pid;
  };
  let pid2 = 0;
  try {
    const r2 = resultado(
      c2.begin(`isolation level ${nivel}`, async (tx) => {
        pid2 = await abrir(tx);
        t2Aberta.avisar();
        await t1Escreveu.espera;
        await p2(tx);
      }),
    );
    const r1 = resultado(
      c1.begin(`isolation level ${nivel}`, async (tx) => {
        const pid1 = await abrir(tx);
        await t2Aberta.espera;
        try {
          await p1(tx);
        } finally {
          t1Escreveu.avisar();
        }
        for (let i = 0; ; i++) {
          const [{ espera }] = await su<[{ espera: boolean }]>`
            select ${pid1}::int = any(pg_blocking_pids(${pid2}::int)) as espera`;
          if (espera) break;
          if (i === 200) throw new Error('t2 não esperou por t1');
          await new Promise((r) => setTimeout(r, 25));
        }
      }),
    );
    return [await r1, await r2];
  } finally {
    await Promise.all([c1.end(), c2.end(), su.end()]);
  }
}

/** Unidade nova, commitada, com proprietário representante e sem habilitado. */
async function novaUnidade(situacao: string, pendente: boolean, habilitada = false) {
  const [unidade, vinculo] = [randomUUID(), randomUUID()];
  await app.begin(async (tx) => {
    await contexto(tx, titular, A.id);
    await inserir(tx, 'unidade', {
      id: unidade,
      identificacao: unidade,
      situacao_ocupacao: situacao,
      regularizacao_pendente: pendente,
    });
    await inserir(tx, 'vinculo_unidade', {
      id: vinculo,
      vinculo_condominio_id: pDono101!,
      unidade_id: unidade,
      tipo: 'proprietario_representante',
      inicio: DEPOIS,
    });
    if (habilitada) await habilitar(tx, unidade, vinculo);
  });
  return { unidade, vinculo };
}

const estado = async (unidade: string) => {
  let r: unknown;
  await desfeita(async (tx) => {
    [r] = await tx`select u.situacao_ocupacao as situacao,
        (select count(*)::int from condomifacil.habilitacao_unidade h
         where h.unidade_id = u.id and h.fim is null) as habilitados
      from condomifacil.unidade u where u.id = ${unidade}`;
  });
  return r;
};

const RESIDIDA = 'residida_pelo_proprietario';

test.each<[Isolamento, string, string]>([
  ['read committed', '23505', '23514'],
  ['repeatable read', '40001', '40001'],
])(
  'concorrência em %s: a segunda transação perde e a invariante se mantém',
  async (nivel, dupla, cruzada) => {
    // Dois habilitados ao mesmo tempo.
    let u = await novaUnidade(RESIDIDA, true);
    const habilita: Passo = (tx) => habilitar(tx, u.unidade, u.vinculo);
    expect(await corrida(habilita, habilita, nivel)).toEqual(['ok', dupla]);
    expect(await estado(u.unidade)).toEqual({ situacao: RESIDIDA, habilitados: 1 });

    // Uma habilita, a outra desocupa: cada uma sozinha é válida, as duas juntas não.
    u = await novaUnidade(RESIDIDA, true);
    const desocupa: Passo = (tx) => ocupar(tx, u.unidade, 'desocupada');
    expect(await corrida(habilita, desocupa, nivel)).toEqual(['ok', cruzada]);
    expect(await estado(u.unidade)).toEqual({ situacao: RESIDIDA, habilitados: 1 });

    // Na ordem inversa vence a desocupação.
    u = await novaUnidade(RESIDIDA, true);
    expect(await corrida(desocupa, habilita, nivel)).toEqual(['ok', cruzada]);
    expect(await estado(u.unidade)).toEqual({ situacao: 'desocupada', habilitados: 0 });

    // Uma encerra o habilitado, a outra retira a pendência que permitiria ficar sem ele.
    u = await novaUnidade(RESIDIDA, true, true);
    const encerra: Passo = (tx) => encerrarHabilitacao(tx, u.unidade);
    const regulariza: Passo = (tx) => ocupar(tx, u.unidade, RESIDIDA);
    expect(await corrida(encerra, regulariza, nivel)).toEqual(['ok', cruzada]);
  },
);

test('concorrência: episódios sobrepostos da mesma pessoa e retirada dos dois últimos blocos da portaria', async () => {
  const u = await novaUnidade('desocupada', false);
  const episodio: Passo = (tx) =>
    inserir(tx, 'episodio_moradia', { vinculo_unidade_id: u.vinculo, inicio: DEPOIS });
  expect(await corrida(episodio, episodio, 'read committed')).toEqual(['ok', '23P01']);

  const portaria = randomUUID();
  const [blocoA, blocoB] = mA.blocos.map((b) => b.id) as [string, string];
  await app.begin(async (tx) => {
    await contexto(tx, titular, A.id);
    await inserir(tx, 'portaria', { id: portaria, nome: portaria, atende_todos_blocos: false });
    for (const bloco_id of [blocoA, blocoB])
      await inserir(tx, 'portaria_bloco', { portaria_id: portaria, bloco_id });
  });
  const retirar =
    (bloco: string): Passo =>
    (tx) =>
      tx`delete from condomifacil.portaria_bloco where portaria_id = ${portaria} and bloco_id = ${bloco}`;
  expect(await corrida(retirar(blocoA), retirar(blocoB), 'read committed')).toEqual([
    'ok',
    '23514',
  ]);
});
