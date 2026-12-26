// Datas vindas do corpo. O Ajv já confere o formato; o ano é limitado porque as contas de dia e o
// banco não aceitam os extremos.
import { RegraDeNegocioViolada } from '../../../compartilhado/erros/index.js';
import { invalido } from './estrutura.servico.js';

const ANO = /^(19|2\d)\d\d-/;

export function data(campo: string, v: string): string {
  if (!ANO.test(v)) throw invalido(campo);
  return v;
}

export function instante(campo: string, v: string): Date {
  const d = new Date(v);
  if (!ANO.test(v) || Number.isNaN(d.getTime())) throw invalido(campo);
  return d;
}

export function recusarFuturo(futuro: boolean): void {
  if (futuro) {
    throw new RegraDeNegocioViolada('DATA_FUTURA_NAO_PERMITIDA', 'A data não pode ser futura.');
  }
}
