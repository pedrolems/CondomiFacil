// Factories determinísticas e carga de cenários fictícios (RM-25; tabelas do RM-20 ao RM-22).
// IDs: UUID v5 de (namespace do cenário, chave lógica). A carga roda como "fixtures" (BYPASSRLS) e
// só em banco descartável: confere o host permitido antes de conectar e o marcador
// infra_local.banco_descartavel (gravado pelo provisionamento, inacessível ao app_user) antes de
// qualquer DML. Não depende de NODE_ENV nem de "--force".
import { createHash } from 'node:crypto';
import { type Ambiente, conectar, exigirHostDescartavel } from '../scripts/ambiente.js';

// Raiz fixa dos namespaces de cenário do CondomiFacil (gerada uma vez; não alterar).
export const NAMESPACE_RAIZ = '3f1d2c4e-7a5b-4c8d-9e0f-1a2b3c4d5e6f';

/** UUID versão 5 (RFC 9562): SHA-1 de namespace + nome. */
export function uuidV5(nome: string, namespace: string): string {
  const ns = Buffer.from(namespace.replaceAll('-', ''), 'hex');
  if (ns.length !== 16) throw new Error(`Namespace UUID inválido: ${namespace}`);
  const h = createHash('sha1').update(ns).update(nome, 'utf8').digest();
  h[6] = (h[6]! & 0x0f) | 0x50;
  h[8] = (h[8]! & 0x3f) | 0x80;
  const x = h.subarray(0, 16).toString('hex');
  return `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20)}`;
}

export const namespaceDoCenario = (cenario: string) => uuidV5(cenario, NAMESPACE_RAIZ);

export type ModalidadeGestao = 'com_administradora' | 'autogestao_essencial' | 'gestao_suporte';

export interface Condominio {
  id: string;
  nome: string;
  documento_protegido: string;
  fuso_horario: string;
  criado_em: string;
  modalidade_gestao: ModalidadeGestao;
}

export interface Bloco {
  id: string;
  condominio_id: string;
  nome: string;
}

export interface Unidade {
  id: string;
  condominio_id: string;
  bloco_id: string | null;
  identificacao: string;
  fracao_ideal: string | null;
  situacao_ocupacao: 'residida_pelo_proprietario' | 'alugada' | 'desocupada';
  regularizacao_pendente: boolean;
  versao: number;
}

export interface Portaria {
  id: string;
  condominio_id: string;
  nome: string;
  atende_todos_blocos: boolean;
}

export interface PortariaBloco {
  condominio_id: string;
  portaria_id: string;
  bloco_id: string;
}

export interface VinculoCondominio {
  id: string;
  condominio_id: string;
  usuario_id: string;
  inicio: string;
  fim: string | null;
}

export interface ContratoLocacao {
  id: string;
  condominio_id: string;
  unidade_id: string;
  inquilino_vinculo_id: string;
  inicio: string;
  encerrado_em: string | null;
}

export interface VersaoLocacao {
  id: string;
  condominio_id: string;
  contrato_locacao_id: string;
  numero: number;
  inicio_contratual: string;
  /** Fim exclusivo; nulo = prazo indeterminado. */
  fim_contratual: string | null;
  registrado_por_id: string;
  registrado_em: string;
  motivo: string | null;
}

export interface VinculoUnidade {
  id: string;
  condominio_id: string;
  vinculo_condominio_id: string;
  unidade_id: string;
  tipo: 'proprietario_representante' | 'inquilino' | 'dependente';
  inicio: string;
  fim: string | null;
  contrato_locacao_id: string | null;
  responsavel_vinculo_id: string | null;
}

export interface EpisodioMoradia {
  id: string;
  condominio_id: string;
  vinculo_unidade_id: string;
  inicio: string;
  fim: string | null;
}

export interface HabilitacaoUnidade {
  id: string;
  condominio_id: string;
  unidade_id: string;
  vinculo_unidade_id: string;
  inicio: string;
  fim: string | null;
  registrado_por_id: string;
}

