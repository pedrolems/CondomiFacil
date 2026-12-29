// RM-21: mandato, substituicao e funcionario, como app_user real. Cada teste roda numa transação
// desfeita no fim, salvo os de concorrência, que usam condomínios próprios, sem mandato, e deixam
// as linhas no banco descartável.
import { randomUUID } from 'node:crypto';
import type { TransactionSql as Tx } from 'postgres';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { conectar } from '../../db/scripts/ambiente.js';
import {
  carregarCenario,
  type Condominio,
  condominio,
  governanca,
  juntar,
  moradores,
  usuario,
  type Usuario,
} from '../../db/seeds/fixtures.js';
import { amb, BANCO_TESTE } from './apoio.js';

const CENARIO = 'governanca-rm21';
const cond = (chave: string) => condominio(CENARIO, chave);
const [A, B, LIVRE] = [cond('a'), cond('b'), cond('livre')];
const VAZIOS = { 'read committed': cond('rc'), 'repeatable read': cond('rr') };
const pessoasDe = (c: Condominio) => moradores(CENARIO, c, { comBlocos: false });
const [mA, mB, mLivre] = [pessoasDe(A), pessoasDe(B), pessoasDe(LIVRE)];
const gA = governanca(CENARIO, A, mA, { comSubstituicao: true });
const gB = governanca(CENARIO, B, mB, { comSubstituicao: true });
const [sindicoA, subA, conselhoA] = gA.mandatos.map((m) => m.id) as [string, string, string];
// Pessoas da administradora: atuam sem vínculo com nenhum condomínio.
const [ATIVOU, DESATIVOU, ALHEIO] = ['ativou', 'desativou', 'alheio'].map((chave) =>
  usuario(CENARIO, chave),
) as [Usuario, Usuario, Usuario];
const TABELAS = { mandato: 3, substituicao: 1, funcionario: 2 };

// Datas fixas: 2025 e 2026-0x já passaram; 29xx é sempre futuro.
const [T0, T1, T2, T3] = [
  '2025-01-01T00:00:00Z',
  '2025-02-01T00:00:00Z',
  '2025-03-01T00:00:00Z',
  '2025-04-01T00:00:00Z',
] as const;
const [F1, F2, F3] = [
  '2900-01-01T00:00:00Z',
  '2910-01-01T00:00:00Z',
  '2920-01-01T00:00:00Z',
] as const;

const app = conectar(amb, 'app_user', BANCO_TESTE);
const ROLLBACK = new Error('rollback');

beforeAll(async () => {
  const vazios = Object.values(VAZIOS);
  await carregarCenario(amb, {
    cenario: CENARIO,
    condominios: [A, B, LIVRE, ...vazios],
    ...juntar([
      mA,
      mB,
      mLivre,
      ...vazios.map(pessoasDe),
      gA,
      gB,
      { usuarios: [ATIVOU, DESATIVOU, ALHEIO] },
    ]),
  });
});
afterAll(() => app.end());

type Pessoas = ReturnType<typeof moradores>;
const usuarioDe = (m: Pessoas, i: number) => m.usuarios[i]!.id;
const vinculoDe = (m: Pessoas, i: number) => m.vinculosCondominio[i]!.id;
const unidadeDe = (m: Pessoas, i: number) => m.unidades[i]!.id;
const sindicoUsuario = usuarioDe(mA, 0);
const subUsuario = usuarioDe(mA, 1);

const contexto = (tx: Tx, usuario: string, condominioId: string) =>
  tx`select set_config('app.usuario_id', ${usuario}, true),
            set_config('app.condominio_id', ${condominioId}, true)`;
const desfeita = (fn: (tx: Tx) => Promise<unknown>, usuario = sindicoUsuario, c = A.id) =>
  expect(
    app.begin(async (tx) => {
      await contexto(tx, usuario, c);
      await fn(tx);
      throw ROLLBACK;
    }),
  ).rejects.toBe(ROLLBACK);
