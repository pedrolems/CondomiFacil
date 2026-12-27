import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryKey,
} from '@tanstack/react-query';
import {
  validarAdministradora,
  type ComponentesAdministradora,
} from '@condomifacil/shared-types/administradora';
import { validarSindico } from '@condomifacil/shared-types/sindico';
import { RECURSO_CONTEXTOS, RECURSO_NA_CHAVE } from '../../compartilhado/provedores/DadosProvider';
import type { OpcoesDaChamada } from '../../infraestrutura/api/cliente-sessao';
import { RespostaForaDoContrato } from '../../infraestrutura/api/erros';
import { lerPagina, todasAsPaginas } from '../../infraestrutura/api/paginas';
import { useSessao } from '../acesso/SessaoProvider';
import type { AcessoAoPainel } from '../contexto/papeis';

type Esq = ComponentesAdministradora['schemas'];
export type Unidade = Esq['UnidadeAdministradora'];
export type EntradaDeUnidade = Esq['UnidadeEntradaAdministradora'];
export type Vinculo = Esq['VinculoAdministradora'];
export type Bloco = Esq['BlocoAdministradora'];
export type PreCadastro = Esq['PreCadastroAdministradora'];

export type Painel = AcessoAoPainel & { condominioId: string; fuso: string };
/** O mínimo para chamar a API no condomínio; a substituição do síndico fica fora do painel. */
export type Destino = { condominioId: string; papel: Painel['papel']; prefixo: string };
export type Esquema = Parameters<typeof validarAdministradora>[0];

export type FiltrosDeUnidade = {
  busca?: string;
  bloco_id?: string;
  sem_bloco?: 'true';
  situacao_ocupacao?: string;
  ordenar: 'identificacao' | '-identificacao';
};
export type FiltrosDePessoa = { busca?: string; ordenar: 'nome' | '-nome' };

const POR_PAGINA = '25';
/** shortcut: listas de escolha leem no máximo 2.000 itens; além disso, busca no servidor. */
const PAGINAS_DE_ESCOLHA = 20;
export { PAGINAS_DE_ESCOLHA, POR_PAGINA };

/** As duas interfaces têm os mesmos esquemas; cada resposta é conferida pelo da sua. */
export function conferirCom(destino: Destino, nome: Esquema) {
  // O que só a administradora tem (mandatos) nunca é pedido pelo outro caminho.
  const validar = (
    destino.papel === 'administradora' ? validarAdministradora : validarSindico
  ) as typeof validarAdministradora;
  return <T>(dado: unknown): T => {
    if (!validar(nome, dado).valido) {
      throw new RespostaForaDoContrato(`corpo fora do contrato ${nome}`);
    }
    return dado as T;
  };
}

export function useApi(painel: Destino) {
  const { cliente, perfil } = useSessao();
  const opcoes = (signal?: AbortSignal, chave?: string): OpcoesDaChamada => ({
    cabecalhos: {
      'X-Condominio-Id': painel.condominioId,
      ...(chave && { 'Idempotency-Key': chave }),
    },
    signal,
  });
  const chave = (recurso: string, filtros: unknown = null): QueryKey => [
    perfil?.id,
    painel.condominioId,
    'condominio',
    painel.papel,
    recurso,
    filtros,
  ];
  return { cliente, opcoes, chave, base: painel.prefixo };
}

export function useUnidades(painel: Painel, filtros: FiltrosDeUnidade) {
  const { cliente, opcoes, chave, base } = useApi(painel);
  const conferir = conferirCom(painel, 'UnidadeAdministradora');
  return useInfiniteQuery({
    queryKey: chave('unidades', filtros),
    initialPageParam: null as string | null,
    queryFn: ({ pageParam, signal }) =>
      lerPagina(
        cliente,
        `${base}/unidades`,
        conferir<Unidade>,
        { limite: POR_PAGINA, ...filtros, cursor: pageParam ?? undefined },
        opcoes(signal),
      ),
    getNextPageParam: (ultima) => ultima.proximo,
  });
}

export function usePessoas(painel: Painel, filtros: FiltrosDePessoa) {
  const { cliente, opcoes, chave, base } = useApi(painel);
  const conferir = conferirCom(painel, 'VinculoAdministradora');
  return useInfiniteQuery({
    queryKey: chave('pessoas', filtros),
    initialPageParam: null as string | null,
    queryFn: ({ pageParam, signal }) =>
      lerPagina(
        cliente,
        `${base}/vinculos`,
        conferir<Vinculo>,
        { limite: POR_PAGINA, ...filtros, cursor: pageParam ?? undefined },
        opcoes(signal),
      ),
    getNextPageParam: (ultima) => ultima.proximo,
  });
}

