// RM-23: nenhuma rota da API nasce sem autorização. Percorre os controllers registrados nos módulos
// reais (metadados do Nest), sem banco. WebSocket e jobs não são controllers: ficam fora daqui.
import { Controller, Get, RequestMethod, UseGuards, type Type } from '@nestjs/common';
import { MetadataScanner, ModulesContainer } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { expect, test } from 'vitest';
import { ApiComBancoModule, ApiModule } from '../src/api.module.js';
import { ContextoGuard, Exige } from '../src/modulos/acesso/index.js';
import { ExigePlataforma, PlataformaGuard } from '../src/modulos/plataforma/index.js';
import { AutenticadoGuard, lerConfigAcesso } from '../src/modulos/autenticacao/index.js';

/**
 * Rotas que não passam por contexto e `Exige`, com os guards exatos de cada uma. Rota nova aqui é
 * decisão explícita; guard retirado ou rota que deixou de existir também falha.
 */
const EXCECOES: Record<string, string[]> = {
  // Pública: verificação de disponibilidade, sem banco (D5).
  'GET /v1/saude': [],
  // Públicas: são o próprio caminho para obter sessão (RN-CD-01 a 05); só o limite por IP.
  'POST /v1/acesso/codigo': ['LimitePorIpGuard'],
  'POST /v1/acesso/ativar': ['LimitePorIpGuard'],
  'POST /v1/acesso/entrar': ['LimitePorIpGuard'],
  'POST /v1/acesso/redefinir-senha': ['LimitePorIpGuard'],
  // Pública no sentido de não usar o access token: a credencial é o refresh token (ADR-007).
  'POST /v1/acesso/renovar': ['LimitePorIpGuard'],
  // Só autenticadas: encerrar a própria sessão e aceitar os documentos (liberadas do aceite pendente).
  'POST /v1/acesso/sair': ['LimitePorIpGuard', 'AutenticadoGuard'],
  'GET /v1/acesso/aceites': ['LimitePorIpGuard', 'AutenticadoGuard'],
  'POST /v1/acesso/aceites': ['LimitePorIpGuard', 'AutenticadoGuard'],
  // Só autenticadas: dados do próprio titular, sem condomínio no pedido.
  'GET /v1/eu': ['AutenticadoGuard'],
  'PATCH /v1/eu': ['AutenticadoGuard'],
  'GET /v1/eu/sessoes': ['AutenticadoGuard'],
  'DELETE /v1/eu/sessoes/:sessaoId': ['AutenticadoGuard'],
  'POST /v1/eu/senha': ['AutenticadoGuard'],
  // Lista os condomínios do titular: exige aceites, mas não há contexto a escolher ainda (C21-10).
  'GET /v1/eu/contextos': ['AutenticadoGuard', 'AceitesGuard'],
};

interface Rota {
  rota: string;
  guards: string[];
  papeis: number;
  plataforma: string | undefined;
}

/** Controllers de todos os módulos carregados, compilados sem abrir conexão. */
async function rotasDe(modulo: Parameters<typeof Test.createTestingModule>[0]): Promise<Rota[]> {
  const ref = await Test.createTestingModule(modulo).compile();
  const scanner = new MetadataScanner();
  const rotas: Rota[] = [];
  for (const m of ref.get(ModulesContainer).values()) {
    for (const { metatype } of m.controllers.values()) {
      const classe = metatype as Type;
      for (const nome of scanner.getAllMethodNames(classe.prototype as object)) {
        const metodo = (classe.prototype as Record<string, object>)[nome]!;
        const verbo = Reflect.getMetadata('method', metodo) as RequestMethod | undefined;
        if (verbo === undefined) continue;
        const guards = [classe, metodo].flatMap(
          (alvo) => (Reflect.getMetadata('__guards__', alvo) as Type[] | undefined) ?? [],
        );
        const regra = (Reflect.getMetadata('regra_de_acesso', metodo) ??
          Reflect.getMetadata('regra_de_acesso', classe)) as { papeis: unknown[] } | undefined;
        const plataforma = (Reflect.getMetadata('papel_plataforma', metodo) ??
          Reflect.getMetadata('papel_plataforma', classe)) as string | undefined;
        for (const base of [Reflect.getMetadata('path', classe) as string | string[]].flat()) {
          for (const fim of [Reflect.getMetadata('path', metodo) as string | string[]].flat()) {
            const caminho = `/${base}/${fim}`.replace(/\/+/g, '/').replace(/(.)\/$/, '$1');
            rotas.push({
              rota: `${RequestMethod[verbo]} ${caminho}`,
              guards: guards.map((g) => g.name),
              papeis: regra?.papeis.length ?? 0,
              plataforma,
            });
          }
        }
      }
    }
  }
  await ref.close();
  return rotas;
}

