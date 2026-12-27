# Provas de ponta a ponta do app web

App web exportado (Expo) contra a API NestJS e o PostgreSQL 17 reais, sem rede simulada (D39). Só dados fictícios.

## Rodar

```sh
pnpm install
pnpm --filter @condomifacil/api exec playwright install chromium   # uma vez
pnpm e2e                                                           # na raiz; aceita argumentos do Playwright
```

Precisa de Docker (PostgreSQL do `db/compose.yaml`, como no `db:instalar`). `pnpm e2e` recria o banco `condomifacil_e2e`, sobe a API de teste, exporta e serve a web, roda o Playwright, encerra o que iniciou e apaga o banco. O contêiner do PostgreSQL continua no ar. Fica fora do `pnpm check`.

| Variável | Padrão | Uso |
| --- | --- | --- |
| `E2E_API_PORT` | 47310 | porta da API de teste |
| `E2E_WEB_PORT` | 47311 | porta da web exportada |

Em falha, `dist/resultados/` guarda trace e captura de tela (`pnpm --filter @condomifacil/api exec playwright show-trace <arquivo>`); o log da API fica em `dist/api.log`. `dist/` é ignorado pelo Git.

## Peças

- `executar.ts`: orquestra a execução.
- `servidor.ts`: entrada só de teste da API (`ApiComBancoModule` e `configurarApp` reais, como `app_user` e `app_autenticacao`). Troca apenas `FONTE_PAPEL_ADMINISTRADORA`: é administradora a conta cujo id começa com o prefixo de `comum.ts` (em produção ninguém é até o RM-22).
- `fixtures.ts`: carga pelo papel `fixtures`; cada teste cria o próprio condomínio, então rodam em paralelo e em qualquer ordem.

Sem repetição local; no CI, uma, e o relatório marca o teste como `flaky`. Acessibilidade fica no axe das stories. Só Chromium; Android e iOS não são cobertos aqui.
