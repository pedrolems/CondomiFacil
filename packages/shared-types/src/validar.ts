import type { ErrorObject } from 'ajv';

export type ResultadoValidacao = { valido: true } | { valido: false; erros: ErrorObject[] };

type Validador = ((dado: unknown) => boolean) & { errors?: ErrorObject[] | null };

// Validadores pré-compilados pelo Ajv na geração (modo standalone): nada compila em execução.
export function validar(validadores: object, nome: string, dado: unknown): ResultadoValidacao {
  const fn = (validadores as Record<string, Validador | undefined>)[nome];
  if (typeof fn !== 'function') throw new Error(`Esquema inexistente no contrato: ${nome}`);
  return fn(dado) ? { valido: true } : { valido: false, erros: fn.errors ?? [] };
}
