// RN-CD-08 (funcionário) e RN-CD-10 (mandatos), pela administradora.
import {
  botao,
  br,
  campo,
  dia,
  dialogo,
  entrar,
  escolher,
  expect,
  visivel,
  test,
} from './fixtures.js';

test('desligamento de funcionário', async ({ page, banco, abrirSessao }) => {
  const c = await banco.condominio();
  const gestora = await banco.pessoa(c, 'Gestora', true);
  const porteiro = await banco.pessoa(c, 'Porteiro');
  await banco.funcionario(c, porteiro, 'portaria');
  const doPorteiro = await abrirSessao(porteiro);
  await expect(visivel(doPorteiro, 'Portaria', { exact: true })).toBeVisible();

  await entrar(page, gestora);
  await page.goto(`/condominios/${c.id}/funcionarios`);
  await botao(page, `Desligar ${porteiro.nome}`).click();
  const d = dialogo(page, `Desligar ${porteiro.nome}?`);
  const data = dia(-3);
  await campo(d, 'Data do desligamento').fill(br(dia(5)));
  await botao(d, 'Desligar funcionário').click();
  await expect(visivel(d, 'A data não pode ser futura.')).toBeVisible();
  await campo(d, 'Data do desligamento').fill(br(data));
  await botao(d, 'Desligar funcionário').click();
  // A lista só traz ativos.
  await expect(visivel(page, 'Nenhum funcionário ativo.')).toBeVisible();
  const [f] = await banco.sql`
    select desligado_em::text from condomifacil.funcionario where condominio_id = ${c.id}`;
  expect(f).toEqual({ desligado_em: data });

  await doPorteiro.reload();
  await expect(
    visivel(doPorteiro, 'Seu acesso a este condomínio foi encerrado.', { exact: false }),
  ).toBeVisible();
});

test('mandatos: registrar síndico e subsíndico, cancelar um futuro e encerrar', async ({
  page,
  banco,
}) => {
  const c = await banco.condominio();
  const gestora = await banco.pessoa(c, 'Gestora', true);
  const sindico = await banco.pessoa(c, 'Sindico');
  const sub = await banco.pessoa(c, 'Subsindico');
  const fiscal = await banco.pessoa(c, 'Fiscal');
  const u = await banco.residida(c, sub, gestora);
  await entrar(page, gestora);

  async function registrar(funcao: string, nome: string, inicio: string, unidade?: string) {
    await page.goto(`/condominios/${c.id}/mandatos/novo`);
    await escolher(page, 'Função', funcao);
    await escolher(page, 'Pessoa', new RegExp(nome));
    if (unidade) await escolher(page, 'Unidade do mandato', unidade);
    await campo(page, 'Início do mandato').fill(br(inicio));
    await botao(page, 'Registrar').click();
    await botao(dialogo(page, 'Registrar o mandato?'), 'Confirmar registro').click();
    await expect(botao(page, 'Registrar mandato')).toBeVisible();
  }
  await registrar('Síndico profissional', sindico.nome, dia(-5));
  await registrar('Subsíndico', sub.nome, dia(-5), u.identificacao);
  await registrar('Conselho fiscal', fiscal.nome, dia(30));

  const linha = (nome: string) => page.getByRole('row').filter({ hasText: nome });
  await expect(linha(sindico.nome)).toContainText('Vigente');
  await expect(linha(sub.nome)).toContainText('Vigente');
  await expect(linha(fiscal.nome)).toContainText('Ainda não começou');

  await botao(page, `Cancelar mandato de ${fiscal.nome}`).click();
  const cancelar = dialogo(page, `Cancelar o mandato de ${fiscal.nome}?`);
  await escolher(page, 'Motivo', 'Renúncia');
  await botao(cancelar, 'Cancelar mandato').click();
  await expect(linha(fiscal.nome)).toContainText('Cancelado');

  await botao(page, `Encerrar mandato de ${sindico.nome}`).click();
  const encerrar = dialogo(page, `Encerrar o mandato de ${sindico.nome}?`);
  await botao(encerrar, 'Encerrar mandato').click();
  await expect(visivel(encerrar, 'Escolha o motivo.')).toBeVisible();
  await escolher(page, 'Motivo', 'Destituição');
  await botao(encerrar, 'Encerrar mandato').click();
  await expect(linha(sindico.nome)).toContainText('Encerrado');
  await expect(linha(sub.nome)).toContainText('Vigente');

  const mandatos = await banco.sql`
    select funcao, encerramento_motivo as motivo, fim = inicio as cancelado,
           fim is null as sem_fim, registrado_por_id = ${gestora.id} as da_gestora
    from condomifacil.mandato where condominio_id = ${c.id} order by funcao`;
  expect([...mandatos]).toEqual([
    {
      funcao: 'conselho_fiscal',
      motivo: 'renuncia',
      cancelado: true,
      sem_fim: false,
      da_gestora: true,
    },
    {
      funcao: 'sindico_profissional',
      motivo: 'destituicao',
      cancelado: false,
      sem_fim: false,
      da_gestora: true,
    },
    { funcao: 'subsindico', motivo: null, cancelado: null, sem_fim: true, da_gestora: true },
  ]);
});
