# apps/api/src/modulos/plataforma

Núcleo do domínio plataforma. Outros módulos importam somente sua fachada index.ts.

Implementado (RM-22):

- `infra/papeis.ts`: fontes dos papéis de administradora e suporte (portas do módulo acesso).
- `aplicacao/plataforma.guard.ts`: `PlataformaGuard` e `ExigePlataforma` (`admin` ou `suporte`), com
  aceites e atribuição vigente lida a cada requisição.
- `aplicacao/`: serviços de condomínios, administradoras e equipes, e acesso de suporte.

- `aplicacao/gestao.servico.ts`: transição de gestão (a única que troca modalidade, administradora e
  plano) e ajuste do valor e da franquia negociados, ambos valendo no ciclo seguinte quando mexem na
  assinatura.

O restante segue sem implementação. Fonte: docs/05-backend/01-backend.md, seção 3 e atualizações.
