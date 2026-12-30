import path from 'node:path';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ApiComBancoModule, configurarApp } from './api.module.js';
import { lerConfig } from './compartilhado/config/config.js';
import { armazenamentoLocal } from './integracoes/armazenamento/pasta-local.armazenamento.js';
import { lerConfigAcesso } from './modulos/autenticacao/index.js';

// DATABASE_URL é do app_user, DATABASE_AUTH_URL do app_autenticacao e DATABASE_VERIFICACAO_URL do
// app_verificacao (nunca do migrador nem dono).
function opcoesDoBanco(nome: string, invalidas: string[]) {
  try {
    const u = new URL(process.env[nome] ?? '');
    return {
      host: u.hostname,
      port: Number(u.port || 5432),
      database: u.pathname.slice(1),
      username: decodeURIComponent(u.username),
      password: decodeURIComponent(u.password),
    };
  } catch {
    invalidas.push(nome);
    return {};
  }
}

async function iniciar(): Promise<void> {
  let config, acesso;
  const invalidas: string[] = [];
  const banco = opcoesDoBanco('DATABASE_URL', invalidas);
  const bancoAutenticacao = opcoesDoBanco('DATABASE_AUTH_URL', invalidas);
  const bancoVerificacao = opcoesDoBanco('DATABASE_VERIFICACAO_URL', invalidas);
  try {
    config = lerConfig();
    acesso = lerConfigAcesso();
    if (invalidas.length > 0) {
      throw new Error(`Configuração inválida ou ausente: ${invalidas.join(', ')}`);
    }
  } catch (e) {
    console.error((e as Error).message);
    process.exit(1);
  }
  // Só em APP_ENV=dev. O padrão é a pasta da API (fora do Git), de onde quer que ela seja iniciada.
  const armazenamento = armazenamentoLocal(
    config.APP_ENV,
    path.resolve(process.env.ARMAZENAMENTO_DIR || `${import.meta.dirname}/../.armazenamento`),
  );
  const app = await NestFactory.create(
    ApiComBancoModule.registrar({
      acesso,
      banco,
      bancoAutenticacao,
      bancoVerificacao,
      armazenamento,
    }),
  );
  app.enableShutdownHooks();
  configurarApp(app, config);
  await app.listen(config.PORT);
}

void iniciar();
