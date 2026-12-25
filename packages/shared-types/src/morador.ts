import type { esquemaMorador as EsquemaMorador } from './gerado/morador.esquema.js';
import * as validadores from './gerado/morador.validadores.js';
import { validar } from './validar.js';

export type {
  components as ComponentesMorador,
  operations as OperacoesMorador,
  paths as CaminhosMorador,
} from './gerado/morador.tipos.js';
export { esquemaMorador } from './gerado/morador.esquema.js';
export type { ResultadoValidacao } from './validar.js';

/** Valida contra um esquema do recorte: componente, `req_<operationId>` ou `res_<operationId>_<status>`. */
export function validarMorador(nome: keyof (typeof EsquemaMorador)['$defs'], dado: unknown) {
  return validar(validadores, nome, dado);
}
