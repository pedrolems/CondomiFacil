// RM-22: pedidos de verificação, comprovantes e decisões, como app_verificacao real. Cada teste roda
// numa transação desfeita no fim, salvo o de concorrência.
import { createHash, randomUUID } from 'node:crypto';
import type { TransactionSql as Tx } from 'postgres';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { conectar } from '../../db/scripts/ambiente.js';
import {
  carregarCenario,
  condominio,
  juntar,
  moradores,
  plataforma,
  type Usuario,
  usuario,
} from '../../db/seeds/fixtures.js';
import { abrirContexto, amb, BANCO_TESTE, disputar, resultado } from './apoio.js';

const CENARIO = 'verificacao-rm22';
const cond = (chave: string) =>
  condominio(CENARIO, chave, { modalidade_gestao: 'autogestao_essencial' });
const [A, B, CORRIDA] = [cond('a'), cond('b'), cond('corrida')];
const pessoas = moradores(CENARIO, A, { comBlocos: false });
const morador = pessoas.usuarios[0]!;
const P = plataforma(CENARIO, [A, B, CORRIDA]);
const [admin, revisor, equipe] = P.usuarios as [Usuario, Usuario, Usuario];
const exAdmin = usuario(CENARIO, 'ex-admin');

const verificacao = conectar(amb, 'app_verificacao', BANCO_TESTE);
const app = conectar(amb, 'app_user', BANCO_TESTE);
const ROLLBACK = new Error('rollback');
beforeAll(async () => {
  await carregarCenario(amb, {
    cenario: CENARIO,
    condominios: [A, B, CORRIDA],
    ...juntar([
      pessoas,
      P,
      {
        usuarios: [exAdmin],
        atribuicoesPlataforma: [
          {
            id: randomUUID(),
            usuario_id: exAdmin.id,
            papel: 'admin',
            inicio: '2026-01-01T00:00:00Z',
            fim: '2026-02-01T00:00:00Z',
            concedente_usuario_id: admin.id,
            concedida_em: '2026-01-01T00:00:00Z',
          },
        ],
      },
    ]),
  });
});
afterAll(() => Promise.all([verificacao.end(), app.end()]));

const como = (tx: Tx, u: Usuario | undefined) => abrirContexto(tx, { usuario: u?.id });
/** Transação do Admin, sempre desfeita. */
const desfeita = (fn: (tx: Tx) => Promise<unknown>) =>
  expect(
    verificacao.begin(async (tx) => {
      await como(tx, admin);
      await fn(tx);
      throw ROLLBACK;
    }),
  ).rejects.toBe(ROLLBACK);
const tentar = (tx: Tx, fn: (sp: Tx) => Promise<unknown>) =>
  resultado(tx.savepoint((sp) => fn(sp)));
type Linha = Record<string, string | number | null>;
const inserir = (tx: Tx, tabela: string, linha: Linha) =>
  tx`insert into ${tx(`condomifacil.${tabela}`)} ${tx(linha)}`;

const registrar = async (tx: Tx, extra: Linha = {}) => {
  const id = randomUUID();
  await inserir(tx, 'pedido_verificacao', {
    id,
    condominio_id: A.id,
    evento: 'primeira_habilitacao',
    interessado_nome: 'Pessoa Interessada Fictícia',
    interessado_email: 'interessada@exemplo.test',
    mandato_funcao: 'sindico_morador',
    mandato_inicio: '2026-12-28',
    unidade_identificacao: '302',
    registrado_por_id: admin.id,
    ...extra,
  });
  return id;
};
const [IDENTIDADE, CONDOMINIO, ATA] = [
  'identidade_solicitante',
  'identificacao_condominio',
  'ata_ou_termo',
] as const;
const TIPOS = [IDENTIDADE, CONDOMINIO, ATA];
interface Anexo {
  conteudo?: string;
  condominio?: string;
  arquivo?: Linha;
}
const anexar = async (
  tx: Tx,
  pedido_id: string,
  tipo: string,
  { conteudo = randomUUID(), condominio: condominio_id = A.id, arquivo = {} }: Anexo = {},
) => {
  const arquivo_id = randomUUID();
  const hash_conteudo = createHash('sha256').update(conteudo).digest('hex');
  await inserir(tx, 'arquivo', {
    id: arquivo_id,
    condominio_id,
    tipo_midia: 'application/pdf',
    tamanho_bytes: 1000,
    hash_conteudo,
    ...arquivo,
  });
  await inserir(tx, 'comprovante_verificacao', {
    condominio_id,
    pedido_id,
    arquivo_id,
    tipo,
    hash_conteudo,
  });
};
const anexarTodos = async (tx: Tx, id: string) => {
  for (const t of TIPOS) await anexar(tx, id, t);
};
const decidir = (
  tx: Tx,
  pedido_id: string,
  por: Usuario,
  resultadoDaDecisao: 'aprovada' | 'recusada' = 'aprovada',
  extra: Linha = {},
) =>
  inserir(tx, 'decisao_verificacao', {
    condominio_id: A.id,
    pedido_id,
    etapa: 'decisao',
    resultado: resultadoDaDecisao,
    motivo: resultadoDaDecisao === 'recusada' ? 'Motivo fictício' : null,
    decidido_por_id: por.id,
    ...extra,
  });
