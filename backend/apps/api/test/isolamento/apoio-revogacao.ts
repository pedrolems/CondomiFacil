// Prova reutilizável de revogação (E15 e E20, RM-23): vale para qualquer canal (HTTP, contexto e,
// quando existirem, arquivos, WebSocket, jobs e exportações). Sem cache: perde no acesso seguinte.
import { expect } from 'vitest';

export interface Canal<R> {
  nome: string;
  /** Sempre com a mesma credencial, obtida antes da revogação. */
  acessar: () => Promise<R>;
  permitido: R;
  negado: R;
  /** O que a tentativa negada não pode mudar. */
  estado?: () => Promise<unknown>;
}

/** Acessa cada canal, revoga uma vez e exige a negação já no acesso seguinte de cada um. */
export async function provarRevogacao<R>(
  revogar: () => Promise<unknown>,
  ...canais: Canal<R>[]
): Promise<void> {
  for (const c of canais) {
    expect(await c.acessar(), `${c.nome}: antes da revogação`).toEqual(c.permitido);
  }
  await revogar();
  for (const c of canais) {
    const estado = await c.estado?.();
    expect(await c.acessar(), `${c.nome}: depois da revogação`).toEqual(c.negado);
    expect(await c.estado?.(), `${c.nome}: a negação gravou algo`).toEqual(estado);
  }
}
