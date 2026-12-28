import { useEffect, useState, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';
import {
  focusManager,
  MutationCache,
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import { ErroApi, ErroDeRede } from '../../infraestrutura/api/erros';
import { useSessao } from '../../modulos/acesso/SessaoProvider';

/** Posição do recurso na chave `[usuário, condomínio, unidade|escopo, papel, recurso, filtros]`. */
export const RECURSO_NA_CHAVE = 4;
export const PAPEL_NA_CHAVE = 3;
export const RECURSO_CONTEXTOS = 'contextos';
export const RECURSO_SUBSTITUICAO = 'substituicao';

const SEM_CONTEXTO = new Set(['VINCULO_INVALIDO', 'SEM_PERMISSAO', 'MODALIDADE_NAO_PERMITE_ACAO']);

function criar(): QueryClient {
  // O servidor é a autoridade: 403 de contexto manda reler os contextos.
  const aoFalhar = (erro: unknown) => {
    if (erro instanceof ErroApi && erro.status === 403 && SEM_CONTEXTO.has(erro.codigo)) {
      void cliente.invalidateQueries({
        predicate: (q) => q.queryKey[RECURSO_NA_CHAVE] === RECURSO_CONTEXTOS,
      });
    }
  };
  const cliente: QueryClient = new QueryClient({
    queryCache: new QueryCache({
      onError: (erro, consulta) => {
        if (consulta.queryKey[RECURSO_NA_CHAVE] !== RECURSO_CONTEXTOS) aoFalhar(erro);
      },
    }),
    mutationCache: new MutationCache({ onError: aoFalhar }),
    defaultOptions: {
      // `always`: sem rede a chamada falha com o texto de conexão em vez de ficar em espera.
      queries: {
        networkMode: 'always',
        // Só repete o que pode melhorar sozinho: rede e 5xx. Nunca 4xx.
        retry: (vezes, erro) =>
          vezes < 1 &&
          (erro instanceof ErroDeRede || (erro instanceof ErroApi && erro.status >= 500)),
      },
      mutations: { networkMode: 'always', retry: false },
    },
  });
  return cliente;
}

/** Cache de dados do servidor, só em memória; cai inteiro na saída e na sessão revogada. */
export function DadosProvider({ children }: { children: ReactNode }) {
  const { cliente: sessao } = useSessao();
  const [cliente] = useState(criar);

  useEffect(() => {
    const limpar = () => {
      void cliente.cancelQueries();
      cliente.clear();
    };
    const cancelarAssinatura = sessao.aoLimparSessao(limpar);
    return () => {
      cancelarAssinatura();
      limpar();
    };
  }, [sessao, cliente]);

  // Na web o TanStack Query já escuta a visibilidade da aba.
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const assinatura = AppState.addEventListener('change', (estado) =>
      focusManager.setFocused(estado === 'active'),
    );
    return () => assinatura?.remove();
  }, []);

  return <QueryClientProvider client={cliente}>{children}</QueryClientProvider>;
}