/** No condomínio sem mandatos. */
const noLivre = (fn: (tx: Tx) => Promise<unknown>) => desfeita(fn, usuarioDe(mLivre, 0), LIVRE.id);
const falha = (tx: Tx, code: string, q: (sp: Tx) => Promise<unknown>, restricao?: string) =>
  expect(tx.savepoint((sp) => q(sp))).rejects.toMatchObject(
    restricao ? { code, constraint_name: restricao } : { code },
  );

type Linha = Record<string, string | null>;
const inserir = (tx: Tx, tabela: string, linha: Linha) =>
  tx`insert into ${tx(`condomifacil.${tabela}`)} ${tx(linha)}`;

/** Mandato no condomínio de `m`; `i` é a pessoa e a unidade (0 = 101, 1 = 102). */
const empossar = (tx: Tx, m: Pessoas, i: number, funcao: string, extra: Linha = {}) =>
  inserir(tx, 'mandato', {
    condominio_id: m.unidades[0]!.condominio_id,
    vinculo_condominio_id: vinculoDe(m, i),
    funcao,
    unidade_referencia_id:
      funcao === 'sindico_morador' || funcao === 'subsindico' ? unidadeDe(m, i) : null,
    inicio: T0,
    fim: F1,
    registrado_por_id: usuarioDe(m, 0),
    ...extra,
  });
const substituir = (tx: Tx, extra: Linha = {}) =>
  inserir(tx, 'substituicao', {
    condominio_id: A.id,
    mandato_sindico_id: sindicoA,
    mandato_subsindico_id: subA,
    inicio: F1,
    fim_previsto: F2,
    ativado_por_id: sindicoUsuario,
    ...extra,
  });
const retornar = (tx: Tx, id: string, fim: string, por = sindicoUsuario) =>
  tx`update condomifacil.substituicao set fim = ${fim}, desativado_por_id = ${por} where id = ${id}`;
const encerrar = (tx: Tx, id: string, fim: string | null, motivo: string | null) =>
  tx`update condomifacil.mandato set fim = ${fim}, encerramento_motivo = ${motivo} where id = ${id}`;

// isolamento, privilégios e autor ----------------------------------------------------------------

test('isolamento: A vê só A, B vê só B e sem contexto nada aparece', async () => {
  for (const [tabela, n] of Object.entries(TABELAS)) {
    const donos = (tx: Tx) =>
      tx<{ condominio_id: string }[]>`select condominio_id from ${tx(`condomifacil.${tabela}`)}`;
    for (const c of [A, B])
      await desfeita(
        async (tx) =>
          expect((await donos(tx)).map((l) => l.condominio_id)).toEqual(Array(n).fill(c.id)),
        sindicoUsuario,
        c.id,
      );
    await desfeita(async (tx) => expect(await donos(tx)).toHaveLength(0), sindicoUsuario, '');
  }
});

test('escrita cruzada: INSERT em B é 42501, UPDATE em B não alcança linha e referência a B é 23503', async () => {
  const funcionario = (tx: Tx, condominio_id: string) =>
    inserir(tx, 'funcionario', {
      condominio_id,
      vinculo_condominio_id: vinculoDe(mB, 0),
      setor: 'X',
      admitido_em: '2026-01-01',
    });
  const [sindicoB, subB] = gB.mandatos.map((m) => m.id) as [string, string];
  await desfeita(async (tx) => {
    await falha(tx, '42501', (sp) =>
      empossar(sp, mB, 0, 'conselho_fiscal', { registrado_por_id: sindicoUsuario }),
    );
    await falha(tx, '42501', (sp) =>
      substituir(sp, {
        condominio_id: B.id,
        mandato_sindico_id: sindicoB,
        mandato_subsindico_id: subB,
      }),
    );
    await falha(tx, '42501', (sp) => funcionario(sp, B.id));

    for (const alteracao of [
      "mandato set fim = now(), encerramento_motivo = 'renuncia'",
      'substituicao set fim = now()',
      "funcionario set setor = 'X'",
    ]) {
      const r = await tx.unsafe(`update condomifacil.${alteracao} where condominio_id = $1`, [
        B.id,
      ]);
      expect([alteracao, r.count]).toEqual([alteracao, 0]);
    }

    await falha(tx, '23503', (sp) =>
      empossar(sp, mA, 0, 'conselho_fiscal', { vinculo_condominio_id: vinculoDe(mB, 0) }),
    );
    await falha(tx, '23503', (sp) =>
      empossar(sp, mA, 0, 'conselho_fiscal', { unidade_referencia_id: unidadeDe(mB, 0) }),
    );
    // A unidade 101 de B tem síndico no período: o erro é o da FK, sem revelar o conflito alheio.
    await tx`select set_config('app.condominio_id', ${LIVRE.id}, true)`;
    await falha(tx, '23503', (sp) =>
      empossar(sp, mLivre, 0, 'subsindico', {
        unidade_referencia_id: unidadeDe(mB, 0),
        registrado_por_id: sindicoUsuario,
      }),
    );
    await contexto(tx, sindicoUsuario, A.id);
    await falha(tx, '23503', (sp) => substituir(sp, { mandato_sindico_id: sindicoB }));
    await falha(tx, '23503', (sp) => substituir(sp, { mandato_subsindico_id: subB }));
    await falha(tx, '23503', (sp) => funcionario(sp, A.id));
  });
});

