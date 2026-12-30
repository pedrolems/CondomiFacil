// Provas (c) catálogo de RLS e privilégios e (d) papel app_user, conectado como app_user real.
import type { Sql } from 'postgres';
import { afterAll, expect, test } from 'vitest';
import { conectar } from '../../db/scripts/ambiente.js';
import {
  amb,
  auditarCatalogo,
  BANCO_TESTE,
  bancoMigrado,
  EXCECOES_SEM_RLS,
  removerBanco,
} from './apoio.js';

const app = conectar(amb, 'app_user', BANCO_TESTE);
const verificacao = conectar(amb, 'app_verificacao', BANCO_TESTE);
const CONTROLE = 'condomifacil_teste_catalogo';
afterAll(async () => {
  await Promise.all([app.end(), verificacao.end()]);
  await removerBanco(CONTROLE);
});

test('(c) toda tabela de condomifacil passa na auditoria do catálogo; exceções explícitas só do plano de autenticação', async () => {
  expect(EXCECOES_SEM_RLS).toEqual(['controle_login', 'desafio_acesso', 'sessao']);
  const [{ n }] = await app<
    [{ n: number }]
  >`select count(*)::int as n from pg_tables where schemaname = 'condomifacil'`;
  expect(n).toBe(43);
  expect(await auditarCatalogo(app)).toEqual([]);
  expect(await auditarCatalogo(verificacao)).toEqual([]);
});

test('(c) controle negativo: tabela de tenant criada sem RLS é apontada pela auditoria', async () => {
  await bancoMigrado(CONTROLE);
  const mig = conectar(amb, 'migrador', CONTROLE);
  const appControle = conectar(amb, 'app_user', CONTROLE);
  try {
    await mig`create table condomifacil.tenant_sem_rls (id uuid primary key, condominio_id uuid not null)`;
    await mig`grant select, truncate on condomifacil.tenant_sem_rls to app_user`;
    await mig`grant update (condominio_id) on condomifacil.tenant_sem_rls to app_user`; // grant só de coluna
    await mig`create function condomifacil.definer() returns int language sql security definer as 'select 1'`;
    await mig`grant select on condomifacil.sessao to app_user`; // exceção sem RLS não pode ter privilégio
    const v = await auditarCatalogo(appControle);
    expect(v).toEqual(
      expect.arrayContaining([
        { tabela: 'tenant_sem_rls', problema: 'RLS não habilitada' },
        { tabela: 'tenant_sem_rls', problema: 'RLS não forçada' },
        { tabela: 'tenant_sem_rls', problema: 'SELECT sem política permissiva' },
        { tabela: 'tenant_sem_rls', problema: 'UPDATE sem política permissiva' },
        { tabela: 'tenant_sem_rls', problema: 'privilégio TRUNCATE' },
        { tabela: 'condomifacil.definer()', problema: 'função SECURITY DEFINER' },
        { tabela: 'sessao', problema: 'exceção sem RLS com privilégio' },
      ]),
    );
  } finally {
    await mig.end();
    await appControle.end();
  }
});

test('(c) app_user recebe 42501 ao ler o histórico do Flyway (infra_migracoes) e o marcador de fixtures', async () => {
  await expect(app`select * from infra_migracoes.flyway_schema_history`).rejects.toMatchObject({
    code: '42501',
  });
  await expect(app`select * from infra_local.banco_descartavel`).rejects.toMatchObject({
    code: '42501',
  });
});

