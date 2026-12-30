# apps/api/src/interfaces/http/administradora

Borda HTTP do perfil: valida entrada, chama caso de uso pela fachada e monta DTO de resposta. Não conter regras de negócio; autorização contextual independente da pasta.

Implementado (RM-21): blocos, portarias e unidades (`estrutura.controller.ts`); `GET vinculos` e `POST pre-cadastros` (`pessoas.controller.ts`, limite de 20 pré-cadastros por minuto por usuário); morador habilitado, mudança, desocupação, retorno do proprietário e contratos de locação (`ocupacao.controller.ts`; cada pessoa de um contrato conta no mesmo limite); `GET funcionarios` e desligamento (`funcionarios.controller.ts`); `GET` e `POST mandatos` e encerramento (`mandatos.controller.ts`); `GET substituicao`, ativação e desativação (`substituicao.controller.ts`). Implementado (RM-22): `GET solicitacoes-de-cadastro`, atendimento e recusa (`solicitacoes.controller.ts`, só na modalidade com administradora). Fonte: docs/05-backend/01-backend.md, seção 3 e atualizações.
