// SEG / ADR-001: abrir por URL o condomínio ou a unidade de outro tenant não mostra dado algum dele.
import type { Page } from '@playwright/test';
import { br, dia, entrar, expect, test } from './fixtures.js';

async function montar(
  banco: Parameters<Parameters<typeof test>[2]>[0]['banco'],
  modalidade: 'com_administradora' | 'autogestao_essencial',
) {
  const c = await banco.condominio(modalidade);
  const gestor = await banco.pessoa(c, 'Gestora', modalidade === 'com_administradora');
  if (modalidade === 'autogestao_essencial') {
    await banco.mandato(c, gestor, 'sindico_profissional');
  }
  const inquilino = await banco.pessoa(c, 'Inquilina');
  const fim = dia(20);
  const unidade = await banco.alugada(c, inquilino, fim, gestor);
  const segredos = [c.nome, unidade.identificacao, inquilino.nome, inquilino.email, br(fim)];
  return { c, gestor, unidade, inquilino, segredos };
}

/** Guarda o corpo de toda resposta da API que o navegador recebeu. */
function escutarApi(page: Page) {
  const corpos: Promise<string>[] = [];
  page.on('response', (r) => {
    if (r.url().includes('/v1/')) corpos.push(r.text().catch(() => ''));
  });
  return async () => (await Promise.all(corpos)).join('\n');
}

for (const modalidade of ['com_administradora', 'autogestao_essencial'] as const) {
  test(`${modalidade}: quem administra A não vê nada de B pela URL`, async ({ page, banco }) => {
    const a = await montar(banco, modalidade);
    const b = await montar(banco, modalidade);
    const respostas = escutarApi(page);
    await entrar(page, a.gestor);

    const indisponivel = page.getByRole('heading', { name: 'Indisponível' });
    for (const rota of ['unidades', `unidades/${b.unidade.id}`, 'pessoas', 'funcionarios']) {
      await page.goto(`/condominios/${b.c.id}/${rota}`);
      await expect(indisponivel).toBeVisible();
    }
    // Condomínio próprio na URL, unidade do outro: quem tem de recusar é a API.
    for (const rota of [b.unidade.id, `${b.unidade.id}/editar`, `${b.unidade.id}/contrato`]) {
      await page.goto(`/condominios/${a.c.id}/unidades/${rota}`);
      await expect(page.getByRole('navigation', { name: 'Painel' })).toBeVisible();
      if (!rota.endsWith('contrato')) await expect(indisponivel).toBeVisible();
      for (const segredo of b.segredos) {
        await expect(page.getByText(segredo)).toHaveCount(0);
      }
    }
    const recebido = await respostas();
    expect(recebido).toContain(a.c.nome);
    for (const segredo of b.segredos) expect(recebido).not.toContain(segredo);
  });
}

test('morador de A não vê o painel nem a unidade de B', async ({ page, banco }) => {
  const a = await montar(banco, 'com_administradora');
  const b = await montar(banco, 'com_administradora');
  const respostas = escutarApi(page);
  await entrar(page, a.inquilino);
  for (const condominio of [a.c.id, b.c.id]) {
    await page.goto(`/condominios/${condominio}/unidades/${b.unidade.id}`);
    await expect(page.getByRole('heading', { name: 'Indisponível' })).toBeVisible();
  }
  const recebido = await respostas();
  for (const segredo of [b.c.nome, b.unidade.identificacao, b.inquilino.nome]) {
    expect(recebido).not.toContain(segredo);
    await expect(page.getByText(segredo)).toHaveCount(0);
  }
});
