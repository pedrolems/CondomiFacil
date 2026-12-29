// RM-22, etapa 3, entrega 2a: condomínios, administradoras e equipes pela plataforma. Banco próprio
// e descartável; HTTP real, a API conecta como app_user. Só dados fictícios.
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import type { Pessoa } from './apoio-api.js';
import { ambienteDaPlataforma, CONDOMINIOS, ADMINISTRADORAS } from './apoio-plataforma.js';

const {
  su,
  pessoa,
  proximo,
  fechar,
  iniciar,
  op,
  codigo,
  campos,
  cnpj,
  novaAdministradora,
  entradaDeCondominio,
  cadastrar,
  novoCondominio,
  adicionar,
  listar,
  paginas,
  semGravar,
  auditoria,
  acoes,
} = ambienteDaPlataforma('condomifacil_teste_plataforma_api');
let admin: Pessoa;

beforeAll(async () => {
  ({ admin } = await iniciar());
});
afterAll(() => fechar());

describe('condomínios', () => {
  test('cadastra as três modalidades, com assinatura, administração e documento mascarado', async () => {
    const adm = await novaAdministradora();
    for (const modalidade of [
      'com_administradora',
      'autogestao_essencial',
      'gestao_suporte',
    ] as const) {
      const entrada = entradaDeCondominio(
        modalidade,
        modalidade === 'com_administradora' ? { administradora_id: adm.id } : {},
      );
      const r = await cadastrar(entrada);
      expect(r.status, JSON.stringify(r.body)).toBe(201);
      expect(r.body).toEqual({
        id: r.body.id,
        nome: entrada.nome,
        documento_mascarado: `**.***.***/${entrada.documento.slice(8, 12)}-**`,
        fuso_horario: 'America/Sao_Paulo',
        plano:
          modalidade === 'gestao_suporte'
            ? { codigo: 'gestao_suporte', nome: 'Gestão + Suporte' }
            : { codigo: 'essencial', nome: 'Essencial' },
        unidades_apuradas: 0,
        administradora_id: modalidade === 'com_administradora' ? adm.id : null,
        modalidade_gestao: modalidade,
      });
      expect(JSON.stringify(r.body)).not.toContain(entrada.documento);

      const [a] = await su`select a.ciclo_dia, p.unidades_de, a.inicio <= now() as vigente,
          least(28, extract(day from now() at time zone 'America/Sao_Paulo'))::int as hoje
        from condomifacil.assinatura_condominio a
        join condomifacil.preco_plano p on p.id = a.preco_plano_id
        where a.condominio_id = ${r.body.id} and a.fim is null`;
      expect(a).toMatchObject({ unidades_de: 1, vigente: true, ciclo_dia: a!.hoje });

      const [linha, ...resto] = await auditoria(r.body.id);
      expect(resto).toEqual([]);
      expect(linha).toMatchObject({ acao: 'condominio.cadastrar', ator_usuario_id: admin.id });
      const texto = JSON.stringify(linha);
      expect(texto).not.toContain(entrada.documento);
      expect(texto).not.toContain('Fictíci');

      expect(
        (await op('ObterCondominio', admin, 'get', `${CONDOMINIOS}/${r.body.id}`)).body,
      ).toEqual(r.body);
    }
    const id = await novoCondominio('gestao_suporte', {
      ciclo_dia: 7,
      fuso_horario: 'America/Manaus',
    });
    expect(
      (
        await su`select ciclo_dia from condomifacil.assinatura_condominio
        where condominio_id = ${id}`
      )[0],
    ).toEqual({ ciclo_dia: 7 });
  });

  test('cada recusa do cadastro tem o código do contrato e não grava nada', async () => {
    const adm = await novaAdministradora();
    const fechada = await novaAdministradora();
    await op(
      'EncerrarAdministradora',
      admin,
      'post',
      `${ADMINISTRADORAS}/${fechada.id}/encerramento`,
    );
    const repetido = entradaDeCondominio('gestao_suporte');
    expect((await cadastrar(repetido)).status).toBe(201);
    const g = () => entradaDeCondominio('gestao_suporte');
    const comAdm = (extra: object) => entradaDeCondominio('com_administradora', extra);

    for (const [entrada, campo] of [
      [{ ...g(), nome: '   ' }, 'nome'],
      [{ ...g(), nome: 'x'.repeat(121) }, 'nome'],
      [{ ...g(), documento: '12.345.678/0001-90' }, 'documento'],
      [{ ...g(), documento: undefined }, 'documento'],
      [{ ...g(), ciclo_dia: 29 }, 'ciclo_dia'],
      [{ ...g(), fuso_horario: 'Marte/Cratera' }, 'fuso_horario'],
      [{ ...g(), fuso_horario: '+03:00' }, 'fuso_horario'],
      [{ ...g(), fuso_horario: 'america/sao_paulo' }, 'fuso_horario'],
      [{ ...g(), valor_negociado_centavos: 100 }, 'valor_negociado_centavos'],
      [{ ...g(), franquia_negociada: 5 }, 'franquia_negociada'],
      [comAdm({ administradora_id: randomUUID() }), 'administradora_id'],
    ] as const) {
      const r = await semGravar(() => cadastrar(entrada));
      expect(codigo(r), campo).toEqual([400, 'REQUISICAO_INVALIDA']);
      expect(campos(r), campo).toContain(campo);
    }
    for (const [entrada, status, esperado] of [
      [{ ...g(), plano_codigo: 'essencial' }, 422, 'PLANO_INCOERENTE_COM_MODALIDADE'],
      [
        comAdm({ plano_codigo: 'gestao_suporte', administradora_id: adm.id }),
        422,
        'PLANO_INCOERENTE_COM_MODALIDADE',
      ],
      [comAdm({}), 422, 'ADMINISTRADORA_OBRIGATORIA'],
      [{ ...g(), administradora_id: adm.id }, 422, 'ADMINISTRADORA_NAO_PERMITIDA'],
      [comAdm({ administradora_id: fechada.id }), 409, 'ADMINISTRADORA_ESTADO_INVALIDO'],
      [{ ...g(), documento: repetido.documento }, 409, 'CONDOMINIO_JA_CADASTRADO'],
    ] as const) {
      const r = await semGravar(() => cadastrar(entrada));
      expect(codigo(r), esperado).toEqual([status, esperado]);
      expect(JSON.stringify(r.body)).not.toContain(entrada.documento);
    }
  });

  test('atualiza nome, documento e fuso; omitido mantém; recusas não gravam', async () => {
    const outro = entradaDeCondominio('gestao_suporte');
    await cadastrar(outro);
    const id = await novoCondominio('gestao_suporte', { fuso_horario: 'America/Manaus' });
    const rota = `${CONDOMINIOS}/${id}`;
    const antes = (await op('ObterCondominio', admin, 'get', rota)).body;
    const atualizar = (corpo: object, alvo = rota) =>
      op('AtualizarCondominio', admin, 'put', alvo, corpo);

    for (const fuso of [undefined, null]) {
      const r = await atualizar({ nome: 'Novo Nome', fuso_horario: fuso });
      expect(r.body).toEqual({ ...antes, nome: 'Novo Nome' });
    }
    const documento = cnpj();
    const r = await atualizar({ nome: 'Novo Nome', documento, fuso_horario: 'America/Belem' });
    expect(r.body).toMatchObject({
      fuso_horario: 'America/Belem',
      documento_mascarado: `**.***.***/${documento.slice(8, 12)}-**`,
    });
    expect((await auditoria(id)).slice(1).map((a) => a.depois)).toEqual([
      { campos: ['nome'] },
      { campos: [] },
      { campos: ['documento', 'fuso_horario'] },
    ]);

    const repetido = await semGravar(() => atualizar({ nome: 'X', documento: outro.documento }));
    expect(codigo(repetido)).toEqual([409, 'CONDOMINIO_JA_CADASTRADO']);
    expect(codigo(await semGravar(() => atualizar({ documento })))).toEqual([
      400,
      'REQUISICAO_INVALIDA',
    ]);
    expect(codigo(await atualizar({ nome: 'X', fuso_horario: 'Nao/Existe' }))).toEqual([
      400,
      'REQUISICAO_INVALIDA',
    ]);
    for (const alvo of [randomUUID(), 'abc']) {
      const nada = await semGravar(() => atualizar({ nome: 'X' }, `${CONDOMINIOS}/${alvo}`));
      expect(codigo(nada)).toEqual([404, 'RECURSO_NAO_ENCONTRADO']);
      expect(codigo(await op('ObterCondominio', admin, 'get', `${CONDOMINIOS}/${alvo}`))).toEqual([
        404,
        'RECURSO_NAO_ENCONTRADO',
      ]);
    }
  });

  test('condomínio antigo, sem CNPJ, assinatura ou modalidade, nunca dá 500', async () => {
    const [semCnpj, semModalidade] = [randomUUID(), randomUUID()];
    // Só o superusuário monta a linha antiga: os CHECKs voltam como NOT VALID, como na migration.
    await su.begin(async (tx) => {
      await tx`alter table condomifacil.condominio drop constraint condominio_cnpj_obrigatorio,
        drop constraint condominio_modalidade_obrigatoria`;
      await tx`insert into condomifacil.condominio (id, nome, modalidade_gestao)
        values (${semCnpj}, 'Antigo sem CNPJ', 'gestao_suporte')`;
      await tx`insert into condomifacil.condominio (id, nome) values (${semModalidade}, 'Antigo sem modalidade')`;
      await tx.unsafe(`alter table condomifacil.condominio
        add constraint condominio_cnpj_obrigatorio check (documento_protegido is not null
          and documento_protegido ~ '^[0-9A-Z]{12}[0-9]{2}$') not valid,
        add constraint condominio_modalidade_obrigatoria
          check (modalidade_gestao is not null) not valid`);
    });
    const r = await op('ListarCondominios', admin, 'get', `${CONDOMINIOS}?busca=Antigo`);
    expect(r.body.dados).toEqual([
      expect.objectContaining({
        id: semCnpj,
        documento_mascarado: null,
        plano: { codigo: 'gestao_suporte', nome: 'Gestão + Suporte' },
      }),
    ]);
    const atualizar = (id: string, corpo: object) =>
      op('AtualizarCondominio', admin, 'put', `${CONDOMINIOS}/${id}`, corpo);
    const incompleto = await semGravar(() => atualizar(semCnpj, { nome: 'Sem documento' }));
    expect(codigo(incompleto)).toEqual([400, 'REQUISICAO_INVALIDA']);
    expect(campos(incompleto)).toEqual(['documento']);
    expect((await atualizar(semCnpj, { nome: 'Antigo completo', documento: cnpj() })).status).toBe(
      200,
    );
    // Sem modalidade o contrato não tem como representar: fora da lista, 404.
    expect(codigo(await atualizar(semModalidade, { nome: 'X', documento: cnpj() }))).toEqual([
      404,
      'RECURSO_NAO_ENCONTRADO',
    ]);
  });

  test('lista com filtros, curingas como texto, ordem e cursor', async () => {
    const nomes = ['Zeta 100% A', 'Zeta 100_ B', 'Zeta 1000 C'];
    const ids: string[] = [];
    for (const nome of nomes) ids.push(await novoCondominio('gestao_suporte', { nome }));
    const essencial = await novoCondominio('autogestao_essencial', { nome: 'Zeta Essencial' });
    const busca = async (q: string) =>
      (
        await listar('ListarCondominios', `${CONDOMINIOS}?busca=${encodeURIComponent(q)}`)
      ).dados.map((d) => d.id);
    expect(await busca('100%')).toEqual([ids[0]]);
    expect(await busca('100_')).toEqual([ids[1]]);
    expect(await busca('zeta 100')).toHaveLength(3);
    expect(await busca('\\')).toEqual([]);

    const zeta = await paginas('ListarCondominios', `${CONDOMINIOS}?busca=Zeta`);
    expect(zeta).toHaveLength(4);
    expect(new Set(zeta)).toEqual(new Set([...ids, essencial]));
    expect(
      await paginas('ListarCondominios', `${CONDOMINIOS}?busca=Zeta&ordenar=-nome`, 1),
    ).toEqual([...zeta].reverse());
    const planos = await listar('ListarCondominios', `${CONDOMINIOS}?busca=Zeta&plano=essencial`);
    expect(planos.dados.map((d) => d.id)).toEqual([essencial]);

    for (const [q, campo] of [
      ['plano=outro', 'plano'],
      ['ordenar=id', 'ordenar'],
      ['busca=a&busca=b', 'busca'],
      ['limite=101', 'limite'],
      [`cursor=${Buffer.from(randomUUID()).toString('base64url')}`, 'cursor'],
    ] as const) {
      const r = await op('ListarCondominios', admin, 'get', `${CONDOMINIOS}?${q}`);
      expect(codigo(r), q).toEqual([400, 'REQUISICAO_INVALIDA']);
      expect(campos(r), q).toEqual([campo]);
    }
  });
});

