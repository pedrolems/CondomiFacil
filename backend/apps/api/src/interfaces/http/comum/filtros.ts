// Leitura dos parâmetros de consulta das listagens.
import { RequisicaoInvalida } from '../../../compartilhado/erros/index.js';
import { UUID } from '../../../compartilhado/uuid.js';
import { lerPaginacao } from './validacao.js';

const data = (v: string) => {
  const d = new Date(`${v}T00:00:00Z`);
  return /^(19|2\d)\d\d-\d\d-\d\d$/.test(v) && !Number.isNaN(d.getTime())
    ? d.toISOString().startsWith(v)
    : false;
};

export const FORMATOS = {
  uuid: (v: string) => UUID.test(v),
  data,
  texto: (v: string) => !v.includes('\0'),
  um:
    (...validos: string[]) =>
    (v: string) =>
      validos.includes(v),
  /** Um ou mais, separados por vírgula. */
  lista:
    (...validos: string[]) =>
    (v: string) =>
      v.split(',').every((x) => validos.includes(x)),
};

/** Paginação mais os filtros pedidos; todos os inválidos saem juntos no 400. */
export function lerFiltros<K extends string>(
  q: Record<string, unknown>,
  formatos: Record<K, (v: string) => boolean>,
): { limite: number; depoisDe?: string } & Partial<Record<K, string>> {
  const invalidos: string[] = [];
  const lidos: Record<string, string> = {};
  for (const [campo, valido] of Object.entries(formatos) as [K, (v: string) => boolean][]) {
    const v = q[campo];
    if (v === undefined) continue;
    if (typeof v === 'string' && valido(v)) lidos[campo] = v;
    else invalidos.push(campo);
  }
  if (invalidos.length) {
    throw new RequisicaoInvalida(
      invalidos.map((campo) => ({ campo, mensagem: 'Valor inválido.' })),
    );
  }
  return { ...lerPaginacao(q), ...(lidos as Partial<Record<K, string>>) };
}
