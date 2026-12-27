import { validarComum, type ComponentesComum } from '@condomifacil/shared-types';
import type { ClienteSessao, SessaoAberta } from '../../infraestrutura/api/cliente-sessao';
import { RespostaForaDoContrato } from '../../infraestrutura/api/erros';
import { todasAsPaginas } from '../../infraestrutura/api/paginas';

type Esquemas = ComponentesComum['schemas'];
export type Perfil = Esquemas['PerfilComum'];
export type TemaPreferido = Esquemas['TemaComum'];
export type DocumentoPendente = Esquemas['DocumentoPendenteComum'];
export type SessaoDoUsuario = Esquemas['SessaoComum'];
export type FinalidadeDoCodigo = Esquemas['PedirCodigoComum']['finalidade'];

type EsquemaComum = Parameters<typeof validarComum>[0];

/** Confere o corpo contra o esquema gerado; fora do contrato nunca chega à tela. */
function conferir<T>(nome: EsquemaComum, dado: unknown): T {
  if (!validarComum(nome, dado).valido)
    throw new RespostaForaDoContrato(`corpo fora do contrato ${nome}`);
  return dado as T;
}

/** Operações de acesso do RM-20 (`comum.yaml`), uma por `operationId`. */
export function criarOperacoesDeAcesso(cliente: ClienteSessao) {
  return {
    /** comumPedirCodigo */
    async pedirCodigo(email: string, finalidade: FinalidadeDoCodigo) {
      const dados = await cliente.publica('POST', '/v1/acesso/codigo', { email, finalidade });
      return conferir<Esquemas['RespostaCodigoComum']>('RespostaCodigoComum', dados);
    },
    /** comumAtivar */
    ativar: (email: string, codigo: string, novaSenha: string): Promise<SessaoAberta> =>
      cliente.abrirSessaoCom('/v1/acesso/ativar', { email, codigo, nova_senha: novaSenha }),
    /** comumEntrar */
    entrar: (email: string, senha: string): Promise<SessaoAberta> =>
      cliente.abrirSessaoCom('/v1/acesso/entrar', { email, senha }),
    /** comumRedefinirSenha */
    redefinirSenha: (email: string, codigo: string, novaSenha: string): Promise<SessaoAberta> =>
      cliente.abrirSessaoCom('/v1/acesso/redefinir-senha', {
        email,
        codigo,
        nova_senha: novaSenha,
      }),
    /** comumSair */
    sair: () => cliente.sair(),
    /** comumListarAceitesPendentes */
    listarAceitesPendentes: () =>
      todasAsPaginas(cliente, '/v1/acesso/aceites', (i) =>
        conferir<DocumentoPendente>('DocumentoPendenteComum', i),
      ),
    /** comumRegistrarAceites */
    async registrarAceites(documentoVersaoIds: string[]) {
      const dados = await cliente.requisitar('POST', '/v1/acesso/aceites', {
        documento_versao_ids: documentoVersaoIds,
      });
      return conferir<Esquemas['AceitesRegistradosComum']>('AceitesRegistradosComum', dados);
    },
    /** comumObterPerfil */
    async obterPerfil() {
      return conferir<Perfil>('PerfilComum', await cliente.requisitar('GET', '/v1/eu'));
    },
    /** comumAtualizarPerfil (tema) */
    async atualizarTema(tema: TemaPreferido) {
      const dados = await cliente.requisitar('PATCH', '/v1/eu', { tema_preferido: tema });
      return conferir<Perfil>('PerfilComum', dados);
    },
    /** comumListarSessoes */
    listarSessoes: () =>
      todasAsPaginas(cliente, '/v1/eu/sessoes', (i) => conferir<SessaoDoUsuario>('SessaoComum', i)),
    /** comumEncerrarSessao */
    async encerrarSessao(sessaoId: string) {
      await cliente.requisitar('DELETE', `/v1/eu/sessoes/${encodeURIComponent(sessaoId)}`);
    },
    /** comumTrocarSenha */
    async trocarSenha(senhaAtual: string, novaSenha: string) {
      await cliente.requisitar('POST', '/v1/eu/senha', {
        senha_atual: senhaAtual,
        nova_senha: novaSenha,
      });
    },
  };
}

export type OperacoesDeAcesso = ReturnType<typeof criarOperacoesDeAcesso>;
