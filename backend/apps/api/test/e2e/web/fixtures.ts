// Carga direta no banco (papel `fixtures`, só em banco descartável). Cada teste cria o próprio
// condomínio. Só dados fictícios. A API sob teste nunca usa este papel.
import { randomUUID } from 'node:crypto';
import { test as base, expect, type Page } from '@playwright/test';
import argon2 from 'argon2';
import { carregarAmbiente, conectar } from '../../../db/scripts/ambiente.js';
import { cnpjFicticio } from '../../../db/seeds/fixtures.js';
import { BANCO_E2E, PREFIXO_DA_ADMINISTRADORA } from './comum.js';

export { expect };
export const SENHA = 'senha-ficticia-123';
export const DESDE = '2025-01-01T00:00:00Z';

/** Data civil de hoje + `dias` no fuso, em `aaaa-mm-dd`. */
export const dia = (dias = 0, fuso = 'America/Sao_Paulo') =>
  new Intl.DateTimeFormat('en-CA', { timeZone: fuso }).format(Date.now() + dias * 86_400_000);
export const br = (iso: string) => iso.split('-').reverse().join('/');

export interface Condominio {
  id: string;
  nome: string;
  fuso: string;
}
export interface Pessoa {
  id: string;
  nome: string;
  email: string;
  vinculo: string;
}

const curto = () => randomUUID().slice(0, 8);

async function criarBanco() {
  const fx = conectar(carregarAmbiente(), 'fixtures', BANCO_E2E);
  const hash = await argon2.hash(SENHA);

  async function condominio(
    modalidade: 'com_administradora' | 'autogestao_essencial' = 'com_administradora',
    fuso = 'America/Sao_Paulo',
  ): Promise<Condominio> {
    const id = randomUUID();
    const nome = `Residencial Fictício ${curto()}`;
    await fx`insert into condomifacil.condominio (id, nome, documento_protegido, modalidade_gestao, fuso_horario)
      values (${id}, ${nome}, ${cnpjFicticio(id)}, ${modalidade}, ${fuso})`;
    return { id, nome, fuso };
  }

  async function pessoa(c: Condominio, papel: string, administradora = false): Promise<Pessoa> {
    const sufixo = curto();
    const id = administradora ? PREFIXO_DA_ADMINISTRADORA + randomUUID().slice(9) : randomUUID();
    const nome = `${papel} Ficticio ${sufixo}`;
    const email = `e2e-${sufixo}@exemplo.test`;
    const vinculo = randomUUID();
    await fx`insert into condomifacil.usuario (id, nome, email_normalizado, senha_hash, estado)
      values (${id}, ${nome}, ${email}, ${hash}, 'ativo')`;
    await fx`insert into condomifacil.vinculo_condominio (id, condominio_id, usuario_id, inicio)
      values (${vinculo}, ${c.id}, ${id}, ${DESDE})`;
    return { id, nome, email, vinculo };
  }

  type Situacao = 'residida_pelo_proprietario' | 'alugada' | 'desocupada';
  type Sql = typeof fx;

  async function inserirUnidade(
    tx: Sql,
    c: Condominio,
    situacao: Situacao,
    regularizacaoPendente = false,
  ) {
    const id = randomUUID();
    const identificacao = `Apto ${curto()}`;
    await tx`insert into condomifacil.unidade
        (id, condominio_id, identificacao, situacao_ocupacao, regularizacao_pendente)
      values (${id}, ${c.id}, ${identificacao}, ${situacao}, ${regularizacaoPendente})`;
    return { id, identificacao };
  }

  async function vincular(
    tx: Sql,
    c: Condominio,
    unidadeId: string,
    p: Pessoa,
    tipo: 'proprietario_representante' | 'inquilino',
    contrato: string | null = null,
  ) {
    const vu = randomUUID();
    await tx`insert into condomifacil.vinculo_unidade
        (id, condominio_id, vinculo_condominio_id, unidade_id, tipo, inicio, contrato_locacao_id)
      values (${vu}, ${c.id}, ${p.vinculo}, ${unidadeId}, ${tipo}, ${DESDE}, ${contrato})`;
    return vu;
  }

  const habilitar = (tx: Sql, c: Condominio, unidadeId: string, vu: string, por: Pessoa) =>
    tx`insert into condomifacil.habilitacao_unidade
        (condominio_id, unidade_id, vinculo_unidade_id, inicio, registrado_por_id)
      values (${c.id}, ${unidadeId}, ${vu}, ${DESDE}, ${por.id})`;

  /** As regras de ocupação do banco valem no commit: unidade e vínculos vão juntos. */
  const emTransacao = <T>(tarefa: (tx: Sql) => Promise<T>) =>
    fx.begin((tx) => tarefa(tx as unknown as Sql)) as Promise<T>;

  const unidade = (c: Condominio) => inserirUnidade(fx, c, 'desocupada');

  /** Ocupada pelo proprietário; sem `por`, ficou sem morador habilitado (regularização). */
  const residida = (c: Condominio, dono: Pessoa, por: Pessoa | null) =>
    emTransacao(async (tx) => {
      const u = await inserirUnidade(tx, c, 'residida_pelo_proprietario', !por);
      const vu = await vincular(tx, c, u.id, dono, 'proprietario_representante');
      if (por) await habilitar(tx, c, u.id, vu, por);
      return u;
    });

  const alugada = (c: Condominio, inquilino: Pessoa, fim: string, por: Pessoa, dono?: Pessoa) =>
    emTransacao(async (tx) => {
      const u = await inserirUnidade(tx, c, 'alugada');
      if (dono) await vincular(tx, c, u.id, dono, 'proprietario_representante');
      const contrato = randomUUID();
      await tx`insert into condomifacil.contrato_locacao
          (id, condominio_id, unidade_id, inquilino_vinculo_id, inicio)
        values (${contrato}, ${c.id}, ${u.id}, ${inquilino.vinculo}, ${DESDE})`;
      await tx`insert into condomifacil.versao_locacao
          (condominio_id, contrato_locacao_id, numero, inicio_contratual, fim_contratual,
           registrado_por_id)
        values (${c.id}, ${contrato}, 1, '2025-01-01', ${fim}::date + 1, ${por.id})`;
      const vu = await vincular(tx, c, u.id, inquilino, 'inquilino', contrato);
      await habilitar(tx, c, u.id, vu, por);
      return u;
    });

  async function mandato(
    c: Condominio,
    p: Pessoa,
    funcao: 'sindico_profissional' | 'subsindico',
    unidadeId: string | null = null,
  ) {
    await fx`insert into condomifacil.mandato
        (condominio_id, vinculo_condominio_id, funcao, unidade_referencia_id, inicio,
         registrado_por_id)
      values (${c.id}, ${p.vinculo}, ${funcao}, ${unidadeId}, ${DESDE}, ${p.id})`;
  }

  async function funcionario(c: Condominio, p: Pessoa, setor: string) {
    await fx`insert into condomifacil.funcionario
        (condominio_id, vinculo_condominio_id, setor, admitido_em)
      values (${c.id}, ${p.vinculo}, ${setor}, '2025-01-01')`;
  }

  return { sql: fx, condominio, pessoa, unidade, residida, alugada, mandato, funcionario };
}

