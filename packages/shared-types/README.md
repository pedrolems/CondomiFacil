# Contratos compartilhados

Pacote canônico de transporte da API e dos clientes. Decisão de Pedro em 14/11/2026, registrada no [ADR-015](../../docs/03-arquitetura/adr/015-workspaces-e-contratos-compartilhados.md).

Os contratos HTTP em `docs/05-backend/api/openapi/` são a fonte para gerar tipos TypeScript, esquemas de validação estrutural, estados e códigos públicos de erro. Mensagens de tempo real têm fonte em `docs/05-backend/api/asyncapi/tempo-real.yaml`. Não editar os artefatos gerados nem manter DTOs ou esquemas Zod manuais equivalentes. Esquemas HTTP e de eventos não se redefinem entre si: referenciar componentes comuns quando aplicável.

Gerador (prova P1, RM-12): `openapi-typescript` gera os tipos e `scripts/gerar.mjs` extrai o JSON Schema do mesmo contrato (OpenAPI de `comum.yaml` com seus `$ref` e AsyncAPI de `tempo-real.yaml`, lido pelo `@asyncapi/parser`); o Ajv valida em execução (`validarComum`, `validarEventoTempoReal`). Palavra-chave de esquema que os tipos não traduzem sem perda faz a geração falhar. Zod não é usado. Saída versionada em `src/gerado/`. Comandos: `pnpm --filter @condomifacil/shared-types gerar-contratos`, `verificar-contratos` (`git diff --exit-code` nos artefatos e falha se houver artefato fora do índice do Git), `typecheck`, `build`, `test`. A importação por Expo/Metro fica para o RM-13.

## Contratos por perfil (RM-21)

De `administradora.yaml`, `sindico.yaml`, `morador.yaml` e `proprietario-nao-residente.yaml` só entra o recorte listado em `PERFIS` (`scripts/gerar.mjs`): blocos, portarias, unidades, ocupação, vínculos, pré-cadastro, funcionários, contratos de locação (cadastro e encerramento), mandatos (só administradora), substituição e as consultas de condomínio e unidade do morador e do proprietário não residente. Ficam fora, por ora, o pré-cadastro em lote e a listagem e renovação de contratos. `comum.yaml` e o AsyncAPI entram inteiros; `plataforma.yaml` fica para o RM-22.

Cada perfil gera `src/gerado/<perfil>.{tipos,esquema,validadores}.ts` e é exposto só no seu subcaminho (`@condomifacil/shared-types/administradora`, `/sindico`, `/morador`, `/proprietario-nao-residente`), com `validar<Perfil>`, `esquema<Perfil>` e os tipos `Componentes<Perfil>`, `Operacoes<Perfil>` e `Caminhos<Perfil>`. O índice não os reexporta, para o app não carregar validadores que não usa. Os esquemas alcançados (inclusive de erro e os de `administradora.yaml` referenciados por `sindico.yaml`) são repetidos em cada perfil.

Para acrescentar uma operação, inclua o nome em `PERFIS` (em `CADASTRO`, sem prefixo, ela vale para administradora e síndico em autogestão) e rode `gerar-contratos`. Nome ausente do contrato faz a geração falhar.

DTOs de entrada e resposta por perfil pertencem ao contrato. Mapeadores de resposta ficam na borda HTTP; entidades, permissões, acesso a banco, parâmetros dinâmicos e regras de negócio ficam no servidor. O pacote não importa apps, NestJS, React Native ou segredos. Consumidores futuros declaram `@condomifacil/shared-types: workspace:*` em suas dependências reais.

O CI (RM-15) regenerará os artefatos com a ferramenta fixada e falhará se houver diferença não registrada (`verificar-contratos`); testes de conformidade verificarão requisições, respostas e eventos.
