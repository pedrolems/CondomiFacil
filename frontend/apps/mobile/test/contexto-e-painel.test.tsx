import { useState } from 'react';
import { Dimensions } from 'react-native';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import Inicio from '../src/app/(autenticado)/inicio';
import Condominios from '../src/app/(web)/condominios/index';
import Unidades from '../src/app/(web)/condominios/[condominioId]/unidades/index';
import NovaUnidade from '../src/app/(web)/condominios/[condominioId]/unidades/nova';
import Detalhe from '../src/app/(web)/condominios/[condominioId]/unidades/[unidadeId]/index';
import Editar from '../src/app/(web)/condominios/[condominioId]/unidades/[unidadeId]/editar';
import PreCadastro from '../src/app/(web)/condominios/[condominioId]/pessoas/nova';
import { erro, json, paginaDe, PERFIL, renderizar, type ChamadaFeita, type Rotas } from './apoio';
import { mockParametros, mockRoteador, TelaDaPilha } from './roteador';

beforeEach(() => {
  jest.clearAllMocks();
  for (const k of Object.keys(mockParametros)) delete mockParametros[k];
});

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const C1 = id(1);
const C2 = id(2);
const U1 = id(101);
const U2 = id(102);
const U3 = id(103);

const papel = (p: string, iface: string, extra: object = {}) => ({
  papel: p,
  interface: iface,
  ...extra,
});
const MORADOR = papel('morador', 'morador');
const PNR = papel('proprietario_nao_residente', 'proprietario-nao-residente');
const ADM = papel('administradora', 'administradora');

const unidadeDoContexto = (unidade_id: string, identificacao: string, extra: object = {}) => ({
  unidade_id,
  identificacao,
  bloco_nome: 'Bloco A',
  tipo_vinculo: 'inquilino',
  morador_habilitado: true,
  papel: 'morador',
  ...extra,
});
const contexto = (extra: object = {}) => ({
  condominio_id: C1,
  condominio_nome: 'Residencial Exemplo',
  vinculo_condominio_id: id(9),
  modalidade_gestao: 'com_administradora',
  fuso_horario: 'America/Sao_Paulo',
  papeis: [MORADOR],
  unidades: [unidadeDoContexto(U1, 'Apto 101')],
  ...extra,
});

const emDias = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  const dois = (v: number) => String(v).padStart(2, '0');
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
};
const br = (iso: string) => iso.split('-').reverse().join('/');

const condominioDoMorador = () =>
  json(200, {
    id: C1,
    nome: 'Residencial Exemplo',
    cobranca_ativa: false,
    meios_cobranca_aceitos: [],
    blocos: [],
  });
const unidadeDoMorador = (extra: object = {}) =>
  json(200, {
    id: U1,
    identificacao: 'Apto 101',
    bloco: 'Bloco A',
    situacao_ocupacao: 'alugada',
    meu_vinculo: 'inquilino',
    morador_habilitado: true,
    contrato_fim: emDias(12),
    contrato_vence_em_dias: 12,
    responsavel_financeiro: { ordinarias: true, extraordinarias: false },
    ...extra,
  });

const contextos =
  (...itens: unknown[]) =>
  () =>
    paginaDe(itens);
const cabecalho = (c: ChamadaFeita, nome: string) =>
  (c.init.headers as Record<string, string>)[nome];
const tocar = (nome: string | RegExp) =>
  fireEvent.press(screen.getByRole('button', { name: nome }));
const digitar = (rotulo: string, texto: string) =>
  fireEvent.changeText(screen.getByLabelText(rotulo), texto);
const escolher = async (rotulo: string, opcao: string) => {
  await tocar(new RegExp(`^${rotulo}:`));
  await fireEvent.press(screen.getByRole('radio', { name: opcao }));
};

const abrirInicio = (rotas: Rotas) => renderizar(Inicio, { logado: true, rotas });

