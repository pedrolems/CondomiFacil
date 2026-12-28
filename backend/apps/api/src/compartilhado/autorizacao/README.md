# apps/api/src/compartilhado/autorizacao

Guards de versão, autenticação, contexto, perfil/papel e unidade; políticas contextuais por ação. Não importar módulos de domínio.

Pasta sem código: os guards implementados estão nos módulos `autenticacao` (`AutenticadoGuard`) e `acesso` (`ContextoGuard`, `Exige`, `AceitesGuard`), com papel lido a cada requisição, sem cache (E15, revista em 28/12/2026). Rota nova sem eles falha em `test/rotas-protegidas.test.ts`; revogação em outro canal se prova com `test/isolamento/apoio-revogacao.ts`.

Fonte: docs/05-backend/01-backend.md, seção 3 e atualizações.
