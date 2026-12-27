# apps/api/src/interfaces/http/sindico

Borda HTTP do perfil: valida entrada, chama caso de uso pela fachada e monta DTO de resposta. Não conter regras de negócio; autorização contextual independente da pasta.

Implementado (RM-21): blocos, portarias e unidades (`estrutura.controller.ts`); `GET vinculos` e `POST pre-cadastros` (`pessoas.controller.ts`, limite de 20 pré-cadastros por minuto por usuário); morador habilitado, mudança, desocupação, retorno do proprietário e contratos de locação (`ocupacao.controller.ts`; cada pessoa de um contrato conta no mesmo limite); `GET funcionarios` e desligamento (`funcionarios.controller.ts`); `GET substituicao` (síndico e subsíndico), ativação e desativação (só o titular, `substituicao.controller.ts`), em todas as modalidades e fora de `/gestao`. Fonte: docs/05-backend/01-backend.md, seção 3 e atualizações.
