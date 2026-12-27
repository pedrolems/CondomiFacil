// RN-CD-12, 27, 28; D41 (o dia do fim previsto conta inteiro).
import type { Page } from '@playwright/test';
import { botao, br, campo, dia, dialogo, expect, visivel, test } from './fixtures.js';

const painelNoInicio = (p: Page) => botao(p, 'Administração do condomínio');
const semBotoesDeSubstituicao = async (p: Page) => {
  for (const nome of ['Registrar ausência', 'Registrar retorno', 'Cancelar substituição']) {
    await expect(botao(p, nome)).toHaveCount(0);
  }
};

test('autogestão: o subsíndico ganha as funções na ausência, perde no retorno e nunca ativa nem desativa', async ({
  banco,
  abrirSessao,
}) => {
  const c = await banco.condominio('autogestao_essencial');
  const sindico = await banco.pessoa(c, 'Sindico');
  const sub = await banco.pessoa(c, 'Subsindico');
  const u = await banco.residida(c, sub, sindico);
  await banco.mandato(c, sindico, 'sindico_profissional');
  await banco.mandato(c, sub, 'subsindico', u.id);
  const doSindico = await abrirSessao(sindico);
  const doSub = await abrirSessao(sub);
  const painel = `/condominios/${c.id}/unidades`;

  await expect(painelNoInicio(doSub)).toHaveCount(0);
  await botao(doSub, 'Substituição do síndico').click();
  await expect(visivel(doSub, 'Inativa', { exact: true })).toBeVisible();
  await semBotoesDeSubstituicao(doSub);
  await doSub.goto(painel);
  await expect(doSub.getByRole('heading', { name: 'Indisponível' })).toBeVisible();

  // Autogestão: o painel existe, sem a seção Mandatos.
  await painelNoInicio(doSindico).click();
  const secoes = doSindico.getByRole('navigation', { name: 'Painel' });
  await expect(secoes.getByRole('button', { name: 'Funcionários' })).toBeVisible();
  await expect(secoes.getByRole('button', { name: 'Mandatos' })).toHaveCount(0);
  await doSindico.goto(`/condominios/${c.id}/mandatos`);
  await expect(doSindico.getByRole('heading', { name: 'Indisponível' })).toBeVisible();

  await doSindico.goto('/sindico/substituicao');
  await botao(doSindico, 'Registrar ausência').click();
  const d = dialogo(doSindico, 'Registrar ausência do síndico');
  const fim = dia(10);
  await campo(d, 'Fim previsto').fill(br(fim));
  await botao(d, 'Registrar ausência').click();
  await expect(visivel(doSindico, 'Ativa', { exact: true })).toBeVisible();
  await expect(visivel(doSindico, `Fim previsto: ${br(fim)}`)).toBeVisible();
  const [s] = await banco.sql`
    select (fim_previsto at time zone ${c.fuso})::text as fim_previsto, fim
    from condomifacil.substituicao where condominio_id = ${c.id}`;
  expect(s).toEqual({ fim_previsto: `${dia(11)} 00:00:00`, fim: null });

  await doSub.goto('/inicio');
  await expect(painelNoInicio(doSub)).toBeVisible();
  await painelNoInicio(doSub).click();
  await expect(doSub.getByRole('heading', { name: 'Unidades e moradores' })).toBeVisible();
  await doSub.goto('/sindico/substituicao');
  await expect(visivel(doSub, 'Ativa', { exact: true })).toBeVisible();
  await semBotoesDeSubstituicao(doSub);

  await botao(doSindico, 'Registrar retorno').click();
  await botao(dialogo(doSindico, 'Registrar o retorno?'), 'Confirmar').click();
  await expect(visivel(doSindico, 'Inativa', { exact: true })).toBeVisible();

  await doSub.goto(painel);
  await expect(doSub.getByRole('heading', { name: 'Indisponível' })).toBeVisible();
  await doSub.goto('/inicio');
  await expect(botao(doSub, 'Substituição do síndico')).toBeVisible();
  await expect(painelNoInicio(doSub)).toHaveCount(0);
  await botao(doSub, 'Substituição do síndico').click();
  await expect(visivel(doSub, 'Inativa', { exact: true })).toBeVisible();
  await semBotoesDeSubstituicao(doSub);
});

test('com administradora: o síndico não opera o painel de gestão, mas opera a substituição', async ({
  banco,
  abrirSessao,
}) => {
  const c = await banco.condominio('com_administradora');
  const sindico = await banco.pessoa(c, 'Sindico');
  const sub = await banco.pessoa(c, 'Subsindico');
  const u = await banco.unidade(c);
  await banco.mandato(c, sindico, 'sindico_profissional');
  await banco.mandato(c, sub, 'subsindico', u.id);
  const page = await abrirSessao(sindico);

  await expect(botao(page, 'Substituição do síndico')).toBeVisible();
  await expect(painelNoInicio(page)).toHaveCount(0);
  for (const rota of ['unidades', 'pessoas', 'mandatos']) {
    await page.goto(`/condominios/${c.id}/${rota}`);
    await expect(page.getByRole('heading', { name: 'Indisponível' })).toBeVisible();
  }
  await page.goto('/sindico/substituicao');
  await botao(page, 'Registrar ausência').click();
  const d = dialogo(page, 'Registrar ausência do síndico');
  await campo(d, 'Fim previsto').fill(br(dia(5)));
  await botao(d, 'Registrar ausência').click();
  await expect(visivel(page, 'Ativa', { exact: true })).toBeVisible();
});
