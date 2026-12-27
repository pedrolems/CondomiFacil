// RN-CD-04, 07, 18, 20, 24, 25: o ciclo de ocupação feito pela administradora, conferido no banco.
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

test('administradora cria a unidade, pré-cadastra o proprietário, registra o retorno e define o habilitado', async ({
  page,
  banco,
}) => {
  const c = await banco.condominio();
  const gestora = await banco.pessoa(c, 'Gestora', true);
  const { sql } = banco;
  await entrar(page, gestora);
  await botao(page, 'Administração do condomínio').click();

  await botao(page, 'Nova unidade').click();
  await campo(page, 'Identificação').fill('Apto 101');
  await botao(page, 'Cadastrar unidade').click();
  await expect(page.getByRole('heading', { name: 'Unidade Apto 101' })).toBeVisible();
  await expect(visivel(page, 'Desocupada', { exact: true })).toBeVisible();

  const nome = 'Proprietaria Ficticia Nova';
  const email = `e2e-nova-${c.id.slice(0, 8)}@exemplo.test`;
  await page
    .getByRole('navigation', { name: 'Painel' })
    .getByRole('button', { name: 'Pessoas' })
    .click();
  await botao(page, 'Cadastrar pessoa').click();
  await escolher(page, 'Tipo de pessoa', 'Morador');
  await campo(page, 'Nome').fill(nome);
  await campo(page, 'E-mail').fill(email);
  await escolher(page, 'Unidade', 'Apto 101');
  await escolher(page, 'Vínculo com a unidade', 'Proprietário');
  await botao(page, 'Cadastrar').click();
  await expect(visivel(page, email)).toBeVisible();

  await page
    .getByRole('navigation', { name: 'Painel' })
    .getByRole('button', { name: 'Unidades e moradores' })
    .click();
  await botao(page, 'Abrir unidade Apto 101, Sem bloco').click();
  await botao(page, `Proprietário volta a morar: ${nome}`).click();
  await botao(dialogo(page, `${nome} volta a morar na unidade?`), 'Confirmar retorno').click();
  await expect(visivel(page, `Morador habilitado: ${nome}`, { exact: false })).toBeVisible();
  await expect(visivel(page, 'Ocupada pelo proprietário')).toBeVisible();

  const estado = await sql`
    select u.situacao_ocupacao as situacao, us.estado, us.senha_hash,
           h.fim as fim_habilitacao
    from condomifacil.unidade u
    join condomifacil.habilitacao_unidade h on h.unidade_id = u.id
    join condomifacil.vinculo_unidade vu on vu.id = h.vinculo_unidade_id
    join condomifacil.vinculo_condominio vc on vc.id = vu.vinculo_condominio_id
    join condomifacil.usuario us on us.id = vc.usuario_id
    where u.condominio_id = ${c.id} and us.email_normalizado = ${email}`;
  expect([...estado]).toEqual([
    {
      situacao: 'residida_pelo_proprietario',
      estado: 'pre_cadastrado',
      senha_hash: null,
      fim_habilitacao: null,
    },
  ]);

  // Definir o habilitado: unidade ocupada que ficou sem um (regularização).
  const outro = await banco.pessoa(c, 'Dono');
  const semHabilitado = await banco.residida(c, outro, null);
  await page.goto(`/condominios/${c.id}/unidades/${semHabilitado.id}`);
  await expect(visivel(page, 'Morador habilitado: nenhum')).toBeVisible();
  await botao(page, 'Definir morador habilitado').click();
  const escolha = dialogo(page, 'Definir morador habilitado');
  await escolha.getByRole('radio', { name: `${outro.nome} · Proprietário` }).click();
  await botao(escolha, 'Definir').click();
  await expect(visivel(page, `Morador habilitado: ${outro.nome}`, { exact: false })).toBeVisible();
  const habilitados = await sql`
    select registrado_por_id from condomifacil.habilitacao_unidade
    where unidade_id = ${semHabilitado.id} and fim is null`;
  expect([...habilitados]).toEqual([{ registrado_por_id: gestora.id }]);
});