export const test = base.extend<
  { abrirSessao: (p: Pessoa) => Promise<Page> },
  { banco: Awaited<ReturnType<typeof criarBanco>> }
>({
  banco: [
    // O Playwright exige a desestruturação no primeiro argumento, mesmo sem dependências.
    // eslint-disable-next-line no-empty-pattern
    async ({}, use) => {
      const banco = await criarBanco();
      await use(banco);
      await banco.sql.end();
    },
    { scope: 'worker' },
  ],
  /** Outra pessoa, em outro navegador, entrando pela tela de login. */
  abrirSessao: async ({ browser, contextOptions }, use) => {
    const contextos: Awaited<ReturnType<typeof browser.newContext>>[] = [];
    await use(async (p) => {
      const contexto = await browser.newContext(contextOptions);
      contextos.push(contexto);
      const page = await contexto.newPage();
      await entrar(page, p);
      return page;
    });
    await Promise.all(contextos.map((c) => c.close()));
  },
});

export async function entrar(page: Page, p: Pessoa) {
  await page.goto('/login');
  await page.getByRole('textbox', { name: 'E-mail' }).fill(p.email);
  await page.getByRole('textbox', { name: 'Senha' }).fill(SENHA);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.getByRole('heading', { name: `Olá, ${p.nome.split(' ')[0]}` })).toBeVisible();
}

/** A pilha do expo-router mantém a tela anterior no DOM, oculta. */
export const visivel = (
  em: Page | ReturnType<Page['getByRole']>,
  texto: string | RegExp,
  opcoes?: { exact?: boolean },
) => em.getByText(texto, opcoes).filter({ visible: true });
export const botao = (page: Page | ReturnType<Page['getByRole']>, nome: string) =>
  page.getByRole('button', { name: nome, exact: true });
export const campo = (page: Page | ReturnType<Page['getByRole']>, nome: string) =>
  page.getByRole('textbox', { name: nome, exact: true });
export const dialogo = (page: Page, nome: string) =>
  page.getByRole('dialog', { name: nome, exact: true });

/** SelectField: o nome do botão traz o valor atual. */
export async function escolher(page: Page, rotulo: string, opcao: string | RegExp) {
  await page
    .getByRole('button', { name: new RegExp(`^${rotulo.replace(/[()]/g, '\\$&')}:`) })
    .click();
  await page.getByRole('radiogroup', { name: rotulo }).getByRole('radio', { name: opcao }).click();
}
