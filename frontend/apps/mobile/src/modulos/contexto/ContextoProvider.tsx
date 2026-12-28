import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { validarComum } from '@condomifacil/shared-types';
import { useAvisar } from '../../compartilhado/provedores/AvisosProvider';
import {
  PAPEL_NA_CHAVE,
  RECURSO_CONTEXTOS,
  RECURSO_NA_CHAVE,
  RECURSO_SUBSTITUICAO,
} from '../../compartilhado/provedores/DadosProvider';
import { RespostaForaDoContrato } from '../../infraestrutura/api/erros';
import { todasAsPaginas } from '../../infraestrutura/api/paginas';
import { useSessao } from '../acesso/SessaoProvider';
import {
  acessoAoPainel,
  nomeDaOpcao,
  opcoesDosContextos,
  type Contexto,
  type Opcao,
} from './papeis';

type ValorDoContexto = {
  /** `undefined` enquanto carrega. */
  opcoes: Opcao[] | undefined;
  contextos: Contexto[] | undefined;
  ativa: Opcao | undefined;
  erro: unknown;
  recarregar: () => void;
  selecionar: (opcao: Opcao) => void;
  /** O papel de um mandato sumiu durante a sessão (UF 4.4). */
  perdaDeMandato: { condominioId: string; texto: string } | undefined;
};

const Ctx = createContext<ValorDoContexto | null>(null);

function conferirContexto(item: unknown): Contexto {
  if (!validarComum('ContextoComum', item).valido) {
    throw new RespostaForaDoContrato('corpo fora do contrato ContextoComum');
  }
  return item as Contexto;
}

/**
 * Cancela e apaga (a resposta atrasada não volta) o que veio de um papel que deixou de valer. Quem
 * perde só o acesso ao painel (fim da substituição) segue consultando a substituição.
 */
function descartarPerdidos(consultas: QueryClient, antes: Contexto, agora: Contexto | undefined) {
  const painel = acessoAoPainel(antes)?.papel;
  const semPainel = agora && acessoAoPainel(agora)?.papel !== painel ? painel : undefined;
  const filtro = {
    predicate: ({ queryKey: k }: { queryKey: readonly unknown[] }) => {
      const papel = k[PAPEL_NA_CHAVE];
      if (k[1] !== antes.condominio_id) return false;
      if (!agora) return true;
      if (papel === semPainel && k[RECURSO_NA_CHAVE] !== RECURSO_SUBSTITUICAO) return true;
      const tem = (c: Contexto) => c.papeis.some((p) => p.papel === papel);
      return tem(antes) && !tem(agora);
    },
  };
  void consultas.cancelQueries(filtro);
  consultas.removeQueries(filtro);
}

/** Condomínio, unidade e papéis do titular, só em memória; o servidor é a autoridade. */
export function ContextoProvider({ children }: { children: ReactNode }) {
  const { estado, cliente, perfil, erroDoPerfil, recarregarPerfil } = useSessao();
  const avisar = useAvisar();
  const consultas = useQueryClient();
  const [escolhida, setEscolhida] = useState<string>();
  const anterior = useRef<Opcao>(undefined);
  const contextosAnteriores = useRef<Contexto[]>(undefined);
  const [perdaDeMandato, setPerdaDeMandato] = useState<ValorDoContexto['perdaDeMandato']>();
  const liberada = estado.tipo === 'autenticada' && !estado.aceitesPendentes;

  const consulta = useQuery({
    queryKey: [perfil?.id, null, null, null, RECURSO_CONTEXTOS, null],
    enabled: liberada && Boolean(perfil),
    queryFn: ({ signal }) =>
      todasAsPaginas(cliente, '/v1/eu/contextos', conferirContexto, {}, { signal }),
  });
  const contextos = liberada ? consulta.data : undefined;
  const opcoes = useMemo(() => contextos && opcoesDosContextos(contextos), [contextos]);
  const ativa = opcoes?.find((o) => o.chave === escolhida) ?? opcoes?.[0];

  /** Cancela e apaga o que é de outro contexto; o condomínio do novo continua valendo. */
  const descartarOutros = useCallback(
    (o: Opcao) => {
      const unidade = o.unidade?.unidade_id ?? 'condominio';
      const filtro = {
        predicate: ({ queryKey: k }: { queryKey: readonly unknown[] }) =>
          k[RECURSO_NA_CHAVE] !== RECURSO_CONTEXTOS &&
          !(k[1] === o.contexto.condominio_id && (k[2] === unidade || k[2] === 'condominio')),
      };
      void consultas.cancelQueries(filtro);
      consultas.removeQueries(filtro);
    },
    [consultas],
  );

  const selecionar = useCallback(
    (o: Opcao) => {
      descartarOutros(o);
      // Escolha da pessoa não é perda de acesso.
      anterior.current = o;
      setEscolhida(o.chave);
    },
    [descartarOutros],
  );

  useEffect(() => {
    if (!opcoes) return;
    const antes = anterior.current;
    anterior.current = ativa;
    if (!antes || antes.chave === ativa?.chave || opcoes.some((o) => o.chave === antes.chave))
      return;
    if (ativa) descartarOutros(ativa);
    else
      consultas.removeQueries({
        predicate: (q) => q.queryKey[RECURSO_NA_CHAVE] !== RECURSO_CONTEXTOS,
      });
    setEscolhida(ativa?.chave);
    if (antes.unidade) avisar(`Você não tem mais acesso à unidade ${nomeDaOpcao(antes)}.`);
  }, [opcoes, ativa, avisar, consultas, descartarOutros]);

  // Papel perdido, com o condomínio continuando ou não: o que veio por ele é apagado (RM-23). Só o
  // mandato dá síndico, subsíndico e conselho: se um deles sumiu, o mandato acabou.
  useEffect(() => {
    if (!contextos) return;
    const antes = contextosAnteriores.current;
    contextosAnteriores.current = contextos;
    for (const c of antes ?? []) {
      const agora = contextos.find((x) => x.condominio_id === c.condominio_id);
      descartarPerdidos(consultas, c, agora);
      if (!agora) continue;
      const perdeu = (papel: string) =>
        c.papeis.some((p) => p.papel === papel) && !agora.papeis.some((p) => p.papel === papel);
      const texto = perdeu('sindico')
        ? 'Seu mandato de síndico foi encerrado.'
        : perdeu('subsindico') || perdeu('conselho_fiscal')
          ? 'Seu mandato foi encerrado.'
          : undefined;
      if (texto) {
        setPerdaDeMandato({ condominioId: c.condominio_id, texto });
        avisar(texto);
      }
    }
  }, [contextos, avisar, consultas]);

  useEffect(
    () =>
      cliente.aoLimparSessao(() => {
        contextosAnteriores.current = undefined;
        setPerdaDeMandato(undefined);
        anterior.current = undefined;
        setEscolhida(undefined);
      }),
    [cliente],
  );

  const recarregar = useCallback(() => {
    if (!perfil) recarregarPerfil();
    else void consulta.refetch();
  }, [perfil, recarregarPerfil, consulta]);
  const erro = opcoes ? undefined : (consulta.error ?? (perfil ? undefined : erroDoPerfil));

  const valor = useMemo(
    () => ({
      opcoes,
      contextos,
      ativa,
      erro: erro ?? undefined,
      recarregar,
      selecionar,
      perdaDeMandato,
    }),
    [opcoes, contextos, ativa, erro, recarregar, selecionar, perdaDeMandato],
  );
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export function useContexto(): ValorDoContexto {
  const valor = useContext(Ctx);
  if (!valor) throw new Error('useContexto precisa estar dentro de ContextoProvider.');
  return valor;
}
