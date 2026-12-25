import type { esquemaComum as EsquemaComum } from './gerado/comum.esquema.js';
import * as validadoresComum from './gerado/comum.validadores.js';
import { eventosTempoReal } from './gerado/tempo-real.esquema.js';
import * as validadoresTempoReal from './gerado/tempo-real.validadores.js';
import { validar, type ResultadoValidacao } from './validar.js';

export type {
  components as ComponentesComum,
  operations as OperacoesComum,
  paths as CaminhosComum,
} from './gerado/comum.tipos.js';
export type { components as ComponentesTempoReal } from './gerado/tempo-real.tipos.js';
export { esquemaComum } from './gerado/comum.esquema.js';
export { esquemaTempoReal, eventosTempoReal } from './gerado/tempo-real.esquema.js';

export type { ResultadoValidacao };

/** Valida contra um esquema do OpenAPI comum: componente, `req_<operationId>` ou `res_<operationId>_<status>`. */
export function validarComum(nome: keyof (typeof EsquemaComum)['$defs'], dado: unknown) {
  return validar(validadoresComum, nome, dado);
}

/** Valida a carga de um evento do canal de tempo real pelo nome do evento (ex.: `visitante.editado`). */
export function validarEventoTempoReal(evento: keyof typeof eventosTempoReal, dado: unknown) {
  return validar(validadoresTempoReal, eventosTempoReal[evento], dado);
}