const REVISAO = { etapa: 'revisao' };
const mudar = (tx: Tx, id: string, dados: Linha) =>
  tx`update condomifacil.pedido_verificacao set ${tx(dados)} where id = ${id}`;
const contestar = (tx: Tx, id: string) =>
  mudar(tx, id, {
    estado: 'em_revisao',
    motivo_contestacao: 'Contestação fictícia',
    contestado_em: new Date().toISOString(),
  });
const estado = async (tx: Tx, id: string) =>
  (
    await tx<[{ estado: string }]>`
      select estado from condomifacil.pedido_verificacao where id = ${id}`
  )[0].estado;
const ESTADO_INVALIDO = 'pedido_verificacao_estado';

test('só Admin vigente: sem titular, com ex-Admin, pessoa da administradora ou morador nada aparece nem é gravado', async () => {
  await desfeita(async (tx) => {
    const id = await registrar(tx);
    await anexarTodos(tx, id);
    await decidir(tx, id, admin, 'recusada');
    for (const quem of [undefined, exAdmin, equipe, morador]) {
      await como(tx, quem);
      for (const t of [
        'pedido_verificacao',
        'comprovante_verificacao',
        'decisao_verificacao',
        'arquivo',
        'condominio',
        'usuario',
      ]) {
        const linhas = await tx`select 1 from ${tx(`condomifacil.${t}`)}`;
        expect([quem?.nome, t, linhas.length]).toEqual([quem?.nome, t, 0]);
      }
      expect(
        await tentar(tx, (sp) => registrar(sp, { registrado_por_id: quem?.id ?? admin.id })),
      ).toBe('42501');
    }
  });
});

test('app_user, mesmo Admin no escopo plataforma, não lê nem grava verificação', async () => {
  await app
    .begin(async (tx) => {
      await abrirContexto(tx, { usuario: admin.id, escopo: 'plataforma' });
      for (const t of [
        'arquivo',
        'pedido_verificacao',
        'comprovante_verificacao',
        'decisao_verificacao',
      ])
        for (const c of [
          `select 1 from condomifacil.${t}`,
          `insert into condomifacil.${t} default values`,
          `update condomifacil.${t} set id = id`,
          `delete from condomifacil.${t}`,
        ])
          expect(await tentar(tx, (sp) => sp.unsafe(c)), c).toBe('42501');
      throw ROLLBACK;
    })
    .catch((e: unknown) => expect(e).toBe(ROLLBACK));
});

test('Admin: sem conteúdo de gestão, CNPJ nem nome de morador; audita só em nome próprio e não lê', async () => {
  await desfeita(async (tx) => {
    const ids = (await tx`select id from condomifacil.usuario`).map((u) => u.id);
    expect(ids).toEqual(expect.arrayContaining([admin.id, revisor.id]));
    expect(ids).not.toContain(morador.id);
    expect(ids).not.toContain(equipe.id);
    // Só na transação que aprova (aprovacao-verificacao.test.ts).
    for (const t of ['unidade', 'mandato', 'vinculo_condominio'])
      expect(await tx`select 1 from ${tx(`condomifacil.${t}`)}`, t).toHaveLength(0);
    for (const c of [
      'select 1 from condomifacil.solicitacao',
      'select 1 from condomifacil.auditoria',
      'select 1 from condomifacil.auditoria_plataforma',
      'select documento_protegido from condomifacil.condominio',
    ])
      expect(await tentar(tx, (sp) => sp.unsafe(c)), c).toBe('42501');
    const auditar = (ator: Usuario) =>
      tentar(tx, (sp) =>
        inserir(sp, 'auditoria_plataforma', {
          ator_usuario_id: ator.id,
          acao: 'verificacao.teste',
          entidade_tipo: 'pedido_verificacao',
          entidade_referencia: 'x',
        }),
      );
    expect(await auditar(admin)).toBe('ok');
    expect(await auditar(revisor)).toBe('42501');
  });
});