describe('Início por perfil', () => {
  test('inquilino: cabeçalhos de contexto, unidade única sem troca e aviso do contrato', async () => {
    const { chamadas } = await abrirInicio({
      'GET /v1/eu/contextos': contextos(contexto()),
      'GET /v1/morador/condominio': condominioDoMorador,
      'GET /v1/morador/unidade': () => unidadeDoMorador(),
    });
    expect(await screen.findByText('Contrato vence em 12 dias')).toBeTruthy();
    expect(
      screen.getByText(
        `Seu contrato vai até ${br(emDias(12))}. Fale com o proprietário sobre a renovação.`,
      ),
    ).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^Trocar unidade/ })).toBeNull();
    expect(screen.queryByText(/Atuando como/)).toBeNull();
    const chamada = chamadas.find((c) => c.caminho === '/v1/morador/unidade')!;
    expect(cabecalho(chamada, 'X-Condominio-Id')).toBe(C1);
    expect(cabecalho(chamada, 'X-Unidade-Id')).toBe(U1);
  });

  test('o nível 1 é o da barra: saudação e cartões são nível 2', async () => {
    await abrirInicio({
      'GET /v1/eu/contextos': contextos(contexto()),
      'GET /v1/morador/unidade': () => unidadeDoMorador(),
      'GET /v1/morador/condominio': condominioDoMorador,
    });

    await screen.findByText('Seu vínculo: Inquilino');
    for (const titulo of screen.getAllByRole('header')) {
      expect(titulo.props['aria-level']).toBe(2);
    }
  });

  test('proprietário não residente: situação e datas, sem consultar a rotina do inquilino', async () => {
    const { chamadas } = await abrirInicio({
      'GET /v1/eu/contextos': contextos(
        contexto({
          papeis: [PNR],
          unidades: [
            unidadeDoContexto(U1, 'Apto 101', {
              tipo_vinculo: 'proprietario_representante',
              morador_habilitado: false,
              papel: 'proprietario_nao_residente',
            }),
          ],
        }),
      ),
      'GET /v1/proprietario-nao-residente/unidade': () =>
        json(200, {
          id: U1,
          identificacao: 'Apto 101',
          bloco: 'Bloco A',
          situacao_ocupacao: 'alugada',
          contrato_inicio: '2026-01-10',
          contrato_fim: null,
          contrato_vence_em_dias: null,
        }),
    });
    expect(await screen.findByText('Alugada')).toBeTruthy();
    expect(screen.getByText('Início do contrato: 10/01/2026')).toBeTruthy();
    expect(screen.getByText('Contrato por prazo indeterminado')).toBeTruthy();
    expect(screen.queryByText(/inquilino/i)).toBeNull();
    expect(chamadas.some((c) => c.caminho.startsWith('/v1/morador/'))).toBe(false);
  });

  test('quem tem os dois papéis: o papel da unidade escolhe a rota, sem tentativa', async () => {
    const { chamadas } = await abrirInicio({
      'GET /v1/eu/contextos': contextos(
        contexto({
          papeis: [MORADOR, PNR],
          unidades: [
            unidadeDoContexto(U1, 'Apto 101', {
              tipo_vinculo: 'proprietario_representante',
              papel: 'proprietario_nao_residente',
            }),
          ],
        }),
      ),
      'GET /v1/proprietario-nao-residente/unidade': () =>
        json(200, { id: U1, identificacao: 'Apto 101', situacao_ocupacao: 'desocupada' }),
    });
    expect(await screen.findByText('Desocupada')).toBeTruthy();
    expect(screen.getByText('Atuando como: Morador · Proprietário não residente')).toBeTruthy();
    expect(chamadas.some((c) => c.caminho.startsWith('/v1/morador/'))).toBe(false);
  });

  test('inquilino com data de fim e sem dias: contrato terminado', async () => {
    await abrirInicio({
      'GET /v1/eu/contextos': contextos(contexto()),
      'GET /v1/morador/condominio': condominioDoMorador,
      'GET /v1/morador/unidade': () =>
        unidadeDoMorador({ contrato_fim: '2026-01-10', contrato_vence_em_dias: null }),
    });
    expect(await screen.findByText('Seu contrato terminou em 10/01/2026.')).toBeTruthy();
    expect(screen.getByText('Contrato vencido')).toBeTruthy();
  });

  test.each([
    ['portaria', 'portaria', 'Portaria', 'com_administradora', false],
    ['limpeza', 'limpeza', 'Limpeza', 'com_administradora', false],
    ['conselho_fiscal', 'conselho-fiscal', 'Conselho fiscal', 'com_administradora', false],
    ['sindico', 'sindico', 'Síndico', 'com_administradora', false],
    ['sindico', 'sindico', 'Síndico', 'autogestao_essencial', true],
    ['subsindico', 'sindico', 'Subsíndico', 'autogestao_essencial', false],
    ['administradora', 'administradora', 'Administradora', 'com_administradora', true],
  ])('%s em %s', async (nome, iface, rotulo, modalidade, temPainel) => {
    await abrirInicio({
      'GET /v1/eu/contextos': contextos(
        contexto({ papeis: [papel(nome, iface)], modalidade_gestao: modalidade, unidades: [] }),
      ),
    });
    await screen.findAllByText('Residencial Exemplo');
    const entrada = screen.queryByRole('button', { name: 'Administração do condomínio' });
    expect(Boolean(entrada)).toBe(temPainel);
    const provisorio = screen.queryByText('A tela inicial do seu perfil chega numa próxima etapa.');
    const temSubstituicao = nome === 'sindico' || nome === 'subsindico';
    expect(Boolean(provisorio)).toBe(!temPainel && !temSubstituicao);
    const botao = screen.queryByRole('button', { name: 'Substituição do síndico' });
    expect(Boolean(botao)).toBe(temSubstituicao);
    if (!temPainel) expect(screen.getByText(rotulo)).toBeTruthy();
  });

  test('sem nenhum contexto: estado de acesso encerrado', async () => {
    await abrirInicio({});
    expect(
      await screen.findByText(
        'Seu acesso a este condomínio foi encerrado. Se for um engano, fale com a administradora.',
      ),
    ).toBeTruthy();
  });
});

