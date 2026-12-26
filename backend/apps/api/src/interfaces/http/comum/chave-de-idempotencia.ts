import type { Request } from 'express';
import { RequisicaoInvalida } from '../../../compartilhado/erros/index.js';

/** `Idempotency-Key` opcional (contrato: mínimo 1). O teto evita estourar a PK da guarda (500). */
export function lerChaveDeIdempotencia(req: Request): string | undefined {
  const v = req.headers['idempotency-key'];
  if (v === undefined) return undefined;
  if (typeof v === 'string' && v.length >= 1 && v.length <= 255) return v;
  throw new RequisicaoInvalida([{ campo: 'Idempotency-Key', mensagem: 'Valor inválido.' }]);
}
