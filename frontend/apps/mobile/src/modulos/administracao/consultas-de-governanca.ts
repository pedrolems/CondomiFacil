// Funcionários, contratos e mandatos: leitura.
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import type { ComponentesAdministradora } from '@condomifacil/shared-types/administradora';
import { lerPagina, todasAsPaginas } from '../../infraestrutura/api/paginas';
import {
  conferirCom,
  PAGINAS_DE_ESCOLHA,
  POR_PAGINA,
  useApi,
  type Painel,
  type Vinculo,
} from './consultas';

type Esq = ComponentesAdministradora['schemas'];
export type Contrato = Esq['ContratoLocacaoAdministradora'];
export type Funcionario = Esq['FuncionarioAdministradora'];
export type Mandato = Esq['MandatoAdministradora'];
export type EncerramentoDeMandato = Esq['EncerramentoMandatoAdministradora'];

export function useContratos(painel: Painel, unidadeId: string) {
  const { cliente, opcoes, chave, base } = useApi(painel);
  const conferir = conferirCom(painel, 'ContratoLocacaoAdministradora');
  return useQuery({
    queryKey: chave('contratos', unidadeId),
    queryFn: ({ signal }) =>
      todasAsPaginas(
        cliente,
        `${base}/contratos-de-locacao`,
        conferir<Contrato>,
        { unidade_id: unidadeId },
        opcoes(signal),
      ),
  });
}

export type FiltrosDeFuncionario = {
  busca?: string;
  setor?: string;
  ordenar: 'nome' | '-nome' | 'admitido_em' | '-admitido_em';
};

export function useFuncionarios(painel: Painel, filtros: FiltrosDeFuncionario) {
  const { cliente, opcoes, chave, base } = useApi(painel);
  const conferir = conferirCom(painel, 'FuncionarioAdministradora');
  return useInfiniteQuery({
    queryKey: chave('funcionarios', filtros),
    initialPageParam: null as string | null,
    queryFn: ({ pageParam, signal }) =>
      lerPagina(
        cliente,
        `${base}/funcionarios`,
        conferir<Funcionario>,
        { limite: POR_PAGINA, ...filtros, cursor: pageParam ?? undefined },
        opcoes(signal),
      ),
    getNextPageParam: (ultima) => ultima.proximo,
  });
}

export type FiltrosDeMandato = { funcao?: string; vigentes?: 'true' };

export function useMandatos(painel: Painel, filtros: FiltrosDeMandato) {
  const { cliente, opcoes, chave, base } = useApi(painel);
  const conferir = conferirCom(painel, 'MandatoAdministradora');
  return useInfiniteQuery({
    queryKey: chave('mandatos', filtros),
    initialPageParam: null as string | null,
    queryFn: ({ pageParam, signal }) =>
      lerPagina(
        cliente,
        `${base}/mandatos`,
        conferir<Mandato>,
        { limite: POR_PAGINA, ...filtros, cursor: pageParam ?? undefined },
        opcoes(signal),
      ),
    getNextPageParam: (ultima) => ultima.proximo,
  });
}

export function useTodasAsPessoas(painel: Painel) {
  const { cliente, opcoes, chave, base } = useApi(painel);
  const conferir = conferirCom(painel, 'VinculoAdministradora');
  return useQuery({
    queryKey: chave('pessoas-para-escolha'),
    queryFn: ({ signal }) =>
      todasAsPaginas(
        cliente,
        `${base}/vinculos`,
        conferir<Vinculo>,
        { limite: '100' },
        opcoes(signal),
        PAGINAS_DE_ESCOLHA,
      ),
  });
}
