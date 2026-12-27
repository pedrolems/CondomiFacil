// RN-CD-07: registrada a mudança pela administradora, quem saiu perde a unidade com a sessão aberta.
import { botao, dialogo, entrar, expect, visivel, test } from './fixtures.js';

test('a mudança registrada tira a unidade de quem está com a sessão aberta', async ({
  page,
  banco,
  abrirSessao,
}) => {
  const c = await banco.condominio();
  const gestora = await banco.pessoa(c, 'Gestora', true);
  const morador = await banco.pessoa(c, 'Morador');
  const fica = await banco.residida(c, morador, gestora);
  const sai = await banco.residida(c, morador, gestora);

  const doMorador = await abrirSessao(morador);
  const trocar = doMorador.getByRole('button', { name: /^Trocar unidade:/ });
  await trocar.click();
  await dialogo(doMorador, 'Escolher unidade')
    .getByRole('radio', { name: sai.identificacao })
    .click();
  await expect(doMorador.getByRole('heading', { name: sai.identificacao })).toBeVisible();

  const mudar = async (identificacao: string, id: string) => {
    await page.goto(`/condominios/${c.id}/unidades/${id}`);
    await expect(page.getByRole('heading', { name: `Unidade ${identificacao}` })).toBeVisible();
    await botao(page, `Registrar mudança de ${morador.nome}`).click();
    const d = dialogo(page, `Registrar mudança de ${morador.nome}`);
    await botao(d, 'Confirmar mudança').click();
    await expect(visivel(page, 'Nenhuma pessoa nesta unidade.')).toBeVisible();
  };
  await entrar(page, gestora);
  await mudar(sai.identificacao, sai.id);

  await doMorador.reload();
  await expect(doMorador.getByRole('heading', { name: fica.identificacao })).toBeVisible();
  await expect(doMorador.getByText(sai.identificacao)).toHaveCount(0);
  await expect(doMorador.getByRole('button', { name: /^Trocar unidade:/ })).toHaveCount(0);

  await mudar(fica.identificacao, fica.id);
  await doMorador.reload();
  await expect(
    visivel(doMorador, 'Seu acesso a este condomínio foi encerrado.', { exact: false }),
  ).toBeVisible();
  await expect(doMorador.getByText(fica.identificacao)).toHaveCount(0);
});
