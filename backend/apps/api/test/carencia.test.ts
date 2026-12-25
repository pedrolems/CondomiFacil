import { expect, test } from 'vitest';
import { dentroDaCarencia } from '../src/modulos/acesso/dominio/carencia.js';

const em = (i: string) => new Date(i);

test('sem encerramento nem fim contratual não há prazo', () => {
  const sem = { encerradoEm: null, fimContratual: null };
  expect(dentroDaCarencia(em('2090-01-01T00:00:00Z'), 'UTC', sem, 0)).toBe(true);
});

test('carência zero: o fim contratual é exclusivo e o fuso é o do condomínio', () => {
  const fim = { encerradoEm: null, fimContratual: '2026-04-11' };
  // Tóquio (UTC+9): o dia 11/04 local começa às 15h UTC do dia 10.
  expect(dentroDaCarencia(em('2026-04-10T14:59:59.999Z'), 'Asia/Tokyo', fim, 0)).toBe(true);
  expect(dentroDaCarencia(em('2026-04-10T15:00:00Z'), 'Asia/Tokyo', fim, 0)).toBe(false);
});

test('encerramento depois do vencimento não amplia nem reabre', () => {
  // Contrato até 30/11 (exclusivo 01/12), encerrado em 03/12, carência 7: último acesso em 07/12.
  const fim = { encerradoEm: em('2026-12-04T00:00:00Z'), fimContratual: '2026-12-01' };
  expect(dentroDaCarencia(em('2026-12-07T23:59:59.999Z'), 'UTC', fim, 7)).toBe(true);
  expect(dentroDaCarencia(em('2026-12-08T00:00:00Z'), 'UTC', fim, 7)).toBe(false);
});