describe('Troca de contexto e saída', () => {
  const DUAS = contexto({
    unidades: [unidadeDoContexto(U1, 'Apto 101'), unidadeDoContexto(U2, 'Apto 202')],
  });

  test('resposta atrasada da unidade anterior é cancelada e não aparece', async () => {
    let soltar!: (r: Response) => void;
    const { chamadas } = await abrirInicio({
      'GET /v1/eu/contextos': contextos(DUAS),
      'GET /v1/morador/condominio': condominioDoMorador,
      'GET /v1/morador/unidade': (_c, vez) =>
        vez === 1
          ? new Promise<Response>((r) => (soltar = r))
          : unidadeDoMorador({ id: U2, identificacao: 'Apto 202', contrato_fim: null }),
    });
    await waitFor(() => expect(soltar).toBeDefined());
    await tocar('Trocar unidade: Bloco A · Apto 101');
    await fireEvent.press(screen.getByRole('radio', { name: 'Bloco A · Apto 202' }));
    expect(screen.getByText('Mostrando Bloco A · Apto 202')).toBeTruthy();
    const primeira = chamadas.find((c) => c.caminho === '/v1/morador/unidade')!;
    expect(primeira.init.signal?.aborted).toBe(true);
    await act(async () => soltar(unidadeDoMorador()));
    expect(await screen.findByText('Seu vínculo: Inquilino')).toBeTruthy();
    expect(screen.queryByText(/Seu contrato vai até/)).toBeNull();
  });

  test('a saída limpa o cache: outra sessão não vê os dados anteriores', async () => {
    const { cliente } = await abrirInicio({
      'GET /v1/eu/contextos': (_c, vez) => (vez === 1 ? paginaDe([contexto()]) : paginaDe([])),
      'GET /v1/morador/condominio': condominioDoMorador,
      'GET /v1/morador/unidade': () => unidadeDoMorador(),
      'POST /v1/acesso/sair': () => json(204),
    });
    await screen.findByText('Contrato vence em 12 dias');
    await act(async () => cliente.sair());
    expect(screen.queryByText('Contrato vence em 12 dias')).toBeNull();
    expect(screen.queryByText('Bloco A · Apto 101')).toBeNull();
  });

  test('unidade que sumiu: abre a próxima e avisa', async () => {
    await abrirInicio({
      'GET /v1/eu/contextos': (_c, vez) =>
        paginaDe([vez === 1 ? DUAS : contexto({ unidades: [unidadeDoContexto(U2, 'Apto 202')] })]),
      'GET /v1/morador/condominio': condominioDoMorador,
      // O 403 de contexto faz os contextos serem relidos.
      'GET /v1/morador/unidade': (_c, vez) =>
        vez === 1 ? erro(403, 'VINCULO_INVALIDO') : unidadeDoMorador({ id: U2 }),
    });
    expect(
      await screen.findByText('Você não tem mais acesso à unidade Bloco A · Apto 101.'),
    ).toBeTruthy();
  });

  test('403 ACEITES_PENDENTES marca a sessão para a tela de aceites', async () => {
    const { cliente } = await abrirInicio({
      'GET /v1/eu/contextos': () => erro(403, 'ACEITES_PENDENTES'),
    });
    await waitFor(() =>
      expect(cliente.estado).toEqual({ tipo: 'autenticada', aceitesPendentes: true }),
    );
  });
});