export interface Mandato {
  id: string;
  condominio_id: string;
  vinculo_condominio_id: string;
  funcao: 'sindico_morador' | 'sindico_profissional' | 'subsindico' | 'conselho_fiscal';
  unidade_referencia_id: string | null;
  inicio: string;
  fim: string | null;
  encerramento_motivo: 'renuncia' | 'destituicao' | 'desligamento_profissional' | null;
  registrado_por_id: string;
}

export interface Substituicao {
  id: string;
  condominio_id: string;
  mandato_sindico_id: string;
  mandato_subsindico_id: string;
  inicio: string;
  fim_previsto: string;
  fim: string | null;
  ativado_por_id: string;
  desativado_por_id: string | null;
  motivo: string | null;
}

export interface Funcionario {
  id: string;
  condominio_id: string;
  vinculo_condominio_id: string;
  setor: string;
  empresa_nome: string | null;
  admitido_em: string;
  desligado_em: string | null;
}

export interface Administradora {
  id: string;
  nome: string;
  documento_protegido: string;
  encerrada_em: string | null;
}

export interface UsuarioAdministradora {
  id: string;
  administradora_id: string;
  usuario_id: string;
  inicio: string;
  fim: string | null;
}

export interface AdministracaoCondominio {
  id: string;
  condominio_id: string;
  administradora_id: string;
  inicio: string;
  fim: string | null;
}

export interface AssinaturaCondominio {
  id: string;
  condominio_id: string;
  preco_plano_id: string;
  inicio: string;
  fim: string | null;
  ciclo_dia: number;
  valor_negociado_centavos: number | null;
  franquia_negociada: number | null;
}

export interface AtribuicaoPlataforma {
  id: string;
  usuario_id: string;
  papel: 'admin' | 'suporte';
  inicio: string;
  fim: string | null;
  concedente_usuario_id: string | null;
  concedida_em: string;
}

export interface AutorizacaoSuporte {
  id: string;
  condominio_id: string;
  usuario_id: string;
  atribuicao_plataforma_id: string;
  inicio: string;
  fim: string | null;
  concedido_por_id: string;
}

export interface Usuario {
  id: string;
  nome: string;
  email_normalizado: string | null;
  senha_hash: string | null;
  estado: 'pre_cadastrado' | 'ativo' | 'desativado';
  tema_preferido: 'aparelho' | 'claro' | 'escuro';
  anonimizado_em: string | null;
}

export interface Documento {
  id: string;
  tipo:
    | 'termos_de_uso'
    | 'politica_de_privacidade'
    | 'regimento'
    | 'como_funciona'
    | 'responsabilidade_conta_pf';
  condominio_id: string | null;
  titulo: string;
}

export interface DocumentoVersao {
  id: string;
  documento_id: string;
  numero: number;
  conteudo_texto: string;
  publicado_em: string;
  vigente_desde: string;
}

export interface Aceite {
  id: string;
  usuario_id: string;
  documento_versao_id: string;
  aceito_em: string;
}

export interface ParametroCondominio {
  id: string;
  condominio_id: string;
  definicao_id: string;
  valor_json: unknown;
  vigente_desde: string;
  registrado_por_id: string;
  registrado_em: string;
}

export interface Sessao {
  id: string;
  usuario_id: string;
  renovacao_hash: string;
  renovacao_hash_anterior: string | null;
  rotacionada_em: string | null;
  anterior_reusado_em: string | null;
  expira_em: string;
  revogada_em: string | null;
  dispositivo_identificador: string | null;
  criada_em: string;
}

export interface DesafioAcesso {
  id: string;
  usuario_id: string | null;
  destino_protegido: string;
  finalidade: 'ativacao' | 'recuperacao_senha';
  codigo_hash: string;
  emitido_em: string;
  expira_em: string;
  tentativas: number;
  consumido_em: string | null;
  invalidado_em: string | null;
}

export interface ControleLogin {
  id: string;
  usuario_id: string | null;
  chave_tentativa_protegida: string;
  falhas: number;
  bloqueado_ate: string | null;
}

