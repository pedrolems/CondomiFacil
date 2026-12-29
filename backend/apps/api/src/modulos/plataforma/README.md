# apps/api/src/modulos/plataforma

Núcleo do domínio plataforma. Outros módulos importam somente sua fachada index.ts.

Implementado (RM-22):

- `infra/papeis.ts`: fontes dos papéis de administradora e suporte (portas do módulo acesso).
- `aplicacao/plataforma.guard.ts`: `PlataformaGuard` e `ExigePlataforma` (`admin` ou `suporte`), com
  aceites e atribuição vigente lida a cada requisição.
- `aplicacao/`: serviços de condomínios, administradoras e equipes, e acesso de suporte.

Assinatura, transição de gestão e o restante seguem sem implementação. Fonte: docs/05-backend/01-backend.md, seção 3 e atualizações.