const administradora = (extra: object = {}) => contexto({ papeis: [ADM], unidades: [], ...extra });
const unidade = (extra: object = {}) => ({
  id: U3,
  identificacao: 'Apto 301',
  bloco_id: null,
  fracao_ideal: null,
  situacao_ocupacao: 'alugada',
  regularizacao_pendente: false,
  morador_habilitado: {
    vinculo_unidade_id: id(201),
    nome: 'Bruno Exemplo',
    tipo: 'inquilino',
    inicio: '2026-03-05T12:00:00.000Z',
  },
  versao: 3,
  ...extra,
});
const pessoa = (n: number, nome: string, vinculo: number, tipo: string) => ({
  id: id(n),
  nome,
  email: `${nome.split(' ')[0]!.toLowerCase()}@example.com`,
  inicio: '2026-01-01T12:00:00.000Z',
  funcoes: ['morador'],
  unidades: [
    {
      vinculo_unidade_id: id(vinculo),
      unidade_id: U3,
      identificacao: 'Apto 301',
      bloco_nome: null,
      tipo_vinculo: tipo,
    },
  ],
});

const painel = (tela: () => React.ReactNode, rotas: Rotas, parametros: object = {}) => {
  Object.assign(mockParametros, { condominioId: C1, ...parametros });
  return renderizar(tela as () => React.JSX.Element, {
    logado: true,
    rotas: {
      'GET /v1/eu/contextos': contextos(administradora()),
      'GET /v1/administradora/blocos': () => paginaDe([]),
      'GET /v1/administradora/unidades': () => paginaDe([unidade()]),
      ...rotas,
    },
  });
};