export interface Manifesto {
  cenario: string;
  condominios: Condominio[];
  usuarios?: Usuario[];
  documentos?: Documento[];
  documentoVersoes?: DocumentoVersao[];
  aceites?: Aceite[];
  parametrosCondominio?: ParametroCondominio[];
  sessoes?: Sessao[];
  desafios?: DesafioAcesso[];
  controlesLogin?: ControleLogin[];
  blocos?: Bloco[];
  unidades?: Unidade[];
  portarias?: Portaria[];
  portariaBlocos?: PortariaBloco[];
  vinculosCondominio?: VinculoCondominio[];
  contratosLocacao?: ContratoLocacao[];
  versoesLocacao?: VersaoLocacao[];
  vinculosUnidade?: VinculoUnidade[];
  episodiosMoradia?: EpisodioMoradia[];
  habilitacoesUnidade?: HabilitacaoUnidade[];
  mandatos?: Mandato[];
  substituicoes?: Substituicao[];
  funcionarios?: Funcionario[];
  administradoras?: Administradora[];
  usuariosAdministradora?: UsuarioAdministradora[];
  administracoes?: AdministracaoCondominio[];
  assinaturas?: AssinaturaCondominio[];
  atribuicoesPlataforma?: AtribuicaoPlataforma[];
  autorizacoesSuporte?: AutorizacaoSuporte[];
}

// Ordem de carga (respeita as FKs) e tabela de cada lista do manifesto. Documento e versão entram
// na mesma transação, o que satisfaz a constraint diferida "documento exige versão"; o mesmo vale
// para portaria e blocos e para unidade ocupada e habilitado. O terceiro item é a coluna que
// identifica as linhas da carga no hash de estado, quando não é "id".
const TABELAS = [
  ['condominio', 'condominios'],
  ['usuario', 'usuarios'],
  ['documento', 'documentos'],
  ['documento_versao', 'documentoVersoes'],
  ['aceite', 'aceites'],
  ['parametro_condominio', 'parametrosCondominio'],
  ['sessao', 'sessoes'],
  ['desafio_acesso', 'desafios'],
  ['controle_login', 'controlesLogin'],
  ['bloco', 'blocos'],
  ['unidade', 'unidades'],
  ['portaria', 'portarias'],
  ['portaria_bloco', 'portariaBlocos', 'portaria_id'],
  ['vinculo_condominio', 'vinculosCondominio'],
  ['contrato_locacao', 'contratosLocacao'],
  ['versao_locacao', 'versoesLocacao'],
  ['vinculo_unidade', 'vinculosUnidade'],
  ['episodio_moradia', 'episodiosMoradia'],
  ['habilitacao_unidade', 'habilitacoesUnidade'],
  ['mandato', 'mandatos'],
  ['substituicao', 'substituicoes'],
  ['funcionario', 'funcionarios'],
  ['administradora', 'administradoras'],
  ['usuario_administradora', 'usuariosAdministradora'],
  ['administracao_condominio', 'administracoes'],
  ['assinatura_condominio', 'assinaturas'],
  ['atribuicao_plataforma', 'atribuicoesPlataforma'],
  ['autorizacao_suporte', 'autorizacoesSuporte'],
] as const;

/** CNPJ fictício derivado de um UUID: o prefixo FIC deixa claro que não é de ninguém. */
export const cnpjFicticio = (id: string) => `FIC${id.slice(-9).toUpperCase()}00`;

/** Factory: todas as colunas explícitas (inclusive criado_em) para o estado ser reprodutível. */
export function condominio(
  cenario: string,
  chave: string,
  dados: Partial<Omit<Condominio, 'id'>> = {},
): Condominio {
  const id = uuidV5(chave, namespaceDoCenario(cenario));
  return {
    id,
    nome: `Condomínio Fictício ${chave}`,
    documento_protegido: cnpjFicticio(id),
    fuso_horario: 'America/Sao_Paulo',
    criado_em: '2026-01-01T00:00:00.000Z',
    modalidade_gestao: 'com_administradora',
    ...dados,
  };
}

const INSTANTE = '2026-01-01T00:00:00.000Z';
// Id das tabelas do RM-20: prefixo do tipo, para não colidir com o id do condomínio da mesma chave.
const idDe = (cenario: string, tipo: string, chave: string) =>
  uuidV5(`${tipo}:${chave}`, namespaceDoCenario(cenario));