test('administradora: contrato com dependente, encerramento, mudança, desocupação e retorno', async ({
  page,
  banco,
}) => {
  const c = await banco.condominio();
  const gestora = await banco.pessoa(c, 'Gestora', true);
  const dono = await banco.pessoa(c, 'Dono');
  const u = await banco.residida(c, dono, gestora);
  const { sql } = banco;
  const sufixo = c.id.slice(0, 8);
  const inquilino = 'Inquilino Ficticio Novo';
  const dependente = 'Dependente Ficticio Novo';
  const situacao = async () =>
    (
      await sql<{ s: string }[]>`
        select situacao_ocupacao as s from condomifacil.unidade where id = ${u.id}`
    )[0]!.s;
  const vinculosAbertos = async () =>
    (
      await sql<{ tipo: string }[]>`
        select tipo from condomifacil.vinculo_unidade
        where unidade_id = ${u.id} and fim is null order by tipo`
    ).map((v) => v.tipo);

  await entrar(page, gestora);
  await page.goto(`/condominios/${c.id}/unidades/${u.id}`);
  await botao(page, 'Cadastrar inquilino').click();
  await campo(page, 'Nome do inquilino').fill(inquilino);
  await campo(page, 'E-mail do inquilino').fill(`e2e-inq-${sufixo}@exemplo.test`);
  const fim = dia(200);
  await campo(page, 'Fim do contrato').fill(br(fim));
  await botao(page, 'Adicionar dependente').click();
  await campo(page, 'Nome do dependente 1').fill(dependente);
  await campo(page, 'E-mail do dependente 1').fill(`e2e-dep-${sufixo}@exemplo.test`);
  await botao(page, 'Cadastrar contrato').click();
  await botao(dialogo(page, 'Cadastrar o contrato?'), 'Confirmar cadastro').click();
  await expect(visivel(page, `Morador habilitado: ${inquilino}`, { exact: false })).toBeVisible();
  await expect(visivel(page, 'Vigente', { exact: true })).toBeVisible();
  expect(await situacao()).toBe('alugada');
  expect(await vinculosAbertos()).toEqual([
    'dependente',
    'inquilino',
    'proprietario_representante',
  ]);
  // Com contrato vigente não há como desocupar nem devolver a unidade ao dono.
  await expect(botao(page, 'Marcar como desocupada')).toHaveCount(0);
  await expect(botao(page, `Proprietário volta a morar: ${dono.nome}`)).toHaveCount(0);

  await botao(page, `Encerrar contrato de ${inquilino}`).click();
  await botao(dialogo(page, `Encerrar o contrato de ${inquilino}?`), 'Encerrar contrato').click();
  await expect(visivel(page, 'Encerrado', { exact: true })).toBeVisible();
  const [contrato] = await sql`
    select encerrado_em is not null as encerrado from condomifacil.contrato_locacao
    where unidade_id = ${u.id}`;
  expect(contrato).toEqual({ encerrado: true });

  // O inquilino ainda está na carência; a mudança o tira na hora, com o dependente.
  await botao(page, `Registrar mudança de ${inquilino}`).click();
  await botao(dialogo(page, `Registrar mudança de ${inquilino}`), 'Confirmar mudança').click();
  await expect(page.getByText(dependente)).toHaveCount(0);
  await expect(visivel(page, 'Morador habilitado: nenhum')).toBeVisible();
  expect(await vinculosAbertos()).toEqual(['proprietario_representante']);

  await botao(page, 'Marcar como desocupada').click();
  await botao(dialogo(page, 'Marcar a unidade como desocupada?'), 'Marcar como desocupada').click();
  await expect(visivel(page, 'Desocupada', { exact: true })).toBeVisible();
  expect(await situacao()).toBe('desocupada');

  await botao(page, `Proprietário volta a morar: ${dono.nome}`).click();
  await botao(dialogo(page, `${dono.nome} volta a morar na unidade?`), 'Confirmar retorno').click();
  await expect(visivel(page, `Morador habilitado: ${dono.nome}`, { exact: false })).toBeVisible();
  expect(await situacao()).toBe('residida_pelo_proprietario');
});

test('fuso: navegador em São Paulo, condomínio em Manaus; a saída cai no dia escolhido em Manaus', async ({
  page,
  banco,
}) => {
  const c = await banco.condominio('com_administradora', 'America/Manaus');
  const gestora = await banco.pessoa(c, 'Gestora', true);
  const dono = await banco.pessoa(c, 'Dono');
  const u = await banco.residida(c, dono, gestora);
  await entrar(page, gestora);
  await page.goto(`/condominios/${c.id}/unidades/${u.id}`);
  expect(await page.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone)).toBe(
    'America/Sao_Paulo',
  );

  const saida = dia(-10, c.fuso);
  await botao(page, `Registrar mudança de ${dono.nome}`).click();
  const d = dialogo(page, `Registrar mudança de ${dono.nome}`);
  await campo(d, 'Data de saída').fill(br(saida));
  await botao(d, 'Confirmar mudança').click();
  await expect(visivel(page, 'Nenhuma pessoa nesta unidade.')).toBeVisible();

  // Fim do dia em Manaus já é o dia seguinte em São Paulo: trocar o fuso muda o resultado.
  const [v] = await banco.sql`
    select (fim at time zone 'America/Manaus')::date::text as manaus,
           (fim at time zone 'America/Sao_Paulo')::date::text as sp
    from condomifacil.vinculo_unidade where unidade_id = ${u.id}`;
  expect(v!.manaus).toBe(saida);
  expect(v!.sp).not.toBe(saida);
});