describe('administradoras e equipe', () => {
  const encerrar = (id: string) =>
    op('EncerrarAdministradora', admin, 'post', `${ADMINISTRADORAS}/${id}/encerramento`);
  const equipe = (id: string) => `${ADMINISTRADORAS}/${id}/equipe`;
  const desligar = (administradora: string, membro: string) =>
    op('EncerrarPessoaDaEquipe', admin, 'post', `${equipe(administradora)}/${membro}/encerramento`);

  test('cadastra e lista por nome, sem repetir documento', async () => {
    const b = await novaAdministradora('AAA 2');
    const a = await novaAdministradora('AAA 1');
    const r = await listar('ListarAdministradoras', `${ADMINISTRADORAS}?limite=2`);
    expect(r.dados.map((d) => d.id)).toEqual([a.id, b.id]);
    const todas = await paginas('ListarAdministradoras', ADMINISTRADORAS);
    expect(todas).toEqual(
      (await su`select id from condomifacil.administradora order by nome, id`).map((x) => x.id),
    );
    expect(JSON.stringify(r)).not.toContain(a.documento);

    const repetida = await semGravar(() =>
      op('CadastrarAdministradora', admin, 'post', ADMINISTRADORAS, {
        nome: 'Outra',
        documento: a.documento,
      }),
    );
    expect(codigo(repetida)).toEqual([409, 'ADMINISTRADORA_JA_EXISTE']);
    for (const corpo of [
      { nome: ' ', documento: cnpj() },
      { nome: 'X', documento: '123' },
    ]) {
      const r400 = await semGravar(() =>
        op('CadastrarAdministradora', admin, 'post', ADMINISTRADORAS, corpo),
      );
      expect(r400.status).toBe(400);
    }
    expect(await acoes(a.id)).toEqual(['administradora.cadastrar']);
  });

  test('equipe: conta nova pré-cadastrada, existente intacta, autoconcessão e duplicada', async () => {
    const adm = await novaAdministradora();
    const email = `nova${proximo()}@exemplo.test`;
    const eventos = () => su`select count(*)::int as n from condomifacil.evento_saida`;
    const antes = await eventos();
    const nova = await adicionar(adm.id, {
      nome: 'Pessoa Nova',
      email: email.toUpperCase(),
    });
    expect(nova.status, JSON.stringify(nova.body)).toBe(201);
    expect(nova.body.usuario).toMatchObject({ nome: 'Pessoa Nova', email });
    expect(
      (
        await su`select estado, senha_hash from condomifacil.usuario where id = ${nova.body.usuario.id}`
      )[0],
    ).toEqual({ estado: 'pre_cadastrado', senha_hash: null });
    expect(await eventos()).toEqual(antes);

    const existente = await pessoa();
    const r = await adicionar(adm.id, { nome: 'Outro Nome', email: existente.email });
    expect(r.body.usuario).toEqual({
      id: existente.id,
      nome: existente.nome,
      email: existente.email,
    });
    const [linha] = await auditoria(r.body.id);
    expect(linha).toMatchObject({ acao: 'equipe.adicionar', ator_usuario_id: admin.id });
    expect(JSON.stringify(linha)).not.toContain('exemplo.test');
    expect(JSON.stringify(linha)).not.toContain('Ficticia');

    for (const [p, status, esperado] of [
      [existente, 409, 'PESSOA_JA_NA_EQUIPE'],
      [admin, 403, 'AUTOCONCESSAO_NAO_PERMITIDA'],
    ] as const) {
      const recusa = await semGravar(() => adicionar(adm.id, p));
      expect(codigo(recusa), esperado).toEqual([status, esperado]);
    }
    const invalida = await semGravar(() => adicionar(adm.id, { nome: ' ', email }));
    expect(codigo(invalida)).toEqual([400, 'REQUISICAO_INVALIDA']);
    const sem = await semGravar(() =>
      adicionar(randomUUID(), { nome: 'X', email: `x${proximo()}@exemplo.test` }),
    );
    expect(codigo(sem)).toEqual([404, 'RECURSO_NAO_ENCONTRADO']);

    const membros = await paginas('ListarEquipeDaAdministradora', equipe(adm.id), 1);
    expect(membros).toEqual([nova.body.id, r.body.id]);

    const saiu = await desligar(adm.id, nova.body.id);
    expect(saiu.status).toBe(200);
    expect(saiu.body.fim).not.toBeNull();
    expect(await acoes(nova.body.id)).toEqual(['equipe.adicionar', 'equipe.encerrar']);
    expect(await paginas('ListarEquipeDaAdministradora', equipe(adm.id))).toEqual([r.body.id]);
    expect(codigo(await semGravar(() => desligar(adm.id, nova.body.id)))).toEqual([
      409,
      'EQUIPE_ESTADO_INVALIDO',
    ]);
    const outra = await novaAdministradora();
    for (const [a, m] of [
      [outra.id, r.body.id],
      [adm.id, randomUUID()],
      [adm.id, 'abc'],
    ]) {
      expect(codigo(await semGravar(() => desligar(a!, m!)))).toEqual([
        404,
        'RECURSO_NAO_ENCONTRADO',
      ]);
    }
    const nada = await op('ListarEquipeDaAdministradora', admin, 'get', equipe(randomUUID()));
    expect(codigo(nada)).toEqual([404, 'RECURSO_NAO_ENCONTRADO']);
  });

  test('encerrar: recusado com condomínio atendido; sem ele, encerra a equipe junto', async () => {
    const atende = await novaAdministradora();
    await novoCondominio('com_administradora', { administradora_id: atende.id });
    expect(codigo(await semGravar(() => encerrar(atende.id)))).toEqual([
      422,
      'ADMINISTRADORA_COM_ADMINISTRACAO_VIGENTE',
    ]);

    const livre = await novaAdministradora();
    await adicionar(livre.id, await pessoa());
    const r = await encerrar(livre.id);
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect(r.body.encerrada_em).not.toBeNull();
    expect(await acoes(livre.id)).toEqual(['administradora.cadastrar', 'administradora.encerrar']);
    expect(await paginas('ListarEquipeDaAdministradora', equipe(livre.id))).toEqual([]);
    const p = await pessoa();
    for (const recusa of [() => encerrar(livre.id), () => adicionar(livre.id, p)]) {
      expect(codigo(await semGravar(recusa))).toEqual([409, 'ADMINISTRADORA_ESTADO_INVALIDO']);
    }
    for (const alvo of [randomUUID(), 'abc']) {
      expect(codigo(await encerrar(alvo))).toEqual([404, 'RECURSO_NAO_ENCONTRADO']);
    }
  });
});