test('(c) app_verificacao só alcança a verificação, as colunas de apoio e as da aprovação; app_user não alcança nada dela', async () => {
  const privilegios = async (sql: Sql) =>
    (
      await sql<{ p: string }[]>`
        select a.relname || case when a.colunas = '*' then '' else '(' || a.colunas || ')' end
                 || ' ' || a.priv as p
        from (
          select c.relname, p.priv,
            case when count(*) = (select count(*) from pg_attribute t
                                  where t.attrelid = c.oid and t.attnum > 0 and not t.attisdropped)
                 then '*' else string_agg(at.attname, ',' order by at.attname) end as colunas
          from pg_class c
          join pg_namespace n on n.oid = c.relnamespace
          join pg_attribute at on at.attrelid = c.oid and at.attnum > 0 and not at.attisdropped
          cross join unnest(array['SELECT', 'UPDATE']) p(priv)
          where n.nspname = 'condomifacil' and c.relkind = 'r'
            and has_column_privilege(c.oid, at.attnum, p.priv)
          group by c.oid, c.relname, p.priv) a
        order by 1`
    ).map((l) => l.p);
  const tabelas = [
    'arquivo',
    'comprovante_verificacao',
    'decisao_verificacao',
    'pedido_verificacao',
  ];
  // Da V202612300001 em diante, as tabelas de gestão só têm linha na transação que aprova.
  expect(await privilegios(verificacao)).toEqual([
    'apuracao_condominio(condominio_id,unidades) SELECT',
    'apuracao_condominio(unidades) UPDATE',
    'arquivo SELECT',
    'atribuicao_plataforma(fim,inicio,papel,usuario_id) SELECT',
    'bloco SELECT',
    'comprovante_verificacao SELECT',
    'condominio(fuso_horario,id,modalidade_gestao,nome) SELECT',
    'decisao_verificacao SELECT',
    'episodio_moradia SELECT',
    'funcionario(desligado_em,vinculo_condominio_id) SELECT',
    'habilitacao_unidade(condominio_id,fim,id,inicio,unidade_id,vinculo_unidade_id) SELECT',
    'mandato(condominio_id,encerramento_motivo,fim,funcao,id,inicio,unidade_referencia_id,usuario_id,vinculo_condominio_id) SELECT',
    'mandato(encerramento_motivo,fim) UPDATE',
    'pedido_verificacao SELECT',
    'pedido_verificacao(contestado_em,estado,motivo,motivo_contestacao) UPDATE',
    'substituicao(condominio_id,fim,fim_previsto,id,inicio,mandato_sindico_id,mandato_subsindico_id) SELECT',
    'substituicao(desativado_por_id,fim) UPDATE',
    'unidade(bloco_id,condominio_id,id,identificacao,regularizacao_pendente,situacao_ocupacao,versao) SELECT',
    'unidade(regularizacao_pendente,situacao_ocupacao,versao) UPDATE',
    'usuario(anonimizado_em,email_normalizado,id,nome) SELECT',
    'vigencia_sindico(condominio_id,inicio,mandato_id) SELECT',
    'vigencia_sindico(fim) UPDATE',
    'vinculo_condominio SELECT',
    'vinculo_condominio(fim) UPDATE',
    'vinculo_unidade(condominio_id,fim,id,inicio,tipo,unidade_id,vinculo_condominio_id) SELECT',
  ]);
  const inclusoes = await verificacao<{ t: string }[]>`
    select c.relname::text as t from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'condomifacil' and c.relkind = 'r'
      and has_any_column_privilege(c.oid, 'INSERT') order by 1`;
  expect(inclusoes.map((l) => l.t)).toEqual([
    'arquivo',
    'auditoria_plataforma',
    'bloco',
    'comprovante_verificacao',
    'decisao_verificacao',
    'episodio_moradia',
    'evento_saida',
    'habilitacao_unidade',
    'mandato',
    'pedido_verificacao',
    'substituicao',
    'unidade',
    'usuario',
    'vigencia_sindico',
    'vinculo_condominio',
    'vinculo_unidade',
  ]);
  for (const t of tabelas)
    for (const comando of [`select 1 from condomifacil.${t}`, `delete from condomifacil.${t}`])
      await expect(app.unsafe(comando), comando).rejects.toMatchObject({ code: '42501' });
});

