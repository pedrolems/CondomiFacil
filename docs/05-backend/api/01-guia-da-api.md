# Guia da API — CondomiFacil

**Estado:** Proposta de 10/11/2026, atualizada em 30/12/2026 (códigos da verificação, decisão de Pedro); antes, 29/12/2026 (retirada do perfil Suporte, do plano Gestão + Suporte e da franquia de solicitações, decisão de Pedro); antes, 28/12/2026 (códigos, idempotência e comprovante do RM-22, seções 8, 9 e 11); antes, 27/12/2026 (posse marcada e substituição, D32, D33 e `SUBSTITUICAO_SEM_SINDICO`, seções 8 e 9; data de encerramento de mandato, D30, seção 8; datas e limite de pessoas do contrato de locação, seção 8 e seção 10; idempotência nas operações do RM-21, seção 9), em 26/12/2026 (textos de erro e o código `VINCULO_PROPRIETARIO_NAO_RESIDENTE` aprovados; limite de taxa do pré-cadastro, D25), em 25/12/2026 (contrato encerrado, datas retroativas e pré-cadastro, D15 a D19; contrato vencido e renovação depois da carência; códigos do RM-21 para data futura, bloco obrigatório e nome de bloco repetido, com textos aprovados; data futura no desligamento e encerramento anterior ao início do contrato), em 23/11/2026 (propostas de texto para `VINCULO_INVALIDO` e `CHAVE_DE_IDEMPOTENCIA_REUTILIZADA` e resposta de erro sem guarda na idempotência) e em 20/11/2026 (inclui o retry do refresh e a guarda de 24 h da idempotência), não aceita pelo Pedro. Este guia é a fonte única das convenções que os arquivos YAML de `openapi/` e `asyncapi/` seguem. Onde o texto diz **Proposta**, a escolha não vem de decisão do Pedro nem do PRD. Onde diz **Decisão do Pedro**, vem do pedido de 10/11/2026.

## Índice