/** Senha fictícia para usuários ativos de fixture (não é hash de nenhuma senha). */
export const SENHA_HASH_FICTICIA = '$fixture$sem-senha-real';

/** Usuário pré-cadastrado por padrão; e-mail fictício derivado da chave e do cenário. */
export function usuario(
  cenario: string,
  chave: string,
  dados: Partial<Omit<Usuario, 'id'>> = {},
): Usuario {
  return {
    id: idDe(cenario, 'usuario', chave),
    nome: `Pessoa Fictícia ${chave}`,
    email_normalizado: `${chave}.${cenario}@exemplo.test`.toLowerCase(),
    senha_hash: null,
    estado: 'pre_cadastrado',
    tema_preferido: 'aparelho',
    anonimizado_em: null,
    ...dados,
  };
}

export function documento(
  cenario: string,
  chave: string,
  dados: Partial<Omit<Documento, 'id'>> = {},
): Documento {
  return {
    id: idDe(cenario, 'documento', chave),
    tipo: 'termos_de_uso',
    condominio_id: null,
    titulo: `Documento fictício ${chave}`,
    ...dados,
  };
}

export function documentoVersao(
  cenario: string,
  doc: Documento,
  numero: number,
  dados: Partial<Omit<DocumentoVersao, 'id' | 'documento_id' | 'numero'>> = {},
): DocumentoVersao {
  return {
    id: idDe(cenario, 'documento_versao', `${doc.id}:${numero}`),
    documento_id: doc.id,
    numero,
    conteudo_texto: `${doc.titulo}, versão ${numero}. Texto fictício para testes.`,
    publicado_em: INSTANTE,
    vigente_desde: INSTANTE,
    ...dados,
  };
}

export function aceite(cenario: string, u: Usuario, v: DocumentoVersao): Aceite {
  return {
    id: idDe(cenario, 'aceite', `${u.id}:${v.id}`),
    usuario_id: u.id,
    documento_versao_id: v.id,
    aceito_em: INSTANTE,
  };
}

export function parametroCondominio(
  cenario: string,
  chave: string,
  dados: Omit<ParametroCondominio, 'id' | 'vigente_desde' | 'registrado_em'> &
    Partial<Pick<ParametroCondominio, 'vigente_desde' | 'registrado_em'>>,
): ParametroCondominio {
  return {
    id: idDe(cenario, 'parametro_condominio', chave),
    vigente_desde: INSTANTE,
    registrado_em: INSTANTE,
    ...dados,
  };
}

export function sessao(
  cenario: string,
  chave: string,
  u: Usuario,
  dados: Partial<Omit<Sessao, 'id' | 'usuario_id'>> = {},
): Sessao {
  return {
    id: idDe(cenario, 'sessao', chave),
    usuario_id: u.id,
    renovacao_hash: `hash-ficticio-${chave}`,
    renovacao_hash_anterior: null,
    rotacionada_em: null,
    anterior_reusado_em: null,
    expira_em: '2026-01-31T00:00:00.000Z',
    revogada_em: null,
    dispositivo_identificador: null,
    criada_em: INSTANTE,
    ...dados,
  };
}

export function desafioAcesso(
  cenario: string,
  chave: string,
  dados: Partial<Omit<DesafioAcesso, 'id'>> = {},
): DesafioAcesso {
  return {
    id: idDe(cenario, 'desafio_acesso', chave),
    usuario_id: null,
    destino_protegido: `destino-ficticio-${chave}`,
    finalidade: 'ativacao',
    codigo_hash: `codigo-ficticio-${chave}`,
    emitido_em: INSTANTE,
    expira_em: '2026-01-01T00:15:00.000Z',
    tentativas: 0,
    consumido_em: null,
    invalidado_em: null,
    ...dados,
  };
}