test.each(['app_user', 'app_verificacao'] as const)(
  '(d) %s: não superusuário, sem BYPASSRLS, sem herança e não é dono de nada',
  async (papel) => {
    const [r] = await (papel === 'app_user' ? app : verificacao)`
    select rolsuper, rolbypassrls, rolinherit, rolcreaterole, rolcreatedb,
      (select count(*) from pg_auth_members where member = r.oid)::int as membro_de,
      (select count(*) from pg_class where relowner = r.oid)::int as relacoes,
      (select count(*) from pg_namespace where nspowner = r.oid)::int as esquemas,
      (select count(*) from pg_proc where proowner = r.oid)::int as funcoes
    from pg_roles r where rolname = current_user`;
    expect(r).toEqual({
      rolsuper: false,
      rolbypassrls: false,
      rolinherit: false,
      rolcreaterole: false,
      rolcreatedb: false,
      membro_de: 0,
      relacoes: 0,
      esquemas: 0,
      funcoes: 0,
    });
  },
);

test('(d) app_user não desliga a RLS, não trunca e row_security=off não contorna a política', async () => {
  await expect(
    app`alter table condomifacil.condominio disable row level security`,
  ).rejects.toMatchObject({
    code: '42501',
  });
  await expect(
    app`alter table condomifacil.condominio no force row level security`,
  ).rejects.toMatchObject({
    code: '42501',
  });
  await expect(app`truncate condomifacil.condominio`).rejects.toMatchObject({ code: '42501' });
  // O SET em si é aceito; o PostgreSQL recusa a consulta que a política afetaria.
  await expect(
    app.begin(async (tx) => {
      await tx`set local row_security = off`;
      await tx`select count(*) from condomifacil.condominio`;
    }),
  ).rejects.toMatchObject({ code: '42501' });
  await expect(
    app`insert into condomifacil.condominio (id, nome) values (gen_random_uuid(), 'x')`,
  ).rejects.toMatchObject({ code: '42501' });
});

test('E4 e vigência: origem coerente com autor e versão; sem empate de vigência na mesma definição', async () => {
  const fx = conectar(amb, 'fixtures', BANCO_TESTE);
  const ROLLBACK = new Error('rollback');
  try {
    await expect(
      fx.begin(async (tx) => {
        const def = '00000000-0000-5000-8000-000000000001';
        await tx`insert into condomifacil.parametro_definicao (id, chave, tipo, niveis_permitidos, regra_id, descricao)
          values (${def}, 'teste.chave', 'inteiro', '{plataforma,condominio}', 'RN-TESTE', 'teste')`;
        type Q = typeof tx;
        const padrao = (
          q: Q,
          n: number,
          origem: string,
          por: string | null,
          versao: string | null,
          desde: string,
        ) =>
          q`insert into condomifacil.parametro_padrao
            (id, definicao_id, valor_json, vigente_desde, registrado_por_id, origem, versao_migracao)
            values (${`00000000-0000-5000-8000-00000000010${n}`}, ${def}, '1', ${desde}, ${por}, ${origem}, ${versao})`;
        const recusa = (
          code: string,
          ...a: [number, string, string | null, string | null, string]
        ) => expect(tx.savepoint((sp) => padrao(sp as Q, ...a))).rejects.toMatchObject({ code });
        const autor = '00000000-0000-5000-8000-0000000000aa';
        await tx`insert into condomifacil.usuario (id, nome, email_normalizado)
          values (${autor}, 'Autor Fictício', 'autor.e4@exemplo.test')`;
        await padrao(tx, 1, 'carga_versionada', null, '202611210003', '2026-01-01T00:00:00Z');
        await padrao(tx, 2, 'usuario', autor, null, '2026-02-01T00:00:00Z');
        await recusa('23514', 3, 'carga_versionada', autor, '1', '2026-03-01T00:00:00Z');
        await recusa('23514', 4, 'carga_versionada', null, null, '2026-03-01T00:00:00Z');
        await recusa('23514', 5, 'usuario', null, null, '2026-03-01T00:00:00Z');
        await recusa('23514', 6, 'usuario', autor, '1', '2026-03-01T00:00:00Z');
        await recusa('23514', 7, 'outra', null, null, '2026-03-01T00:00:00Z');
        await recusa('23505', 8, 'carga_versionada', null, '1', '2026-01-01T00:00:00Z');
        throw ROLLBACK;
      }),
    ).rejects.toBe(ROLLBACK);
  } finally {
    await fx.end();
  }
});
