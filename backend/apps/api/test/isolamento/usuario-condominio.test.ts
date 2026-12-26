// RM-21, D20 e D21: usuario visto de dentro de um condomínio aberto (pessoas vinculadas) e
// pré-cadastro pelo e-mail exato, como app_user real. Cada teste roda numa transação desfeita no
// fim, salvo a carga inicial e os testes de concorrência.
import { randomUUID } from 'node:crypto';
import type { Sql, TransactionSql as Tx } from 'postgres';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { conectar } from '../../db/scripts/ambiente.js';
import {
  carregarCenario,
  condominio,
  SENHA_HASH_FICTICIA,
  usuario,
} from '../../db/seeds/fixtures.js';
import { amb, BANCO_TESTE } from './apoio.js';

const CENARIO = 'usuario-condominio-rm21';
const A = condominio(CENARIO, 'a', { nome: 'Condomínio Pessoas A (fictício)' });
const B = condominio(CENARIO, 'b', { nome: 'Condomínio Pessoas B (fictício)' });
const pessoa = (chave: string, ativo = true) =>
  usuario(CENARIO, chave, {
    email_normalizado: `${chave}.pessoas@exemplo.invalid`,
    ...(ativo ? { estado: 'ativo', senha_hash: SENHA_HASH_FICTICIA } : {}),
  });
const VIGENTE = pessoa('vigente');
const ENCERRADO = pessoa('encerrado');
const SO_B = pessoa('so-b');
const SEM_VINCULO = pessoa('sem-vinculo');
const PRE = pessoa('pre', false);
const INICIO = '2026-01-01T00:00:00Z';

const app = conectar(amb, 'app_user', BANCO_TESTE);
const ROLLBACK = new Error('rollback');

beforeAll(async () => {
  await carregarCenario(amb, {
    cenario: CENARIO,
    condominios: [A, B],
    usuarios: [VIGENTE, ENCERRADO, SO_B, SEM_VINCULO, PRE],
  });
  const fx = conectar(amb, 'fixtures', BANCO_TESTE);
  try {
    await fx`insert into condomifacil.vinculo_condominio ${fx([
      { condominio_id: A.id, usuario_id: VIGENTE.id, inicio: INICIO, fim: null },
      {
        condominio_id: A.id,
        usuario_id: ENCERRADO.id,
        inicio: INICIO,
        fim: '2026-02-01T00:00:00Z',
      },
      { condominio_id: B.id, usuario_id: SO_B.id, inicio: INICIO, fim: null },
    ])}`;
  } finally {
    await fx.end();
  }
});
afterAll(() => app.end());

interface Ctx {
  usuario?: string;
  condominio?: string;
  email?: string;
}
const contexto = (tx: Tx, c: Ctx) =>
  tx`select set_config('app.usuario_id', ${c.usuario ?? ''}, true),
            set_config('app.condominio_id', ${c.condominio ?? ''}, true),
            set_config('app.email_pre_cadastro', ${c.email ?? ''}, true)`;

const desfeita = (c: Ctx, fn: (tx: Tx) => Promise<unknown>, sql: Sql = app) =>
  expect(
    sql.begin(async (tx) => {
      await contexto(tx, c);
      await fn(tx);
      throw ROLLBACK;
    }),
  ).rejects.toBe(ROLLBACK);

const falha = (tx: Tx, code: string, q: (sp: Tx) => Promise<unknown>) =>
  expect(tx.savepoint((sp) => q(sp))).rejects.toMatchObject({ code });

const visiveis = async (tx: Tx) =>
  (await tx<{ id: string }[]>`select id from condomifacil.usuario`).map((r) => r.id).sort();
const lista = (...us: { id: string }[]) => us.map((u) => u.id).sort();

const inserir = (tx: Tx, email: string, id: string = randomUUID()) =>
  tx<{ id: string }[]>`insert into condomifacil.usuario (id, nome, email_normalizado)
    values (${id}, 'Pessoa Nova (fictícia)', ${email}) returning id`;