test('sem DELETE; INSERT e UPDATE só nas colunas permitidas', async () => {
  await desfeita(async (tx) => {
    for (const comando of [
      ...Object.keys(TABELAS).map((t) => `delete from condomifacil.${t}`),
      'update condomifacil.mandato set inicio = inicio',
      'update condomifacil.mandato set funcao = funcao',
      'update condomifacil.mandato set usuario_id = usuario_id',
      'update condomifacil.substituicao set fim_previsto = fim_previsto',
      'update condomifacil.substituicao set ativado_por_id = ativado_por_id',
      'update condomifacil.funcionario set admitido_em = admitido_em',
      'update condomifacil.funcionario set vinculo_condominio_id = vinculo_condominio_id',
    ])
      await falha(tx, '42501', (sp) => sp.unsafe(comando));
    await falha(tx, '42501', (sp) =>
      empossar(sp, mA, 0, 'conselho_fiscal', { encerramento_motivo: 'renuncia' }),
    );
    await falha(tx, '42501', (sp) =>
      empossar(sp, mA, 0, 'conselho_fiscal', { usuario_id: subUsuario }),
    );
    await falha(tx, '42501', (sp) =>
      substituir(sp, { fim: T0, desativado_por_id: sindicoUsuario }),
    );
  });
});

test('autor é o titular da transação ao registrar, ativar e desativar', async () => {
  const outro = usuarioDe(mA, 2);
  await desfeita(async (tx) => {
    await falha(tx, '42501', (sp) =>
      empossar(sp, mA, 0, 'conselho_fiscal', { registrado_por_id: outro }),
    );
    await empossar(tx, mA, 0, 'conselho_fiscal');
    await falha(tx, '42501', (sp) => substituir(sp, { ativado_por_id: outro }));
    const id = randomUUID();
    await substituir(tx, { id });
    await falha(tx, '42501', (sp) => retornar(sp, id, T0, outro));
    expect((await retornar(tx, id, T0)).count).toBe(1);
  });
});

// mandato ----------------------------------------------------------------------------------------

test('mandato: unidade obrigatória no síndico morador e no subsíndico, nula no profissional e opcional no conselho', async () => {
  const REGRA = 'mandato_unidade_conforme_funcao';
  await noLivre(async (tx) => {
    for (const funcao of ['sindico_morador', 'subsindico'])
      await falha(
        tx,
        '23514',
        (sp) => empossar(sp, mLivre, 0, funcao, { unidade_referencia_id: null }),
        REGRA,
      );
    const comUnidade = { unidade_referencia_id: unidadeDe(mLivre, 0) };
    await falha(
      tx,
      '23514',
      (sp) => empossar(sp, mLivre, 0, 'sindico_profissional', comUnidade),
      REGRA,
    );
    await falha(tx, '23514', (sp) => empossar(sp, mLivre, 0, 'zelador'));
    await falha(tx, '23514', (sp) =>
      empossar(sp, mLivre, 0, 'conselho_fiscal', { fim: '2024-01-01' }),
    );
    await empossar(tx, mLivre, 2, 'sindico_profissional');
    await empossar(tx, mLivre, 0, 'subsindico');
    await empossar(tx, mLivre, 1, 'conselho_fiscal', comUnidade);
    await empossar(tx, mLivre, 3, 'conselho_fiscal');
  });
});

