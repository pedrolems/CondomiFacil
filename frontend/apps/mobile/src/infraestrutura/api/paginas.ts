import type { ClienteSessao, OpcoesDaChamada } from './cliente-sessao';
import { RespostaForaDoContrato } from './erros';

export type Pagina<T> = { itens: T[]; proximo: string | null };

/** Uma página por cursor; `conferir` valida cada item contra o contrato. */
export async function lerPagina<T>(
  cliente: ClienteSessao,
  caminho: string,
  conferir: (item: unknown) => T,
  consulta: Record<string, string | undefined> = {},
  opcoes?: OpcoesDaChamada,
): Promise<Pagina<T>> {
  const query = Object.entries(consulta)
    .filter((par): par is [string, string] => Boolean(par[1]))
    .map(([nome, valor]) => `${nome}=${encodeURIComponent(valor)}`)
    .join('&');
  const dados = (await cliente.requisitar(
    'GET',
    query ? `${caminho}?${query}` : caminho,
    undefined,
    opcoes,
  )) as { dados?: unknown[]; paginacao?: { proximo_cursor?: string | null; tem_mais?: boolean } };
  if (!Array.isArray(dados?.dados) || !dados.paginacao) {
    throw new RespostaForaDoContrato('página fora do contrato');
  }
  const { proximo_cursor, tem_mais } = dados.paginacao;
  return { itens: dados.dados.map(conferir), proximo: tem_mais ? (proximo_cursor ?? null) : null };
}

/** Páginas por cursor até acabar; o teto evita laço sem fim. */
export async function todasAsPaginas<T>(
  cliente: ClienteSessao,
  caminho: string,
  conferir: (item: unknown) => T,
  consulta: Record<string, string | undefined> = {},
  opcoes?: OpcoesDaChamada,
  maximoDePaginas = 5,
): Promise<T[]> {
  const itens: T[] = [];
  let cursor: string | null = null;
  for (let n = 0; n < maximoDePaginas; n += 1) {
    const pagina: Pagina<T> = await lerPagina(
      cliente,
      caminho,
      conferir,
      { limite: '50', ...consulta, cursor: cursor ?? undefined },
      opcoes,
    );
    itens.push(...pagina.itens);
    cursor = pagina.proximo;
    if (!cursor) break;
  }
  return itens;
}
