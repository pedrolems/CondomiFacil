import type { esquemaAdministradora as EsquemaAdministradora } from './gerado/administradora.esquema.js';
import * as validadores from './gerado/administradora.validadores.js';
import { validar } from './validar.js';

export type {
  components as ComponentesAdministradora,
  operations as OperacoesAdministradora,
  paths as CaminhosAdministradora,
} from './gerado/administradora.tipos.js';
export { esquemaAdministradora } from './gerado/administradora.esquema.js';
export type { ResultadoValidacao } from './validar.js';

/** Valida contra um esquema do recorte: componente, `req_<operationId>` ou `res_<operationId>_<status>`. */
export function validarAdministradora(
  nome: keyof (typeof EsquemaAdministradora)['$defs'],
  dado: unknown,
) {
  return validar(validadores, nome, dado);
}
