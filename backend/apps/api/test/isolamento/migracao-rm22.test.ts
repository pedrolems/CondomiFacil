// RM-22: migrar um banco que já tem condomínio sem CNPJ e sem modalidade, com unidades e síndico; e
// retirar o Gestão + Suporte, que só passa sem nenhum dado dele.
import { randomUUID } from 'node:crypto';
import { afterAll, expect, test } from 'vitest';
import { conectar, flyway } from '../../db/scripts/ambiente.js';
import { recriarBanco } from '../../db/scripts/provisionar.js';
import {
  carregarCenario,
  cnpjFicticio,
  condominio,
  plataforma,
  precoPlanoId,
} from '../../db/seeds/fixtures.js';
import { amb, auditarCatalogo, inventario, removerBanco, resultado } from './apoio.js';

const BANCO = 'condomifacil_teste_migracao_rm22';
const RETIRADA = 'condomifacil_teste_retirada_suporte';
afterAll(() => Promise.all([removerBanco(BANCO), removerBanco(RETIRADA)]));

test('a migration preserva o condomínio antigo, não inventa dado e carrega as projeções', async () => {
  await recriarBanco(amb, BANCO);
  const antes = await flyway(amb, ['-target=202612270001', 'migrate'], BANCO);
  expect(antes.code, antes.out).toBe(0);
  const fx = conectar(amb, 'fixtures', BANCO);
  try {
    const [antigo, vazio, pessoa, vinculo, mandato] = Array.from({ length: 5 }, () =>
      randomUUID(),
    ) as [string, string, string, string, string];
    await fx`insert into condomifacil.condominio (id, nome)
      values (${antigo}, 'Antigo'), (${vazio}, 'Vazio')`;
    await fx`insert into condomifacil.usuario (id, nome, email_normalizado)
      values (${pessoa}, 'Pessoa Fictícia', 'antiga@exemplo.test')`;
    await fx`insert into condomifacil.unidade (condominio_id, identificacao)
      values (${antigo}, '1'), (${antigo}, '2')`;
    await fx`insert into condomifacil.vinculo_condominio (id, condominio_id, usuario_id, inicio)
      values (${vinculo}, ${antigo}, ${pessoa}, '2026-01-01')`;
    await fx`insert into condomifacil.mandato
        (id, condominio_id, vinculo_condominio_id, funcao, inicio, registrado_por_id)
      values (${mandato}, ${antigo}, ${vinculo}, 'sindico_profissional', '2026-01-01', ${pessoa})`;

    const depois = await flyway(amb, ['migrate'], BANCO);
    expect(depois.code, depois.out).toBe(0);

    const linhas = await fx`select documento_protegido, modalidade_gestao
      from condomifacil.condominio`;
    expect(linhas.map((l) => ({ ...l }))).toEqual(
      Array(2).fill({ documento_protegido: null, modalidade_gestao: null }),
    );
    const apuracoes = await fx`select condominio_id as c, unidades as n
      from condomifacil.apuracao_condominio`;
    expect(new Map(apuracoes.map((a) => [a.c, a.n]))).toEqual(
      new Map([
        [antigo, 2],
        [vazio, 0],
      ]),
    );
    const vigencias = await fx`select mandato_id, condominio_id from condomifacil.vigencia_sindico`;
    expect(vigencias.map((v) => ({ ...v }))).toEqual([
      { mandato_id: mandato, condominio_id: antigo },
    ]);
    // A carga suspende a força da RLS nestas três; tem de voltar.
    const semForca = await fx`select relname from pg_class
      where oid in ('condomifacil.condominio'::regclass, 'condomifacil.unidade'::regclass,
                    'condomifacil.mandato'::regclass) and not relforcerowsecurity`;
    expect(semForca).toHaveLength(0);

    // Linha nova nasce completa; a antiga só se altera completa.
    const incompleto = /condominio_(cnpj_obrigatorio|modalidade_obrigatoria)/;
    expect(
      await resultado(
        fx`insert into condomifacil.condominio (id, nome) values (${randomUUID()}, 'X')`,
      ),
    ).toMatch(incompleto);
    expect(
      await resultado(fx`update condomifacil.condominio set nome = 'Y' where id = ${antigo}`),
    ).toMatch(incompleto);
    expect(
      await resultado(fx`update condomifacil.condominio
        set documento_protegido = ${cnpjFicticio(antigo)} where id = ${antigo}`),
    ).toBe('condominio_modalidade_obrigatoria');
  } finally {
    await fx.end();
  }
});