test('mandato: um síndico (morador ou profissional) e um subsíndico por período; o seguinte começa quando o anterior termina', async () => {
  await noLivre(async (tx) => {
    await empossar(tx, mLivre, 0, 'sindico_morador'); // [T0, F1)
    await empossar(tx, mLivre, 1, 'subsindico');
    for (const inicio of [T1, F1.replace('2900', '2899')]) {
      await falha(
        tx,
        '23P01',
        (sp) => empossar(sp, mLivre, 2, 'sindico_profissional', { inicio, fim: F2 }),
        'mandato_um_sindico',
      );
      await falha(
        tx,
        '23P01',
        (sp) =>
          empossar(sp, mLivre, 2, 'subsindico', {
            inicio,
            fim: F2,
            unidade_referencia_id: unidadeDe(mLivre, 2),
          }),
        'mandato_um_subsindico',
      );
    }
    // Posse futura já registrada, sem prazo.
    await empossar(tx, mLivre, 2, 'sindico_profissional', { inicio: F1, fim: null });
    await empossar(tx, mLivre, 0, 'subsindico', { inicio: F1, fim: F2 });
    await falha(
      tx,
      '23P01',
      (sp) => empossar(sp, mLivre, 0, 'sindico_morador', { inicio: F2, fim: F3 }),
      'mandato_um_sindico',
    );
  });
});

test('mandato: síndico morador e subsíndico não têm a mesma unidade em períodos sobrepostos, em qualquer ordem', async () => {
  const REGRA = 'mandato_unidades_diferentes';
  const mesma = { unidade_referencia_id: unidadeDe(mLivre, 0) };
  for (const [primeiro, segundo] of [
    ['sindico_morador', 'subsindico'],
    ['subsindico', 'sindico_morador'],
  ] as const)
    await noLivre(async (tx) => {
      await empossar(tx, mLivre, 0, primeiro, mesma);
      await falha(tx, '23P01', (sp) => empossar(sp, mLivre, 1, segundo, mesma), REGRA);
      await empossar(tx, mLivre, 1, segundo, { ...mesma, inicio: F1, fim: F2 }); // sem sobrepor
      await empossar(tx, mLivre, 1, segundo); // outra unidade
      await empossar(tx, mLivre, 2, 'conselho_fiscal', mesma); // a regra não alcança o conselho
    });
});

test('mandato: conselho aceita vários membros, mas não a mesma pessoa sobreposta, nem por outro vínculo', async () => {
  const REGRA = 'mandato_conselheiro_sem_sobreposicao';
  await noLivre(async (tx) => {
    for (const i of [0, 1, 2]) await empossar(tx, mLivre, i, 'conselho_fiscal');
    await falha(tx, '23P01', (sp) => empossar(sp, mLivre, 0, 'conselho_fiscal'), REGRA);
    const outroVinculo = randomUUID();
    await inserir(tx, 'vinculo_condominio', {
      id: outroVinculo,
      condominio_id: LIVRE.id,
      usuario_id: usuarioDe(mLivre, 0),
      inicio: T0,
      fim: T1,
    });
    const pelo = { vinculo_condominio_id: outroVinculo };
    await falha(tx, '23P01', (sp) => empossar(sp, mLivre, 0, 'conselho_fiscal', pelo), REGRA);
    await empossar(tx, mLivre, 0, 'conselho_fiscal', { ...pelo, inicio: F1, fim: F2 });
  });
});

