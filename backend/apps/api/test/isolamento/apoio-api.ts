// Apoio dos testes de banco da API: o código sob teste conecta sempre como app_user.
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import argon2 from 'argon2';
import request from 'supertest';
import { expect } from 'vitest';
import { conectar, senha } from '../../db/scripts/ambiente.js';
import { ApiComBancoModule, configurarApp } from '../../src/api.module.js';
import { lerConfig } from '../../src/compartilhado/config/config.js';
import { LoggerJson } from '../../src/compartilhado/logger/index.js';
import type { OpcoesDoBanco } from '../../src/compartilhado/tenant/index.js';
import type { ArmazenamentoDeObjetos } from '../../src/modulos/arquivos/index.js';
import { lerConfigAcesso } from '../../src/modulos/autenticacao/index.js';
import { amb, BANCO_TESTE, bancoMigrado } from './apoio.js';

/** Opções do app_user; `debug` recebe o texto de cada consulta que realmente é enviada ao servidor. */
export function opcoesApp(aoEnviar?: (texto: string) => void, max = 6): OpcoesDoBanco {
  return {
    host: amb.host,
    port: amb.porta,
    database: BANCO_TESTE,
    username: 'app_user',
    password: senha('app_user'),
    max,
    ...(aoEnviar ? { debug: (_c: number, texto: string) => aoEnviar(texto) } : {}),
  };
}

/** Só observação: superusuário ignora RLS para contar linhas de todos os condomínios. */
export const observador = () => conectar(amb, 'postgres', BANCO_TESTE);

export interface Pessoa {
  id: string;
  email: string;
  nome: string;
  token?: string;
}

const SENHA = 'senha-correta-123';

/** Banco próprio e descartável, a API real por cima dele e as pessoas fictícias que entram nela. */
export function ambienteDeApi(
  banco: string,
  aoLogar: (linha: string) => void = () => {},
  armazenamento?: ArmazenamentoDeObjetos,
) {
  const fx = conectar(amb, 'fixtures', banco);
  const su = conectar(amb, 'postgres', banco);
  let app: INestApplication;
  let hash: string;
  let n = 0;
  const proximo = () => ++n;

  async function iniciar(): Promise<INestApplication> {
    await bancoMigrado(banco, { marcar: true });
    hash = await argon2.hash(SENHA);
    const logger = new LoggerJson(aoLogar);
    const opcoes = (papel: 'app_user' | 'app_autenticacao' | 'app_verificacao') => ({
      ...opcoesApp(undefined, 4),
      database: banco,
      username: papel,
      password: senha(papel),
    });
    const modulo = ApiComBancoModule.registrar({
      acesso: lerConfigAcesso({
        JWT_SIGNING_KEY: 'j'.repeat(40),
        IDENTITY_HMAC_KEY: 'h'.repeat(40),
        JWT_ISSUER: 'condomifacil-api-teste',
        JWT_AUDIENCE: 'condomifacil-app-teste',
        CORS_ALLOWED_ORIGINS: 'http://web.exemplo.test',
        RATE_LIMIT_IP_PER_MIN: '10000',
        RATE_LIMIT_EMAIL_PER_MIN: '10000',
      }),
      banco: opcoes('app_user'),
      bancoAutenticacao: opcoes('app_autenticacao'),
      bancoVerificacao: opcoes('app_verificacao'),
      armazenamento,
      logger,
    });
    app = (await Test.createTestingModule({ imports: [modulo] }).compile()).createNestApplication();
    configurarApp(
      app,
      lerConfig({ APP_ENV: 'dev', PORT: '3000', CORS_ALLOWED_ORIGINS: 'http://web.exemplo.test' }),
      logger,
    );
    await app.init();
    return app;
  }

  async function fechar() {
    await app.close();
    await fx.end();
    await su.end();
  }

  async function pessoa(): Promise<Pessoa> {
    const i = proximo();
    const email = `pessoa${i}@exemplo.test`;
    const nome = `Pessoa Ficticia ${i}`;
    const [u] = await fx<{ id: string }[]>`
      insert into condomifacil.usuario (nome, email_normalizado, senha_hash, estado)
      values (${nome}, ${email}, ${hash}, 'ativo') returning id`;
    return { id: u!.id, email, nome };
  }

  async function atribuir(p: Pessoa, papel: 'admin', concedente: Pessoa | null) {
    const [a] = await fx<{ id: string }[]>`
      insert into condomifacil.atribuicao_plataforma
        (id, usuario_id, papel, inicio, concedente_usuario_id)
      values (gen_random_uuid(), ${p.id}, ${papel}, '2025-01-01T00:00:00Z',
        ${concedente?.id ?? null}) returning id`;
    return a!.id;
  }

  async function token(p: Pessoa) {
    if (!p.token) {
      const r = await request(app.getHttpServer())
        .post('/v1/acesso/entrar')
        .send({
          email: p.email,
          senha: SENHA,
          dispositivo: { identificador_instalacao: 'inst-teste-fixture', plataforma: 'android' },
        });
      expect(r.status).toBe(200);
      p.token = r.body.token_acesso as string;
    }
    return p.token;
  }

  return { fx, su, iniciar, fechar, proximo, pessoa, atribuir, token };
}
