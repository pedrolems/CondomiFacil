// Dublê do expo-router para os testes de tela: registra a navegação em vez de executá-la.
import { createContext } from 'react';

export const mockRoteador: {
  push: jest.Mock;
  back: jest.Mock;
  replace: jest.Mock;
  titulo?: string;
} = { push: jest.fn(), back: jest.fn(), replace: jest.fn() };
export const mockParametros: Record<string, string> = {};
/** Parâmetros e foco de uma tela da pilha; sem provedor, valem os globais e a tela está em foco. */
export const TelaDaPilha = createContext<
  { parametros: Record<string, string>; emFoco: boolean } | undefined
>(undefined);
