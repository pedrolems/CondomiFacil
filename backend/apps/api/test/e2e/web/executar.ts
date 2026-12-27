// "pnpm e2e": banco descartável, API de teste, web exportada e Playwright. Encerra só o que iniciou,
// também em falha. Argumentos extras vão para o `playwright test`.
import { spawn, type ChildProcess } from 'node:child_process';
import { createReadStream, existsSync, mkdirSync, openSync, statSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { carregarAmbiente, subirCompose } from '../../../db/scripts/ambiente.js';
import { provisionarPapeis } from '../../../db/scripts/provisionar.js';
import { bancoMigrado, removerBanco } from '../../isolamento/apoio.js';
import { BANCO_E2E } from './comum.js';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.resolve(AQUI, '../../../../../..');
const WEB = path.join(AQUI, 'dist/web');
const portaApi = Number(process.env.E2E_API_PORT || 47310);
const portaWeb = Number(process.env.E2E_WEB_PORT || 47311);
const urlApi = `http://127.0.0.1:${portaApi}`;
const urlWeb = `http://127.0.0.1:${portaWeb}`;
Object.assign(process.env, {
  DB_NOME: BANCO_E2E,
  E2E_API_PORT: String(portaApi),
  E2E_WEB_URL: urlWeb,
  EXPO_PUBLIC_API_URL: urlApi,
  EXPO_NO_TELEMETRY: '1',
});

const filhos = new Set<ChildProcess>();

function iniciar(comando: string, args: string[], cwd: string, log?: number): ChildProcess {
  // Grupo próprio: encerrar o filho leva junto o que ele tiver aberto.
  const p = spawn(comando, args, {
    cwd,
    stdio: log === undefined ? 'inherit' : ['ignore', log, log],
    detached: true,
  });
  filhos.add(p);
  p.on('exit', () => filhos.delete(p));
  return p;
}

function encerrar(p: ChildProcess) {
  if (p.exitCode !== null || p.signalCode !== null) return Promise.resolve();
  return new Promise<void>((resolve) => {
    const forcar = setTimeout(() => process.kill(-p.pid!, 'SIGKILL'), 5_000);
    p.once('exit', () => {
      clearTimeout(forcar);
      resolve();
    });
    process.kill(-p.pid!, 'SIGTERM');
  });
}

const codigoDe = (p: ChildProcess) =>
  new Promise<number>((resolve, reject) => {
    p.once('error', reject);
    p.once('exit', (c) => resolve(c ?? 1));
  });

async function exigir(comando: string, args: string[], cwd = RAIZ) {
  if ((await codigoDe(iniciar(comando, args, cwd))) !== 0) {
    throw new Error(`Falhou: ${comando} ${args.join(' ')}`);
  }
}

const escutar = (s: Server, porta: number) =>
  new Promise<void>((resolve, reject) => {
    s.once('error', () =>
      reject(
        new Error(
          `Porta ${porta} ocupada. Libere-a ou escolha outra em E2E_API_PORT/E2E_WEB_PORT.`,
        ),
      ),
    );
    s.listen(porta, '127.0.0.1', resolve);
  });
const fechar = (s: Server) =>
  new Promise<void>((resolve) => {
    s.close(() => resolve());
    s.closeAllConnections();
  });

const TIPOS: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.ttf': 'font/ttf',
};

/** Web exportada como SPA: caminho sem arquivo devolve o index.html. */
const servidorWeb = createServer((req, res) => {
  const caminho = path.normalize(new URL(req.url ?? '/', urlWeb).pathname);
  let arquivo = path.join(WEB, caminho);
  if (!arquivo.startsWith(WEB) || !existsSync(arquivo) || !statSync(arquivo).isFile()) {
    arquivo = path.join(WEB, 'index.html');
  }
  res.setHeader('Content-Type', TIPOS[path.extname(arquivo)] ?? 'application/octet-stream');
  createReadStream(arquivo).pipe(res);
});

async function apiNoAr(api: ChildProcess) {
  const limite = Date.now() + 60_000;
  while (Date.now() < limite) {
    if (api.exitCode !== null)
      throw new Error('A API de teste encerrou ao iniciar; veja test/e2e/web/dist/api.log.');
    if (
      await fetch(`${urlApi}/v1/saude`).then(
        (r) => r.ok,
        () => false,
      )
    )
      return;
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('A API de teste não respondeu em 60 s.');
}

let bancoCriado = false;
let limpando: Promise<void> | undefined;
const limpar = () =>
  (limpando ??= (async () => {
    await Promise.all([...filhos].map(encerrar));
    if (servidorWeb.listening) await fechar(servidorWeb);
    if (bancoCriado) await removerBanco(BANCO_E2E);
  })());
for (const sinal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(sinal, () => void limpar().finally(() => process.exit(1)));
}

async function principal(): Promise<number> {
  // Portas antes do banco: uma segunda execução simultânea para aqui, sem apagar o banco da primeira.
  const provaDaApi = createServer();
  await escutar(provaDaApi, portaApi);
  await fechar(provaDaApi);
  await escutar(servidorWeb, portaWeb);

  const amb = carregarAmbiente();
  if (amb.compose) await subirCompose();
  await provisionarPapeis(amb);
  bancoCriado = true;
  await bancoMigrado(BANCO_E2E);

  await exigir('pnpm', ['--filter', '@condomifacil/mobile^...', 'build']);
  // `--clear`: o cache do Metro guardaria a URL da API de outra execução.
  await exigir('pnpm', [
    '--filter',
    '@condomifacil/mobile',
    'exec',
    'expo',
    'export',
    '--platform',
    'web',
    '--clear',
    '--output-dir',
    WEB,
  ]);

  // O log da API (uma linha por requisição, sem dado pessoal) fica em arquivo, para não afogar o relatório.
  mkdirSync(path.join(AQUI, 'dist'), { recursive: true });
  const api = iniciar(
    process.execPath,
    ['--import', 'tsx', path.join(AQUI, 'servidor.ts')],
    AQUI,
    openSync(path.join(AQUI, 'dist/api.log'), 'w'),
  );
  await apiNoAr(api);

  const playwright = createRequire(import.meta.url).resolve('@playwright/test/cli');
  return codigoDe(
    iniciar(
      process.execPath,
      [playwright, 'test', '-c', path.join(AQUI, 'playwright.config.ts'), ...process.argv.slice(2)],
      AQUI,
    ),
  );
}

try {
  process.exitCode = await principal();
} catch (e) {
  console.error((e as Error).message);
  process.exitCode = 1;
} finally {
  await limpar();
}