test('retirar o Gestão + Suporte: qualquer dado dele barra e nada muda; sem ele, o resto fica igual', async () => {
  await recriarBanco(amb, RETIRADA);
  const antes = await flyway(amb, ['-target=202612290001', 'migrate'], RETIRADA);
  expect(antes.code, antes.out).toBe(0);
  const CENARIO = 'retirada-suporte';
  const com = condominio(CENARIO, 'com', { modalidade_gestao: 'com_administradora' });
  const auto = condominio(CENARIO, 'auto', { modalidade_gestao: 'autogestao_essencial' });
  const P = plataforma(CENARIO, [com, auto]);
  await carregarCenario(amb, { cenario: CENARIO, condominios: [com, auto], ...P }, RETIRADA);
  const [admin, , equipe] = P.usuarios.map((u) => u.id) as [string, string, string];
  const su = conectar(amb, 'postgres', RETIRADA);
  const app = conectar(amb, 'app_user', RETIRADA);
  // Uma transição já registrada e válida tem de sobreviver.
  const transicao = (nova: string, representacao: string, comercial: string | null) => ({
    condominio_id: auto.id,
    modalidade_anterior: 'com_administradora',
    modalidade_nova: nova,
    autoridade_solicitante: 'sindico',
    representacao_verificada: representacao,
    comercial_vigente_desde: comercial,
    registrado_por_id: admin,
  });
  try {
    // Sem gatilhos nem FKs, para cada dado aparecer sozinho; os CHECKs continuam valendo.
    const semGatilhos = (tabela: string, linha: Record<string, unknown>) =>
      su.begin(async (tx) => {
        await tx`set local session_replication_role = replica`;
        await tx`insert into ${tx(`condomifacil.${tabela}`)} ${tx(linha)}`;
      });
    await semGatilhos(
      'transicao_gestao',
      transicao('autogestao_essencial', 'mandato_vigente', null),
    );

    const id = randomUUID();
    const DESDE = '2026-01-01T00:00:00Z';
    const [faixa] = await su<[{ id: string }]>`select pp.id from condomifacil.preco_plano pp
      join condomifacil.plano p on p.id = pp.plano_id
      where p.codigo = 'gestao_suporte' and pp.unidades_de = 1`;
    const assinatura = { condominio_id: id, inicio: DESDE, ciclo_dia: 1 };
    const casos: [string, Record<string, unknown>, RegExp][] = [
      [
        'condominio',
        { nome: 'X', documento_protegido: cnpjFicticio(id), modalidade_gestao: 'gestao_suporte' },
        /condom\S+nios no Gest\S+ \+ Suporte: 1/,
      ],
      [
        'transicao_gestao',
        transicao('gestao_suporte', 'contrato_gestao_suporte', '2900-01-01T00:00:00Z'),
        /transi\S+ do Gest\S+ \+ Suporte: 1/,
      ],
      [
        'assinatura_condominio', // também a que já terminou
        { ...assinatura, preco_plano_id: faixa.id, fim: '2026-02-01T00:00:00Z' },
        /assinaturas do Gest\S+ \+ Suporte: 1/,
      ],
      [
        'atribuicao_plataforma', // também a encerrada
        {
          usuario_id: equipe,
          papel: 'suporte',
          inicio: DESDE,
          fim: DESDE,
          concedente_usuario_id: admin,
        },
        /atribui\S+ de Suporte: 1/,
      ],
      [
        'autorizacao_suporte',
        {
          condominio_id: com.id,
          usuario_id: equipe,
          atribuicao_plataforma_id: id,
          inicio: DESDE,
          fim: DESDE,
          concedido_por_id: admin,
        },
        /autoriza\S+ de suporte: 1/,
      ],
      [
        'acesso_suporte',
        { condominio_id: com.id, autorizacao_id: id, finalidade: 'Atendimento fictício' },
        /acessos de suporte: 1/,
      ],
      [
        'assinatura_condominio',
        { ...assinatura, preco_plano_id: precoPlanoId(), franquia_negociada: 5 },
        /assinaturas com franquia negociada: 1/,
      ],
      [
        'solicitacao',
        {
          condominio_id: com.id,
          solicitante_id: equipe,
          tipo: 'cadastro',
          descricao: 'Pedido fictício',
          importacao_inicial: true,
        },
        /solicita\S+ de importa\S+ inicial: 1/,
      ],
    ];
    for (const [tabela, linha, mensagem] of casos) {
      await semGatilhos(tabela, { id, ...linha });
      const estado = await inventario(RETIRADA);
      const r = await flyway(amb, ['migrate'], RETIRADA);
      expect(r.code, r.out).not.toBe(0);
      expect(r.out).toMatch(mensagem);
      expect(await inventario(RETIRADA)).toEqual(estado);
      await su.begin(async (tx) => {
        await tx`set local session_replication_role = replica`;
        await tx`delete from ${tx(`condomifacil.${tabela}`)} where id = ${id}`;
        if (tabela === 'condominio')
          await tx`delete from condomifacil.apuracao_condominio where condominio_id = ${id}`;
      });
    }

    // Só as colunas e faixas retiradas somem; o que fica é idêntico.
    const conservado = async () => {
      const linhas: Record<string, unknown> = {};
      for (const t of [
        'condominio',
        'transicao_gestao',
        'assinatura_condominio',
        'atribuicao_plataforma',
        'administracao_condominio',
        'plano',
        'preco_plano',
      ])
        linhas[t] = (
          await su`select to_jsonb(x) - array['franquia_negociada', 'comercial_vigente_desde',
              'franquia_solicitacoes', 'extra_centavos'] as l
            from ${su(`condomifacil.${t}`)} x
            where to_jsonb(x) ->> 'codigo' is distinct from 'gestao_suporte'
              and to_jsonb(x) ->> 'plano_id' is distinct from md5('plano:gestao_suporte')::uuid::text
            order by x.id`
        ).map((r) => r.l as unknown);
      return linhas;
    };
    const estado = await conservado();
    const depois = await flyway(amb, ['migrate'], RETIRADA);
    expect(depois.code, depois.out).toBe(0);
    expect(await conservado()).toEqual(estado);
    expect(estado.transicao_gestao).toHaveLength(1);
    expect(estado.preco_plano).toHaveLength(6);
    expect(await auditarCatalogo(app)).toEqual([]); // a força da RLS voltou
  } finally {
    await Promise.all([su.end(), app.end()]);
  }
});

