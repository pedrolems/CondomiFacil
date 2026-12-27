import { focusManager } from '@tanstack/react-query';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import Inicio from '../src/app/(autenticado)/inicio';
import TelaDaSubstituicao from '../src/app/(autenticado)/sindico/substituicao';
import Funcionarios from '../src/app/(web)/condominios/[condominioId]/funcionarios/index';
import Mandatos from '../src/app/(web)/condominios/[condominioId]/mandatos/index';
import NovoMandato from '../src/app/(web)/condominios/[condominioId]/mandatos/novo';
import NovoContrato from '../src/app/(web)/condominios/[condominioId]/unidades/[unidadeId]/contrato';
import Detalhe from '../src/app/(web)/condominios/[condominioId]/unidades/[unidadeId]/index';
import {
  diaNoFuso,
  formatarData,
  hojeNoFuso,
  instanteDoFato,
  instanteNoFuso,
  somarDias,
  ultimoDia,
} from '../src/compartilhado/utilitarios/datas';
import { erro, json, paginaDe, renderizar, type ChamadaFeita, type Rotas } from './apoio';
import { mockParametros } from './roteador';

beforeEach(() => {
  jest.clearAllMocks();
  for (const k of Object.keys(mockParametros)) delete mockParametros[k];
});

const SP = 'America/Sao_Paulo';
const MANAUS = 'America/Manaus';
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const C1 = id(1);
const U = id(103);
const br = (iso: string) => iso.split('-').reverse().join('/');

const contexto = (papeis: object[], extra: object = {}) => ({
  condominio_id: C1,
  condominio_nome: 'Residencial Exemplo',
  vinculo_condominio_id: id(9),
  modalidade_gestao: 'com_administradora',
  fuso_horario: MANAUS,
  papeis,
  unidades: [],
  ...extra,
});
const ADM = { papel: 'administradora', interface: 'administradora' };
const SINDICO = { papel: 'sindico', interface: 'sindico' };
const SUB = { papel: 'subsindico', interface: 'sindico' };
const AUTOGESTAO = { modalidade_gestao: 'autogestao_essencial' };

const unidade = (extra: object = {}) => ({
  id: U,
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
      unidade_id: U,
      identificacao: 'Apto 301',
      bloco_nome: null,
      tipo_vinculo: tipo,
    },
  ],
});
const BRUNO = pessoa(11, 'Bruno Exemplo', 201, 'inquilino');
const CARLA = pessoa(12, 'Carla Exemplo', 202, 'proprietario_representante');
const contrato = (extra: object = {}) => ({
  id: id(300),
  unidade_id: U,
  inquilino_vinculo_id: id(11),
  inquilino_nome: 'Bruno Exemplo',
  inicio_contratual: '2026-02-01',
  fim_contratual: null,
  versao_numero: 1,
  encerrado_em: null,
  ...extra,
});

const cabecalho = (c: ChamadaFeita, nome: string) =>
  (c.init.headers as Record<string, string>)[nome];
const tocar = async (nome: string | RegExp) =>
  fireEvent.press(await screen.findByRole('button', { name: nome }));
const digitar = (rotulo: string, texto: string) =>
  fireEvent.changeText(screen.getByLabelText(rotulo), texto);
const escolher = async (rotulo: string, opcao: string) => {
  await tocar(new RegExp(`^${rotulo}:`));
  await fireEvent.press(screen.getByRole('radio', { name: opcao }));
};
/** O POST feito, com a chave de idempotência conferida. */
const enviado = async (chamadas: ChamadaFeita[], caminho: string) => {
  await waitFor(() =>
    expect(chamadas.some((c) => c.metodo === 'POST' && c.caminho === caminho)).toBe(true),
  );
  const c = chamadas.find((x) => x.metodo === 'POST' && x.caminho === caminho)!;
  expect(cabecalho(c, 'Idempotency-Key')).toBeTruthy();
  expect(cabecalho(c, 'X-Condominio-Id')).toBe(C1);
  return c.corpo as Record<string, string>;
};
const posts = (chamadas: ChamadaFeita[]) =>
  chamadas.filter((c) => c.metodo === 'POST' && !c.caminho.startsWith('/v1/acesso'));