test('dados por evento e limites do contrato', async () => {
  const nada = { mandato_funcao: null, mandato_inicio: null, unidade_identificacao: null };
  const fim = { encerramento_motivo: 'renuncia', encerramento_data: '2026-12-01' };
  const emergencia = {
    ...nada,
    evento: 'emergencia',
    substituicao_inicio: '2026-12-28T00:00:00Z',
    substituicao_fim_previsto: '2027-01-28T00:00:00Z',
  };
  const profissional = { mandato_funcao: 'sindico_profissional', unidade_identificacao: null };
  const casos: [Linha, string | RegExp][] = [
    [{}, /^ok$/],
    [{ evento: 'posse', ...profissional }, /^ok$/],
    [{ evento: 'vacancia', ...nada, ...fim }, /^ok$/],
    [emergencia, /^ok$/],
    [{ unidade_identificacao: null }, 'pedido_verificacao_unidade'],
    [{ mandato_funcao: 'sindico_profissional' }, 'pedido_verificacao_unidade'],
    [nada, 'pedido_verificacao_mandato'],
    [{ mandato_inicio: null }, 'pedido_verificacao_mandato'],
    [{ evento: 'vacancia', ...nada }, 'pedido_verificacao_encerramento'],
    [fim, 'pedido_verificacao_encerramento'],
    [{ ...emergencia, substituicao_inicio: null }, 'pedido_verificacao_substituicao'],
    [{ ...emergencia, substituicao_fim_previsto: '2026-12-01T00:00:00Z' }, /_check/],
    [{ mandato_fim: '2026-12-01' }, /_check/],
    [{ mandato_funcao: 'conselho_fiscal' }, /mandato_funcao_check/],
    [{ evento: 'outro' }, /evento_check|pedido_verificacao_mandato/],
    [{ interessado_nome: 'x'.repeat(121) }, /interessado_nome_check/],
    [{ interessado_email: 'Maiuscula@exemplo.test' }, /interessado_email_check/],
    [{ registrado_por_id: revisor.id }, '42501'],
  ];
  await desfeita(async (tx) => {
    for (const [extra, esperado] of casos) {
      // Cada caso num savepoint desfeito: o registro que passa não ocupa a vaga do seguinte.
      const r = await tentar(tx, async (sp) => {
        await registrar(sp, extra);
        throw ROLLBACK;
      });
      expect(r === String(ROLLBACK) ? 'ok' : r, JSON.stringify(extra)).toMatch(esperado);
    }
  });
});

test('um pedido em andamento por condomínio e evento; o recusado libera e a contestação volta a ocupar', async () => {
  await desfeita(async (tx) => {
    const id = await registrar(tx);
    expect(await tentar(tx, (sp) => registrar(sp))).toBe('pedido_verificacao_em_andamento');
    expect(await tentar(tx, (sp) => registrar(sp, { evento: 'posse' }))).toBe('ok');
    expect(await tentar(tx, (sp) => registrar(sp, { condominio_id: B.id }))).toBe('ok');
    await anexarTodos(tx, id);
    await decidir(tx, id, admin, 'recusada');
    expect(await tentar(tx, (sp) => registrar(sp))).toBe('ok');
    expect(await tentar(tx, (sp) => contestar(sp, id))).toBe('pedido_verificacao_em_andamento');
  });
});