test('mandato: só se antecipa o fim, com motivo; terminado é imutável e libera o período', async () => {
  const REGRA = 'mandato_encerramento_antecipado';
  await noLivre(async (tx) => {
    const [atual, terminado, futuro] = [randomUUID(), randomUUID(), randomUUID()];
    await empossar(tx, mLivre, 0, 'sindico_morador', { id: terminado, fim: T1 });
    await empossar(tx, mLivre, 0, 'sindico_morador', { id: atual, inicio: T1, fim: F2 });
    await empossar(tx, mLivre, 2, 'sindico_profissional', { id: futuro, inicio: F2, fim: F3 });
    for (const [fim, motivo] of [
      [F3, 'renuncia'], // prorroga
      [F2, 'renuncia'], // mesmo prazo
      [null, null],
      [F1, null], // sem motivo
    ] as const)
      await falha(tx, '23514', (sp) => encerrar(sp, atual, fim, motivo), REGRA);
    await falha(tx, '23514', (sp) => encerrar(sp, atual, F1, 'outro'));
    await falha(tx, '23514', (sp) => encerrar(sp, atual, T0, 'renuncia')); // antes do início

    expect((await encerrar(tx, atual, F1, 'renuncia')).count).toBe(1); // saída marcada
    expect((await encerrar(tx, atual, T2, 'destituicao')).count).toBe(1);
    expect((await encerrar(tx, futuro, F2, 'desligamento_profissional')).count).toBe(1); // nem começou
    for (const id of [atual, terminado])
      expect((await encerrar(tx, id, T1, 'renuncia')).count).toBe(0);
    await empossar(tx, mLivre, 2, 'sindico_profissional', { inicio: T2, fim: null });
    const [{ n }] = await tx<[{ n: number }]>`select count(*)::int as n from condomifacil.mandato`;
    expect(n).toBe(4); // histórico preservado
  });
  // Sem prazo registrado: registrar o encerramento também exige motivo.
  await desfeita(async (tx) => {
    await falha(tx, '23514', (sp) => encerrar(sp, sindicoA, F1, null), REGRA);
    expect((await encerrar(tx, sindicoA, F1, 'renuncia')).count).toBe(1);
  });
});

// substituicao -----------------------------------------------------------------------------------

test('substituição: mandatos das funções certas, prazo obrigatório e posterior ao início', async () => {
  const REGRA = 'substituicao_funcoes_dos_mandatos';
  await desfeita(async (tx) => {
    const errados: Linha[] = [
      { mandato_sindico_id: subA },
      { mandato_sindico_id: conselhoA },
      { mandato_subsindico_id: conselhoA },
      { mandato_subsindico_id: sindicoA },
    ];
    for (const errado of errados) await falha(tx, '23514', (sp) => substituir(sp, errado), REGRA);
    await falha(tx, '23502', (sp) => substituir(sp, { fim_previsto: null }));
    await falha(tx, '23514', (sp) => substituir(sp, { fim_previsto: F1 }));
    await falha(tx, '23514', (sp) => substituir(sp, { motivo: '' }));
    await substituir(tx);
  });
  // Síndico profissional também é substituído.
  await noLivre(async (tx) => {
    const [s, sub] = [randomUUID(), randomUUID()];
    await empossar(tx, mLivre, 2, 'sindico_profissional', { id: s });
    await empossar(tx, mLivre, 1, 'subsindico', { id: sub });
    await substituir(tx, {
      condominio_id: LIVRE.id,
      mandato_sindico_id: s,
      mandato_subsindico_id: sub,
      ativado_por_id: usuarioDe(mLivre, 0),
    });
  });
});

test('substituição: o beneficiário não ativa nem desativa', async () => {
  const REGRA = 'substituicao_beneficiario_nao_aciona';
  await desfeita(async (tx) => {
    const id = randomUUID();
    await substituir(tx, { id });
    await contexto(tx, subUsuario, A.id);
    await falha(
      tx,
      '23514',
      (sp) => substituir(sp, { inicio: F2, fim_previsto: F3, ativado_por_id: subUsuario }),
      REGRA,
    );
    await falha(tx, '23514', (sp) => retornar(sp, id, T0, subUsuario), REGRA);
  });
});