test('retirado o Gestão + Suporte, tabelas, colunas, funções e valores dele não existem', async () => {
  const su = conectar(amb, 'postgres', RETIRADA);
  try {
    const restos = await su`
      select relname::text as nome from pg_class
        where relnamespace = 'condomifacil'::regnamespace and relname ~ 'suporte'
      union all
      select c.relname || '.' || a.attname from pg_attribute a join pg_class c on c.oid = a.attrelid
        where c.relnamespace = 'condomifacil'::regnamespace and not a.attisdropped
          and a.attname ~ 'franquia|extra_centavos|comercial_vigente|importacao_inicial|suporte'
      union all
      select proname::text from pg_proc where pronamespace = 'condomifacil'::regnamespace
        and (proname ~ 'suporte|encerrar_acesso' or prosrc ~* 'suporte')
      union all
      select conname::text from pg_constraint where connamespace = 'condomifacil'::regnamespace
        and pg_get_constraintdef(oid) ~* 'suporte'
      union all
      select policyname::text from pg_policies where schemaname = 'condomifacil'
        and concat(policyname, qual, with_check) ~* 'suporte'`;
    expect(restos.map((r) => r.nome as string)).toEqual([]);

    const recusar = (comando: string) => resultado(su.unsafe(comando));
    expect(
      await recusar(`insert into condomifacil.plano (id, codigo, nome)
        values (gen_random_uuid(), 'gestao_suporte', 'X')`),
    ).toBe('plano_codigo_check');
    expect(await recusar(`update condomifacil.atribuicao_plataforma set papel = 'suporte'`)).toBe(
      'atribuicao_plataforma_papel_check',
    );
    expect(
      await recusar(`update condomifacil.condominio set modalidade_gestao = 'gestao_suporte'`),
    ).toBe('condominio_modalidade_gestao_check');
    for (const [coluna, valor] of [
      ['modalidade_anterior', 'gestao_suporte'],
      ['modalidade_nova', 'gestao_suporte'],
      ['representacao_verificada', 'contrato_gestao_suporte'],
    ])
      expect(await recusar(`update condomifacil.transicao_gestao set ${coluna} = '${valor}'`)).toBe(
        `transicao_gestao_${coluna}_check`,
      );
  } finally {
    await su.end();
  }
});
