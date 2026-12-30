# apps/api/src/modulos/plataforma

Núcleo do domínio plataforma. Outros módulos importam somente sua fachada index.ts.

Implementado (RM-22):

- `infra/papeis.ts`: fonte do papel de administradora (porta do módulo acesso).
- `aplicacao/plataforma.guard.ts`: `PlataformaGuard` e `ExigePlataforma` (Admin), com
  aceites e atribuição vigente lida a cada requisição.
- `aplicacao/`: serviços de condomínios e administradoras e equipes.

- `aplicacao/gestao.servico.ts`: transição de gestão (a única que troca modalidade e
  administradora; não mexe em plano nem preço) e ajuste do valor negociado, que vale no ciclo seguinte.

O restante segue sem implementação. Fonte: docs/05-backend/01-backend.md, seção 3 e atualizações.

- `aplicacao/verificacoes.servico.ts` (`VerificacaoModule`, só na API): pedidos e comprovantes, pela conexão do `app_verificacao`; o Admin interessado é recusado aqui, porque o banco o deixa ler.