test('D20: com condomínio aberto, lê nome e e-mail de vinculado vigente e encerrado, e de mais ninguém', async () => {
  await desfeita({ condominio: A.id }, async (tx) => {
    expect(await visiveis(tx)).toEqual(lista(VIGENTE, ENCERRADO));
    const [l] = await tx`select nome, email_normalizado from condomifacil.usuario
      where id = ${ENCERRADO.id}`;
    expect(l).toEqual({ nome: ENCERRADO.nome, email_normalizado: ENCERRADO.email_normalizado });
  });
  await desfeita({ condominio: B.id }, async (tx) =>
    expect(await visiveis(tx)).toEqual(lista(SO_B)),
  );
  // O titular continua se vendo, mesmo sem vínculo com o condomínio aberto.
  await desfeita({ condominio: A.id, usuario: SEM_VINCULO.id }, async (tx) =>
    expect(await visiveis(tx)).toEqual(lista(VIGENTE, ENCERRADO, SEM_VINCULO)),
  );
});

test('sem condomínio aberto, só o titular, inclusive com vínculo próprio e com e-mail de pré-cadastro definido', async () => {
  const email = SEM_VINCULO.email_normalizado!;
  await desfeita({ usuario: VIGENTE.id, email }, async (tx) =>
    expect(await visiveis(tx)).toEqual(lista(VIGENTE)),
  );
  await desfeita({ email }, async (tx) => expect(await visiveis(tx)).toEqual([]));
});

test('D21: a busca acha só a conta do e-mail exato; parecido, parcial, curinga e vazio não acham', async () => {
  const exato = SEM_VINCULO.email_normalizado!;
  await desfeita({ condominio: A.id }, async (tx) => {
    const base = lista(VIGENTE, ENCERRADO);
    for (const email of [
      '',
      ' ',
      '%',
      'sem-vinculo',
      exato.slice(0, -1),
      `x${exato}`,
      ` ${exato}`,
      exato.toUpperCase(),
      exato.replace('-', '_'),
    ]) {
      await contexto(tx, { condominio: A.id, email });
      expect([email, await visiveis(tx)]).toEqual([email, base]);
    }
    await contexto(tx, { condominio: A.id, email: exato });
    expect(await visiveis(tx)).toEqual(lista(VIGENTE, ENCERRADO, SEM_VINCULO));
  });
  // A configuração é local: na mesma conexão, a transação seguinte não a herda.
  const uma = conectar(amb, 'app_user', BANCO_TESTE);
  try {
    await uma.begin((tx) => contexto(tx, { condominio: A.id, email: exato }));
    await uma.begin(async (tx) => {
      await tx`select set_config('app.condominio_id', ${A.id}, true)`;
      expect(await visiveis(tx)).toEqual(lista(VIGENTE, ENCERRADO));
    });
  } finally {
    await uma.end();
  }
});

test('D21: insere só com condomínio aberto e o e-mail da configuração, e nasce pré-cadastrado', async () => {
  const email = 'nova.pessoas@exemplo.invalid';
  await desfeita({ condominio: A.id, email }, async (tx) => {
    await falha(tx, '42501', (sp) => inserir(sp, 'outra.pessoas@exemplo.invalid'));
    // Conta existente não pode ser duplicada.
    await contexto(tx, { condominio: A.id, email: SEM_VINCULO.email_normalizado! });
    await falha(tx, '23505', (sp) => inserir(sp, SEM_VINCULO.email_normalizado!));
    await contexto(tx, { condominio: A.id, email });
    const [novo] = await inserir(tx, email);
    const [l] = await tx`select estado, tema_preferido, anonimizado_em from condomifacil.usuario
      where id = ${novo!.id}`;
    expect(l).toEqual({
      estado: 'pre_cadastrado',
      tema_preferido: 'aparelho',
      anonimizado_em: null,
    });
    // Com o vínculo criado na mesma transação, a pessoa segue visível sem a configuração.
    await tx`insert into condomifacil.vinculo_condominio (condominio_id, usuario_id, inicio)
      values (${A.id}, ${novo!.id}, now())`;
    await contexto(tx, { condominio: A.id });
    expect(await visiveis(tx)).toContain(novo!.id);
  });
  for (const c of [{}, { email }, { usuario: VIGENTE.id, email }, { condominio: A.id }])
    await desfeita(c, (tx) => falha(tx, '42501', (sp) => inserir(sp, email)));
});