test('substituição: quem ativou, sem vínculo, é lido só no condomínio dela; quem só desativou ou não atuou, não', async () => {
  const semVinculo = [ATIVOU.id, DESATIVOU.id, ALHEIO.id];
  const vistos = async (tx: Tx) =>
    (
      await tx<{ id: string }[]>`select id from condomifacil.usuario where id in ${tx(semVinculo)}`
    ).map((l) => l.id);
  await desfeita(async (tx) => {
    expect(await vistos(tx)).toEqual([]);
    const id = randomUUID();
    await contexto(tx, ATIVOU.id, A.id);
    await substituir(tx, { id, ativado_por_id: ATIVOU.id });
    await contexto(tx, sindicoUsuario, A.id);
    expect(await vistos(tx)).toEqual([ATIVOU.id]);

    await contexto(tx, DESATIVOU.id, A.id);
    expect((await retornar(tx, id, T0, DESATIVOU.id)).count).toBe(1);
    await contexto(tx, sindicoUsuario, A.id);
    expect(await vistos(tx)).toEqual([ATIVOU.id]); // encerrada: segue só quem ativou

    await contexto(tx, usuarioDe(mB, 0), B.id);
    expect(await vistos(tx)).toEqual([]);
    await contexto(tx, sindicoUsuario, '');
    expect(await vistos(tx)).toEqual([]);
  });
});

test('substituição: retorno com autor, nunca futuro nem após o prazo; encerrada por retorno ou prazo é imutável', async () => {
  await desfeita(async (tx) => {
    const [vigente, vencida, agendada] = [randomUUID(), randomUUID(), randomUUID()];
    await substituir(tx, { id: vencida, inicio: T0, fim_previsto: T1 });
    await substituir(tx, { id: vigente, inicio: '2026-04-01T00:00:00Z', fim_previsto: F1 });
    await substituir(tx, { id: agendada, inicio: F1, fim_previsto: F2 });
    await falha(
      tx,
      '23514',
      (sp) =>
        sp`update condomifacil.substituicao set desativado_por_id = ${sindicoUsuario} where id = ${vigente}`,
      'substituicao_retorno_com_autor',
    );
    await falha(
      tx,
      '42501', // sem autor não passa nem pela política
      (sp) => sp`update condomifacil.substituicao set fim = now() where id = ${vigente}`,
    );
    await falha(
      tx,
      '23514',
      (sp) => retornar(sp, vigente, '2899-01-01T00:00:00Z'),
      'fim_nao_futuro',
    );
    // Futuro mesmo antes do início (recusar_fim_futuro deixaria passar).
    await falha(
      tx,
      '23514',
      (sp) => retornar(sp, agendada, '2899-01-01T00:00:00Z'),
      'fim_nao_futuro',
    );

    expect((await retornar(tx, vigente, '2026-05-01T00:00:00Z')).count).toBe(1);
    expect((await retornar(tx, agendada, '2026-05-01T00:00:00Z')).count).toBe(1); // cancelada
    for (const id of [vigente, vencida, agendada, gA.substituicoes[0]!.id])
      expect((await retornar(tx, id, T0)).count).toBe(0);
  });
  // Posterior ao prazo: pelo app_user, a vencida já é imutável; a constraint vale para todos.
  const fx = conectar(amb, 'fixtures', BANCO_TESTE);
  try {
    await expect(
      fx`update condomifacil.substituicao set fim = fim_previsto + interval '1 second'
        where id = ${gA.substituicoes[0]!.id}`,
    ).rejects.toMatchObject({ code: '23514' });
  } finally {
    await fx.end();
  }
});

