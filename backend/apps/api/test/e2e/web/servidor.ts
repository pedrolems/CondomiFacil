// Entrada SÓ DE TESTE da API para as provas de ponta a ponta: a API real (ApiComBancoModule e
// configurarApp) sobre o banco descartável, como app_user e app_autenticacao (a RLS vale). A única
// diferença da produção: a fonte do papel de administradora, que até o RM-22 nega a todos.
// Fica fora de src: main.api.ts não a alcança (tsconfig.build.json só compila src).
import { randomBytes } from 'node:crypto';
import { Test } from '@nestjs/testing';
import { carregarAmbiente, exigirHostDescartavel, senha } from '../../../db/scripts/ambiente.js';
import { ApiComBancoModule, configurarApp } from '../../../src/api.module.js';
import { lerConfig } from '../../../src/compartilhado/config/config.js';
import type { OpcoesDoBanco } from '../../../src/compartilhado/tenant/index.js';
import { FONTE_PAPEL_ADMINISTRADORA } from '../../../src/modulos/acesso/index.js';
import { lerConfigAcesso } from '../../../src/modulos/autenticacao/index.js';
import { BANCO_E2E, PREFIXO_DA_ADMINISTRADORA } from './comum.js';

const amb = carregarAmbiente();
exigirHostDescartavel(amb.host);
const porta = process.env.E2E_API_PORT as string;
const web = process.env.E2E_WEB_URL as string;

const opcoes = (papel: 'app_user' | 'app_autenticacao' | 'app_verificacao'): OpcoesDoBanco => ({
  host: amb.host,
  port: amb.porta,
  database: BANCO_E2E,
  username: papel,
  password: senha(papel),
  max: 5,
});

const modulo = ApiComBancoModule.registrar({
  // Chaves descartáveis, só em memória. Limites de taxa folgados: todos os testes vêm do mesmo IP.
  acesso: lerConfigAcesso({
    JWT_SIGNING_KEY: randomBytes(32).toString('hex'),
    IDENTITY_HMAC_KEY: randomBytes(32).toString('hex'),
    JWT_ISSUER: 'condomifacil-api-e2e',
    JWT_AUDIENCE: 'condomifacil-app-e2e',
    CORS_ALLOWED_ORIGINS: web,
    RATE_LIMIT_IP_PER_MIN: '10000',
    RATE_LIMIT_EMAIL_PER_MIN: '10000',
    RATE_LIMIT_PRE_CADASTRO_PER_MIN: '10000',
  }),
  banco: opcoes('app_user'),
  bancoAutenticacao: opcoes('app_autenticacao'),
  bancoVerificacao: opcoes('app_verificacao'),
});

const app = (
  await Test.createTestingModule({ imports: [modulo] })
    .overrideProvider(FONTE_PAPEL_ADMINISTRADORA)
    .useValue({
      ehDaAdministradora: (_tx: unknown, usuarioId: string) =>
        Promise.resolve(usuarioId.startsWith(PREFIXO_DA_ADMINISTRADORA)),
    })
    .compile()
).createNestApplication();
app.enableShutdownHooks();
configurarApp(app, lerConfig({ APP_ENV: 'dev', PORT: porta, CORS_ALLOWED_ORIGINS: web }));
await app.listen(Number(porta), '127.0.0.1');
