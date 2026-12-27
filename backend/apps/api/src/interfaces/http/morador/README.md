# apps/api/src/interfaces/http/morador

Borda HTTP do perfil: valida entrada, chama caso de uso pela fachada e monta DTO de resposta. Não conter regras de negócio; autorização contextual independente da pasta.

Implementado (RM-21): `GET condominio` e `GET unidade` (a unidade ativa, do cabeçalho `X-Unidade-Id`), em `consultas.controller.ts`. Fonte: docs/05-backend/01-backend.md, seção 3 e atualizações.