test('substituição: períodos efetivos não se sobrepõem; retorno e cancelamento liberam o restante', async () => {
  const REGRA = 'substituicao_sem_sobreposicao';
  await desfeita(async (tx) => {
    const [vigente, agendada] = [randomUUID(), randomUUID()];
    await substituir(tx, { id: vigente, inicio: '2026-04-01T00:00:00Z', fim_previsto: F1 });
    await substituir(tx, { id: agendada }); // [F1, F2), encostada na anterior
    const nova = (sp: Tx, inicio: string, fim_previsto: string) =>
      substituir(sp, { inicio, fim_previsto });
    await falha(tx, '23P01', (sp) => nova(sp, '2026-05-01T00:00:00Z', F1), REGRA);
    await falha(tx, '23P01', (sp) => nova(sp, F1, F3), REGRA);
    await retornar(tx, vigente, '2026-05-01T00:00:00Z');
    await retornar(tx, agendada, '2026-05-01T00:00:00Z');
    await falha(tx, '23P01', (sp) => nova(sp, '2026-04-30T00:00:00Z', F3), REGRA);
    await nova(tx, '2026-05-01T00:00:00Z', F3);
  });
});

// funcionario ------------------------------------------------------------------------------------

test('funcionário: textos não vazios, datas coerentes, um ativo por vínculo; desligado é imutável', async () => {
  await desfeita(async (tx) => {
    const contratar = (sp: Tx, extra: Linha = {}) =>
      inserir(sp, 'funcionario', {
        condominio_id: A.id,
        vinculo_condominio_id: vinculoDe(mA, 3),
        setor: 'Setor qualquer',
        admitido_em: '2026-02-01',
        ...extra,
      });
    await falha(tx, '23514', (sp) => contratar(sp, { setor: '' }));
    await falha(tx, '23514', (sp) => contratar(sp, { empresa_nome: '' }));
    await falha(tx, '23514', (sp) => contratar(sp, { desligado_em: '2026-01-31' }));
    const id = randomUUID();
    await contratar(tx, { id });
    await falha(tx, '23505', (sp) => contratar(sp));
    const alterar = (sp: Tx, dados: Linha) =>
      sp`update condomifacil.funcionario set ${sp(dados)} where id = ${id}`;
    expect((await alterar(tx, { setor: 'Outro', empresa_nome: 'Empresa Fictícia' })).count).toBe(1);
    await falha(tx, '23514', (sp) => alterar(sp, { desligado_em: '2026-01-31' }));
    expect((await alterar(tx, { desligado_em: '2026-02-01' })).count).toBe(1); // mesmo dia
    expect((await alterar(tx, { desligado_em: null })).count).toBe(0);
    expect((await alterar(tx, { setor: 'X' })).count).toBe(0);
    await contratar(tx); // o desligado não conta
    await falha(tx, '23505', (sp) => contratar(sp));
  });
});

// concorrência (transações commitadas em duas conexões) ------------------------------------------

type Passo = (tx: Tx) => Promise<unknown>;
type Nivel = keyof typeof VAZIOS;
const codigo = (p: Promise<unknown>) =>
  p.then(
    () => 'ok',
    (e: { code?: string }) => e.code ?? String(e),
  );

/**
 * As duas transações tomam o snapshot antes de qualquer escrita; a primeira escreve e só commita
 * depois que o banco acusa a segunda esperando por ela. Devolve o resultado de cada uma.
 */
async function corrida(m: Pessoas, nivel: Nivel, p1: Passo, p2: Passo): Promise<string[]> {
  const [c1, c2] = [1, 2].map(() => conectar(amb, 'app_user', BANCO_TESTE, 1)) as [
    typeof app,
    typeof app,
  ];
  const su = conectar(amb, 'postgres', BANCO_TESTE, 1);
  const abrir = async (tx: Tx) => {
    await contexto(tx, usuarioDe(m, 0), m.unidades[0]!.condominio_id);
    const [r] = await tx<[{ pid: number }]>`
      select pg_backend_pid() as pid, (select count(*) from condomifacil.mandato)`;
    return r.pid;
  };
  let segunda: Promise<string> | undefined;
  try {
    const primeira = await codigo(
      c1.begin(`isolation level ${nivel}`, async (t1) => {
        await abrir(t1);
        let aberta!: (pid: number) => void;
        const pid2 = new Promise<number>((r) => (aberta = r));
        let liberar!: () => void;
        const escreveu = new Promise<void>((r) => (liberar = r));
        segunda = codigo(
          c2.begin(`isolation level ${nivel}`, async (t2) => {
            aberta(await abrir(t2));
            await escreveu;
            await p2(t2);
          }),
        );
        const pid = await pid2;
        try {
          await p1(t1);
        } finally {
          liberar();
        }
        for (let i = 0; ; i++) {
          const [r] = await su<[{ espera: boolean }]>`
            select cardinality(pg_blocking_pids(${pid}::int)) > 0 as espera`;
          if (r.espera) break;
          if (i === 200) throw new Error('a segunda transação não esperou');
          await new Promise((ok) => setTimeout(ok, 25));
        }
      }),
    );
    return [primeira, await segunda!];
  } finally {
    await Promise.all([c1.end(), c2.end(), su.end()]);
  }
}

