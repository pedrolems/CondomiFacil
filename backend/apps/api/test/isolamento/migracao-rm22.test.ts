// RM-22: migrar um banco que já tem condomínio sem CNPJ e sem modalidade, com unidades e síndico.
import { randomUUID } from 'node:crypto';
import { afterAll, expect, test } from 'vitest';
import { conectar, flyway } from '../../db/scripts/ambiente.js';
import { recriarBanco } from '../../db/scripts/provisionar.js';
import { cnpjFicticio } from '../../db/seeds/fixtures.js';
import { amb, removerBanco, resultado } from './apoio.js';

const BANCO = 'condomifacil_teste_migracao_rm22';
afterAll(() => removerBanco(BANCO));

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
