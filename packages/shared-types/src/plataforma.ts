import type { esquemaPlataforma as EsquemaPlataforma } from './gerado/plataforma.esquema.js';
import * as validadores from './gerado/plataforma.validadores.js';
import { validar } from './validar.js';

export type {
  components as ComponentesPlataforma,
  operations as OperacoesPlataforma,
  paths as CaminhosPlataforma,
} from './gerado/plataforma.tipos.js';
export { esquemaPlataforma } from './gerado/plataforma.esquema.js';
export type { ResultadoValidacao } from './validar.js';

/** Valida contra um esquema do recorte: componente, `req_<operationId>` ou `res_<operationId>_<status>`. */
export function validarPlataforma(nome: keyof (typeof EsquemaPlataforma)['$defs'], dado: unknown) {
  return validar(validadores, nome, dado);
}