test.each<Nivel>(['read committed', 'repeatable read'])(
  'concorrência em %s: cada regra de sobreposição vale desde a primeira linha do condomínio',
  async (nivel) => {
    const m = pessoasDe(VAZIOS[nivel]);
    const [s1, sub1] = [randomUUID(), randomUUID()];
    const posse =
      (i: number, funcao: string, extra: Linha = {}): Passo =>
      (tx) =>
        empossar(tx, m, i, funcao, extra);
    const perde = ['ok', '23P01'];

    // Primeiro mandato do condomínio: morador contra profissional.
    expect(
      await corrida(
        m,
        nivel,
        posse(0, 'sindico_morador', { id: s1 }),
        posse(2, 'sindico_profissional'),
      ),
    ).toEqual(perde);
    expect(
      await corrida(
        m,
        nivel,
        posse(1, 'subsindico', { id: sub1 }),
        posse(2, 'subsindico', { unidade_referencia_id: unidadeDe(m, 2) }),
      ),
    ).toEqual(perde);
    expect(
      await corrida(m, nivel, posse(3, 'conselho_fiscal'), posse(3, 'conselho_fiscal')),
    ).toEqual(perde);
    // Mesma unidade para síndico e subsíndico, num período ainda livre.
    const mesma = { unidade_referencia_id: unidadeDe(m, 0), inicio: F2, fim: F3 };
    expect(
      await corrida(m, nivel, posse(0, 'sindico_morador', mesma), posse(1, 'subsindico', mesma)),
    ).toEqual(perde);
    // Primeira substituição do condomínio.
    const substitui: Passo = (tx) =>
      substituir(tx, {
        condominio_id: VAZIOS[nivel].id,
        mandato_sindico_id: s1,
        mandato_subsindico_id: sub1,
        inicio: T1,
        fim_previsto: F1,
        ativado_por_id: usuarioDe(m, 0),
      });
    expect(await corrida(m, nivel, substitui, substitui)).toEqual(perde);
    // Sem falso positivo: o sucessor espera o encerramento do atual e entra.
    expect(
      await corrida(
        m,
        nivel,
        (tx) => encerrar(tx, s1, T3, 'renuncia'),
        posse(2, 'sindico_profissional', { inicio: T3, fim: F1 }),
      ),
    ).toEqual(['ok', 'ok']);
  },
);

test('concorrência sem coordenação: em cada rodada exatamente uma posse vence', async () => {
  const conexoes = [1, 2].map(() => conectar(amb, 'app_user', BANCO_TESTE, 1));
  try {
    for (let rodada = 0; rodada < 20; rodada++) {
      const periodo = { inicio: `${3000 + rodada}-01-01`, fim: `${3001 + rodada}-01-01` };
      const r = await Promise.all(
        conexoes.map((c) =>
          codigo(
            c.begin(async (tx) => {
              await contexto(tx, usuarioDe(mLivre, 0), LIVRE.id);
              await empossar(tx, mLivre, 2, 'sindico_profissional', periodo);
            }),
          ),
        ),
      );
      expect(r.filter((x) => x === 'ok')).toHaveLength(1);
      // 40P01: as duas se esperaram e o banco abortou uma; repetir é seguro.
      expect(['23P01', '40P01']).toContain(r.find((x) => x !== 'ok'));
    }
  } finally {
    await Promise.all(conexoes.map((c) => c.end()));
  }
});
