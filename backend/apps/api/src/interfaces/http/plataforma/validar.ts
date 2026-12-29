import { validarPlataforma } from '@condomifacil/shared-types/plataforma';
import { validarCorpo } from '../comum/validacao.js';

export const validar = <T>(esquema: Parameters<typeof validarPlataforma>[0], corpo: unknown) =>
  validarCorpo<T, Parameters<typeof validarPlataforma>[0]>(esquema, corpo, validarPlataforma);
