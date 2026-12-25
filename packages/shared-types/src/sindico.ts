import type { esquemaSindico as EsquemaSindico } from './gerado/sindico.esquema.js';
import * as validadores from './gerado/sindico.validadores.js';
import { validar } from './validar.js';

export type {
  components as ComponentesSindico,
  operations as OperacoesSindico,
  paths as CaminhosSindico,
} from './gerado/sindico.tipos.js';
export { esquemaSindico } from './gerado/sindico.esquema.js';
export type { ResultadoValidacao } from './validar.js';

/** Valida contra um esquema do recorte: componente, `req_<operationId>` ou `res_<operationId>_<status>`. */
export function validarSindico(nome: keyof (typeof EsquemaSindico)['$defs'], dado: unknown) {
  return validar(validadores, nome, dado);
}
