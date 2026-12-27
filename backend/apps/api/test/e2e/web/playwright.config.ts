// Rodado por executar.ts ("pnpm e2e"), que sobe banco, API e web antes.
import { defineConfig, devices } from '@playwright/test';

const ci = Boolean(process.env.CI);

export default defineConfig({
  testDir: '.',
  testMatch: '*.e2e.ts',
  outputDir: 'dist/resultados',
  fullyParallel: true,
  forbidOnly: ci,
  workers: ci ? 2 : 4,
  // Sem repetição local, para não esconder instabilidade; no CI, uma, e o relatório marca "flaky".
  retries: ci ? 1 : 0,
  reporter: 'list',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  use: {
    ...devices['Desktop Chrome'],
    viewport: { width: 1280, height: 900 },
    baseURL: process.env.E2E_WEB_URL,
    locale: 'pt-BR',
    // O fuso do navegador não é o do condomínio de Manaus: as datas seguem o do condomínio.
    timezoneId: 'America/Sao_Paulo',
    actionTimeout: 10_000,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
});