export function controleLogin(
  cenario: string,
  chave: string,
  dados: Partial<Omit<ControleLogin, 'id'>> = {},
): ControleLogin {
  return {
    id: idDe(cenario, 'controle_login', chave),
    usuario_id: null,
    chave_tentativa_protegida: `chave-ficticia-${chave}`,
    falhas: 0,
    bloqueado_ate: null,
    ...dados,
  };
}

/**
 * Unidades e pessoas de um condomínio (RM-21): 101 residida pelo proprietário, 102 alugada com
 * inquilino e dependente, 103 desocupada. Com `comBlocos`, as duas primeiras ficam no bloco A e a
 * terceira no B, que tem portaria própria. As listas saem sempre nesta ordem.
 */
export function moradores(
  cenario: string,
  cond: Condominio,
  { comBlocos }: { comBlocos: boolean },
) {
  const id = (tipo: string, chave: string) => idDe(cenario, tipo, `${cond.id}:${chave}`);
  const doCondominio = { condominio_id: cond.id };
  const vigente = { ...doCondominio, inicio: INSTANTE, fim: null };

  const blocos: Bloco[] = (comBlocos ? ['A', 'B'] : []).map((nome) => ({
    id: id('bloco', nome),
    ...doCondominio,
    nome,
  }));
  const [blocoA, blocoB] = blocos;
  const unidade = (
    identificacao: string,
    bloco: Bloco | undefined,
    situacao_ocupacao: Unidade['situacao_ocupacao'],
  ): Unidade => ({
    id: id('unidade', identificacao),
    ...doCondominio,
    bloco_id: bloco?.id ?? null,
    identificacao,
    fracao_ideal: null,
    situacao_ocupacao,
    regularizacao_pendente: false,
    versao: 1,
  });
  const residida = unidade('101', blocoA, 'residida_pelo_proprietario');
  const alugada = unidade('102', blocoA, 'alugada');
  const desocupada = unidade('103', blocoB, 'desocupada');

  const portaria = (nome: string, atende_todos_blocos: boolean): Portaria => ({
    id: id('portaria', nome),
    ...doCondominio,
    nome,
    atende_todos_blocos,
  });
  const principal = portaria('Portaria principal', true);
  const portariaB = portaria('Portaria do bloco B', false);

  const pessoas = ['proprietario-101', 'proprietario-102', 'inquilino-102', 'dependente-102'].map(
    (papel) => {
      const u = usuario(cenario, `${papel}.${cond.id.slice(0, 8)}`, {
        nome: `Pessoa Fictícia ${papel}`,
      });
      const v: VinculoCondominio = {
        id: id('vinculo_condominio', papel),
        ...vigente,
        usuario_id: u.id,
      };
      return { u, v };
    },
  );
  const [dono101, dono102, inquilino, dependente] = pessoas as [
    (typeof pessoas)[0],
    (typeof pessoas)[0],
    (typeof pessoas)[0],
    (typeof pessoas)[0],
  ];

  const contrato: ContratoLocacao = {
    id: id('contrato_locacao', '102'),
    ...doCondominio,
    unidade_id: alugada.id,
    inquilino_vinculo_id: inquilino.v.id,
    inicio: INSTANTE,
    encerrado_em: null,
  };
  const vinculo = (
    chave: string,
    pessoa: (typeof pessoas)[0],
    unidade_id: string,
    tipo: VinculoUnidade['tipo'],
    contrato_locacao_id: string | null = null,
    responsavel_vinculo_id: string | null = null,
  ): VinculoUnidade => ({
    id: id('vinculo_unidade', chave),
    ...vigente,
    vinculo_condominio_id: pessoa.v.id,
    unidade_id,
    tipo,
    contrato_locacao_id,
    responsavel_vinculo_id,
  });
  const vDono101 = vinculo('dono-101', dono101, residida.id, 'proprietario_representante');
  const vDono102 = vinculo('dono-102', dono102, alugada.id, 'proprietario_representante');
  const vInquilino = vinculo('inquilino', inquilino, alugada.id, 'inquilino', contrato.id);
  const vDependente = vinculo(
    'dependente',
    dependente,
    alugada.id,
    'dependente',
    contrato.id,
    vInquilino.id,
  );
  const habilitar = (v: VinculoUnidade): HabilitacaoUnidade => ({
    id: id('habilitacao_unidade', v.id),
    ...vigente,
    unidade_id: v.unidade_id,
    vinculo_unidade_id: v.id,
    registrado_por_id: dono101.u.id,
  });

  return {
    usuarios: pessoas.map((p) => p.u),
    blocos,
    unidades: [residida, alugada, desocupada],
    portarias: comBlocos ? [principal, portariaB] : [principal],
    portariaBlocos: blocoB
      ? [{ ...doCondominio, portaria_id: portariaB.id, bloco_id: blocoB.id }]
      : [],
    vinculosCondominio: pessoas.map((p) => p.v),
    contratosLocacao: [contrato],
    versoesLocacao: [
      {
        id: id('versao_locacao', '102:1'),
        ...doCondominio,
        contrato_locacao_id: contrato.id,
        numero: 1,
        inicio_contratual: '2026-01-01',
        fim_contratual: '2028-07-01', // 30 meses; o último dia é 30/06/2028
        registrado_por_id: dono102.u.id,
        registrado_em: INSTANTE,
        motivo: null,
      },
    ],
    vinculosUnidade: [vDono101, vDono102, vInquilino, vDependente],
    episodiosMoradia: [vDono101, vInquilino, vDependente].map((v) => ({
      id: id('episodio_moradia', v.id),
      ...vigente,
      vinculo_unidade_id: v.id,
    })),
    habilitacoesUnidade: [habilitar(vDono101), habilitar(vInquilino)],
  } satisfies Partial<Manifesto>;
}