test('D21: estado, senha, tema e anonimização não entram no INSERT; a política recusa mesmo com o grant', async () => {
  const email = 'nova.pessoas@exemplo.invalid';
  const casos: Record<string, string>[] = [
    { estado: 'ativo', senha_hash: SENHA_HASH_FICTICIA },
    { estado: 'desativado' },
    { estado: 'desativado', senha_hash: SENHA_HASH_FICTICIA },
  ];
  const ins = (tx: Tx, extra: Record<string, string>) =>
    tx`insert into condomifacil.usuario ${tx({ nome: 'Nova', email_normalizado: email, ...extra })}`;
  await desfeita({ condominio: A.id, email }, async (tx) => {
    for (const c of [
      ...casos,
      { senha_hash: SENHA_HASH_FICTICIA },
      { tema_preferido: 'escuro' },
      { anonimizado_em: INICIO },
    ])
      await falha(tx, '42501', (sp) => ins(sp, c));
  });
  // Defesa em profundidade: grant hipotético (desfeito no fim) e a política sozinha.
  const su = conectar(amb, 'postgres', BANCO_TESTE);
  try {
    await desfeita(
      { condominio: A.id, email },
      async (tx) => {
        await tx`grant insert on condomifacil.usuario to app_user`;
        await tx`set local role app_user`;
        for (const c of casos)
          await expect(tx.savepoint((sp) => ins(sp, c))).rejects.toMatchObject({
            code: '42501',
            message: expect.stringContaining('row-level security'),
          });
        await ins(tx, {});
      },
      su,
    );
  } finally {
    await su.end();
  }
});

test('terceiro visível não é alterável: sem UPDATE de nome, tema, trava ou DELETE; senha_hash ilegível', async () => {
  const c = { condominio: A.id, usuario: VIGENTE.id, email: PRE.email_normalizado! };
  await desfeita(c, async (tx) => {
    expect(await visiveis(tx)).toEqual(lista(VIGENTE, ENCERRADO, PRE));
    for (const alvo of [ENCERRADO, PRE, VIGENTE]) {
      for (const coluna of ['nome', 'email_normalizado', 'estado', 'senha_hash'])
        await falha(
          tx,
          '42501',
          (sp) =>
            sp`update condomifacil.usuario set ${sp({ [coluna]: 'x' })} where id = ${alvo.id}`,
        );
      await falha(
        tx,
        '42501',
        (sp) => sp`select senha_hash from condomifacil.usuario where id = ${alvo.id}`,
      );
      await falha(tx, '42501', (sp) => sp`delete from condomifacil.usuario where id = ${alvo.id}`);
    }
    // Upsert também não altera a conta existente.
    await falha(
      tx,
      '42501',
      (sp) => sp`insert into condomifacil.usuario (nome, email_normalizado)
        values ('Trocado', ${PRE.email_normalizado})
        on conflict (email_normalizado) where anonimizado_em is null
        do update set nome = excluded.nome`,
    );
    await falha(
      tx,
      '42501',
      (sp) => sp`insert into condomifacil.usuario (nome, email_normalizado)
        values ('Trocado', ${PRE.email_normalizado})
        on conflict (email_normalizado) where anonimizado_em is null
        do update set tema_preferido = 'escuro'`,
    );
    expect(await tx`select id from condomifacil.usuario for update`).toHaveLength(1);
    const tema = await tx`update condomifacil.usuario set tema_preferido = 'escuro' returning id`;
    expect(tema.map((r) => r.id)).toEqual([VIGENTE.id]);
  });
});