/** Instante enviado para "agora": poucos instantes atrás, nunca no futuro. */
const eAgora = (iso: string) => {
  expect(Date.now() - Date.parse(iso)).toBeGreaterThanOrEqual(0);
  expect(Date.now() - Date.parse(iso)).toBeLessThan(120_000);
};

const abrir = (
  tela: () => React.ReactNode,
  rotas: Rotas,
  ctx: object = contexto([ADM]),
  parametros: object = {},
) => {
  Object.assign(mockParametros, { condominioId: C1, ...parametros });
  return renderizar(tela as () => React.JSX.Element, {
    logado: true,
    rotas: { 'GET /v1/eu/contextos': () => paginaDe([ctx]), ...rotas },
  });
};

describe('datas no fuso do condomínio', () => {
  // 02:30 UTC de 10/06: ainda 09/06 em São Paulo (23:30) e em Manaus (22:30).
  const virada = new Date('2026-06-10T02:30:00Z');
  // 03:30 UTC: já dia 10 em São Paulo (00:30), ainda dia 9 em Manaus (23:30).
  const entre = new Date('2026-06-10T03:30:00Z');

  test('o dia é o do condomínio, não o do aparelho nem o do UTC', () => {
    expect(diaNoFuso(virada, SP)).toBe('2026-06-09');
    expect(diaNoFuso(entre, SP)).toBe('2026-06-10');
    expect(diaNoFuso(entre, MANAUS)).toBe('2026-06-09');
    expect(formatarData(entre.toISOString(), MANAUS)).toBe('09/06/2026');
    expect(formatarData('2026-06-10')).toBe('10/06/2026');
  });

  test('dia e hora viram o instante do fuso', () => {
    expect(instanteNoFuso('2026-06-10', SP).toISOString()).toBe('2026-06-10T03:00:00.000Z');
    expect(instanteNoFuso('2026-06-10', MANAUS, '14:30').toISOString()).toBe(
      '2026-06-10T18:30:00.000Z',
    );
  });

  test('fato de hoje é agora; dia passado fica dentro do dia; fim exclusivo não soma um dia', () => {
    expect(instanteDoFato('2026-06-09', MANAUS, 'fim', entre).toISOString()).toBe(
      '2026-06-10T03:29:00.000Z',
    );
    expect(instanteDoFato('2026-06-09', SP, 'fim', entre).toISOString()).toBe(
      '2026-06-10T02:59:59.999Z',
    );
    expect(instanteDoFato('2026-06-01', SP, 'inicio', entre).toISOString()).toBe(
      '2026-06-01T03:00:00.000Z',
    );
    // Logo depois da meia-noite a folga não volta para a véspera.
    expect(
      instanteDoFato('2026-06-10', SP, 'fim', new Date('2026-06-10T03:00:20Z')).toISOString(),
    ).toBe('2026-06-10T03:00:00.000Z');
    expect(ultimoDia('2026-06-10T04:00:00.000Z', MANAUS)).toBe('2026-06-09');
  });
});

const hoje = () => hojeNoFuso(MANAUS);
const rotasDaUnidade = (extra: Rotas = {}, u: object = unidade(), contratos = [contrato()]) => ({
  'GET /v1/administradora/blocos': () => paginaDe([]),
  [`GET /v1/administradora/unidades/${U}`]: () => json(200, u),
  'GET /v1/administradora/vinculos': () => paginaDe([BRUNO, CARLA]),
  'GET /v1/administradora/contratos-de-locacao': () => paginaDe(contratos),
  ...extra,
});
const detalhe = (rotas: Rotas) => abrir(Detalhe, rotas, contexto([ADM]), { unidadeId: U });