test('comprovantes: em_analise quando chegam todos os tipos; repetido, formato e tamanho fora do contrato são recusados', async () => {
  await desfeita(async (tx) => {
    const id = await registrar(tx, {
      mandato_funcao: 'sindico_profissional',
      unidade_identificacao: null,
    });
    const faltam = async () =>
      (await tx<[{ f: string[] }]>`select condomifacil.comprovantes_faltantes(${id}) as f`)[0].f;
    expect(await faltam()).toEqual([...TIPOS, 'contrato', 'prova_autorizacao']);
    expect(await tentar(tx, (sp) => mudar(sp, id, { estado: 'em_analise' }))).toBe(ESTADO_INVALIDO);
    await anexarTodos(tx, id);
    const mesmo = { conteudo: 'mesmo conteúdo' };
    await anexar(tx, id, 'contrato', mesmo);
    expect(await tentar(tx, (sp) => anexar(sp, id, 'contrato', mesmo))).toBe(
      'comprovante_verificacao_repetido',
    );
    expect(await estado(tx, id)).toBe('aguardando_comprovantes');
    await anexar(tx, id, 'prova_autorizacao', mesmo); // outro tipo pode
    expect(await faltam()).toEqual([]);
    expect(await estado(tx, id)).toBe('em_analise');

    const casos: [Anexo, string | RegExp][] = [
      [{ arquivo: { tamanho_bytes: 10485760 } }, /^ok$/],
      [{ arquivo: { tamanho_bytes: 10485761 } }, /tamanho_bytes/],
      [{ arquivo: { tamanho_bytes: 0 } }, /tamanho_bytes/],
      [{ arquivo: { tipo_midia: 'text/plain' } }, /tipo_midia/],
      [{ arquivo: { hash_conteudo: 'abc' } }, /hash_conteudo/],
      [{ condominio: B.id }, ESTADO_INVALIDO], // o pedido é de outro condomínio
    ];
    for (const [anexo, esperado] of casos)
      expect(await tentar(tx, (sp) => anexar(sp, id, 'contrato', anexo))).toMatch(esperado);
    for (const t of ['comprovante_verificacao', 'arquivo', 'decisao_verificacao'])
      for (const c of [`update condomifacil.${t} set id = id`, `delete from condomifacil.${t}`])
        expect(await tentar(tx, (sp) => sp.unsafe(c)), c).toBe('42501');

    await decidir(tx, id, admin);
    expect(await estado(tx, id)).toBe('aprovada');
    expect(await tentar(tx, (sp) => anexar(sp, id, ATA))).toBe(ESTADO_INVALIDO);
  });
});

test('complemento exige motivo e volta a aguardar; o próximo envio devolve à análise', async () => {
  await desfeita(async (tx) => {
    const id = await registrar(tx);
    await anexarTodos(tx, id);
    const complementar = (sp: Tx, motivo: string | null) =>
      mudar(sp, id, { estado: 'aguardando_comprovantes', motivo });
    expect(await tentar(tx, (sp) => complementar(sp, null))).toBe(ESTADO_INVALIDO);
    expect(await tentar(tx, (sp) => complementar(sp, 'x'.repeat(501)))).toMatch(/motivo_check/);
    await complementar(tx, 'A ata está ilegível');
    expect(await tentar(tx, (sp) => decidir(sp, id, admin))).toBe(ESTADO_INVALIDO);
    await anexar(tx, id, ATA);
    expect(await estado(tx, id)).toBe('em_analise');
  });
});

test('ninguém valida o próprio poder: interessado não decide, não revisa nem pede complemento', async () => {
  await desfeita(async (tx) => {
    const id = await registrar(tx, { interessado_email: admin.email_normalizado });
    await anexarTodos(tx, id);
    const INTERESSADO = 'verificacao_sem_interessado';
    expect(await tentar(tx, (sp) => decidir(sp, id, admin))).toBe(INTERESSADO);
    expect(
      await tentar(tx, (sp) => mudar(sp, id, { estado: 'aguardando_comprovantes', motivo: 'x' })),
    ).toBe(INTERESSADO);
    expect(await tentar(tx, (sp) => decidir(sp, id, revisor))).toBe('42501'); // autor forjado
    // O estado não muda sem a decisão registrada.
    for (const e of ['aprovada', 'recusada', 'em_revisao'])
      expect(await tentar(tx, (sp) => mudar(sp, id, { estado: e }))).toBe(ESTADO_INVALIDO);

    await como(tx, revisor);
    await decidir(tx, id, revisor, 'recusada');
    await contestar(tx, id);
    expect(await tentar(tx, (sp) => decidir(sp, id, revisor, 'aprovada', REVISAO))).toBe(
      'decisao_verificacao_revisor_independente',
    );
    await como(tx, admin);
    expect(await tentar(tx, (sp) => decidir(sp, id, admin, 'aprovada', REVISAO))).toBe(INTERESSADO);
  });
});

