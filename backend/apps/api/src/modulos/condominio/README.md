# apps/api/src/modulos/condominio

Núcleo do domínio condominio. Outros módulos importam somente sua fachada index.ts.

Implementado (RM-21): blocos, portarias e unidades em `aplicacao/estrutura.servico.ts`; listagem de vínculos e pré-cadastro em `aplicacao/pessoas.servico.ts`, com a conta achada ou criada pelo e-mail (`conta.ts`, D21) e a saída do inquilino depois da carência gravada na próxima ação sobre a unidade (`unidade-em-uso.ts`, D6); morador habilitado, mudança, desocupação e retorno em `aplicacao/ocupacao.servico.ts`; contratos de locação em `aplicacao/contratos.servico.ts`; listar e desligar funcionários em `aplicacao/funcionarios.servico.ts` (RN-CD-08); listar, registrar e encerrar mandatos em `aplicacao/mandatos.servico.ts` (RN-VO-15, D30, D31); convite de primeiro acesso em `eventos/`. Fonte: docs/05-backend/01-backend.md, seção 3 e atualizações.
