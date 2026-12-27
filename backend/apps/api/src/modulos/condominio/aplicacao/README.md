# apps/api/src/modulos/condominio/aplicacao

Casos de uso que orquestram domínio e portas, sem importar infraestrutura.

`estrutura.servico.ts` (blocos, portarias, unidades), `pessoas.servico.ts` (vínculos e pré-cadastro), `ocupacao.servico.ts` (habilitado, mudança, desocupação, retorno), `contratos.servico.ts`, `consultas-do-titular.servico.ts` (só leitura), `conta.ts` (achar ou criar conta; serve também ao lote), `unidade-em-uso.ts` (bloqueio da unidade, D6, encerramentos e aberturas) e `datas.ts`. Fonte: docs/05-backend/01-backend.md, seção 3 e atualizações.