describe('Painel: acesso pela URL', () => {
  test.each([
    ['condomínio alheio', C2, administradora()],
    ['morador', C1, contexto()],
    ['síndico com administradora', C1, administradora({ papeis: [papel('sindico', 'sindico')] })],
  ])('%s: indisponível, sem chamar o painel', async (_n, condominioId, ctx) => {
    const { chamadas } = await painel(
      Unidades,
      { 'GET /v1/eu/contextos': contextos(ctx) },
      { condominioId },
    );
    expect(await screen.findByText('Indisponível')).toBeTruthy();
    expect(screen.queryByText('Residencial Exemplo')).toBeNull();
    expect(chamadas.some((c) => c.caminho.includes('/administradora/'))).toBe(false);
  });

  test('a lista de condomínios só traz os que operam o painel', async () => {
    await painel(Condominios, {
      'GET /v1/eu/contextos': contextos(
        administradora(),
        contexto({ condominio_id: C2, condominio_nome: 'Outro Prédio' }),
      ),
    });
    expect(await screen.findByRole('button', { name: /Residencial Exemplo/ })).toBeTruthy();
    expect(screen.queryByText('Outro Prédio')).toBeNull();
  });

  test('autogestão: o síndico usa /v1/sindico/gestao', async () => {
    const { chamadas } = await painel(Unidades, {
      'GET /v1/eu/contextos': contextos(
        administradora({
          papeis: [papel('sindico', 'sindico')],
          modalidade_gestao: 'autogestao_essencial',
        }),
      ),
      'GET /v1/sindico/gestao/blocos': () => paginaDe([]),
      'GET /v1/sindico/gestao/unidades': () => paginaDe([unidade()]),
    });
    expect(await screen.findByText('Apto 301')).toBeTruthy();
    expect(screen.getByText('Alugada')).toBeTruthy();
    expect(chamadas.some((c) => c.caminho.startsWith('/v1/administradora/'))).toBe(false);
  });
});

describe('Painel: Menu na faixa compacta', () => {
  const janela = Dimensions.get('window');
  afterEach(() => Dimensions.set({ window: janela }));

  test('só o item ativo leva a marca', async () => {
    Dimensions.set({ window: { ...janela, width: 390 } });
    await painel(Unidades, {});
    await screen.findByText('Apto 301');
    await tocar('Menu');
    const ativo = screen.getByRole('button', { name: 'Unidades e moradores' });
    const oculto = { includeHiddenElements: true };
    expect(within(ativo).getByTestId('marca-do-ativo', oculto)).toBeTruthy();
    expect(screen.getAllByTestId('marca-do-ativo', oculto)).toHaveLength(1);
  });
});

describe('Painel: troca de condomínio', () => {
  test('só a tela em foco sincroniza o contexto, na ida e na volta', async () => {
    let empilhar!: (aberta: boolean) => void;
    function Pilha() {
      const [aberta, setAberta] = useState(false);
      empilhar = setAberta;
      return (
        <>
          <TelaDaPilha.Provider value={{ parametros: { condominioId: C1 }, emFoco: !aberta }}>
            <Unidades />
          </TelaDaPilha.Provider>
          {aberta && (
            <TelaDaPilha.Provider value={{ parametros: { condominioId: C2 }, emFoco: true }}>
              <Unidades />
            </TelaDaPilha.Provider>
          )}
        </>
      );
    }
    const condominioDe = (init: RequestInit) =>
      (init.headers as Record<string, string>)['X-Condominio-Id'];
    const { chamadas } = await painel(Pilha, {
      'GET /v1/eu/contextos': contextos(
        administradora(),
        administradora({ condominio_id: C2, condominio_nome: 'Edifício Dois' }),
      ),
      'GET /v1/administradora/unidades': (_corpo, _vez, init) =>
        paginaDe([unidade({ identificacao: condominioDe(init) === C1 ? 'Apto 301' : 'Apto 902' })]),
    });
    await screen.findByText('Apto 301');

    await act(async () => empilhar(true));
    expect(await screen.findByText('Apto 902')).toBeTruthy();
    expect(screen.getByText('Edifício Dois')).toBeTruthy();

    const antesDaVolta = chamadas.length;
    await act(async () => empilhar(false));
    expect(await screen.findByText('Apto 301')).toBeTruthy();
    expect(screen.queryByText('Apto 902')).toBeNull();
    expect(screen.queryByText('Carregando...')).toBeNull();
    for (const c of chamadas.slice(antesDaVolta).filter((c) => c.caminho.includes('unidades'))) {
      expect(condominioDe(c.init)).toBe(C1);
    }
  });
});