describe('unidade: mudança, desocupação e retorno', () => {
  test('mudança do inquilino: aviso, validação local e corpo com o instante do fuso', async () => {
    const caminho = `/v1/administradora/unidades/${U}/mudancas-de-morador`;
    const { chamadas } = await detalhe(
      rotasDaUnidade({
        [`POST ${caminho}`]: () =>
          json(201, {
            unidade_id: U,
            acesso_desativado: true,
            reservas_futuras_canceladas: 0,
            visitas_recorrentes_encerradas: 0,
            unidade_sem_morador_habilitado: true,
          }),
      }),
    );
    await screen.findByText('Início: 01/02/2026 · Prazo indeterminado');
    await tocar('Registrar mudança de Bruno Exemplo');
    expect(screen.getByText(/Quem sai é o inquilino/)).toBeTruthy();
    expect(screen.getByText(/Escolha quem passa a responder/)).toBeTruthy();
    await digitar('Data de saída', '31012026');
    await tocar('Confirmar mudança');
    expect(
      screen.getByText('A data de saída não pode ser anterior à de início do contrato.'),
    ).toBeTruthy();
    await digitar('Data de saída', br(somarDias(hoje(), 1)));
    await tocar('Confirmar mudança');
    expect(screen.getByText('A data não pode ser futura.')).toBeTruthy();
    expect(posts(chamadas)).toHaveLength(0);
    await digitar('Data de saída', '10032026');
    await escolher('Motivo \\(opcional\\)', 'Fim da locação');
    await tocar('Confirmar mudança');
    // Manaus é UTC-4: o fim do dia 10/03 lá.
    expect(await enviado(chamadas, caminho)).toEqual({
      vinculo_unidade_id: id(201),
      saida_em: '2026-03-11T03:59:59.999Z',
      motivo: 'fim_da_locacao',
    });
    expect(await screen.findByText('Mudança registrada.')).toBeTruthy();
  });

  test('contrato vigente esconde desocupação, retorno e novo contrato', async () => {
    await detalhe(rotasDaUnidade());
    await screen.findByText('Vigente');
    expect(screen.queryByRole('button', { name: 'Marcar como desocupada' })).toBeNull();
    expect(screen.queryByRole('button', { name: /volta a morar/ })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Cadastrar inquilino' })).toBeNull();
  });

  test('desocupar e retorno do proprietário', async () => {
    const desocupar = `/v1/administradora/unidades/${U}/desocupacao`;
    const retorno = `/v1/administradora/unidades/${U}/retorno-do-proprietario`;
    const { chamadas } = await detalhe(
      rotasDaUnidade(
        {
          [`POST ${desocupar}`]: () =>
            erro(
              422,
              'REGRA',
              'Encerre o contrato de locação antes de marcar a unidade como desocupada.',
            ),
          [`POST ${retorno}`]: () => json(200, unidade()),
        },
        unidade(),
        [contrato({ fim_contratual: '2026-03-01' })],
      ),
    );
    await screen.findByText('Vencido');
    await tocar('Marcar como desocupada');
    expect(screen.getByText('Marcar a unidade como desocupada?')).toBeTruthy();
    await fireEvent.press(
      screen.getAllByRole('button', { name: 'Marcar como desocupada' }).at(-1)!,
    );
    eAgora((await enviado(chamadas, desocupar)).desde!);
    expect(
      await screen.findByText(
        'Encerre o contrato de locação antes de marcar a unidade como desocupada.',
      ),
    ).toBeTruthy();
    await tocar('Voltar');
    await tocar('Proprietário volta a morar: Carla Exemplo');
    expect(screen.getByText('Carla Exemplo volta a morar na unidade?')).toBeTruthy();
    await tocar('Confirmar retorno');
    // Hoje: sem `inicio`, vale o relógio do servidor.
    expect(await enviado(chamadas, retorno)).toEqual({ vinculo_unidade_id: id(202) });
  });

  test('renovar e encerrar o contrato', async () => {
    const renovacao = `/v1/administradora/contratos-de-locacao/${id(300)}/renovacao`;
    const encerramento = `/v1/administradora/contratos-de-locacao/${id(300)}/encerramento`;
    const { chamadas } = await detalhe(
      rotasDaUnidade({
        [`POST ${renovacao}`]: () => json(200, contrato({ versao_numero: 2 })),
        [`POST ${encerramento}`]: () =>
          erro(409, 'CONTRATO_ESTADO_INVALIDO', 'Este contrato já foi encerrado.'),
      }),
    );
    await tocar('Renovar contrato de Bruno Exemplo');
    await digitar('Nova data de fim', '01032026');
    await tocar('Renovar contrato');
    expect(screen.getByText('A nova data de fim não pode estar no passado.')).toBeTruthy();
    await digitar('Nova data de fim', '');
    await tocar('Renovar contrato');
    expect(await enviado(chamadas, renovacao)).toEqual({ fim_contratual: null });
    await screen.findByText('Contrato renovado.');
    await tocar('Encerrar contrato de Bruno Exemplo');
    await digitar('Data de encerramento', '31012026');
    await tocar('Encerrar contrato');
    expect(
      screen.getByText('A data de encerramento não pode ser anterior à de início do contrato.'),
    ).toBeTruthy();
    await digitar('Data de encerramento', br(hoje()));
    await tocar('Encerrar contrato');
    expect(await enviado(chamadas, encerramento)).toEqual({ encerrado_em: hoje() });
    expect(await screen.findByText('Este contrato já foi encerrado.')).toBeTruthy();
  });

  test('cadastrar o contrato: validação, confirmação e datas puras', async () => {
    const caminho = `/v1/administradora/unidades/${U}/contratos-de-locacao`;
    const { chamadas } = await abrir(
      NovoContrato,
      { [`POST ${caminho}`]: () => json(201, contrato()) },
      contexto([ADM]),
      { unidadeId: U },
    );
    await screen.findByLabelText('Nome do inquilino');
    await digitar('Nome do inquilino', 'Davi Exemplo');
    await digitar('E-mail do inquilino', 'davi@example.com');
    await tocar('Adicionar dependente');
    await digitar('Nome do dependente 1', 'Eva Exemplo');
    await digitar('E-mail do dependente 1', 'DAVI@example.com');
    await digitar('Fim do contrato', '01012020');
    await tocar('Cadastrar contrato');
    expect(screen.getByText('Este e-mail já está neste contrato.')).toBeTruthy();
    expect(
      screen.getByText('A data de fim do contrato não pode ser anterior à de início.'),
    ).toBeTruthy();
    await digitar('E-mail do dependente 1', 'eva@example.com');
    await digitar('Fim do contrato', '31122099');
    await tocar('Cadastrar contrato');
    expect(posts(chamadas)).toHaveLength(0);
    await tocar('Confirmar cadastro');
    expect(await enviado(chamadas, caminho)).toEqual({
      inquilino: { nome: 'Davi Exemplo', email: 'davi@example.com' },
      inicio_contratual: hoje(),
      fim_contratual: '2099-12-31',
      dependentes: [{ nome: 'Eva Exemplo', email: 'eva@example.com' }],
    });
  });
});

describe('funcionários', () => {
  const funcionario = {
    id: id(400),
    nome: 'Gil Exemplo',
    setor: 'portaria',
    empresa_nome: null,
    admitido_em: '2026-01-05',
    desligado_em: null,
  };

  test('lista e desliga; o síndico na autogestão usa /gestao', async () => {
    const caminho = `/v1/sindico/gestao/funcionarios/${id(400)}/desligamento`;
    const { chamadas } = await abrir(
      Funcionarios,
      {
        'GET /v1/sindico/gestao/funcionarios': () => paginaDe([funcionario]),
        [`POST ${caminho}`]: () =>
          json(200, {
            funcionario: { ...funcionario, desligado_em: hoje() },
            chamados_devolvidos_a_fila: 0,
          }),
      },
      contexto([SINDICO], AUTOGESTAO),
    );
    expect(await screen.findByText('Ativo')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Mandatos' })).toBeNull();
    await tocar('Desligar Gil Exemplo');
    await escolher('Motivo \\(opcional\\)', 'Dispensa');
    await tocar('Desligar funcionário');
    expect(await enviado(chamadas, caminho)).toEqual({
      desligado_em: hoje(),
      motivo: 'dispensa',
    });
    expect(await screen.findByText('Gil Exemplo desligado.')).toBeTruthy();
  });
});

const mandato = (extra: object = {}) => ({
  id: id(500),
  vinculo_condominio_id: id(11),
  nome: 'Marta Exemplo',
  funcao: 'sindico_profissional',
  unidade_referencia_id: null,
  inicio: '2026-01-01T04:00:00.000Z',
  fim: null,
  encerramento_motivo: null,
  ...extra,
});
const substituicao = (extra: object = {}) => ({
  ativa: false,
  subsindico_disponivel: true,
  substituicao: null,
  ...extra,
});
const vigente = substituicao({
  ativa: true,
  substituicao: {
    id: id(600),
    estado: 'vigente',
    mandato_sindico_id: id(500),
    mandato_subsindico_id: id(501),
    beneficiario: { vinculo_condominio_id: id(12), nome: 'Sueli Exemplo' },
    ativado_por: { nome: 'Ana Exemplo' },
    inicio: '2026-06-01T12:30:00.000Z',
    fim_previsto: '2099-07-01T04:00:00.000Z',
    fim: null,
    motivo: 'ferias',
  },
});
const rotasDeMandatos = (mandatos: object[], extra: Rotas = {}): Rotas => ({
  'GET /v1/administradora/blocos': () => paginaDe([]),
  'GET /v1/administradora/unidades': () => paginaDe([]),
  'GET /v1/administradora/mandatos': () => paginaDe(mandatos),
  'GET /v1/administradora/substituicao': () => json(200, substituicao()),
  'GET /v1/administradora/vinculos': () => paginaDe([CARLA]),
  ...extra,
});

describe('mandatos', () => {
  test('autogestão não tem Mandatos', async () => {
    const { chamadas } = await abrir(Mandatos, {}, contexto([SINDICO], AUTOGESTAO));
    expect(await screen.findByText('Indisponível')).toBeTruthy();
    expect(chamadas.some((c) => c.caminho.includes('mandatos'))).toBe(false);
  });

  test('encerrar exige motivo e data a partir do início; fim de um dia passado cabe nele', async () => {
    const caminho = `/v1/administradora/mandatos/${id(500)}/encerramento`;
    const { chamadas } = await abrir(
      Mandatos,
      rotasDeMandatos([mandato()], {
        [`POST ${caminho}`]: () =>
          json(200, {
            mandato: mandato({ fim: '2026-03-02T03:59:59.999Z' }),
            subsindico_assume: false,
            alerta_sem_subsindico: true,
          }),
      }),
    );
    await tocar('Encerrar mandato de Marta Exemplo');
    await digitar('Data do encerramento', '31122025');
    await tocar('Encerrar mandato');
    expect(screen.getByText('A data não pode ser anterior ao início do mandato.')).toBeTruthy();
    expect(screen.getByText('Escolha o motivo.')).toBeTruthy();
    await digitar('Data do encerramento', '01032026');
    await escolher('Motivo', 'Renúncia');
    await tocar('Encerrar mandato');
    expect(await enviado(chamadas, caminho)).toEqual({
      fim: '2026-03-02T03:59:59.999Z',
      encerramento_motivo: 'renuncia',
    });
  });

  test('mandato futuro: selo, cancelar sem data e fim = agora', async () => {
    const caminho = `/v1/administradora/mandatos/${id(500)}/encerramento`;
    const futuro = mandato({ inicio: '2099-01-01T04:00:00.000Z', fim: '2100-01-01T04:00:00.000Z' });
    const { chamadas } = await abrir(
      Mandatos,
      rotasDeMandatos([futuro], {
        [`POST ${caminho}`]: () =>
          json(200, { mandato: futuro, subsindico_assume: false, alerta_sem_subsindico: false }),
      }),
    );
    expect(await screen.findByText('Ainda não começou')).toBeTruthy();
    // O fim exclusivo não soma um dia.
    expect(screen.getByText('31/12/2099')).toBeTruthy();
    await tocar('Cancelar mandato de Marta Exemplo');
    expect(screen.queryByLabelText('Data do encerramento')).toBeNull();
    await escolher('Motivo', 'Destituição');
    await tocar('Cancelar mandato');
    eAgora((await enviado(chamadas, caminho)).fim!);
  });

  test('registrar: início à meia-noite do condomínio e fim no dia seguinte ao último', async () => {
    const { chamadas } = await abrir(
      NovoMandato,
      rotasDeMandatos([], { 'POST /v1/administradora/mandatos': () => json(201, mandato()) }),
    );
    await screen.findByLabelText('Início do mandato');
    await escolher('Função', 'Subsíndico');
    await escolher('Pessoa', 'Carla Exemplo');
    await escolher('Unidade do mandato', 'Apto 301');
    await digitar('Início do mandato', '01022099');
    await digitar('Fim do mandato (opcional)', '31012100');
    await tocar('Registrar');
    await tocar('Confirmar registro');
    expect(await enviado(chamadas, '/v1/administradora/mandatos')).toEqual({
      vinculo_condominio_id: id(12),
      funcao: 'subsindico',
      unidade_referencia_id: U,
      inicio: '2099-02-01T04:00:00.000Z',
      fim: '2100-02-01T04:00:00.000Z',
    });
  });
});

describe('substituição', () => {
  const sindico = (rotas: Rotas, papeis = [SINDICO], extra: object = {}) =>
    abrir(TelaDaSubstituicao, rotas, contexto(papeis, extra));

  test.each([
    ['com administradora', {}],
    ['autogestão', AUTOGESTAO],
  ])('síndico ativa fora de /gestao (%s)', async (_n, extra) => {
    const { chamadas } = await sindico(
      {
        'GET /v1/sindico/substituicao': () => json(200, substituicao()),
        'POST /v1/sindico/substituicao/ativacao': (_c, vez) =>
          vez === 1
            ? json(400, {
                codigo: 'REQUISICAO_INVALIDA',
                mensagem: 'x',
                request_id: 'r',
                detalhes: [{ campo: 'fim_previsto', mensagem: 'Valor inválido.' }],
              })
            : json(201, vigente),
      },
      [SINDICO],
      extra,
    );
    expect(await screen.findByText('Inativa')).toBeTruthy();
    await tocar('Registrar ausência');
    await digitar('Início', br(somarDias(hoje(), -1)));
    const enviar = () =>
      fireEvent.press(screen.getAllByRole('button', { name: 'Registrar ausência' }).at(-1)!);
    await enviar();
    expect(screen.getByText('O início não pode ser um dia anterior a hoje.')).toBeTruthy();
    expect(screen.getByText('Informe o fim previsto.')).toBeTruthy();
    await digitar('Início', br(hoje()));
    await digitar('Fim previsto', '30062099');
    await enviar();
    // Hoje sem hora: sem `inicio`. Fim exclusivo no fuso de Manaus.
    expect(await enviado(chamadas, '/v1/sindico/substituicao/ativacao')).toEqual({
      fim_previsto: '2099-07-01T04:00:00.000Z',
    });
    expect(
      await screen.findByText('O fim previsto não pode passar do fim dos mandatos.'),
    ).toBeTruthy();
  });

  test('administradora: o limite dos mandatos aparece com a data', async () => {
    const { chamadas } = await abrir(
      Mandatos,
      rotasDeMandatos([mandato({ funcao: 'subsindico', fim: '2099-07-01T04:00:00.000Z' })], {
        'POST /v1/administradora/substituicao/ativacao': () => json(201, vigente),
      }),
    );
    await tocar('Registrar ausência');
    await digitar('Fim previsto', '01072099');
    await digitar('Hora de início (opcional)', '0930');
    await fireEvent.press(screen.getAllByRole('button', { name: 'Registrar ausência' }).at(-1)!);
    expect(
      screen.getByText('O fim previsto não pode passar do fim dos mandatos (30/06/2099).'),
    ).toBeTruthy();
    await digitar('Fim previsto', '30062099');
    await fireEvent.press(screen.getAllByRole('button', { name: 'Registrar ausência' }).at(-1)!);
    expect(await enviado(chamadas, '/v1/administradora/substituicao/ativacao')).toEqual({
      inicio: instanteNoFuso(hoje(), MANAUS, '09:30').toISOString(),
      fim_previsto: '2099-07-01T04:00:00.000Z',
    });
  });

  test('síndico registra o retorno e os contextos são relidos', async () => {
    const { chamadas } = await sindico({
      'GET /v1/sindico/substituicao': () => json(200, vigente),
      'POST /v1/sindico/substituicao/desativacao': () => json(200, substituicao()),
    });
    expect(await screen.findByText('Ativa')).toBeTruthy();
    expect(screen.getByText('Fim previsto: 30/06/2099')).toBeTruthy();
    expect(screen.getByText('Início: 01/06/2026 às 08:30')).toBeTruthy();
    await tocar('Registrar retorno');
    await tocar('Confirmar');
    expect(await enviado(chamadas, '/v1/sindico/substituicao/desativacao')).toEqual({});
    await waitFor(() =>
      expect(chamadas.filter((c) => c.caminho.startsWith('/v1/eu/contextos')).length).toBe(2),
    );
  });

  test.each([
    ['em substituição', [{ ...SUB, em_substituicao: true }], vigente],
    ['sem substituição', [SUB], substituicao()],
  ])('subsíndico %s só consulta', async (_n, papeis, estado) => {
    await sindico({ 'GET /v1/sindico/substituicao': () => json(200, estado) }, papeis);
    await screen.findByText(estado === vigente ? 'Ativa' : 'Inativa');
    expect(screen.queryByRole('button', { name: /Registrar|Cancelar/ })).toBeNull();
    expect(Boolean(screen.queryByText(/Esta função é do síndico/))).toBe(estado !== vigente);
  });

  test('sem subsíndico: indisponível', async () => {
    await sindico({
      'GET /v1/sindico/substituicao': () =>
        json(200, substituicao({ subsindico_disponivel: false })),
    });
    expect(
      await screen.findByText('Substituição indisponível: o condomínio não tem subsíndico.'),
    ).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Registrar ausência' })).toBeNull();
  });

  test('mandato encerrado durante a sessão: avisa ao reler os contextos', async () => {
    const { cliente } = await renderizar(Inicio, {
      logado: true,
      rotas: {
        'GET /v1/eu/contextos': (_c, vez) =>
          paginaDe([contexto(vez === 1 ? [SINDICO, SUB] : [SUB])]),
        'POST /v1/acesso/sair': () => json(204),
      },
    });
    await screen.findByRole('button', { name: 'Substituição do síndico' });
    await act(async () => {
      focusManager.setFocused(false);
      focusManager.setFocused(true);
    });
    expect(await screen.findByText('Seu mandato de síndico foi encerrado.')).toBeTruthy();
    await act(async () => cliente.sair());
    focusManager.setFocused(undefined);
  });
});
