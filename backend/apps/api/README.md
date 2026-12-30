# apps/api

Monólito modular NestJS com entradas API e worker. A pasta organiza, mas não concede acesso: guards, políticas contextuais e RLS ainda devem ser implementados.

Estrutura sem implementação. Fonte: docs/05-backend/01-backend.md, seção 3 e atualizações.

## Variáveis de banco para subir a API

`DATABASE_URL` (`app_user`), `DATABASE_AUTH_URL` (`app_autenticacao`) e, desde o RM-22, `DATABASE_VERIFICACAO_URL` (`app_verificacao`, senha `DB_SENHA_APP_VERIFICACAO` de `db/.env`). O worker só usa `DATABASE_URL`. Os comprovantes da verificação ficam em `.armazenamento/` (fora do Git; `ARMAZENAMENTO_DIR` troca a pasta), só com `APP_ENV=dev`. Modelo: `.env.example`.