describe('Painel: unidades e morador habilitado', () => {
  test('erro por campo do 400 e a mesma chave ao repetir; corpo novo, chave nova', async () => {
    const { chamadas } = await painel(NovaUnidade, {
      'POST /v1/administradora/unidades': (_c, vez) => {
        if (vez === 1) throw new TypeError('Network request failed');
        if (vez === 2) {
          return json(400, {
            codigo: 'REQUISICAO_INVALIDA',
            mensagem: 'Confira os campos destacados e tente de novo.',
            request_id: 'r',
            detalhes: [{ campo: 'identificacao', mensagem: 'Valor inválido.' }],
          });
        }
        return erro(422, 'UNIDADE_BLOCO_OBRIGATORIO', 'Escolha o bloco da unidade.');
      },
    });
    await screen.findByLabelText('Identificação');
    await digitar('Identificação', 'Apto 9');
    await tocar('Cadastrar unidade');
    expect(await screen.findByText(/Verifique a internet/)).toBeTruthy();
    await tocar('Cadastrar unidade');
    expect(await screen.findByText('Valor inválido.')).toBeTruthy();
    await digitar('Identificação', 'Apto 10');
    await tocar('Cadastrar unidade');
    expect(await screen.findByText('Escolha o bloco da unidade.')).toBeTruthy();
    const chaves = chamadas
      .filter((c) => c.metodo === 'POST' && c.caminho === '/v1/administradora/unidades')
      .map((c) => cabecalho(c, 'Idempotency-Key'));
    expect(chaves[0]).toBeTruthy();
    expect(chaves[1]).toBe(chaves[0]);
    expect(chaves[2]).not.toBe(chaves[0]);
  });

  test('409 de versão recarrega, avisa e não sobrescreve sozinho', async () => {
    const { chamadas } = await painel(
      Editar,
      {
        [`GET /v1/administradora/unidades/${U3}`]: (_c, vez) =>
          json(200, vez === 1 ? unidade() : unidade({ identificacao: 'Apto 301-B', versao: 4 })),
        [`PUT /v1/administradora/unidades/${U3}`]: () =>
          erro(409, 'CONFLITO_DADO_ALTERADO', 'Estas informações mudaram. Atualizamos a tela.'),
      },
      { unidadeId: U3 },
    );
    await screen.findByLabelText('Identificação');
    await digitar('Identificação', 'Apto 302');
    await tocar('Salvar unidade');
    expect(await screen.findByText('Estas informações mudaram. Atualizamos a tela.')).toBeTruthy();
    expect(screen.getByLabelText('Identificação').props.value).toBe('Apto 301-B');
    const puts = chamadas.filter((c) => c.metodo === 'PUT');
    expect(puts).toHaveLength(1);
    expect(puts[0]!.corpo).toMatchObject({ identificacao: 'Apto 302', versao: 3 });
    expect(mockRoteador.replace).not.toHaveBeenCalled();
  });

  test('troca do morador habilitado pede confirmação', async () => {
    const { chamadas } = await painel(
      Detalhe,
      {
        [`GET /v1/administradora/unidades/${U3}`]: () => json(200, unidade()),
        'GET /v1/administradora/vinculos': () =>
          paginaDe([
            pessoa(11, 'Bruno Exemplo', 201, 'inquilino'),
            pessoa(12, 'Carla Exemplo', 202, 'proprietario_representante'),
          ]),
        [`PUT /v1/administradora/unidades/${U3}/morador-habilitado`]: () => json(200, unidade()),
      },
      { unidadeId: U3 },
    );
    await screen.findByText('Morador habilitado: Bruno Exemplo, desde 05/03/2026');
    await tocar('Definir morador habilitado');
    await fireEvent.press(screen.getByRole('radio', { name: 'Carla Exemplo · Proprietário' }));
    // Escolher não pula para a confirmação.
    expect(screen.queryByRole('button', { name: 'Trocar morador habilitado' })).toBeNull();
    await tocar('Continuar');
    expect(
      screen.getByText(
        'Carla Exemplo passa a ser o morador habilitado. Bruno Exemplo deixa de ser o morador habilitado.',
      ),
    ).toBeTruthy();
    expect(chamadas.some((c) => c.metodo === 'PUT')).toBe(false);
    await tocar('Trocar morador habilitado');
    await waitFor(() =>
      expect(chamadas.find((c) => c.metodo === 'PUT')?.corpo).toEqual({
        vinculo_unidade_id: id(202),
      }),
    );
    expect(await screen.findByText('Morador habilitado definido.')).toBeTruthy();
  });
});

