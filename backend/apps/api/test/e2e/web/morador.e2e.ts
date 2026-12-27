// US-CD / RN-CD-05, 19: o titular vê só a própria unidade e os dados mudam ao trocar de unidade.
import { botao, br, dia, dialogo, entrar, expect, visivel, test } from './fixtures.js';

test('morador com duas unidades troca de unidade; o inquilino vê o vencimento e o dono não residente a situação', async ({
  page,
  banco,
  abrirSessao,
}) => {
  const c = await banco.condominio();
  const gestora = await banco.pessoa(c, 'Gestora', true);
  const morador = await banco.pessoa(c, 'Moradora');
  const dono = await banco.pessoa(c, 'Dono');
  const fim = dia(10);
  const propria = await banco.residida(c, morador, gestora);
  const alugada = await banco.alugada(c, morador, fim, gestora, dono);
  const unidades = [propria, alugada].map((u) => u.identificacao);

  await entrar(page, morador);
  // A ordem das opções é a do id da unidade: começa na que vier e passa pelas duas.
  const trocar = page.getByRole('button', { name: /^Trocar unidade:/ });
  const ir = async (identificacao: string) => {
    await trocar.click();
    await dialogo(page, 'Escolher unidade').getByRole('radio', { name: identificacao }).click();
    await expect(trocar).toHaveAccessibleName(`Trocar unidade: ${identificacao}`);
  };
  const cartao = (identificacao: string) => page.getByRole('heading', { name: identificacao });
  const [primeira, segunda] = (await trocar.getAttribute('aria-label'))!.endsWith(unidades[0]!)
    ? [propria, alugada]
    : [alugada, propria];

  for (const u of [primeira, segunda, propria]) {
    if (u !== primeira || (await cartao(u.identificacao).count()) === 0) await ir(u.identificacao);
    await expect(cartao(u.identificacao)).toBeVisible();
  }
  await expect(visivel(page, 'Seu vínculo: Proprietário')).toBeVisible();
  await expect(visivel(page, 'Ocupada pelo proprietário')).toBeVisible();
  await expect(cartao(alugada.identificacao)).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Contrato de locação' })).toHaveCount(0);

  await ir(alugada.identificacao);
  await expect(visivel(page, 'Seu vínculo: Inquilino')).toBeVisible();
  await expect(visivel(page, `Seu contrato vai até ${br(fim)}.`, { exact: false })).toBeVisible();
  // 9 ou 10: o dia pode virar entre a carga e a leitura.
  await expect(page.getByText(/Contrato vence em (9|10) dias/)).toBeVisible();
  await expect(page.getByText('Seu vínculo: Proprietário')).toHaveCount(0);
  await expect(botao(page, 'Administração do condomínio')).toHaveCount(0);

  const doDono = await abrirSessao(dono);
  await expect(doDono.getByRole('heading', { name: alugada.identificacao })).toBeVisible();
  await expect(visivel(doDono, 'Alugada', { exact: true })).toBeVisible();
  await expect(visivel(doDono, `Fim do contrato: ${br(fim)}`)).toBeVisible();
  // RN-CD-19: o dono não residente não vê quem mora nem a unidade do vizinho.
  await expect(doDono.getByText(morador.nome)).toHaveCount(0);
  await expect(doDono.getByRole('heading', { name: propria.identificacao })).toHaveCount(0);
});