/**
 * Governança e funcionários de um condomínio (RM-21), sobre as pessoas de `moradores`: síndico
 * (o proprietário da 101 ou, com `profissional`, uma pessoa sem unidade), subsíndico (o
 * proprietário da 102), conselheiro sem unidade de referência, um funcionário próprio e um
 * terceirizado. Mandatos sem prazo, para o estado não mudar com o relógio. Com
 * `comSubstituicao`, uma substituição já encerrada. As listas saem sempre nesta ordem.
 */
export function governanca(
  cenario: string,
  cond: Condominio,
  base: ReturnType<typeof moradores>,
  { profissional = false, comSubstituicao = false } = {},
) {
  const id = (tipo: string, chave: string) => idDe(cenario, tipo, `${cond.id}:${chave}`);
  const doCondominio = { condominio_id: cond.id };
  const usuarios: Usuario[] = [];
  const vinculosCondominio: VinculoCondominio[] = [];
  const pessoa = (papel: string): VinculoCondominio => {
    const u = usuario(cenario, `${papel}.${cond.id.slice(0, 8)}`, {
      nome: `Pessoa Fictícia ${papel}`,
    });
    const v = {
      id: id('vinculo_condominio', papel),
      ...doCondominio,
      usuario_id: u.id,
      inicio: INSTANTE,
      fim: null,
    };
    usuarios.push(u);
    vinculosCondominio.push(v);
    return v;
  };
  const [dono101, dono102] = base.vinculosCondominio as [VinculoCondominio, VinculoCondominio];
  const [unidade101, unidade102] = base.unidades as [Unidade, Unidade];
  const vSindico = profissional ? pessoa('sindico-profissional') : dono101;

  const mandato = (
    v: VinculoCondominio,
    funcao: Mandato['funcao'],
    unidade_referencia_id: string | null,
  ): Mandato => ({
    id: id('mandato', funcao),
    ...doCondominio,
    vinculo_condominio_id: v.id,
    funcao,
    unidade_referencia_id,
    inicio: INSTANTE,
    fim: null,
    encerramento_motivo: null,
    registrado_por_id: vSindico.usuario_id,
  });
  const sindico = profissional
    ? mandato(vSindico, 'sindico_profissional', null)
    : mandato(vSindico, 'sindico_morador', unidade101.id);
  const subsindico = mandato(dono102, 'subsindico', unidade102.id);
  const conselheiro = mandato(pessoa('conselheiro'), 'conselho_fiscal', null);

  const funcionario = (papel: string, setor: string, empresa_nome: string | null): Funcionario => ({
    id: id('funcionario', papel),
    ...doCondominio,
    vinculo_condominio_id: pessoa(papel).id,
    setor,
    empresa_nome,
    admitido_em: '2026-01-01',
    desligado_em: null,
  });
  const funcionarios = [
    funcionario('porteiro', 'Portaria', null),
    funcionario('limpeza', 'Limpeza', 'Empresa Fictícia de Limpeza'),
  ];
  const substituicoes: Substituicao[] = comSubstituicao
    ? [
        {
          id: id('substituicao', '1'),
          ...doCondominio,
          mandato_sindico_id: sindico.id,
          mandato_subsindico_id: subsindico.id,
          inicio: '2026-03-01T00:00:00.000Z',
          fim_previsto: '2026-03-16T00:00:00.000Z',
          fim: '2026-03-14T12:00:00.000Z',
          ativado_por_id: vSindico.usuario_id,
          desativado_por_id: vSindico.usuario_id,
          motivo: 'Viagem (fictício)',
        },
      ]
    : [];

  return {
    usuarios,
    vinculosCondominio,
    mandatos: [sindico, subsindico, conselheiro],
    substituicoes,
    funcionarios,
  } satisfies Partial<Manifesto>;
}