describe('Painel: pré-cadastro', () => {
  const preencher = async () => {
    await screen.findByLabelText('Nome');
    await escolher('Tipo de pessoa', 'Funcionário');
    await digitar('Nome', 'Davi Exemplo');
    await digitar('E-mail', 'davi@example.com');
    await digitar('Setor', 'portaria');
    await tocar('Cadastrar');
  };

  test('valida antes de chamar e mostra a mensagem do 422', async () => {
    const { chamadas } = await painel(PreCadastro, {
      'POST /v1/administradora/pre-cadastros': () =>
        erro(422, 'REGRA', 'Esta unidade já tem um morador habilitado.'),
    });
    await screen.findByLabelText('Nome');
    await tocar('Cadastrar');
    expect(screen.getAllByText('Campo obrigatório.').length).toBeGreaterThan(0);
    expect(chamadas.some((c) => c.metodo === 'POST' && c.caminho.includes('pre-cadastros'))).toBe(
      false,
    );
    await preencher();
    expect(await screen.findByText('Esta unidade já tem um morador habilitado.')).toBeTruthy();
  });

  test('envia só os campos do tipo, com chave, e não promete convite', async () => {
    const { chamadas } = await painel(PreCadastro, {
      'POST /v1/administradora/pre-cadastros': () =>
        json(201, { ...pessoa(13, 'Davi Exemplo', 203, 'inquilino'), unidades: [] }),
    });
    await preencher();
    expect(
      await screen.findByText(
        'Pessoa cadastrada. Se ela ainda não ativou a conta, receberá o convite por e-mail.',
      ),
    ).toBeTruthy();
    const envio = chamadas.find((c) => c.caminho === '/v1/administradora/pre-cadastros')!;
    expect(envio.corpo).toEqual({
      nome: 'Davi Exemplo',
      email: 'davi@example.com',
      tipo: 'funcionario',
      setor: 'portaria',
      empresa_nome: null,
    });
    expect(cabecalho(envio, 'Idempotency-Key')).toBeTruthy();
  });
});