// Receita da API ---------------------------------------------------------------------------------

/** Inclui se não existir e relê: as duas instruções são separadas, para a segunda ter snapshot novo. */
async function acharOuCriar(tx: Tx, email: string): Promise<{ id: string; criada: boolean }> {
  const [nova] = await tx<{ id: string }[]>`
    insert into condomifacil.usuario (nome, email_normalizado) values ('Nova (fictícia)', ${email})
    on conflict (email_normalizado) where anonimizado_em is null do nothing returning id`;
  if (nova) return { id: nova.id, criada: true };
  const [existente] = await tx<{ id: string }[]>`
    select id from condomifacil.usuario
    where email_normalizado = ${email} and anonimizado_em is null`; // índice único parcial
  return { id: existente!.id, criada: false };
}

test('receita: conta existente é reaproveitada sem alteração', async () => {
  const email = SEM_VINCULO.email_normalizado!;
  await desfeita({ condominio: A.id, email }, async (tx) => {
    expect(await acharOuCriar(tx, email)).toEqual({ id: SEM_VINCULO.id, criada: false });
    const [l] =
      await tx`select nome, estado from condomifacil.usuario where id = ${SEM_VINCULO.id}`;
    expect(l).toEqual({ nome: SEM_VINCULO.nome, estado: 'ativo' });
  });
});

/** A segunda transação (condomínio B) espera a primeira (A) no índice único antes de seguir. */
async function corrida(email: string, primeiraDesiste: boolean) {
  const t2 = conectar(amb, 'app_user', BANCO_TESTE);
  const su = conectar(amb, 'postgres', BANCO_TESTE);
  try {
    const [{ pid }] = await t2<[{ pid: number }]>`select pg_backend_pid() as pid`;
    let segunda: Promise<{ id: string; criada: boolean }> | undefined;
    let primeira: { id: string; criada: boolean } | undefined;
    const t1 = app.begin(async (tx) => {
      await contexto(tx, { condominio: A.id, email });
      primeira = await acharOuCriar(tx, email);
      segunda = t2.begin(async (tx2) => {
        await contexto(tx2, { condominio: B.id, email });
        return acharOuCriar(tx2, email);
      });
      segunda.catch(() => undefined);
      await expect
        .poll(
          async () =>
            (await su`select wait_event_type as w from pg_stat_activity where pid = ${pid}`)[0]?.w,
          { timeout: 10_000 },
        )
        .toBe('Lock');
      if (primeiraDesiste) throw ROLLBACK;
    });
    if (primeiraDesiste) await expect(t1).rejects.toBe(ROLLBACK);
    else await t1;
    const r = { primeira: primeira!, segunda: await segunda! };
    const contas = await su`select id from condomifacil.usuario where email_normalizado = ${email}`;
    return { ...r, contas: contas.map((c) => c.id as string) };
  } finally {
    await t2.end();
    await su.end();
  }
}

test('concorrência em read committed: dois pré-cadastros do mesmo e-mail terminam na mesma conta', async () => {
  const r = await corrida(`corrida-${randomUUID()}@exemplo.invalid`, false);
  expect(r.primeira.criada).toBe(true);
  expect(r.segunda).toEqual({ id: r.primeira.id, criada: false });
  expect(r.contas).toEqual([r.primeira.id]);
});

test('concorrência: se a primeira desiste, a segunda cria a conta', async () => {
  const r = await corrida(`desiste-${randomUUID()}@exemplo.invalid`, true);
  expect(r.segunda.criada).toBe(true);
  expect(r.contas).toEqual([r.segunda.id]);
});