function desprotegidas(rotas: Rota[], excecoes: Record<string, string[]>): string[] {
  const falhas = Object.keys(excecoes)
    .filter((e) => !rotas.some((r) => r.rota === e))
    .map((e) => `${e}: exceção de rota que não existe`);
  for (const { rota, guards, papeis, plataforma } of rotas) {
    const esperados = excecoes[rota];
    if (esperados) {
      if (guards.join() !== esperados.join()) falhas.push(`${rota}: guards [${guards.join()}]`);
      continue;
    }
    const autentica = guards.indexOf(AutenticadoGuard.name);
    // /v1/plataforma não tem condomínio: atribuição de plataforma no lugar de contexto e papel.
    if (rota.includes(' /v1/plataforma/')) {
      if (autentica < 0 || guards.indexOf(PlataformaGuard.name) <= autentica || !plataforma) {
        falhas.push(`${rota}: guards [${guards.join()}], plataforma ${plataforma}`);
      }
      continue;
    }
    // A ordem importa: o ContextoGuard lê o titular que o AutenticadoGuard grava.
    if (autentica < 0 || guards.indexOf(ContextoGuard.name) <= autentica || !papeis) {
      falhas.push(`${rota}: guards [${guards.join()}], papéis exigidos ${papeis}`);
    }
  }
  return falhas;
}

const semBanco = { host: '127.0.0.1', port: 1, database: 'x', username: 'x', password: 'x' };
const api = () =>
  ApiComBancoModule.registrar({
    acesso: lerConfigAcesso({
      JWT_SIGNING_KEY: 'j'.repeat(40),
      IDENTITY_HMAC_KEY: 'h'.repeat(40),
      JWT_ISSUER: 'condomifacil-api-teste',
      JWT_AUDIENCE: 'condomifacil-app-teste',
      CORS_ALLOWED_ORIGINS: 'http://web.exemplo.test',
    }),
    banco: semBanco,
    bancoAutenticacao: semBanco,
    bancoVerificacao: semBanco,
  });

test('toda rota da API real exige sessão, contexto e papel, salvo as exceções', async () => {
  const rotas = await rotasDe({ imports: [api()] });
  expect(rotas.length).toBeGreaterThan(Object.keys(EXCECOES).length);
  expect(desprotegidas(rotas, EXCECOES)).toEqual([]);
  // A API sem banco só tem a saúde.
  const semBancoRotas = await rotasDe({ imports: [ApiModule] });
  expect(semBancoRotas.map((r) => r.rota)).toEqual(['GET /v1/saude']);
}, 30_000);

@Controller('v1/esquecida')
class SemProtecao {
  @Get('aberta')
  aberta() {}

  @Get('so-sessao')
  @UseGuards(AutenticadoGuard)
  soSessao() {}

  @Get('sem-papel')
  @UseGuards(AutenticadoGuard, ContextoGuard)
  semPapel() {}

  @Get('invertida')
  @UseGuards(ContextoGuard, AutenticadoGuard)
  @Exige({ papeis: ['sindico'] })
  invertida() {}

  @Get('certa')
  @UseGuards(AutenticadoGuard, ContextoGuard)
  @Exige({ papeis: ['sindico'] })
  certa() {}
}

@Controller('v1/plataforma/esquecida')
class SemProtecaoDaPlataforma {
  @Get('so-sessao')
  @UseGuards(AutenticadoGuard)
  soSessao() {}

  @Get('sem-papel')
  @UseGuards(AutenticadoGuard, PlataformaGuard)
  semPapel() {}

  @Get('invertida')
  @UseGuards(PlataformaGuard, AutenticadoGuard)
  @ExigePlataforma()
  invertida() {}

  @Get('guard-de-condominio')
  @UseGuards(AutenticadoGuard, ContextoGuard)
  @Exige({ papeis: ['sindico'] })
  deCondominio() {}

  @Get('certa')
  @UseGuards(AutenticadoGuard, PlataformaGuard)
  @ExigePlataforma()
  certa() {}
}

test('a trava acusa controller desprotegido e exceção que sobrou', async () => {
  const modulo = api();
  modulo.controllers!.push(SemProtecao, SemProtecaoDaPlataforma);
  const falhas = desprotegidas(await rotasDe({ imports: [modulo] }), {
    ...EXCECOES,
    'GET /v1/removida': [],
  });
  expect(falhas.map((f) => f.split(':')[0])).toEqual([
    'GET /v1/removida',
    'GET /v1/esquecida/aberta',
    'GET /v1/esquecida/so-sessao',
    'GET /v1/esquecida/sem-papel',
    'GET /v1/esquecida/invertida',
    'GET /v1/plataforma/esquecida/so-sessao',
    'GET /v1/plataforma/esquecida/sem-papel',
    'GET /v1/plataforma/esquecida/invertida',
    'GET /v1/plataforma/esquecida/guard-de-condominio',
  ]);
}, 30_000);
