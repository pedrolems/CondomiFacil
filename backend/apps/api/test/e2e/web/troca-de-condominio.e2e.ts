// Quem administra dois condomínios troca pelo botão do painel; as telas empilhadas não disputam o
// contexto, na ida nem na volta.
import { randomUUID } from 'node:crypto';
import { botao, DESDE, entrar, expect, test, visivel } from './fixtures.js';

test('troca de condomínio no painel e volta pelo navegador', async ({ page, banco }) => {
  const primeiro = await banco.condominio();
  const segundo = await banco.condominio();
  const gestor = await banco.pessoa(primeiro, 'Gestora', true);
  await banco.sql`insert into condomifacil.vinculo_condominio
      (id, condominio_id, usuario_id, inicio)
    values (${randomUUID()}, ${segundo.id}, ${gestor.id}, ${DESDE})`;
  const doPrimeiro = await banco.unidade(primeiro);
  const doSegundo = await banco.unidade(segundo);
  const erros: string[] = [];
  page.on('pageerror', (e) => erros.push(e.message));

  const verSo = async (aqui: typeof primeiro, unidade: string, outra: string) => {
    await expect(page).toHaveURL(new RegExp(`/condominios/${aqui.id}/unidades$`));
    await expect(visivel(page, unidade, { exact: true })).toBeVisible();
    await expect(visivel(page, aqui.nome, { exact: true })).toBeVisible();
    await expect(visivel(page, outra, { exact: true })).toHaveCount(0);
  };

  await entrar(page, gestor);
  await page.goto(`/condominios/${primeiro.id}/unidades`);
  await verSo(primeiro, doPrimeiro.identificacao, doSegundo.identificacao);

  await botao(page, 'Trocar condomínio').filter({ visible: true }).click();
  await page.getByRole('button', { name: new RegExp(segundo.nome) }).click();
  await verSo(segundo, doSegundo.identificacao, doPrimeiro.identificacao);

  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Escolher condomínio' })).toBeVisible();
  await page.goBack();
  await verSo(primeiro, doPrimeiro.identificacao, doSegundo.identificacao);
  await expect(visivel(page, 'Carregando...')).toHaveCount(0);
  expect(erros).toEqual([]);
});