test('uma decisão, uma contestação só de recusado e uma revisão independente, que é final', async () => {
  await desfeita(async (tx) => {
    const id = await registrar(tx);
    expect(await tentar(tx, (sp) => decidir(sp, id, admin))).toBe(ESTADO_INVALIDO);
    await anexarTodos(tx, id);
    expect(await tentar(tx, (sp) => decidir(sp, id, admin, 'recusada', { motivo: null }))).toBe(
      'decisao_verificacao_recusa_com_motivo',
    );
    expect(await tentar(tx, (sp) => decidir(sp, id, admin, 'aprovada', REVISAO))).toBe(
      ESTADO_INVALIDO,
    );
    expect(await tentar(tx, (sp) => contestar(sp, id))).toBe(ESTADO_INVALIDO);
    await decidir(tx, id, admin, 'recusada');
    expect(await tentar(tx, (sp) => decidir(sp, id, admin))).toBe(ESTADO_INVALIDO);
    await contestar(tx, id);
    expect(await tentar(tx, (sp) => mudar(sp, id, { motivo_contestacao: 'outra' }))).toBe(
      ESTADO_INVALIDO,
    );
    await anexar(tx, id, ATA); // aceita comprovante novo e continua em revisão
    expect(await estado(tx, id)).toBe('em_revisao');
    await como(tx, revisor);
    await decidir(tx, id, revisor, 'recusada', REVISAO);
    expect(await estado(tx, id)).toBe('recusada');
    expect(await tentar(tx, (sp) => contestar(sp, id))).toBe(ESTADO_INVALIDO);
    expect(await tentar(tx, (sp) => decidir(sp, id, revisor, 'aprovada', REVISAO))).toBe(
      ESTADO_INVALIDO,
    );

    await como(tx, admin);
    const aprovado = await registrar(tx);
    await anexarTodos(tx, aprovado);
    await decidir(tx, aprovado, admin);
    expect(await tentar(tx, (sp) => contestar(sp, aprovado))).toBe(ESTADO_INVALIDO);
  });
});

test('concorrência: um registro, dois envios que se completam e uma só decisão', async () => {
  const noCondominio = { condominio_id: CORRIDA.id };
  const anexo = { condominio: CORRIDA.id };
  const comitar = (fn: (tx: Tx) => Promise<string>) =>
    verificacao.begin(async (tx) => {
      await como(tx, admin);
      return fn(tx);
    });
  const [doAdmin, doRevisor] = [{ usuario: admin.id }, { usuario: revisor.id }];

  const ids: string[] = [];
  const registro = async (tx: Tx) => {
    ids.push(await registrar(tx, noCondominio));
  };
  expect(await disputar('app_verificacao', [doAdmin, registro], [doAdmin, registro])).toEqual([
    'ok',
    'pedido_verificacao_em_andamento',
  ]);
  const id = ids[0]!;
  await comitar(async (tx) => {
    await anexar(tx, id, IDENTIDADE, anexo);
    return id;
  });
  expect(
    await disputar(
      'app_verificacao',
      [doAdmin, (tx) => anexar(tx, id, CONDOMINIO, anexo)],
      [doRevisor, (tx) => anexar(tx, id, ATA, anexo)],
    ),
  ).toEqual(['ok', 'ok']);
  expect(await comitar((tx) => estado(tx, id))).toBe('em_analise');
  expect(
    await disputar(
      'app_verificacao',
      [doAdmin, (tx) => decidir(tx, id, admin, 'aprovada', noCondominio)],
      [doRevisor, (tx) => decidir(tx, id, revisor, 'recusada', noCondominio)],
    ),
  ).toEqual(['ok', ESTADO_INVALIDO]);
  expect(await comitar((tx) => estado(tx, id))).toBe('aprovada');
});
