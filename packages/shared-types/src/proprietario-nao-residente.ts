import type { esquemaProprietarioNaoResidente as EsquemaProprietarioNaoResidente } from './gerado/proprietario-nao-residente.esquema.js';
import * as validadores from './gerado/proprietario-nao-residente.validadores.js';
import { validar } from './validar.js';

export type {
  components as ComponentesProprietarioNaoResidente,
  operations as OperacoesProprietarioNaoResidente,
  paths as CaminhosProprietarioNaoResidente,
} from './gerado/proprietario-nao-residente.tipos.js';
export { esquemaProprietarioNaoResidente } from './gerado/proprietario-nao-residente.esquema.js';
export type { ResultadoValidacao } from './validar.js';

/** Valida contra um esquema do recorte: componente, `req_<operationId>` ou `res_<operationId>_<status>`. */
export function validarProprietarioNaoResidente(
  nome: keyof (typeof EsquemaProprietarioNaoResidente)['$defs'],
  dado: unknown,
) {
  return validar(validadores, nome, dado);
}