/** Id da faixa carregada pela migration dos preços (RN 11). */
export function precoPlanoId(plano: 'essencial' | 'gestao_suporte', unidadesDe = 1): string {
  const h = createHash('md5')
    .update(`preco_plano:${plano}:${unidadesDe}:202612280002`)
    .digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/**
 * Plataforma (RM-22): dois Admins fictícios (E5; a revisão exige um segundo), uma pessoa do Suporte
 * e uma administradora com uma pessoa na equipe. Cada condomínio ganha a assinatura da primeira faixa
 * do plano da sua modalidade; o `com_administradora`, a administração; o `gestao_suporte`, a
 * autorização da pessoa do Suporte. As listas saem sempre nesta ordem.
 */
export function plataforma(cenario: string, condominios: Condominio[]) {
  const vigente = { inicio: INSTANTE, fim: null };
  const pessoa = (papel: string) => usuario(cenario, papel, { nome: `Pessoa Fictícia ${papel}` });
  const [admin, revisor, suporte, equipe] = [
    pessoa('admin'),
    pessoa('admin-revisor'),
    pessoa('suporte'),
    pessoa('equipe-administradora'),
  ];
  const atribuicao = (
    u: Usuario,
    papel: AtribuicaoPlataforma['papel'],
    concedente: Usuario | null,
  ): AtribuicaoPlataforma => ({
    id: idDe(cenario, 'atribuicao_plataforma', u.id),
    usuario_id: u.id,
    papel,
    ...vigente,
    concedente_usuario_id: concedente?.id ?? null,
    concedida_em: INSTANTE,
  });
  const atribuicaoSuporte = atribuicao(suporte, 'suporte', admin);
  const administradoraId = idDe(cenario, 'administradora', '1');
  const da = (modalidade: ModalidadeGestao) =>
    condominios.filter((c) => c.modalidade_gestao === modalidade);
  return {
    usuarios: [admin, revisor, suporte, equipe],
    administradoras: [
      {
        id: administradoraId,
        nome: 'Administradora Fictícia',
        documento_protegido: cnpjFicticio(administradoraId),
        encerrada_em: null,
      },
    ],
    usuariosAdministradora: [
      {
        id: idDe(cenario, 'usuario_administradora', equipe.id),
        administradora_id: administradoraId,
        usuario_id: equipe.id,
        ...vigente,
      },
    ],
    administracoes: da('com_administradora').map((c) => ({
      id: idDe(cenario, 'administracao_condominio', c.id),
      condominio_id: c.id,
      administradora_id: administradoraId,
      ...vigente,
    })),
    assinaturas: condominios.map((c) => ({
      id: idDe(cenario, 'assinatura_condominio', c.id),
      condominio_id: c.id,
      preco_plano_id: precoPlanoId(
        c.modalidade_gestao === 'gestao_suporte' ? 'gestao_suporte' : 'essencial',
      ),
      ...vigente,
      ciclo_dia: 10,
      valor_negociado_centavos: null,
      franquia_negociada: null,
    })),
    atribuicoesPlataforma: [
      atribuicao(admin, 'admin', null),
      atribuicao(revisor, 'admin', admin),
      atribuicaoSuporte,
    ],
    autorizacoesSuporte: da('gestao_suporte').map((c) => ({
      id: idDe(cenario, 'autorizacao_suporte', c.id),
      condominio_id: c.id,
      usuario_id: suporte.id,
      atribuicao_plataforma_id: atribuicaoSuporte.id,
      ...vigente,
      concedido_por_id: admin.id,
    })),
  } satisfies Partial<Manifesto>;
}

type Listas = Omit<Manifesto, 'cenario' | 'condominios'>;

/** Junta as listas de `moradores`, `governanca` e `plataforma` de vários condomínios num só manifesto. */
export function juntar(partes: Listas[]): Listas {
  const campos = new Set(partes.flatMap((p) => Object.keys(p) as (keyof Listas)[]));
  return Object.fromEntries(
    [...campos].map((c) => [c, partes.flatMap((p) => (p[c] ?? []) as unknown[])]),
  );
}

const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');

export type ResultadoCarga = 'carregado' | 'ja-pronto';

export async function carregarCenario(
  amb: Ambiente,
  manifesto: Manifesto,
  banco = amb.banco,
): Promise<ResultadoCarga> {
  exigirHostDescartavel(amb.host);
  const namespace = namespaceDoCenario(manifesto.cenario);
  const manifestoHash = sha256(JSON.stringify(manifesto));
  const listas = TABELAS.map(([tabela, campo, coluna = 'id']) => ({
    tabela: `condomifacil.${tabela}`,
    coluna,
    linhas: (manifesto[campo] ?? []) as unknown as Record<string, string>[],
  })).filter((l) => l.linhas.length > 0);
  const sql = conectar(amb, 'fixtures', banco);
  try {
    const [quem] = await sql<[{ usuario: string }]>`select current_user as usuario`;
    if (quem.usuario !== 'fixtures') throw new Error('A carga de fixtures exige o papel fixtures.');
    const marcado =
      await sql`select 1 from infra_local.banco_descartavel where banco = current_database()`.catch(
        () => [],
      );
    if (marcado.length !== 1)
      throw new Error(`Banco ${banco} não está marcado como descartável; carga recusada.`);

    return await sql.begin(async (tx) => {
      const estadoAtual = async () => {
        let h = '';
        for (const { tabela, coluna, linhas } of listas) {
          const [r] = await tx<[{ h: string }]>`
            select coalesce(md5(string_agg(row_to_json(c)::text, ',' order by row_to_json(c)::text)), '') as h
            from ${tx(tabela)} c where c.${tx(coluna)} = any(${linhas.map((l) => l[coluna]!)}::uuid[])`;
          h += `${tabela}:${r.h};`;
        }
        return h;
      };
      const [existente] = await tx<{ manifesto_hash: string; estado_hash: string | null }[]>`
        select manifesto_hash, estado_hash from infra_local.namespace_fixture
        where namespace = ${namespace} for update`;
      if (existente) {
        if (
          existente.manifesto_hash === manifestoHash &&
          existente.estado_hash === (await estadoAtual())
        ) {
          return 'ja-pronto' as const;
        }
        throw new Error(
          `Namespace do cenário "${manifesto.cenario}" já existe com outro manifesto ou estado alterado.`,
        );
      }
      await tx`insert into infra_local.namespace_fixture (namespace, cenario, manifesto_hash)
        values (${namespace}, ${manifesto.cenario}, ${manifestoHash})`;
      for (const { tabela, linhas } of listas) await tx`insert into ${tx(tabela)} ${tx(linhas)}`;
      await tx`update infra_local.namespace_fixture set estado_hash = ${await estadoAtual()}
        where namespace = ${namespace}`;
      return 'carregado' as const;
    });
  } finally {
    await sql.end();
  }
}