export function useUnidade(painel: Painel, unidadeId: string) {
  const { cliente, opcoes, chave, base } = useApi(painel);
  const conferir = conferirCom(painel, 'UnidadeAdministradora');
  return useQuery({
    queryKey: chave('unidade', unidadeId),
    queryFn: async ({ signal }) =>
      conferir<Unidade>(
        await cliente.requisitar(
          'GET',
          `${base}/unidades/${encodeURIComponent(unidadeId)}`,
          undefined,
          opcoes(signal),
        ),
      ),
  });
}

export function useVinculosDaUnidade(painel: Painel, unidadeId: string | null) {
  const { cliente, opcoes, chave, base } = useApi(painel);
  const conferir = conferirCom(painel, 'VinculoAdministradora');
  return useQuery({
    queryKey: chave('vinculos-da-unidade', unidadeId),
    enabled: Boolean(unidadeId),
    queryFn: ({ signal }) =>
      todasAsPaginas(
        cliente,
        `${base}/vinculos`,
        conferir<Vinculo>,
        { unidade_id: unidadeId ?? undefined },
        opcoes(signal),
        PAGINAS_DE_ESCOLHA,
      ),
  });
}

export function useBlocos(painel: Painel) {
  const { cliente, opcoes, chave, base } = useApi(painel);
  const conferir = conferirCom(painel, 'BlocoAdministradora');
  return useQuery({
    queryKey: chave('blocos'),
    queryFn: ({ signal }) =>
      todasAsPaginas(cliente, `${base}/blocos`, conferir<Bloco>, {}, opcoes(signal)),
  });
}

export function useTodasAsUnidades(painel: Painel, ativo: boolean) {
  const { cliente, opcoes, chave, base } = useApi(painel);
  const conferir = conferirCom(painel, 'UnidadeAdministradora');
  return useQuery({
    queryKey: chave('unidades-para-escolha'),
    enabled: ativo,
    queryFn: ({ signal }) =>
      todasAsPaginas(
        cliente,
        `${base}/unidades`,
        conferir<Unidade>,
        { limite: '100' },
        opcoes(signal),
        PAGINAS_DE_ESCOLHA,
      ),
  });
}

/** Depois de gravar, tudo do condomínio pode ter mudado; os contextos também (papéis e unidades). */
export function useAtualizarDados(painel: Destino) {
  const consultas = useQueryClient();
  return () =>
    consultas.invalidateQueries({
      predicate: (q) =>
        q.queryKey[1] === painel.condominioId || q.queryKey[RECURSO_NA_CHAVE] === RECURSO_CONTEXTOS,
    });
}

/** Sem `id` cria (com `Idempotency-Key`, exigida pelo contrato); com `id` atualiza. */
export function useGravarUnidade(painel: Painel) {
  const { cliente, opcoes, base } = useApi(painel);
  const atualizar = useAtualizarDados(painel);
  const conferir = conferirCom(painel, 'UnidadeAdministradora');
  return useMutation({
    mutationFn: async (
      p: { corpo: EntradaDeUnidade } & ({ id: string } | { id?: undefined; chave: string }),
    ) =>
      conferir<Unidade>(
        p.id === undefined
          ? await cliente.requisitar(
              'POST',
              `${base}/unidades`,
              p.corpo,
              opcoes(undefined, p.chave),
            )
          : await cliente.requisitar(
              'PUT',
              `${base}/unidades/${encodeURIComponent(p.id)}`,
              p.corpo,
              opcoes(),
            ),
      ),
    onSuccess: atualizar,
  });
}

export function useDefinirHabilitado(painel: Painel, unidadeId: string) {
  const { cliente, opcoes, base } = useApi(painel);
  const atualizar = useAtualizarDados(painel);
  const conferir = conferirCom(painel, 'UnidadeAdministradora');
  return useMutation({
    mutationFn: async (vinculoUnidadeId: string) =>
      conferir<Unidade>(
        await cliente.requisitar(
          'PUT',
          `${base}/unidades/${encodeURIComponent(unidadeId)}/morador-habilitado`,
          { vinculo_unidade_id: vinculoUnidadeId },
          opcoes(),
        ),
      ),
    onSettled: atualizar,
  });
}

export function usePreCadastrar(painel: Painel) {
  const { cliente, opcoes, base } = useApi(painel);
  const atualizar = useAtualizarDados(painel);
  const conferir = conferirCom(painel, 'VinculoAdministradora');
  return useMutation({
    mutationFn: async ({ corpo, chave }: { corpo: PreCadastro; chave: string }) =>
      conferir<Vinculo>(
        await cliente.requisitar('POST', `${base}/pre-cadastros`, corpo, opcoes(undefined, chave)),
      ),
    onSuccess: atualizar,
  });
}