describe('Perda só da função (RM-23)', () => {
  let cache!: QueryClient;
  const chaveDe = (condominio: string, papelDaChave: string, recurso: string) => [
    PERFIL.id,
    condominio,
    'condominio',
    papelDaChave,
    recurso,
    null,
  ];
  const recursos = (condominio: string, papelDaChave: string) =>
    cache
      .getQueryCache()
      .findAll()
      .filter((q) => q.queryKey[1] === condominio && q.queryKey[3] === papelDaChave)
      .map((q) => q.queryKey[4]);
  const relerContextos = () =>
    act(() => cache.invalidateQueries({ predicate: (q) => q.queryKey[4] === 'contextos' }));

  /** Início (dados de morador) e painel de unidades abertos ao mesmo tempo. */
  const abrir = (antes: object[], depois: object[], unidades?: () => Promise<Response>) => {
    Object.assign(mockParametros, { condominioId: C1 });
    function Telas() {
      cache = useQueryClient();
      return (
        <>
          <Inicio />
          <Unidades />
        </>
      );
    }
    return renderizar(Telas, {
      logado: true,
      rotas: {
        'GET /v1/eu/contextos': (_c, vez) => paginaDe(vez === 1 ? antes : depois),
        'GET /v1/morador/condominio': condominioDoMorador,
        'GET /v1/morador/unidade': () => unidadeDoMorador(),
        'GET /v1/sindico/gestao/blocos': () => paginaDe([]),
        'GET /v1/sindico/gestao/unidades': unidades ?? (() => paginaDe([unidade()])),
      },
    });
  };
  const autogestao = (...papeis: object[]) =>
    contexto({ modalidade_gestao: 'autogestao_essencial', papeis });
  const SINDICO = papel('sindico', 'sindico');
  const sub = (em_substituicao: boolean) => papel('subsindico', 'sindico', { em_substituicao });

  test('síndico morador sem mandato: o painel some do cache e o de morador fica', async () => {
    const { chamadas } = await abrir([autogestao(MORADOR, SINDICO)], [autogestao(MORADOR)]);
    await screen.findByText('Apto 301');
    await screen.findByText('Contrato vence em 12 dias');
    await relerContextos();

    expect(await screen.findByText('Indisponível')).toBeTruthy();
    expect(screen.queryByText('Apto 301')).toBeNull();
    expect(recursos(C1, 'sindico')).toEqual([]);
    expect(screen.getByText('Contrato vence em 12 dias')).toBeTruthy();
    expect(chamadas.filter((c) => c.caminho === '/v1/morador/unidade')).toHaveLength(1);
  });

  test('fim da substituição: sai o painel; fica o que o subsíndico ainda consulta', async () => {
    await abrir([autogestao(MORADOR, sub(true))], [autogestao(MORADOR, sub(false))]);
    await screen.findByText('Apto 301');
    await act(async () => {
      cache.setQueryData(chaveDe(C1, 'subsindico', 'substituicao'), {});
    });
    await relerContextos();

    expect(await screen.findByText('Indisponível')).toBeTruthy();
    expect(recursos(C1, 'subsindico')).toEqual(['substituicao']);
  });

  test('condomínio que não é o ativo some: só os dados dele caem', async () => {
    const outro = contexto({ condominio_id: C2, papeis: [ADM], unidades: [] });
    await abrir([autogestao(MORADOR, SINDICO), outro], [autogestao(MORADOR, SINDICO)]);
    await screen.findByText('Apto 301');
    await act(async () => {
      cache.setQueryData(chaveDe(C2, 'administradora', 'pessoas'), []);
    });
    await relerContextos();

    await waitFor(() => expect(recursos(C2, 'administradora')).toEqual([]));
    expect(recursos(C1, 'sindico')).toContain('unidades');
    expect(screen.getByText('Apto 301')).toBeTruthy();
  });

  test('resposta que chega depois da perda do papel não volta ao cache', async () => {
    let soltar!: (r: Response) => void;
    const { chamadas } = await abrir(
      [autogestao(MORADOR, SINDICO)],
      [autogestao(MORADOR)],
      () => new Promise<Response>((r) => (soltar = r)),
    );
    await waitFor(() => expect(soltar).toBeDefined());
    await relerContextos();
    await screen.findByText('Indisponível');
    await act(async () => soltar(paginaDe([unidade()])));

    const pedido = chamadas.find((c) => c.caminho.startsWith('/v1/sindico/gestao/unidades'))!;
    expect(pedido.init.signal?.aborted).toBe(true);
    expect(recursos(C1, 'sindico')).toEqual([]);
    expect(screen.queryByText('Apto 301')).toBeNull();
  });
});