1. [Estado e como ler](#1-estado-e-como-ler)
2. [Autenticação e sessão](#2-autenticação-e-sessão)
3. [Contexto e autorização](#3-contexto-e-autorização)
4. [Versionamento](#4-versionamento)
5. [Formatos](#5-formatos)
6. [Paginação](#6-paginação)
7. [Filtros e ordenação](#7-filtros-e-ordenação)
8. [Erros](#8-erros)
9. [Idempotência](#9-idempotência)
10. [Limite de taxa](#10-limite-de-taxa)
11. [Envio de arquivos](#11-envio-de-arquivos)
12. [Rastreabilidade](#12-rastreabilidade)

## 1. Estado e como ler

O contrato é escrito antes do código (design-first). Nada aqui existe em produção: não há backend, banco nem app (AGENTS.md).

| Item | Valor |
| --- | --- |
| Formato dos contratos | OpenAPI 3.1 (YAML) para HTTP; AsyncAPI 3.0 (YAML) para o Socket.IO |
| Um arquivo por quê | Um arquivo por pasta de interface do backend (`01-backend.md` 3.3), porque o DTO de resposta é por perfil (`01-backend.md` 3.4) |
| Componentes transversais | `openapi/componentes/comum.yaml` e `openapi/componentes/enums.yaml`, usados por `$ref` |
| Idioma | Português do Brasil em `summary`, `description`, nomes de campos e mensagens. Datas dd/mm/aaaa nos textos; ISO 8601 no corpo (seção 5) |
| Fontes | `01-backend.md` (3, 4, 5, 6), `01-arquitetura.md` (3.3 a 3.11), MER/DER (seção 4), PRD (RF, matriz da seção 3), regras de negócio, User Flows, seção 15 (UF 15), onde estão as mensagens de erro, e Design System, seção 13.4 (DS 13.4), de onde vêm os textos padrão, ADR-007 |

### Como escrever um arquivo de perfil

Quem escreve `openapi/<perfil>.yaml` segue as regras abaixo.

1. **Faça `$ref` para o que é transversal; não redefina.** Erro, paginação, cabeçalhos de contexto e respostas de erro vêm de `./componentes/comum.yaml`; estados vêm de `./componentes/enums.yaml`.

   ```yaml
   parameters:
     - $ref: './componentes/comum.yaml#/components/parameters/CondominioId'
     - $ref: './componentes/comum.yaml#/components/parameters/Limite'
   responses:
     '422':
       $ref: './componentes/comum.yaml#/components/responses/Erro422'
   components:
     securitySchemes:
       bearerJwt:
         $ref: './componentes/comum.yaml#/components/securitySchemes/bearerJwt'
   ```

2. **Componentes disponíveis** (nomes exatos):

   | Grupo | Nomes |
   | --- | --- |
   | `schemas` | `Erro`, `Paginacao`, `Uuid`, `DataHora`, `Data`, `Centavos` |
   | `parameters` | `CondominioId`, `UnidadeId`, `UnidadeIdObrigatorio`, `AppVersion`, `IdempotencyKey`, `Limite`, `Cursor`, `Ordenar` |
   | `headers` | `XRequestId`, `RetryAfter`, `Deprecation`, `Sunset` |
   | `responses` | `Erro400`, `Erro401`, `Erro403`, `Erro404`, `Erro409`, `Erro422`, `Erro426`, `Erro429`, `Erro500`, `Erro503` |
   | `securitySchemes` | `bearerJwt` |
   | `enums.yaml` | `EstadoReserva`, `EstadoVisita`, `EstadoEncomenda`, `EstadoEntregaEsperada`, `EstadoChamado`, `EstadoReclamacao`, `EstadoCobranca`, `EstadoLancamento`, `EstadoMesFinanceiro` |

   **Rotas de `comum/`.** Os prefixos sem perfil são `/v1/acesso/*`, `/v1/eu/*`, `/v1/arquivos/*`, `/v1/score`, `/v1/recursos`, `/v1/denuncias` e `/v1/notas-dos-setores` (seção 4). Todos, exceto `/v1/acesso/*` e `/v1/eu/*`, levam `X-Condominio-Id`. Exceção: `GET /v1/saude` (18/11/2026) não exige `Authorization` nem `X-Condominio-Id`. `/v1/sync` não é rota de `comum/`: fica em `openapi/sync.yaml`, interface própria (`01-backend.md` 3.3, decisão 6).

   **Qual cabeçalho de unidade usar.** `UnidadeIdObrigatorio` (`required: true`) nas operações de perfis com unidade (`morador`, `proprietario-nao-residente`) que dependem da unidade. `UnidadeId` (`required: false`) onde a unidade é opcional. Os dois são o mesmo cabeçalho `X-Unidade-Id`; não escreva "exige X-Unidade-Id" só na `description`, porque isso contradiz o `required: false` para geradores de cliente.

3. **`x-rastreabilidade` (por operação).** Extensão em cada operação: lista de IDs de origem, conferidos em `docs/01-produto/`. Operação sem ID de origem não entra no arquivo, com uma exceção: a operação cuja origem é um ADR ou a arquitetura (como renovar, sair, listar e encerrar sessões, em `comum.yaml`) fica com `x-rastreabilidade` vazia (`[]`), é marcada **Proposta** na `description` com a origem citada e entra em `x-lacunas`.

   ```yaml
   paths:
     /v1/morador/reservas:
       post:
         operationId: moradorCriarReserva
         x-rastreabilidade: [RF-RE-01, RN-RE-04, US-RE-01]
   ```

   Os prefixos aceitos são `RF-`, `RN-`, `US-` e `SEG-`. Não cite ID de memória: confira com busca em `docs/01-produto/`.

4. **`x-lacunas` (no nível raiz do documento).** Lista, no fim do arquivo, do que ficou sem fonte: limite, prazo, retenção ou campo que os docs não definem. A lacuna aparece como texto, nunca como número inventado.

   ```yaml
   x-lacunas:
     - Valor do limite de taxa por usuário: lacuna do guia (seção 10).
     - Retenção de arquivos de comprovante: lacuna (arquitetura 3.8).
   ```

5. **Nomes.** `operationId` em `camelCase` com prefixo do perfil (`moradorCriarReserva`, `portariaRegistrarEntrada`). Esquemas de DTO com sufixo do perfil (`ReservaMorador`, `ReclamacaoSindico`). Campos do corpo em `snake_case`, iguais às colunas do MER/DER quando houver (a API não renomeia).
6. **Exemplos só com dados fictícios.** Nenhum exemplo expõe identidade protegida: autor de reclamação, avaliador ou conteúdo de voto (ADR-009, ADR-010). A resposta de `/v1/acesso/codigo` é igual para e-mail cadastrado ou não (RN-CD-02).
7. **Dados de cartão nunca passam pela API** (SEG-12).
8. **Perfil Manutenção não ganha endpoints**: não está no PRD.

A validação roda a partir da raiz do repositório:

```
npx --yes @redocly/cli lint docs/05-backend/api/openapi/<arquivo>.yaml --config docs/05-backend/api/redocly.yaml
```

### Modelo de operação

Bloco de referência que os autores copiam e adaptam. Ele foi validado com o `lint` do `redocly.yaml`. O exemplo mostra uma lista (`GET`) e uma criação (`POST`); `ReservaMorador` e `CriarReservaMorador` são esquemas fictícios do próprio documento de perfil.

```yaml
openapi: 3.1.0
info:
  title: CondomiFacil API - interface do morador
  version: 0.1.0-proposta
tags:
  - name: reservas
    description: Áreas comuns, regras e reservas.
paths:
  /v1/morador/reservas:
    get:
      operationId: moradorListarReservas
      summary: Lista as reservas da unidade ativa
      description: Devolve as reservas da unidade, da mais recente para a mais antiga. Só a unidade ativa (RN-RE-03).
      tags: [reservas]
      security:
        - bearerJwt: []
      parameters:
        - $ref: './componentes/comum.yaml#/components/parameters/CondominioId'
        - $ref: './componentes/comum.yaml#/components/parameters/UnidadeId'
        - $ref: './componentes/comum.yaml#/components/parameters/AppVersion'
        - $ref: './componentes/comum.yaml#/components/parameters/Limite'
        - $ref: './componentes/comum.yaml#/components/parameters/Cursor'
        - name: estado
          in: query
          required: false
          description: Um ou mais estados, separados por vírgula.
          style: form
          explode: false
          schema:
            type: array
            items:
              $ref: './componentes/enums.yaml#/components/schemas/EstadoReserva'
          example: [confirmada, aguardando_pagamento]
        - name: de
          in: query
          required: false
          description: Data inicial, inclusive (aaaa-mm-dd).
          schema:
            $ref: './componentes/comum.yaml#/components/schemas/Data'
        - name: ate
          in: query
          required: false
          description: Data final, inclusive (aaaa-mm-dd).
          schema:
            $ref: './componentes/comum.yaml#/components/schemas/Data'
        - name: busca
          in: query
          required: false
          description: Texto livre, no nome da área.
          schema:
            type: string
        - name: ordenar
          in: query
          required: false
          description: Ordenação. Padrão `-criado_em`.
          schema:
            type: string
            enum: [criado_em, -criado_em, inicio, -inicio]
            default: -criado_em
      responses:
        '200':
          description: Página de reservas.
          headers:
            X-Request-Id:
              $ref: './componentes/comum.yaml#/components/headers/XRequestId'
          content:
            application/json:
              schema:
                type: object
                required: [dados, paginacao]
                properties:
                  dados:
                    type: array
                    items:
                      $ref: '#/components/schemas/ReservaMorador'
                  paginacao:
                    $ref: './componentes/comum.yaml#/components/schemas/Paginacao'
              example:
                dados:
                  - id: 3f6c1a52-8b1e-4d3a-9a0e-5c1d2b7e9f10
                    estado: confirmada
                paginacao:
                  proximo_cursor: null
                  tem_mais: false
        '400': {$ref: './componentes/comum.yaml#/components/responses/Erro400'}
        '401': {$ref: './componentes/comum.yaml#/components/responses/Erro401'}
        '403': {$ref: './componentes/comum.yaml#/components/responses/Erro403'}
        '426': {$ref: './componentes/comum.yaml#/components/responses/Erro426'}
        '429': {$ref: './componentes/comum.yaml#/components/responses/Erro429'}
        '500': {$ref: './componentes/comum.yaml#/components/responses/Erro500'}
        '503': {$ref: './componentes/comum.yaml#/components/responses/Erro503'}
      x-rastreabilidade: [RF-RE-01, RN-RE-03]
    post:
      operationId: moradorCriarReserva
      summary: Cria uma reserva
      description: Cria a reserva da área no horário pedido. Gratuita nasce `confirmada`; paga nasce `aguardando_pagamento` (RN-RE-02, RN-RE-03). Horário já ocupado responde 409 (RN-RE-04). O exemplo de 201 é de área gratuita.
      tags: [reservas]
      security:
        - bearerJwt: []
      parameters:
        - $ref: './componentes/comum.yaml#/components/parameters/CondominioId'
        - $ref: './componentes/comum.yaml#/components/parameters/UnidadeId'
        - $ref: './componentes/comum.yaml#/components/parameters/AppVersion'
        - $ref: './componentes/comum.yaml#/components/parameters/IdempotencyKey'
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/CriarReservaMorador'
            example:
              area_id: 7a1d3c55-0e2b-4c8f-b1a4-9d6e5f302b18
              inicio: '2026-11-20T18:00:00-03:00'
              fim: '2026-11-20T22:00:00-03:00'
      responses:
        '201':
          description: Reserva criada.
          headers:
            X-Request-Id:
              $ref: './componentes/comum.yaml#/components/headers/XRequestId'
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ReservaMorador'
              example:
                id: 3f6c1a52-8b1e-4d3a-9a0e-5c1d2b7e9f10
                estado: confirmada
        '400': {$ref: './componentes/comum.yaml#/components/responses/Erro400'}
        '401': {$ref: './componentes/comum.yaml#/components/responses/Erro401'}
        '403': {$ref: './componentes/comum.yaml#/components/responses/Erro403'}
        '409': {$ref: './componentes/comum.yaml#/components/responses/Erro409'}
        '422': {$ref: './componentes/comum.yaml#/components/responses/Erro422'}
        '426': {$ref: './componentes/comum.yaml#/components/responses/Erro426'}
        '429': {$ref: './componentes/comum.yaml#/components/responses/Erro429'}
        '500': {$ref: './componentes/comum.yaml#/components/responses/Erro500'}
        '503': {$ref: './componentes/comum.yaml#/components/responses/Erro503'}
      x-rastreabilidade: [RF-RE-01, RN-RE-04]
components:
  securitySchemes:
    bearerJwt:
      $ref: './componentes/comum.yaml#/components/securitySchemes/bearerJwt'
  schemas:
    ReservaMorador:
      type: object
      required: [id, estado]
      properties:
        id:
          $ref: './componentes/comum.yaml#/components/schemas/Uuid'
        estado:
          $ref: './componentes/enums.yaml#/components/schemas/EstadoReserva'
    CriarReservaMorador:
      type: object
      required: [area_id, inicio, fim]
      properties:
        area_id:
          $ref: './componentes/comum.yaml#/components/schemas/Uuid'
        inicio:
          $ref: './componentes/comum.yaml#/components/schemas/DataHora'
        fim:
          $ref: './componentes/comum.yaml#/components/schemas/DataHora'
x-lacunas:
  - Exemplo de lacuna: nada além do que as fontes dizem.
```

**Respostas de erro por operação.** Use o quadro para decidir quais `ErroNNN` referenciar.

| Resposta | Quando referenciar |
| --- | --- |
| `Erro401`, `Erro403`, `Erro426`, `Erro429`, `Erro500`, `Erro503` | Toda operação autenticada |
| `Erro400` | Quando a operação recebe entrada (corpo, parâmetro de consulta, filtro) |
| `Erro404` | Quando há identificador no caminho (`/{id}`) |
| `Erro409` e `Erro422` | Quando há regra de negócio ou conflito. Acrescente à resposta um exemplo com o código da regra do caso (seção 8) |

**Regras de forma.**

- Respostas `2xx` também declaram o cabeçalho `X-Request-Id` (`$ref` para `XRequestId`), como no modelo.
- Perfis usam só códigos de status explícitos (`'200'`, `'201'`, `'422'`). Nada de `2XX`, `4XX` nem `default`.
- A regra de lint de exemplo cobre só as respostas `200`, `201`, `202` e `203`. Outras `2xx` com corpo não são checadas pelo lint e devem ter exemplo mesmo assim.
- **Não use âncoras nem aliases YAML** (`&id001`, `*id001`). O reuso é só por `$ref` a `components`. Motivo: âncoras geradas por script fizeram a `description` de um campo vazar para dezenas de outros.
- O envelope de lista é `{ dados: array, paginacao: $ref Paginacao }`; recurso único vai sem envelope.

**Esquema de segurança.** O `security` de uma operação só enxerga esquemas declarados no próprio documento. Por isso cada arquivo de perfil declara `bearerJwt` em `components.securitySchemes` apontando para o comum:

```yaml
components:
  securitySchemes:
    bearerJwt:
      $ref: './componentes/comum.yaml#/components/securitySchemes/bearerJwt'
```

Essa forma foi conferida com o `lint` e valida; as operações usam `security: [{ bearerJwt: [] }]`.

## 2. Autenticação e sessão

**Decidido (PRD, regras de negócio):** ninguém se cadastra sozinho; o pré-cadastro é da administradora (RF-AD-01, RN-CD-01). Primeiro acesso por código de 6 dígitos enviado ao e-mail, válido por 15 minutos, 5 tentativas, reenvio após 60 segundos (o novo invalida o anterior), senha com no mínimo 8 caracteres, login pausado por 15 minutos a partir da 5ª senha errada, que já responde `429 ACESSO_PAUSADO`, e pedido e uso de código pausados por 24 horas após 10 códigos errados em 24 horas, com `429 CODIGO_PAUSADO` (RF-AC-01, RN-CD-02, SEG-04). A resposta de `POST /v1/acesso/codigo` é a mesma para e-mail cadastrado ou não.

**Proposta (ADR-007, arquitetura 3.3.1):**

| Item | Convenção |
| --- | --- |
| Cabeçalho | `Authorization: Bearer <JWT>` |
| Token de acesso | JWT assinado, 15 min, só com `sub` (usuário) e `sid` (sessão). **Sem papéis nem condomínios** |
| Refresh token | Opaco, aleatório, guardado como hash no banco, rotativo (cada uso gera outro; replay revoga a sessão inteira; retry após resposta perdida (decisão de Pedro em 20/11/2026, [ADR-007](../../03-arquitetura/adr/007-autorizacao-jwt-sem-papeis.md)): o refresh anterior vale uma única vez por 30 s, enquanto o sucessor ainda não foi usado; o cliente impede renovações simultâneas (single-flight por processo, trava entre abas na web e entre processos no app); risco aceito: nos 30 s um token roubado também renova; ainda não implementado, a prova fica para a fase 2. Renovação em `POST /v1/acesso/renovar` |
| Chaves | Identificador de chave (`kid`) para rotação sem derrubar sessões |
| App | Tokens no `expo-secure-store` |
| Web x app (decisão de Pedro em 24/11/2026; ADR-007 aceito com ressalvas em 20/11/2026) | O cabeçalho `X-CondomiFacil-Web: 1`, com `Origin` na lista de origens permitidas, indica web: o refresh token vai no cookie `rt` (`HttpOnly; Secure; SameSite=Lax; Path=/v1/acesso`) e nunca no corpo; o token de acesso fica só em memória. Sem o cabeçalho, o cliente é o app e o refresh vai no corpo. O mesmo sinal é a proteção CSRF: requisição web sem o cabeçalho, ou com `Origin` ausente, `null` ou de terceiro, recebe `403 ORIGEM_NAO_PERMITIDA` sem consumir o token. Usado em ativar, entrar, redefinir-senha, renovar e sair |
| Revogação | Tabela de sessões; sair da conta, troca de senha e exclusão LGPD revogam |
| Sessão expirada | `401` com `SESSAO_EXPIRADA`; o cliente volta ao login e depois à tela onde estava (UF 15) |

Substituído em 20/11/2026: a lacuna da tolerância da rotação do refresh em rede instável foi decidida por Pedro (alternativa B+E, 30 s, como na linha do refresh token acima; ADR-007); falta só a implementação e a prova na fase 2.

```mermaid
sequenceDiagram
    participant U as Usuário
    participant C as Cliente
    participant A as API
    participant M as E-mail
    U->>C: Informa e-mail
    C->>A: POST /v1/acesso/codigo
    A-->>C: 202 (mesma resposta exista ou não)
    A->>M: Envia código (se pré-cadastrado)
    U->>C: Código e nova senha
    C->>A: POST /v1/acesso/ativar
    A-->>C: token de acesso + refresh token
    C->>C: Guarda tokens no armazenamento seguro
    U->>C: Aceita termos e regimento (versão)
    C->>A: POST /v1/acesso/aceites
    Note over C,A: Token de acesso expira em 15 min
    C->>A: POST /v1/acesso/renovar (refresh token)
    A-->>C: novo token de acesso + novo refresh token
```

Os caminhos `/v1/acesso/codigo`, `/ativar`, `/entrar`, `/redefinir-senha`, `/renovar`, `/sair` e `/aceites`, e `/v1/eu/sessoes` e `/v1/eu/senha`, estão fixados (Pedro, 24/11/2026) e definidos em `openapi/comum.yaml`. `X-App-Version` e a versão mínima seguem lacuna, fora do RM-20.

Bloqueio por aceite pendente (RN-CD-03; Pedro, 24/11/2026): um guard no servidor recusa com `403 ACEITES_PENDENTES` todas as rotas de negócio enquanto houver aceite pendente. Ficam liberados `/v1/acesso/*` (inclusive aceites), `/v1/eu` (perfil e tema), `/v1/eu/sessoes*`, `/v1/eu/senha` e saúde; `/v1/eu/contextos` não está entre eles. Decidido por Pedro em 29/11/2026 (C21-10): a ordem das checagens é autenticação, aceites, contexto e papel, e o código é declarado em todas as operações de negócio do recorte do RM-21 pela resposta `Erro403AceitesPendentes`, que também traz `VINCULO_INVALIDO` e `SEM_PERMISSAO`. O guard é implementado no RM-21.

## 3. Contexto e autorização

Cadeia de guards do fluxo oficial de `01-backend.md` 4.1 (Proposta). A pasta organiza, não protege: a autorização é validada nos guards e na RLS, nunca pela pasta (`01-backend.md` 3.4).

| Etapa | O que faz | Resposta de recusa |
| --- | --- | --- |
| 1. Versão mínima | Compara `X-App-Version` com o mínimo | `426` |
| 2. Autenticação | JWT com `sub` e `sid`, sessão válida | `401` |
| 2b. Aceites pendentes | Há aceite de documento pendente (RN-CD-03); as rotas liberadas estão na seção 2 | `403` `ACEITES_PENDENTES` |
| 3. Contexto | Vínculo do usuário com `X-Condominio-Id` e `X-Unidade-Id` | `403` |
| 4. Perfil e papel por mandato | Papel efetivo naquele condomínio, hoje. A substituição do síndico é dado (RN-CD-12, RN-CD-28) | `403` |
| 5. Unidade | Dono do dado (por exemplo, situação financeira só a quem a SEG-17 permite) | `403` |
| 6. Validação | Esquema gerado do contrato em `shared-types` | `400` |
| 7. TenantContext | Transação com condomínio, usuário, unidade e papel; a RLS é a última barreira | `404` quando o recurso é de outro condomínio |

### Quais rotas levam cabeçalhos de contexto (Proposta)

| Grupo de rota | `Authorization` | `X-Condominio-Id` | `X-Unidade-Id` |
| --- | --- | --- | --- |
| `/v1/acesso/*` | Não, porque é antes do login (código, ativação, login, recuperação, renovação). Exceções conforme o caso: sair e aceites exigem sessão | Não | Não |
| `/v1/eu/*` (perfil próprio) | Sim | Não | Não |
| `GET /v1/saude` (estado da API, 18/11/2026) | Não (`security: []`), não recebe dados de condomínio | Não | Não |
| `/v1/arquivos/*`, `/v1/score`, `/v1/recursos`, `/v1/denuncias`, `/v1/notas-dos-setores`, `/v1/sync` | Sim | Sim | Conforme a operação |
| Perfis com unidade: `morador`, `proprietario-nao-residente`, e síndico, subsíndico e conselho fiscal quando agem como morador | Sim | Sim | Sim (`UnidadeIdObrigatorio`), nas operações de dono do dado por unidade |
| Demais perfis em funções de gestão (`sindico`, `conselho-fiscal`, `portaria`, `limpeza`, `administradora`, `plataforma`) | Sim | Sim (a administradora abre contexto por condomínio; a `plataforma` não abre, arquitetura 4.4) | Não |

Por isso o componente `CondominioId` é `required: true`: vale para as operações que o declaram, e as rotas dos dois primeiros grupos simplesmente não o referenciam. `UnidadeId` é a forma opcional (`required: false`); `UnidadeIdObrigatorio` é a forma obrigatória, para as operações que dependem da unidade. A operação escolhe um dos dois por `$ref`.

`X-Unidade-Id` de unidade sem vínculo do usuário, de outro condomínio ou inexistente responde `403 VINCULO_INVALIDO` com o mesmo corpo (decisão de Pedro em 29/11/2026, C21-11); só o recurso de outro condomínio, dentro do condomínio aberto, responde `404`. O 403 de `/v1/sindico/gestao/*` em condomínio com administradora é `MODALIDADE_NAO_PERMITE_ACAO` (RN-CD-06, RN-PL-08).

**Lacuna:** o comportamento quando `X-App-Version` falta não está definido (recusar com `426`, aceitar ou tratar como versão desconhecida). O componente `AppVersion` é opcional até o Pedro decidir.

Consequências para o contrato:

- O papel não vem no token. A mesma rota de `sindico` responde ou recusa conforme o papel efetivo: o subsíndico fora da substituição recebe `403` nas rotas que só valem em substituição, e cada operação diz isso na `description`.
- Recurso de outro condomínio responde `404`, indistinguível de "não existe", nunca `403` que confirme a existência (arquitetura 4.11).
- Esconder botão não é controle de acesso (UF 15): a API valida sempre.
- Webhooks e jobs não passam pelos guards de usuário; abrem o contexto a partir da cobrança referenciada ou do payload do job (`01-backend.md` 4.1). Por isso `/webhooks/...` fica fora do prefixo `/v1`.

## 4. Versionamento

**Proposta.**

| Tema | Convenção |
| --- | --- |
| Versão | Versão maior no caminho: `/v1`. Mudança compatível não cria versão |
| Rota obsoleta | Responde com os cabeçalhos `Deprecation` e `Sunset` (componentes `Deprecation` e `Sunset`) |
| Versão mínima do app | Cabeçalho `X-App-Version`; abaixo do mínimo, `426` com o texto "Atualize o app para continuar." |
| Webhooks | Fora do prefixo: `/webhooks/pagamentos/asaas` e `/webhooks/email/resend` |
| Caminhos | `/v1/<perfil>/<recurso>` com perfil igual à pasta de interface: `morador`, `sindico`, `conselho-fiscal`, `proprietario-nao-residente`, `portaria`, `limpeza`, `administradora`, `plataforma`. Sem prefixo de perfil para o que é de `comum/`: `/v1/acesso/*`, `/v1/eu/*`, `/v1/arquivos/*`, `/v1/score`, `/v1/recursos`, `/v1/denuncias`, `/v1/notas-dos-setores` (conforme `openapi/comum.yaml`) e `/v1/sync`. Todas, exceto `/v1/acesso/*` e `/v1/eu/*`, levam `X-Condominio-Id`. Recursos em `kebab-case`, no plural, sem acento |

Lacuna: a política de versão mínima do app (qual número, por quanto tempo, como o cliente é avisado antes do `426`) não está definida nos docs.

## 5. Formatos

**Proposta.**

| Tema | Convenção |
| --- | --- |
| Corpo | JSON, campos em `snake_case` |
| Identificadores | UUID (esquema `Uuid`) |
| Data e hora | ISO 8601 com deslocamento de fuso, por exemplo `2026-11-10T14:30:00-03:00` (esquema `DataHora`) |
| Data | ISO 8601 sem hora, `2026-11-10` (esquema `Data`). Nos textos de interface vale dd/mm/aaaa |
| Datas contratuais e de admissão | `Data` no fuso do condomínio (`condominio.fuso_horario`, E3). O fim contratual é inclusivo na API e guardado como fim exclusivo, na convenção `[inicio, fim)`; a vigência de morador, mandato e substituição usa `DataHora` (decisão de Pedro em 29/11/2026, C21-13) |
| Dinheiro | Inteiro em centavos, sufixo `_centavos` (esquema `Centavos`). R$ 150,00 é `15000` |
| Estados | Códigos de `enums.yaml`, sem acento, que correspondem aos nomes oficiais das regras de negócio; os códigos não são novos estados |
| Recurso único | Sem envelope |
| Lista | Com envelope `dados` e `paginacao` (seção 6) |
| Cabeçalhos de contexto | `X-Condominio-Id`, `X-Unidade-Id` (UUID) |
| Rastreio | `X-Request-Id` devolvido em toda resposta e repetido em `request_id` do erro |

Tempo real: Socket.IO, token no handshake, salas `c:{condominio_id}:portaria:{portaria_id}` definidas pelo servidor, eventos com dados mínimos. O contrato fica em `asyncapi/tempo-real.yaml`.

## 6. Paginação

**Proposta.** Por cursor opaco: `?limite=20&cursor=...`. Padrão 20, máximo 100 (parâmetros `Limite` e `Cursor`).

```json
{
  "dados": [ { "id": "3f6c1a52-8b1e-4d3a-9a0e-5c1d2b7e9f10" } ],
  "paginacao": { "proximo_cursor": "eyJpZCI6IjNmNmMxYTUyIn0", "tem_mais": true }
}
```

- O cursor é opaco: o cliente devolve o valor recebido sem interpretar nem montar.
- Na última página, `proximo_cursor` é nulo e `tem_mais` é `false`.
- `limite` acima de 100 responde `400` (Proposta).

## 7. Filtros e ordenação

**Proposta.** Parâmetros de consulta simples.

| Parâmetro | Uso |
| --- | --- |
| `estado=a,b` | Um ou mais estados, separados por vírgula, com os códigos de `enums.yaml` |
| `de=` e `ate=` | Datas (`aaaa-mm-dd`), intervalo inclusivo |
| `busca=` | Texto livre, nos campos que a operação declarar |
| `ordenar=campo` ou `ordenar=-campo` | Crescente ou decrescente, **só nos campos listados em cada operação** |

Cada operação de lista declara os filtros e os campos de `ordenar` que aceita. Campo fora da lista responde `400` com `REQUISICAO_INVALIDA`.

**Como declarar (regra para os arquivos de perfil).**

- `Limite` e `Cursor` vêm por `$ref` de `comum.yaml`.
- Os filtros (`estado`, `de`, `ate`, `busca`) são parâmetros declarados inline na operação, porque cada operação aceita os seus.
- Filtro de vários valores usa a forma fixa `style: form`, `explode: false` e `schema` do tipo `array` com `items` em `$ref` para o enum de `enums.yaml`. Assim `estado=confirmada,aguardando_pagamento` é um único parâmetro.
- `ordenar` é declarado **inline** com `enum` dos valores aceitos (por exemplo `criado_em` e `-criado_em`). O componente `Ordenar` de `comum.yaml` fica só para o caso sem restrição de campos.

```yaml
get:
  operationId: moradorListarReservas
  summary: Lista as reservas da unidade ativa
  tags: [reservas]
  security:
    - bearerJwt: []
  parameters:
    - $ref: './componentes/comum.yaml#/components/parameters/CondominioId'
    - $ref: './componentes/comum.yaml#/components/parameters/UnidadeId'
    - $ref: './componentes/comum.yaml#/components/parameters/Limite'
    - $ref: './componentes/comum.yaml#/components/parameters/Cursor'
    - name: estado
      in: query
      required: false
      description: Um ou mais estados, separados por vírgula.
      style: form
      explode: false
      schema:
        type: array
        items:
          $ref: './componentes/enums.yaml#/components/schemas/EstadoReserva'
    - name: de
      in: query
      required: false
      description: Data inicial, inclusive (aaaa-mm-dd).
      schema:
        $ref: './componentes/comum.yaml#/components/schemas/Data'
    - name: ate
      in: query
      required: false
      description: Data final, inclusive (aaaa-mm-dd).
      schema:
        $ref: './componentes/comum.yaml#/components/schemas/Data'
    - name: busca
      in: query
      required: false
      description: Texto livre, no nome da área.
      schema:
        type: string
    - name: ordenar
      in: query
      required: false
      description: Ordenação. Padrão `-criado_em`.
      schema:
        type: string
        enum: [criado_em, -criado_em, inicio, -inicio]
        default: -criado_em
```

A operação completa, com respostas, está no "Modelo de operação" da seção 1.

Listas com ordem definida pelas regras de negócio mantêm essa ordem como padrão (por exemplo, chamados: abertos antes dos concluídos, depois urgência alta, média e leve, depois o mais antigo, RN-CH-13).

## 8. Erros

Formato único (Proposta; `01-backend.md` 4.5):

```json
{
  "codigo": "SESSAO_EXPIRADA",
  "mensagem": "Por segurança, entre de novo na sua conta.",
  "detalhes": [],
  "request_id": "req_01JD9ZQ3K8M2T7V5W0X4Y6A1BC"
}
```

`detalhes` é opcional. O cliente decide por `codigo`, não por `mensagem`. O erro nunca devolve corpo de reclamação, avaliação ou voto (ADR-010).

### Códigos HTTP

| Situação | HTTP | Origem |
| --- | --- | --- |
| Entrada inválida | `400` | Validação estrutural pelo contrato |
| Sessão expirada ou inválida | `401` | Guard de autenticação |
| Sem vínculo com o condomínio ou a unidade; sem permissão para o papel efetivo | `403` | Guards de contexto, papel e unidade |
| Recurso inexistente ou de outro condomínio | `404` | Indistinguíveis (arquitetura 4.11) |
| Conflito (horário já reservado, dado alterado por outra pessoa, voto repetido, transição de estado não permitida) | `409` | RN-RE-04, RN-VO-01, `EXCLUDE` no banco; voto repetido e transição de estado: decisão de Pedro em 16/11/2026 |
| Regra de negócio violada sem conflito de estado | `422` | Erro de domínio (decisão de Pedro em 16/11/2026: `422` fica para regra violada que não é conflito de estado) |
| Versão do app abaixo do mínimo | `426` | Guard de versão |
| Limite de taxa excedido | `429` | Com `Retry-After` |
| Erro do servidor | `500` | Enviado ao Sentry com dados filtrados |
| Serviço indisponível | `503` | |

### Valores de `codigo` transversais (Proposta)

Em `SNAKE_MAIUSCULO`, definidos no contrato e gerados em `shared-types`. Textos de UF 15 são palavra por palavra; onde a coluna "Texto" diz Proposta, o texto não existe em UF 15 e precisa de validação do Pedro.

| `codigo` | HTTP | Texto | Origem do texto |
| --- | --- | --- | --- |
| `REQUISICAO_INVALIDA` | `400` | "Confira os campos destacados e tente de novo." | Proposta |
| `SESSAO_EXPIRADA` | `401` | "Por segurança, entre de novo na sua conta." | UF 15 |
| `SEM_PERMISSAO` | `403` | "Esta área é só para [perfil]." (por exemplo, "Esta área é só para síndico.") | UF 15 |
| `VINCULO_INVALIDO` | `403` | "Esta área não está disponível para o seu acesso." Usuário sem vínculo com o condomínio ou a unidade, existente ou não, com corpo idêntico (E8) | Código Proposta; texto aprovado por Pedro em 29/11/2026 |
| `RECURSO_NAO_ENCONTRADO` | `404` | "Não encontramos o que você procurou." | Proposta |
| `CONFLITO_DADO_ALTERADO` | `409` | "Estas informações mudaram. Atualizamos a tela." | UF 15 |
| `REGRA_DE_NEGOCIO_VIOLADA` | `422` | Texto da regra no caso concreto (cada operação define o código específico, seção abaixo) | Proposta |
| `VERSAO_DO_APP_NAO_SUPORTADA` | `426` | "Atualize o app para continuar." | UF 15 |
| `LIMITE_DE_TAXA_EXCEDIDO` | `429` | "Muitas tentativas em pouco tempo. Aguarde um pouco e tente de novo." | Proposta |
| `ERRO_INTERNO` | `500` | "Algo deu errado do nosso lado. Tente de novo em alguns minutos." | UF 15 |
| `SERVICO_INDISPONIVEL` | `503` | "Algo deu errado do nosso lado. Tente de novo em alguns minutos." | UF 15 |
| `CHAVE_DE_IDEMPOTENCIA_REUTILIZADA` | `422` | Proposta (23/11/2026, a validar por Pedro): "Esta chave de idempotência já foi usada com outros dados." Mesma `Idempotency-Key` com corpo diferente (seção 9) | Proposta |
| `ORIGEM_NAO_PERMITIDA` | `403` | "Não foi possível concluir a operação por este endereço." Cliente web sem `X-CondomiFacil-Web` ou com `Origin` fora da lista; proteção CSRF; o token não é consumido (ADR-007) | Aprovado por Pedro em 24/11/2026 |
| `ACEITES_PENDENTES` | `403` | "Aceite os documentos atualizados para continuar." Há aceite pendente; recusa as rotas de negócio (seção 2) | RN-CD-03; aprovado por Pedro em 24/11/2026 |
| `MODALIDADE_NAO_PERMITE_ACAO` | `403` | "Esta ação não está disponível na forma de gestão do seu condomínio." Síndico que chama `/v1/sindico/gestao/*` em condomínio com administradora (RN-CD-06, RN-PL-08) | Aprovado por Pedro em 28/12/2026 (C21-09); antes, Proposta de 29/11/2026. Vale também para solicitações na autogestão |
| `ACESSO_PAUSADO` | `429` | "Por segurança, o acesso foi pausado por 15 minutos. Você pode redefinir a senha agora." (na troca de senha: "...a troca de senha foi pausada..."). A partir da 5ª senha errada seguida, a própria 5ª já responde assim; mesmo contador do login e da troca de senha; traz `Retry-After` em segundos inteiros (SEG-04, RN-CD-07, RN-CD-29) | UF 3.2 e 3.4 |
| `CODIGO_PAUSADO` | `429` | "Por segurança, novos códigos foram pausados por 24 horas. Tente de novo mais tarde." 10 códigos errados em 24 horas para o e-mail pausam o pedido e o uso de código (ativar e redefinir senha) por 24 horas; a própria 10ª tentativa errada já responde assim; igual para e-mail não cadastrado; traz `Retry-After` em segundos inteiros (RN-CD-02) | UF 3.1; código e regra aprovados por Pedro em 24/11/2026 |
| `SENHA_ATUAL_INCORRETA` | `422` | "Senha atual incorreta." Senha atual errada na troca de senha; conta para a pausa de SEG-04 (RN-CD-29) | UF 3.4; código aprovado por Pedro em 24/11/2026 |

A situação "Sem internet" de UF 15 não é erro da API: é do cliente (a requisição nem sai), e por isso não tem `codigo`.

### Códigos específicos de regra de negócio

Os arquivos de perfil acrescentam códigos de `422` e `409` próprios da regra do caso, no padrão `<MODULO>_<REGRA>` em `SNAKE_MAIUSCULO` (por exemplo, `RESERVA_HORARIO_INDISPONIVEL`, ligado a RN-RE-04). Cada código novo cita a RN de origem em `x-rastreabilidade` da operação. Código sem RN de origem vai para `x-lacunas`.

**Códigos decididos por Pedro em 16/11/2026:**

| `codigo` | HTTP | Quando | Origem |
| --- | --- | --- | --- |
| `VOTACAO_VOTO_JA_REGISTRADO` | `409` | A unidade já tem voto registrado na pauta ou na eleição (online ou presencial). Também é o `motivo` de recusa por item no registro de votos presenciais | RN-VO-01, RN-VO-11 |
| `<MODULO>_ESTADO_INVALIDO` | `409` | A ação pede uma transição que o estado atual do recurso não permite (por exemplo, cancelar reserva já cancelada ou expirada, marcar uso de reserva que não está Confirmada) | Ciclo de vida do módulo nas RN (por exemplo, RN 7.4, RN 8.3, RN 9.1, RN-CH-05) |

Em uso no contrato: `RESERVA_ESTADO_INVALIDO`, `VISITA_ESTADO_INVALIDO`, `ENCOMENDA_ESTADO_INVALIDO`, `CHAMADO_ESTADO_INVALIDO`, `VINCULO_ESTADO_INVALIDO`, `SOLICITACAO_ESTADO_INVALIDO`, `CONTRATO_ESTADO_INVALIDO`, `BLOQUEIO_ESTADO_INVALIDO`, `MANDATO_ESTADO_INVALIDO`, `SUBSTITUICAO_ESTADO_INVALIDO`, `COBRANCA_ESTADO_INVALIDO`, `DUPLICIDADE_ESTADO_INVALIDO`, `DIVERGENCIA_ESTADO_INVALIDO`, `LANCAMENTO_ESTADO_INVALIDO`, `MES_FINANCEIRO_ESTADO_INVALIDO`, `RECORRENCIA_ESTADO_INVALIDO`, `AUTORIZACAO_ESTADO_INVALIDO`, `ACESSO_ESTADO_INVALIDO`, `ADMINISTRADORA_ESTADO_INVALIDO`, `EQUIPE_ESTADO_INVALIDO`, `VERIFICACAO_ESTADO_INVALIDO`, `VOTACAO_ESTADO_INVALIDO`, `REUNIAO_ESTADO_INVALIDO`, `ENTREGA_ESTADO_INVALIDO`, `RECLAMACAO_ESTADO_INVALIDO`, `SUGESTAO_ESTADO_INVALIDO` e `RECURSO_ESTADO_INVALIDO`. Substituíram `VOTO_UNIDADE_JA_VOTOU`, `UNIDADE_JA_VOTOU` (motivo do voto presencial), `CHAMADO_TRANSICAO_INVALIDA`, `CHAMADO_ESTADO_NAO_PERMITE_ATENDIMENTO`, `VISITA_ESTADO_NAO_PERMITE_ENTRADA`, `VISITA_ESTADO_NAO_PERMITE_SAIDA`, `ENCOMENDA_ESTADO_NAO_PERMITE_CORRECAO`, `ENCOMENDA_ESTADO_NAO_PERMITE_RETIRADA`, `RESERVA_ESTADO_NAO_ADMITE_USO` e `RESERVA_ESTADO_NAO_ADMITE_VISTORIA` (os de estado estavam em `422`), e o `CONFLITO_DADO_ALTERADO` usado para reserva já cancelada. Na padronização dos `*_JA_<ESTADO>` e afins (decisão de Pedro em 16/11/2026), todos antes em `422`, substituíram também: `VINCULO_JA_ENCERRADO`, `SOLICITACAO_JA_RESOLVIDA`, `CONTRATO_JA_ENCERRADO`, `BLOQUEIO_JA_ENCERRADO`, `MANDATO_JA_ENCERRADO`, `SUBSTITUICAO_JA_ATIVA` e `SUBSTITUICAO_NAO_ATIVA` (na administradora), `COBRANCA_PAGA_NAO_PODE_SER_CANCELADA`, `COBRANCA_CANCELADA_NAO_ADMITE_BAIXA`, `COBRANCA_NAO_PAGAVEL`, `DUPLICIDADE_JA_TRATADA`, `DIVERGENCIA_JA_RESOLVIDA`, `LANCAMENTO_JA_ESTORNADO`, `MES_JA_FECHADO`, `RECORRENCIA_JA_ENCERRADA`, `AUTORIZACAO_JA_ENCERRADA`, `ACESSO_JA_ENCERRADO`, `VOTACAO_ENCERRADA`, `VOTO_PRESENCIAL_REUNIAO_ENCERRADA`, `ATA_REUNIAO_NAO_ENCERRADA` (vira `REUNIAO_ESTADO_INVALIDO`), `ENTREGA_NAO_EDITAVEL`, `RESERVA_NAO_AGUARDA_PAGAMENTO` e `VISTORIA_NAO_COMPARECIMENTO_EM_ANDAMENTO` (viram `RESERVA_ESTADO_INVALIDO`), `CHAMADO_NAO_CONCLUIDO` e `CHAMADO_URGENCIA_NAO_AJUSTAVEL` (viram `CHAMADO_ESTADO_INVALIDO`) e `ENCOMENDA_NAO_ESTA_COM_PRAZO_VENCIDO` (vira `ENCOMENDA_ESTADO_INVALIDO`). `CONFLITO_DADO_ALTERADO` continua para dado alterado por outra pessoa. Regra temporal, de prazo ou de cadastro que não é conflito de estado (por exemplo, `RESERVA_JA_INICIADA`, RN-CA-01; `PROCURACAO_UNIDADE_JA_VOTOU`, cujo significado mudaria) segue em `422`. Na padronização dos códigos de estado que já respondiam `409` com nome fora do padrão (decisão de Pedro em 16/11/2026), substituíram ainda: `RECLAMACAO_JA_DECIDIDA` e `RECLAMACAO_CONVERSA_JA_INICIADA` (viram `RECLAMACAO_ESTADO_INVALIDO`, em `sindico.yaml` e `conselho-fiscal.yaml`), `SUGESTAO_JA_DECIDIDA` (vira `SUGESTAO_ESTADO_INVALIDO`), `REUNIAO_JA_ENCERRADA` (vira `REUNIAO_ESTADO_INVALIDO`), `SUBSTITUICAO_JA_ATIVA` e `SUBSTITUICAO_JA_INATIVA` (viram `SUBSTITUICAO_ESTADO_INVALIDO`, em `sindico.yaml`, alinhado à administradora), `RECURSO_JA_DECIDIDO` (vira `RECURSO_ESTADO_INVALIDO`), `EVENTO_JA_DESFEITO` (vira `VISITA_ESTADO_INVALIDO`) e `DIVERGENCIA_JA_CONFIRMADA` (vira `DIVERGENCIA_ESTADO_INVALIDO`). Os textos de `mensagem` desses códigos continuam Proposta. Códigos ainda a decidir estão nas pendências do `README.md` (atualização de 16/11/2026, itens 7 e 8).

**Códigos do RM-21 decididos por Pedro em 29/11/2026 (C21-07, C21-12, C21-17); o texto de `mensagem` é Proposta:**

| `codigo` | HTTP | Quando | Texto (Proposta) | Origem |
| --- | --- | --- | --- | --- |
| `UNIDADE_IDENTIFICACAO_JA_EXISTE` | `409` | Identificação repetida no mesmo bloco, ou no condomínio sem bloco (criar e atualizar unidade) | "Já existe uma unidade com esta identificação." | MER, UQ condomínio/bloco/identificação |
| `MANDATO_VIGENTE_JA_EXISTE` | `409` | Já há mandato vigente da mesma função de síndico ou subsíndico; inclui o registro antecipado do próximo síndico quando o mandato atual não tem fim ou termina depois da posse (D32, 27/12/2026) | "Já existe um mandato vigente para esta função." | RN-VO-15 |
| `CONTRATO_ATIVO_JA_EXISTE` | `409` | A unidade já tem contrato de locação vigente (não vale para contrato vencido nem inquilino na carência, RN-CD-21) | "Esta unidade já tem um contrato de locação ativo." | RN-CD-20 |
| `CONTRATO_DATAS_INVALIDAS` | `422` | `fim_contratual` anterior a `inicio_contratual`; `encerrado_em` anterior a `inicio_contratual` (texto próprio, aprovado por Pedro em 25/12/2026: "A data de encerramento não pode ser anterior à de início do contrato.") | "A data de fim do contrato não pode ser anterior à de início." | RN-CD-20, RN-CD-21 |
| `SUBSTITUICAO_PERIODO_INVALIDO` | `422` | `fim_previsto` não posterior a `inicio` | "O fim previsto não pode ser anterior ao início." | RN-CD-12 |
| `SUBSTITUICAO_SEM_SINDICO` | `422` | A administradora registra ausência em condomínio sem síndico com mandato vigente; na plataforma, ver a tabela de 30/12/2026 adiante | "O condomínio não tem síndico com mandato vigente." (aprovado por Pedro em 27/12/2026) | RN-CD-12 |

Continuam em `422` por regra violada, e não por estado, `UNIDADE_COM_CONTRATO_ATIVO` e `UNIDADE_COM_INQUILINO_ATIVO` (desocupar ou registrar o retorno sem encerrar o contrato vigente antes; contrato vencido é encerrado pela própria ação, com a data em que venceu, e inquilino na carência não bloqueia, RN-CD-21; o mesmo vale para `CONTRATO_ATIVO_JA_EXISTE` e `UNIDADE_JA_TEM_MORADOR_HABILITADO`, menos no pré-cadastro de outro morador responsável durante a carência, que é recusado): são pré-condições que dizem ao app qual operação oferecer (`administradoraEncerrarContratoDeLocacao`).

**Códigos do RM-21 de 25/12/2026 (código e texto aprovados por Pedro; as recusas de `saida_em`, `encerrado_em` e `desligado_em` futuros são decisão de Pedro):**

| `codigo` | HTTP | Quando | Texto | Origem |
| --- | --- | --- | --- | --- |
| `DATA_FUTURA_NAO_PERMITIDA` | `422` | `saida_em` da mudança de morador, `encerrado_em` do contrato de locação, `desligado_em` do funcionário ou `desde` da desocupação no futuro (em `desde`, a recusa é consequência do banco); `inicio_contratual` no futuro, no fuso do condomínio, no cadastro do contrato de locação (D27, 27/12/2026); data de fim no futuro no encerramento de mandato (D30, 27/12/2026) | "A data não pode ser futura." | RN-CD-07, RN-CD-08, RN-CD-20, RN-CD-21, RN-VO-15 |
| `UNIDADE_BLOCO_OBRIGATORIO` | `422` | Criar ou atualizar unidade sem `bloco_id` em condomínio que tem blocos | "Escolha o bloco da unidade." | RN-CD-17 |
| `BLOCO_NOME_JA_EXISTE` | `409` | Nome de bloco repetido no condomínio (criar e atualizar bloco) | "Já existe um bloco com este nome." | Unicidade no banco (MER, `bloco`) |

**Renovação depois da carência (decisão de Pedro de 25/12/2026):** renovar contrato vencido com a carência terminada responde `409 CONTRATO_ESTADO_INVALIDO`, código já existente (RN-CD-21). Texto próprio, aprovado por Pedro em 25/12/2026: "O prazo para renovar este contrato terminou. Cadastre um contrato novo."

**Recusas decididas por Pedro em 25/12/2026 (D15 a D19):** os códigos já existentes são reutilizados onde servem; o código novo e os textos foram aprovados por Pedro em 26/12/2026.

| `codigo` | HTTP | Quando | Texto | Origem |
| --- | --- | --- | --- | --- |
| `CONTRATO_ESTADO_INVALIDO` | `409` | Renovar contrato já encerrado, inclusive durante a carência | "Este contrato já foi encerrado." (o mesmo do contrato) | RN-CD-21 |
| `CONTRATO_DATAS_INVALIDAS` | `422` | Renovação com nova data de fim no passado | "A nova data de fim não pode estar no passado." (aprovado por Pedro em 26/12/2026) | RN-CD-21 |
| `CONTRATO_DATAS_INVALIDAS` | `422` | `saida_em` anterior a `inicio_contratual` | "A data de saída não pode ser anterior à de início do contrato." (aprovado por Pedro em 26/12/2026) | RN-CD-07 |
| `CONTRATO_DATAS_INVALIDAS` | `422` | `fim_contratual` anterior a hoje, no fuso do condomínio, no cadastro do contrato; terminar hoje é aceito | "A data de fim do contrato não pode estar no passado." (passo 5 da seção 6.1 do pacote da fase 2, 27/12/2026) | RN-CD-20 |
| `UNIDADE_JA_TEM_MORADOR_HABILITADO` | `422` | Pré-cadastro de outro morador responsável durante a carência | "O inquilino ainda está no prazo de carência. Antes, desocupe a unidade, cadastre um novo contrato ou registre o retorno do proprietário." (aprovado por Pedro em 26/12/2026) | RN-CD-21 |
| `VINCULO_PROPRIETARIO_NAO_RESIDENTE` (código aprovado por Pedro em 26/12/2026) | `422` | Pré-cadastro de dependente de proprietário que não reside na unidade | "O proprietário não mora nesta unidade, por isso o dependente dele não teria acesso." (aprovado por Pedro em 26/12/2026) | RN-CD-19 |

**Exceção documentada: mês financeiro fechado em `422`** (decisão de Pedro em 16/11/2026). `LANCAMENTO_EM_MES_FECHADO`, `LANCAMENTO_DE_MES_FECHADO_SO_ESTORNA` e `ESTORNO_SO_EM_MES_FECHADO` dependem do estado do mês, mas ficam em `422` com os nomes atuais: são regras que dizem ao app qual ação oferecer (editar ou estornar, RN-FI-25 e RN-FI-28), não conflito de estado genérico. Não viram `MES_FINANCEIRO_ESTADO_INVALIDO`.

**Códigos do contrato do RM-22 (28/12/2026, commit `23ff212`):** os textos são os do contrato.

| `codigo` | HTTP | Texto |
| --- | --- | --- |
| `ADMINISTRADORA_JA_EXISTE` | `409` | "Já existe uma administradora com este documento." |
| `CONDOMINIO_JA_CADASTRADO` | `409` | "Já existe um condomínio com este documento." |
| `ADMINISTRADORA_ESTADO_INVALIDO` | `409` | "Esta administradora já foi encerrada." |
| `ADMINISTRADORA_COM_ADMINISTRACAO_VIGENTE` | `422` | "Esta administradora ainda atende condomínios. Faça a transição deles antes de encerrar." |
| `ADMINISTRADORA_NAO_PERMITIDA` | `422` | "Só condomínio com administradora informa a administradora." |
| `ADMINISTRADORA_OBRIGATORIA` | `422` | "Escolha a administradora do condomínio." |
| `PESSOA_JA_NA_EQUIPE` | `409` | "Esta pessoa já faz parte da equipe." |
| `EQUIPE_ESTADO_INVALIDO` | `409` | "Esta pessoa já saiu da equipe." |
| `MODALIDADE_JA_VIGENTE` | `409` | "O condomínio já está nesta forma de gestão." |
| `TRANSICAO_COM_SOLICITACOES_PENDENTES` | `422` | "Resolva as solicitações pendentes antes de passar para a autogestão." |
| `TRANSICAO_SEM_SINDICO` | `422` | "Para passar à autogestão, o condomínio precisa de síndico com mandato vigente ou habilitação aprovada." |
| `AUTOCONCESSAO_NAO_PERMITIDA` | `403` | "Você não pode conceder acesso a si mesmo." |
| `VERIFICACAO_JA_ABERTA` | `409` | "Já existe um pedido em andamento para este condomínio e este evento." |
| `VERIFICACAO_EVENTO_FORA_DA_MODALIDADE` | `422` | "Este tipo de pedido só vale para condomínio em autogestão." |
| `VERIFICACAO_ESTADO_INVALIDO` | `409` | "Este pedido não permite esta ação no estado atual." |
| `VERIFICADOR_ENVOLVIDO` | `403` | "Quem está envolvido no pedido não pode verificá-lo." |
| `REVISOR_NAO_INDEPENDENTE` | `403` | "A revisão precisa ser feita por outra pessoa, que não decidiu o pedido nem é parte dele." |
| `MANDATO_VIGENTE_JA_EXISTE` | `409` | "Já existe um mandato vigente para esta função." |
| `COMPROVANTE_JA_ANEXADO` | `409` | "Este arquivo já foi anexado ao pedido." |
| `COMPROVANTE_TAMANHO_EXCEDIDO` | `422` | "O arquivo pode ter no máximo 10 MB." |
| `COMPROVANTE_TIPO_INVALIDO` | `422` | "Envie um arquivo PDF, JPG ou PNG." |
| `SOLICITACAO_PROPRIA` | `403` | "Quem enviou a solicitação não pode atendê-la nem recusá-la." |
| `SOLICITACAO_ESTADO_INVALIDO` | `409` | "Esta solicitação já foi atendida ou recusada." |
| `PARAMETRO_FORA_DA_FAIXA` | `422` | "Valor fora da faixa permitida (o texto informa a faixa do parâmetro)." |
| `PRECO_FAIXA_SOBREPOSTA` | `422` | "Já existe preço vigente para esta faixa no período." |

**Códigos da verificação na plataforma (decisão de Pedro de 30/12/2026).** Valem na aprovação e na revisão que aprova (`/v1/plataforma/verificacoes`); nada é gravado e o pedido segue no estado em que estava. O registro do pedido não faz essas checagens, porque a situação pode mudar até a efetivação.

| `codigo` | HTTP | Quando | Texto |
| --- | --- | --- | --- |
| `UNIDADE_COM_OUTRO_PROPRIETARIO` | `409` | A unidade do pedido já tem outro proprietário cadastrado | "Esta unidade já tem outro proprietário cadastrado." |
| `INTERESSADO_COM_OUTRO_VINCULO` | `409` | O interessado já é inquilino ou dependente na unidade do pedido | "Esta pessoa já tem outro vínculo com esta unidade." |
| `SUBSTITUICAO_SEM_SUBSINDICO` | `422` | `emergencia` sem subsíndico com mandato vigente | "O condomínio não tem subsíndico com mandato vigente." |
| `SUBSTITUICAO_SEM_SINDICO` | `422` | `emergencia`, `renuncia_ou_destituicao` ou `vacancia` sem síndico com mandato vigente | "O condomínio não tem síndico com mandato vigente." |

O Admin interessado também recebe `403 VERIFICADOR_ENVOLVIDO` ao registrar, abrir, anexar e contestar o próprio pedido (no registro, antes do `409 VERIFICACAO_JA_ABERTA`), e o pedido não aparece na lista dele (decisão de Pedro de 30/12/2026).

## 9. Idempotência

| Ponto | Mecanismo | Origem |
| --- | --- | --- |
| POST que cobra, reserva ou altera estado | Cabeçalho `Idempotency-Key` opcional (componente `IdempotencyKey`), guardado por 24 h (E17, 20/11/2026). Mesma chave e mesmo corpo devolvem a resposta original sem repetir o efeito; corpo diferente com a mesma chave responde `422 CHAVE_DE_IDEMPOTENCIA_REUTILIZADA`. No recorte do RM-21 vale para todo POST de cadastro e de estado (blocos, portarias, unidades, mudança, desocupação, retorno, pré-cadastro, desligamento, contrato de locação, mandatos e substituição, na administradora e em `/v1/sindico/gestao/*`); `PUT` é idempotente por natureza e não usa a chave (decisão de Pedro em 29/11/2026, C21-14) | **Proposta técnica, fora das RN** (`01-backend.md` 4.6). A reserva já tem trava por `EXCLUDE` no banco |
| Sincronização offline | `op_id` único por condomínio; reenvio não duplica; carga diferente com o mesmo `op_id` é recusada | ADR-003, MER/DER 4.12 |
| Webhook | Unicidade por provedor e id do evento; repetição responde `200` sem reprocessar | `01-backend.md` 4.6, arquitetura 3.6, SEG-17 |
| Pagamento em duplicidade | Alerta à administradora, devolução ou abatimento auditados | RN-FI-19 |

Substituído em 20/11/2026: a lacuna do tempo de guarda da `Idempotency-Key` foi decidida por Pedro (E17 do pacote técnico da fase 2, opção A): tabela por condomínio, usuário e chave, com hash do corpo, guarda de 24 h e `422` para corpo diferente com a mesma chave. Resposta de erro não é guardada; o reenvio com a mesma chave executa de novo (RM-24, 23/11/2026).

Ajuste de 27/12/2026 (passo 7 da seção 6.1 do pacote da fase 2): nas operações de vínculos, pré-cadastro, ocupação e contratos do RM-21, repetir a mesma `Idempotency-Key` não repete o efeito, mas devolve o estado atual, e não a resposta original (a guarda não armazena nome nem e-mail). A regra de resposta original da tabela não se aplica a elas. O mesmo vale para desligamento de funcionário, mandatos e substituição (passo 8).

RM-22 (28/12/2026): as escritas de `/v1/plataforma/*` do RM-22 não usam `Idempotency-Key` (a guarda só funciona com condomínio aberto); a repetição é barrada por restrição única ou pelo estado do recurso e responde `409`. Os `PUT` são idempotentes por natureza.

## 10. Limite de taxa

**Proposta.** Excesso responde `429` com o cabeçalho `Retry-After` (componente `RetryAfter`) e `codigo` `LIMITE_DE_TAXA_EXCEDIDO`. Ponto de partida sugerido pela arquitetura 3.3: limite por IP e por e-mail nos endpoints de acesso (SEG-04) e por usuário nos demais.

**Decisão do Pedro em 26/12/2026 (D25):** o pré-cadastro é limitado a 20 por minuto por usuário autenticado (provisório, configurável e em memória, como E16); o excesso responde `429 LIMITE_DE_TAXA_EXCEDIDO` com `Retry-After`.

No cadastro de contrato de locação (passo 6 da seção 6.1 do pacote da fase 2, 27/12/2026), até 20 pessoas (inquilino e dependentes), cada uma conta nesse limite; com mais de 20, a resposta é o `400` de validação, no campo `dependentes`, sem contar no limite.

**Lacuna:** os valores dos demais limites (requisições, janela) não estão definidos em nenhum doc. Nenhum número aparece nos contratos.

## 11. Envio de arquivos

**Proposta (arquitetura 3.8).** O arquivo nunca trafega pela API de negócio. Bucket privado, sem acesso público; chave do objeto `c/{condominio_id}/{modulo}/{uuid}`.

```mermaid
sequenceDiagram
    participant C as Cliente
    participant A as API
    participant S as Armazenamento (S3 compatível)
    C->>A: Pede URL assinado de envio (tipo, tamanho)
    A->>A: Autoriza a ação (ex.: anexar foto neste chamado?)
    A-->>C: URL assinado de envio (PUT, expira em minutos)
    C->>S: PUT do arquivo
    C->>A: Confirma o envio
    A->>A: Registra arquivo (condomínio, dono, módulo, tamanho, tipo, hash)
    C->>A: Pede leitura
    A-->>C: URL assinado de leitura, curta duração
```

- **Envio:** a API só emite o URL depois de autorizar a ação, com limites de tipo e tamanho. Depois do PUT, o cliente confirma e a API registra o arquivo.
- **Leitura:** nunca por URL permanente; a API checa a permissão e devolve URL assinado de curta duração. Documento do visitante só à portaria e ao morador que cadastrou, nunca em notificação (RN 8.4).
- **Limites já decididos:** comprovante de lançamento financeiro em foto ou PDF até 10 MB (RN-FI-24); até 5 fotos de conclusão de chamado (RN-CH-14).
- **Fila offline:** fotos sobem antes de a conclusão ser aplicada, com o mesmo `op_id` como chave de idempotência.
- **Lacunas:** tempo exato de expiração do URL ("minutos", sem número), verificação de vírus e retenção de arquivos.
- Dados de cartão nunca passam pela API (SEG-12).
- **Exceção (RM-22, decisão de Pedro de 28/12/2026):** o comprovante de verificação vai como corpo binário pela própria API (PDF, JPG ou PNG conferidos pelo conteúdo, até 10 MB), sem nome de arquivo, com armazenamento local e só dados fictícios; o download também é pela API, só para o verificador. Não usa URL assinado nem `/v1/arquivos/*`.

Os caminhos ficam em `/v1/arquivos/*`, definidos em `openapi/comum.yaml`.

## 12. Rastreabilidade

| Mecanismo | Onde | Para quê |
| --- | --- | --- |
| `x-rastreabilidade` | Cada operação dos YAML | IDs `RF-*`, `RN-*`, `US-*`, `SEG-*` que motivam a operação |
| `x-lacunas` | Raiz de cada YAML | O que ficou sem fonte; vira pergunta ao Pedro |
| Tabela RF -> operação | `README.md` desta pasta | Cobertura dos 150 RF do PRD; preenchida ao fim do plano |

Documentos de origem:

| Documento | Seções usadas |
| --- | --- |
| `docs/05-backend/01-backend.md` | 3.3, 3.4, 4.1, 4.4, 4.5, 4.6 |
| `docs/03-arquitetura/01-arquitetura.md` | 3.3.1, 3.8, 4.11 |
| `docs/03-arquitetura/adr/007-autorizacao-jwt-sem-papeis.md` | Tokens, refresh rotativo, autorização em quatro camadas |
| `docs/04-banco-de-dados/01-mer-e-der.md` | Seção 2.2 (códigos de estado), seção 7 (ciclos de vida) |
| `docs/01-produto/03-regras-de-negocio.md` | Estados em 5.5, 7.4, 8.3, 9.1, 9.2, 12.2 e 12.4 |
| `docs/02-design/02-user-flows.md` | Seção 15 (mensagens de erro) |

## Complementação de 12/11/2026

Aplicar as [19 escolhas](../../01-produto/05-decisoes-de-complementacao.md). Cancelamentos pelo condomínio exigem motivo e idempotência; moderação valida destinatário vigente e projeção sem identidade protegida; eleição regular segue RN-VO-13 atualizada em 13/11/2026: síndico em exercício; na ausência ou vacância, subsíndico; sem ambos, conselho fiscal; sem todos, proprietário designado com permissão temporária restrita à eleição; administradora vinculada também pode (ver a atualização de 13/11/2026 abaixo). Exportação financeira é sempre assíncrona: POST retorna 202 sem arquivo pronto, consulta informa andamento/falha e somente o estado `pronta` permite arquivo privado, com autorização revalidada. Estados (enum único `EstadoExportacao`, RN-RL-06, 15/11/2026): `solicitada`, `em_processamento`, `pronta`, `falhou`, `expirada` (antes `concluida`, sem `expirada`); TTL e retenção não definidos.

Refresh distingue replay de retry legítimo de resposta perdida: reuso único do refresh anterior por 30 s, enquanto o sucessor não foi usado; fora disso é replay e revoga a sessão (decisão de Pedro em 20/11/2026, ADR-007 aceito com ressalvas; implementação e prova na fase 2). Fila offline pendente é separada do cache; prazo e acesso após logout ainda não definidos. Operador de exceções LGPD não tem função/permissão concedida neste contrato.


## Atualização de autogestão e eleições — 13/11/2026

Regra de produto de 13/11/2026, atualizada em 15/11/2026 e em 29/12/2026 (retirada do perfil Suporte e do plano Gestão + Suporte, decisão de Pedro): ver `docs/01-produto/06-autogestao-e-conducao-eleitoral.md` e RN-PL-08/RN-VO-13. A condução eleitoral segue a sequência síndico, subsíndico, conselho fiscal e proprietário designado, e a administradora vinculada também pode conduzir; a plataforma não opera dentro do condomínio.

**Impacto no contrato:** a condução eleitoral é atendida pelas interfaces de síndico, conselho e comum (e, para a administradora vinculada, pela interface da administradora). A autorização é contextual por condomínio, mandato, ausência/vacância e concessão, e é revalidada em cada leitura e ação; a administradora não é pré-requisito. O proprietário designado recebe somente o escopo daquela eleição, sem gestão, finanças, reclamações ou autoconcessão. A auditoria registra ações, nunca voto individual; resultado só após encerramento.

**Proposta técnica a revisar:** separar modalidade de gestão do plano comercial e manter histórico de vigência; políticas de autorização por ação (Strategy), reutilizando serviços de domínio (Information Expert, baixo acoplamento) nas interfaces de síndico, conselho e comum. Não atribuir o papel Administradora ao síndico para reutilizar DTOs. Persistir concessão eleitoral com condomínio, eleição, proprietário, início/fim, origem da designação e revogação, sem prazo arbitrário. Modelo físico, operação de concessão e campos ainda dependem de validação. Não há banco, migrações ou backend implementados.

**Pendências antes do MVP:** comprovar primeiro responsável sem autoridade prévia; registrar ausência/vacância sem autodeclaração privilegiada; definir qual conselheiro atua; designar/revogar proprietário e tratar perda de vínculo ou retorno do titular durante eleição; validar mandatos e mudança de modalidade; revisar a matriz completa de cadastros, cobrança, conciliação, pagamentos e finanças da autogestão. A interface comum contrata condução eleitoral; as 82 operações propostas de `/v1/sindico/gestao/` cobrem cadastros/configurações, cobrança, conciliação e finanças com DTOs específicos referenciados, sem login de administradora. Caminhos, distribuição e DTOs exigem revisão antes de implementar; mandatos/substituições e concessão inicial permanecem lacunas bloqueadoras. Critérios: titular/sub fora condição e conselho sem condição devem ser recusados; proprietário temporário não alcança finanças; não há resultado parcial. Ver [decisões e questões detalhadas](../../01-produto/06-autogestao-e-conducao-eleitoral.md). Esta atualização não aceita ADRs ou contratos inteiros.

## Relatórios gerenciais — 14/11/2026

MVP: RF-RL-01 a 11 / RN-RL-01 a 08. A interface administradora distingue consulta de projeção (POST /v1/administradora/relatorios/consulta, leitura com filtros tipados no corpo e paginação comum por limite/cursor na query) da geração assíncrona (POST /v1/administradora/relatorios/exportacoes). Catálogo GET /relatorios informa tipos/formatos; os paths abreviados continuam sob /v1/administradora. Esquemas fechados por tipo recusam campos não previstos; PNG/SVG só agregado e alvo gráfico, demais formatos para tabela. Geração usa Idempotency-Key estável; workers e download revalidam permissão vigente. GET de pedidos e POST /{exportacao_id}/download pertencem somente ao solicitante no tenant autorizado. O endpoint comum de arquivos também deve negar atalho que contorne essa política. Sem URLs públicas permanentes. Limites, retenção/validade e pequenos grupos pendentes; não inventar prazo/SLA.
