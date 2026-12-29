# apps/api/src/interfaces/http/plataforma

Borda HTTP do perfil: valida entrada, chama caso de uso pela fachada e monta DTO de resposta. Não conter regras de negócio; autorização contextual independente da pasta.

Implementado (RM-22): condomínios, assinatura, transição de gestão, administradoras e equipes e acesso de suporte, em `/v1/plataforma`, sem
`X-Condominio-Id`. Toda rota usa `AutenticadoGuard`, `PlataformaGuard` e `ExigePlataforma`, nesta ordem
(cobrado por `test/rotas-protegidas.test.ts`). Fonte: docs/05-backend/01-backend.md, seção 3 e atualizações.
