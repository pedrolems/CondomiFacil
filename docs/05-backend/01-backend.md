# Backend: CondomiFacil

**Status:** Proposta, em 09/11/2026; atualizada em 29/12/2026 (retirada do plano Gestão + Suporte e do perfil Suporte: pastas, perfis e jobs) e em 23/11/2026 nos e-mails de acesso (complemento de Pedro à E13, seção 4.7) e na implementação do RM-24 (§4.5 a §4.8) e em 20/11/2026 no estado dos ADRs 001, 003, 007 e 008 (aceitos com ressalvas por Pedro em 20/11/2026) e, em 20/11/2026, na tabela de erros 409/422, na guarda de 24 h da idempotência e na validação da config sem Zod; atualizada em 10/11/2026 com as escolhas de Asaas, Supabase + Render e Resend (ADR-002, ADR-004 e ADR-005, aceitos com ressalvas por Pedro) e com o contrato da API em [`api/`](api/README.md); atualizada em 15/11/2026 (rotina 22 de conciliação diária e referência ao registro de autogestão e condução eleitoral). Nenhuma outra decisão deste documento foi aceita pelo Pedro. Onde o texto diz **Decidido**, a decisão vem de um documento de produto ou do PRD; onde diz **Proposta** ou **Proposta técnica**, é recomendação a validar, no mesmo regime dos ADRs. O que não está nas fontes aparece como Proposta técnica (fora das RN) ou como pendência na seção 7.

## Índice

1. [Objetivo, status e como ler](#1-objetivo-status-e-como-ler)
2. [Visão geral](#2-visão-geral)
3. [Estrutura de pastas (híbrida)](#3-estrutura-de-pastas-híbrida)
4. [Padrões de código](#4-padrões-de-código)
5. [Rotinas agendadas (jobs)](#5-rotinas-agendadas-jobs)
6. [Serviços externos e integrações](#6-serviços-externos-e-integrações)
7. [Pontos em aberto e pendências que afetam o backend](#7-pontos-em-aberto-e-pendências-que-afetam-o-backend)
8. [Rastreabilidade](#8-rastreabilidade)

## 1. Objetivo, status e como ler

**Objetivo.** Descrever como o backend do CondomiFacil será organizado quando o código começar (marco MVP, M3 a M6): estrutura de pastas do `backend/apps/api`, padrões de código, rotinas agendadas e integrações com serviços externos. O documento traduz para o nível de código o que a arquitetura já propõe; não cria regra de negócio nem muda requisito.

**O que este documento não repete.** Componentes, multi-tenant, segurança e ambientes estão em [`01-arquitetura.md`](../03-arquitetura/01-arquitetura.md); diagramas C4 em [`02-diagramas-de-arquitetura.md`](../03-arquitetura/02-diagramas-de-arquitetura.md); tabelas e colunas em [`01-mer-e-der.md`](../04-banco-de-dados/01-mer-e-der.md). Aqui só entram referências a eles.

**Convenções de leitura.**

| Marca | Significado |
| --- | --- |
| **Decidido** | Vem do PRD, das RN ou do AGENTS.md; vale como requisito |
| **Proposta** | Recomendação deste documento ou da arquitetura, ainda sem validação do Pedro |
| **Proposta técnica (fora das RN)** | Mecanismo técnico que não tem regra de negócio por trás; precisa de validação antes de virar requisito |
| **Em aberto** | Depende de ADR, parecer ou decisão de produto |

Fontes citadas por ID: RF, RNF, SEG (PRD), RN (regras de negócio), ADR (adr/), arq. (`01-arquitetura.md`), D (diagramas) e MER/DER (`01-mer-e-der.md`). Nomes de módulos, pastas, tabelas auxiliares e rotas são Proposta.

## 2. Visão geral

**Decidido (PRD 10):** backend em Node.js e TypeScript com NestJS, PostgreSQL com Row Level Security, WebSockets para a lista da portaria e jobs no backend.

**Proposta (arq. 3.3, 5.3, D6):** monólito modular, um único repositório de código e um único deploy lógico. O `backend/apps/api` tem **dois pontos de entrada** sobre o mesmo código: o processo da **API** (HTTP, WebSocket, sincronização offline e webhooks) e o processo do **worker** (jobs, despacho do outbox, sem HTTP). Escalam separadamente. Microsserviços não se justificam para a equipe e a escala previstas (RNF-10, arq. 4.10).

```mermaid
flowchart LR
    subgraph API["Processo API (main.api)"]
        HTTP["interfaces/http/*"]
        WS["interfaces/websocket"]
        SYNC["interfaces/sync"]
        WHK["interfaces/webhooks"]
    end
    subgraph WRK["Processo worker (main.worker)"]
        ROT["rotinas: agendador e jobs"]
        DESP["despacho do outbox"]
    end
    MOD["modulos/*<br/>regra de negócio"]
    COMP["compartilhado/<br/>TenantContext, guards, outbox"]
    INT["integracoes/*<br/>adaptadores"]
    PG[("PostgreSQL<br/>RLS, fila pg-boss, outbox")]
    EXT["Gateway, e-mail, Expo Push/FCM,<br/>S3, Sentry"]

    HTTP --> MOD
    WS --> MOD
    SYNC --> MOD
    WHK --> MOD
    ROT --> MOD
    DESP --> MOD
    MOD --> COMP
    MOD -->|"portas"| INT
    INT --> EXT
    COMP --> PG
    ROT --> PG
    DESP --> PG
```

Leitura: a seta de `modulos` para `integracoes` passa por **portas** (interfaces); o módulo nunca importa o adaptador. Fila e outbox ficam no PostgreSQL (ADR-006, Proposta).

## 3. Estrutura de pastas (híbrida)

**Decisão do Pedro (09/11/2026): estrutura híbrida.** O código é organizado em **duas dimensões ao mesmo tempo**:

- **Por perfil de usuário**, só na borda: `src/interfaces/http/<perfil>/` guarda controllers e DTOs de resposta, uma pasta por interface. Responde "quem chama e o que vê".
- **Por domínio**, no núcleo: `src/modulos/<dominio>/` guarda regras, casos de uso, repositórios e eventos, uma pasta por módulo da arq. 3.3 e D6. Responde "onde mora a regra".

As duas se encontram em uma única direção: **interface -> módulo**. Um perfil consome vários módulos; um módulo atende vários perfis. A regra de negócio de reservas existe uma vez só, em `modulos/reservas/`, mesmo sendo chamada pelas interfaces `morador`, `portaria` e `limpeza`.

### 3.1 Árvore do `backend/apps/api`

Dentro do monorepo da arq. 5.3 (`backend/apps/api`, `packages/shared-types`, `packages/config`):

```
backend/apps/api/
  src/
    main.api.ts                    ponto de entrada da API (HTTP + WebSocket)
    main.worker.ts                 ponto de entrada do worker (sem HTTP)
    api.module.ts                  monta interfaces e módulos para o processo da API
    worker.module.ts               monta rotinas, despacho do outbox e módulos para o worker

    interfaces/                    BORDA: traduz requisição em chamada a caso de uso
      http/
        comum/                     rotas usadas por vários perfis (ver 3.3)
        morador/                   inclui síndico morador, subsíndico e conselho fiscal nas funções de morador
        proprietario-nao-residente/
        portaria/
        limpeza/
        sindico/                   síndico morador, síndico profissional e subsíndico (papel por mandato)
        administradora/
        conselho-fiscal/
        plataforma/                painel do admin da plataforma
      websocket/                   gateway de tempo real, salas c:{condominio_id}:portaria:{portaria_id}
      sync/                        /sync/push e /sync/pull (fila offline da portaria e da limpeza)
      webhooks/                    POST /webhooks/pagamentos/:provedor

    modulos/                       NÚCLEO: regra de negócio por domínio
      acesso/
      condominio/
      configuracao/
      reservas/                    exemplo expandido em 3.2
      pagamentos/
      visitantes/
      encomendas/
      chamados/
      convivencia/
      comunicados/
      governanca/
      cobranca/
      financas/
      relatorios/                 projeções e exportações privadas da administradora
      notificacoes/
      arquivos/
      lgpd/
      auditoria/
      plataforma/
      sync/

    rotinas/                       MECANISMO de jobs: agendador, catálogo das 22 rotinas, entrada do worker
    integracoes/                   ADAPTADORES de serviços externos (implementam portas)
      pagamento/                   adaptador do Asaas (`AdaptadorAsaas`), o único a implementar (ADR-002)
      email/                       adaptador do Resend (ADR-005) e caixa de saída falsa
      push/                        Expo Push / FCM
      armazenamento/               S3 (e MinIO local)
      monitoramento/               Sentry
    compartilhado/                 transversal, sem regra de domínio
      tenant/                      TenantContext (único caminho até o banco)
      autorizacao/                 guards: versão, autenticação, contexto, perfil e papel, unidade
      outbox/                      gravação de evento_saida e despachante
      portas/                      PaymentGateway, Mailer, PushSender, ArmazenamentoDeObjetos
      rotinas/                     RotinaBase e contrato de rotina (abstração usada pelos módulos)
      parametros/                  porta ParametrosService (implementada por configuracao)
      erros/                       hierarquia de erros e filtro global
      idempotencia/                guarda da `Idempotency-Key` (RM-24)
      config/                      leitura e validação das variáveis de ambiente, por código próprio, sem Zod (ADR-008)
      logger/                      log estruturado com filtro de dados sensíveis
  test/
    isolamento/                    testes de tenant e de vazamento (arq. 4.11)
    integracao/                    banco real com RLS e papel app_user
    e2e/                           ponta a ponta por perfil
  package.json
```

Fora do `backend/apps/api`: `packages/shared-types` na raiz (tipos e esquemas estruturais gerados de OpenAPI/AsyncAPI, incluindo entrada e resposta por perfil, estados e códigos públicos de erro), `packages/config` na raiz (presets ESLint, TypeScript e Prettier; sem ambiente ou segredos). Decisão de Pedro em 14/11/2026, ADR-015; backend e frontend participam de um workspace pnpm único. Migrações SQL ficam fora de `src` (pasta `db/migracoes/` do `backend/apps/api`, local exato Proposta, ADR-008 e `04-banco-de-dados`).

### 3.2 Um módulo expandido: `reservas`

Estrutura interna padrão de todo módulo. O exemplo é `reservas` por reunir porta para outro módulo, evento consumido, evento publicado e três rotinas (1, 7 e 21).

```
modulos/reservas/
  index.ts                         API pública do módulo (fachada); único arquivo que outros módulos importam
  reservas.module.ts
  dominio/                         regras puras, sem NestJS nem banco
    reserva.entidade.ts
    area-comum.entidade.ts
    estado-reserva.ts              máquina de estados (RN-RE; transições monotônicas)
    politica-de-cancelamento.ts    RN-CA-01 a RN-CA-06
    regras-de-antecedencia.ts      RN-RE-06, RN-RE-07
    erros-de-reserva.ts
  aplicacao/                       casos de uso e serviços; orquestram dominio e portas
    criar-reserva.caso-de-uso.ts
    cancelar-reserva.caso-de-uso.ts
    consultar-reservas-do-dia.caso-de-uso.ts
    marcar-uso-da-reserva.caso-de-uso.ts      Em andamento, Cumprida, Não comparecimento (RN-RE-13)
    registrar-vistoria.caso-de-uso.ts
    rotinas/
      expirar-reservas-nao-pagas.rotina.ts    rotina 1 (RN-RE-03)
      aplicar-faltas-em-reservas.rotina.ts    rotina 7 (RN-RE-10)
      lembrar-reserva.rotina.ts               rotina 21 (RN-RE-14)
  portas/                          contratos que o módulo precisa; outros lados implementam
    reserva.repositorio.ts
    cobranca-de-reserva.porta.ts   pede ao módulo pagamentos a cobrança da reserva
    parametros-de-reserva.porta.ts
  infra/                           implementações de portas do próprio módulo
    reserva.repositorio-sql.ts     SQL pelo TenantContext (Kysely, ADR-008)
    mapeadores/
  eventos/
    publicados/                    reserva.confirmada, reserva.cancelada, reserva.expirada (nomes Proposta)
    consumidos/                    pagamento.confirmado -> confirma a reserva
```

Regras de dependência (Proposta, verificadas por lint de fronteiras, por exemplo `eslint-plugin-boundaries` ou `dependency-cruiser`; ferramenta a escolher):

| Regra | Motivo |
| --- | --- |
| `dominio/` não importa NestJS, banco, outros módulos nem `integracoes/` | Regra testável sem infraestrutura (SOLID: inversão de dependência) |
| `aplicacao/` importa `dominio/`, `portas/` e `compartilhado/`; nunca `infra/` | O caso de uso fala com interfaces |
| Um módulo importa outro **só pelo `index.ts`**, e só no sentido das setas de D6 e da tabela 4.6 | Evita ciclos; `reservas` usa `pagamentos` por porta, e `pagamentos` avisa de volta por evento (D, 5.1) |
| `interfaces/*` importam `modulos/*/index.ts` e `compartilhado/`; nunca `dominio/` nem `infra/` de módulo | A borda só chama casos de uso |
| `compartilhado/` não importa `modulos/` | Transversal não conhece domínio |
| `integracoes/*` implementam portas de `compartilhado/portas/`; nada importa `integracoes/` exceto a montagem em `*.module.ts` | Trocar de provedor é trocar de adaptador |

Os módulos seguem a tabela 4.6 de D (responsabilidade e dependências). `tempo-real` e `rotinas` não são pastas de `modulos/`: são mecanismos de processo (D, 5.1) e vivem em `interfaces/websocket/` e `rotinas/`. `sync` é módulo próprio por decisão proposta de D (5.1), com a rota na borda em `interfaces/sync/`.

### 3.3 Perfis, pastas de interface e módulos consumidos

O PRD 3 lista **10 perfis** (o Suporte da plataforma foi retirado em 29/12/2026). A matriz de permissões tem 7 colunas (Morador, Síndico morador, Síndico profissional, Subsíndico, Limpeza, Portaria, Administradora); os outros 3 estão em "Perfis fora da matriz" (Admin da plataforma, Conselho fiscal, Proprietário não residente). As 9 pastas de perfil abaixo (mais `comum/`, sem perfil próprio, para o que é de todos) cobrem os 10 perfis; o critério é **"o conjunto de telas e de DTOs de resposta é diferente?"**, não "o rótulo é diferente".

| Perfil (PRD 3) | Pasta de interface | Módulos que consome (via `index.ts`) | Observação de agrupamento |
| --- | --- | --- | --- |
| Morador (proprietário, inquilino ou dependente) | `morador/` | `reservas`, `visitantes`, `encomendas`, `chamados`, `convivencia`, `comunicados`, `governanca`, `cobranca`, `pagamentos`, `condominio`, `notificacoes` | Base das funções de morador |
| Síndico (morador) | `sindico/` e `morador/` | Os de `morador/`, mais `financas`, `cobranca` (painel), `governanca`, `comunicados`, `convivencia`, `chamados`, `condominio` | "Mantém todas as funções de morador" (PRD 3): usa as duas pastas; no Essencial autogestão, `/sindico/gestao/` acessa também configuração, cadastros, pagamentos e finanças administrativas sob política contextual |
| Síndico profissional | `sindico/` (inclui `/gestao/` no Essencial autogestão) | `chamados`, `convivencia`, `comunicados`, `governanca`, `cobranca`, `financas`, `condominio`, `visitantes` (lista de bloqueio, só leitura) | Sem unidade e sem funções de morador: só `sindico/` |
| Subsíndico | `sindico/` e `morador/` | Subconjunto de `sindico/` fora da substituição; todo `sindico/` em substituição | Sem pasta própria, ver decisão abaixo |
| Funcionário de limpeza | `limpeza/` | `chamados`, `reservas` (vistoria), `convivencia` (próprio score e recurso), `sync` | Também usa `interfaces/sync/` (offline) |
| Funcionário de portaria | `portaria/` | `visitantes`, `encomendas`, `reservas` (do dia e vistoria), `chamados` (abrir), `comunicados` (responder), `condominio` (blocos e portarias), `sync` | Também usa `interfaces/websocket/` e `interfaces/sync/` |
| Administradora | `administradora/` | `condominio`, `configuracao`, `cobranca`, `pagamentos`, `financas`, `relatorios` (catálogo exclusivo), `convivencia` (consulta e julgamento por RN-RC-03 e RN-RC-07), `comunicados`, `visitantes` (lista de bloqueio), `governanca` (regras de reeleição) | Painel web com vários condomínios (arq. 4.4) |
| Admin da plataforma | `plataforma/` | `plataforma`, `condominio` (cadastro de condomínio e plano), `configuracao` (padrões de plataforma), `auditoria` | Só o painel da plataforma, sem tabelas de tenant (arq. 4.4) |
| Conselho fiscal | `conselho-fiscal/` e `morador/` | `financas` (leitura, comentário, exportação), `convivencia` (julga nos casos do PRD 3), `governanca` (condução eleitoral pela interface comum, RN-VO-13) | "Também são moradores" (PRD 3): usa as duas pastas |
| Proprietário não residente | `proprietario-nao-residente/` | `governanca` (voto e procurador), `cobranca`, `pagamentos`, `condominio` (contrato de locação), `convivencia` (visão limitada, RN-RC-16), `comunicados` (leitura de gerais) | Ver decisão 1 |
| Manutenção | Nenhuma | Nenhum | Perfil só **proposto no protótipo**, fora do PRD; sem pasta até o Pedro decidir (AGENTS.md, próximos passos 3) |

**Decisões de agrupamento (Proposta).**

1. **`proprietario-nao-residente/` é pasta própria.** A matriz o trata à parte e com um conjunto restrito: vota, paga o que é responsável, acompanha contrato, multas e reclamações validadas contra a unidade; não reserva, não abre chamado, não reclama, não avalia (PRD 3). Dentro de `morador/` seria preciso negar quase tudo. O proprietário que mora na unidade é morador e usa só `morador/`.
2. **Não existe `subsindico/`.** O protótipo dá ao subsíndico "as mesmas abas do síndico" (prototipo/README.md), com Gestão enxuta fora da substituição. O papel por mandato é **dado** (RN-CD-12, RN-CD-28), resolvido pelos guards (arq. 3.3.1), então a mesma rota de `sindico/` responde ou recusa conforme o papel efetivo (exemplo: "Em substituição" na matriz). A única ação exclusiva, "sugerir comunicado ao síndico", fica em `sindico/` com permissão só para o subsíndico fora da substituição. Se as telas divergirem muito, criar `subsindico/` é uma mudança de organização, não de regra.
3. **Síndico morador e síndico profissional dividem `sindico/`.** Mesmas funções de gestão; a diferença (morador x sem unidade) é de `morador/`, não de `sindico/`.
4. **`plataforma/` é só o painel do Admin.** Ninguém da plataforma opera dentro de um condomínio; `administradora/` atende só a administradora (o perfil Suporte foi retirado em 29/12/2026).
5. **`comum/` guarda o que não tem perfil dono:** acesso e sessão (`/acesso/*`), preferências de notificação e dispositivos, URL assinado de arquivos, cópia e exclusão LGPD, o **endpoint único de score** (ADR-010) e recurso de decisão, que várias colunas da matriz usam. Critério: ação aberta a três ou mais perfis com o mesmo DTO.
6. **Interfaces transversais em pastas próprias:** `webhooks/` (sem sessão de usuário, autenticação do provedor: no Asaas, token no cabeçalho), `websocket/` (autenticação no handshake, salas autorizadas pelo servidor, arq. 3.4) e `sync/` (lote ordenado, `op_id`, cursor, ADR-003).

### 3.4 Regra de ouro: a pasta organiza, não protege

- **Controllers de interface não têm regra de negócio.** Só leem a requisição, validam a entrada com o esquema gerado do contrato em `shared-types`, chamam **um** caso de uso do módulo e montam o DTO de resposta do perfil. Nenhum `if` sobre regra de domínio (prazo, estado, valor, quem pode julgar) mora em controller.
- **A autorização é sempre validada nos guards e na RLS, nunca pela pasta.** Estar em `morador/` não dá nem tira permissão. Todo controller, em qualquer pasta, passa pela cadeia de guards (D11) e abre o `TenantContext`; a RLS é a última barreira (arq. 3.3.1, 4.3). Mover um arquivo de pasta não pode abrir acesso.
- **O mapeador de resposta é por perfil, na interface.** O tipo de transporte é gerado do contrato em `packages/shared-types`, sem redefinição manual. O caso de uso devolve dados do domínio; cada pasta de interface os converte no DTO gerado sem campos de identidade protegida (arq. 3.9.2; exemplo: o alvo da reclamação nunca recebe o autor, ADR-010). O teste de vazamento roda por DTO e por perfil (seção 4.8).
- **Esconder botão não é controle de acesso** (UF 15); a API valida sempre.

## 4. Padrões de código

**Decidido (AGENTS.md):** o código segue SOLID, GRASP e GoF, com inversão de dependência por portas e adaptadores. As demais escolhas desta seção são propostas, salvo a fonte dos contratos e a geração compartilhada aprovadas no ADR-015 ou onde marcado.

### 4.1 Camadas e fluxo de requisição

Fluxo oficial de D11 (Proposta), com a pasta onde cada etapa vive:

| Etapa | O que faz | Onde vive |
| --- | --- | --- |
| 1. Versão mínima | Recusa cliente antigo com `426` (usa `X-App-Version`) | `compartilhado/autorizacao/` |
| 2. Autenticação | JWT com `sub` e `sid`, sessão válida; senão `401` (ADR-007) | `compartilhado/autorizacao/` |
| 3. Contexto | Vínculo com `X-Condominio-Id` e `X-Unidade-Id`; senão `403` | `compartilhado/autorizacao/` |
| 4. Perfil e papel por mandato | Papel efetivo hoje; substituição é dado; senão `403` | `compartilhado/autorizacao/` |
| 5. Unidade | Dono do dado, por exemplo SEG-17 | `compartilhado/autorizacao/` |
| 6. Validação | Esquema gerado do contrato em `shared-types` | `interfaces/http/<perfil>/` |
| 7. TenantContext | `BEGIN` e `set_config(..., true)` com condomínio, usuário, unidade e papel | `compartilhado/tenant/` |
| 8. Caso de uso | Aplica regras RN, usa repositórios e portas | `modulos/<dominio>/aplicacao/` |
| 9. Mesma transação | Grava `evento_saida` e `auditoria` junto da mudança | `compartilhado/outbox/`, `modulos/auditoria/` |
| 10. COMMIT e resposta | Variáveis de contexto somem; DTO do perfil | `interfaces/http/<perfil>/` |

```mermaid
flowchart LR
    C["Controller de interface<br/>(só traduz)"] --> G["Guards<br/>(cadeia D11)"]
    G --> V["Validação estrutural pelo contrato"]
    V --> T["TenantContext.executar(...)"]
    T --> U["Caso de uso"]
    U --> D["Dominio<br/>(regras)"]
    U --> R["Repositório (porta)"]
    U --> P["Portas externas<br/>(gateway, e-mail)"]
    U --> O["Outbox e auditoria<br/>(mesma transação)"]
    R --> DB[("PostgreSQL com RLS")]
```

Webhooks e jobs **não** passam pelos guards de usuário: abrem o `TenantContext` a partir do condomínio da cobrança referenciada ou do payload do job (arq. 4.4, D11).

### 4.2 SOLID, GRASP e GoF no projeto

Exemplos concretos, todos Proposta:

| Princípio ou padrão | Onde se aplica | Como |
| --- | --- | --- |
| **S** (responsabilidade única) | Casos de uso | Um arquivo por caso de uso (`criar-reserva.caso-de-uso.ts`); controller só traduz; repositório só persiste |
| **O** (aberto e fechado) | Formas de pagamento, regras de visibilidade de score | Nova forma ou nova regra entra como nova classe registrada, sem editar as existentes |
| **L** (substituição de Liskov) | Adaptadores do gateway | Qualquer adaptador de `PaymentGateway` (inclusive o dublê de teste) cumpre o mesmo contrato, inclusive nos erros |
| **I** (segregação de interfaces) | Portas | Portas pequenas por necessidade (`CobrancaDeReservaPorta` expõe só o que `reservas` usa, não toda a API de `pagamentos`) |
| **D** (inversão de dependência) | `PaymentGateway`, `Mailer`, `PushSender`, `ArmazenamentoDeObjetos` | Domínio depende da interface em `compartilhado/portas/`; adaptador em `integracoes/` é injetado pelo NestJS |
| **Information Expert** (GRASP) | Entidades de domínio | Quem tem o dado calcula: a reserva sabe se pode ser cancelada com reembolso; a cobrança sabe calcular multa e juros do dia (RN-FI-06, RN-FI-08) |
| **Controller** (GRASP) | Casos de uso | O caso de uso é o controlador de sistema; o controller HTTP é só adaptador de protocolo |
| **Low Coupling e High Cohesion** | Módulos | Fronteira pelo `index.ts` e regras de lint (3.2); eventos em vez de chamadas circulares (`pagamentos` avisa por `pagamento.confirmado`) |
| **Pure Fabrication** (GRASP) | `TenantContext`, outbox, `RotinaBase` | Classes sem conceito de negócio que existem para manter baixo acoplamento |
| **Protected Variations** (GRASP) | Gateway, e-mail, banco | A incerteza (ADR-002, ADR-005, ADR-008) fica atrás de porta |
| **Adapter** (GoF) | `integracoes/pagamento/<provedor>`, `integracoes/email/<provedor>`, `push/`, `armazenamento/` | Traduz a API do serviço externo para a porta (`criarSubconta`, `criarCobranca`, `consultar`, `reembolsar`, `validarWebhook`; arq. 3.6) |
| **Strategy** (GoF) | Emissão por forma de pagamento (boleto com QR Pix, Pix, cartão; RN-FI-02); quem julga a reclamação (RN-RC-03, RN-RC-07); visibilidade de score (ADR-010) | Família de algoritmos intercambiáveis escolhida por dado (`cobranca.formas_pagamento`, papel, tabela de regras). O cálculo de multa e juros é função pura de domínio com os parâmetros de RN 13; vira Strategy só se surgir mais de uma política |
| **Observer** (GoF) | Eventos de domínio via outbox | Módulo publica `evento_saida` na transação; `notificacoes`, `tempo-real` e outros módulos assinam. Entrega pelo menos uma vez, consumidores idempotentes (MER/DER 4.12) |
| **Template Method** (GoF) | `RotinaBase` | Esqueleto fixo (abrir contexto, checar idempotência, executar, registrar `execucao_rotina`, tratar falha); cada rotina implementa só `executar` (seção 5) |
| **Factory** (GoF) | `NotificacaoFactory` | Monta texto seguro e canal por tipo de notificação, com lista fixa de tipos obrigatórios (RF-NO-01, arq. 3.7) |
| **Repository** | `*.repositorio.ts` em `portas/`, implementação em `infra/` | O caso de uso não conhece SQL; testes usam repositório em memória |
| **State** (GoF) | Reserva, cobrança, lançamento, reclamação | Estados e transições em `dominio/estado-*.ts`; transições monotônicas (um evento atrasado de "pendente" não desfaz "pago", arq. 3.6) |
| **Facade** (GoF) | `index.ts` de cada módulo | Superfície pública mínima do módulo |
| **Chain of Responsibility** (GoF) | Guards do NestJS | Cadeia 1 a 5 da tabela 4.1; cada guard decide ou recusa |
| **Circuit Breaker** (padrão de resiliência) | Chamadas ao gateway | Tempo limite, nova tentativa com recuo e disjuntor (arq. 3.6, Proposta) |

### 4.3 Convenções de nomes

| Item | Convenção (Proposta) |
| --- | --- |
| Idioma | Domínio em **português** (`reserva`, `cobranca`, `vinculo`), coerente com as RN e o MER/DER; termos técnicos já usados nos docs em inglês (`TenantContext`, `PaymentGateway`, `Mailer`, `outbox`) ficam como estão |
| Pastas e arquivos | `kebab-case`, sem acento (`conselho-fiscal`, `criar-reserva.caso-de-uso.ts`) |
| Sufixos | `.module.ts`, `.controller.ts`, `.guard.ts`, `.caso-de-uso.ts`, `.entidade.ts`, `.repositorio.ts` (porta) e `.repositorio-sql.ts` (implementação), `.porta.ts`, `.adaptador.ts`, `.rotina.ts`, `.evento.ts`, `.consumidor.ts`, `.dto.ts` (mapeamento da resposta por perfil, sem redefinir contrato), artefatos de tipos/esquemas gerados em `shared-types` (nomes definidos com o gerador), `.spec.ts` (unidade, ao lado do arquivo) |
| Classes | `PascalCase` (`CriarReservaCasoDeUso`, `AdaptadorAsaas`, provedor escolhido em 10/11/2026) |
| Eventos | `<entidade>.<fato no passado>` (`visitante.cadastrado`, `pagamento.confirmado`, nomes dos docs) |
| Parâmetros | Chaves do catálogo RN 13 exatamente como estão (`reserva.lembrete_antecedencia_horas`) |
| Tabelas e colunas | As do MER/DER; o backend não renomeia |

### 4.4 Validação de entrada

**Decisão de Pedro em 14/11/2026 (ADR-015):** tipos e esquemas estruturais gerados a partir de OpenAPI (HTTP) e AsyncAPI (tempo real), em `packages/shared-types`, compartilhados pelo app e pela API. Não manter Zod/DTOs manuais equivalentes como segunda fonte. Gerador, versão e eventual saída Zod dependem de PoC que preserve a semântica dos contratos, antes da implementação; ver arquitetura 5.3. Regeneração determinística e testes de conformidade serão obrigatórios no CI futuro. O controller valida com o esquema antes de chamar o caso de uso; valor fora da faixa de parâmetro é recusado com a faixa na mensagem (RN 13). Regras que dependem de dados (ex.: "data não futura nem em mês fechado", RN-FI) ficam no domínio e no banco, não só no esquema. Valores monetários em inteiros, centavos (arq. 3.6, RN 12).

### 4.5 Tratamento de erros padronizado

Formato único de erro (Proposta): `{ codigo, mensagem, detalhes?, request_id }`, com `codigo` definido no contrato e gerado em `shared-types` e o texto mostrado ao usuário vindo dos padrões do Design System (UF 15 e DS 13.4). O filtro global em `compartilhado/erros/` converte erros de domínio e de infraestrutura.

| Situação | HTTP | Origem |
| --- | --- | --- |
| Sessão expirada ou inválida | `401` | Guard de autenticação; UF 15 ("Por segurança, entre de novo na sua conta.") |
| Sem vínculo com o condomínio ou a unidade; sem permissão para o papel efetivo | `403` | Guards de contexto, papel e unidade; UF 15 |
| Versão do app abaixo do mínimo | `426` | Guard de versão (Proposta, D11); UF 15 ("Atualize o app para continuar.") |
| Recurso de outro condomínio | `404` | Indistinguível de "não existe", nunca `403` que confirme existência (arq. 4.11) |
| Entrada inválida | `400` | Validação estrutural pelo contrato |
| Regra de negócio violada: prazo, regra temporal ou de cadastro (ex.: horário fora da antecedência) e mês financeiro fechado | `422` | Erro de domínio; decisão de Pedro em 16/11/2026 (guia da API, seção 8). Substituído em 20/11/2026: antes todo erro de regra de negócio era `422` (Proposta) |
| Conflito (horário já reservado, dado alterado por outra pessoa, voto repetido) e estado inválido do recurso (`<MODULO>_ESTADO_INVALIDO`) | `409` | RN-RE-04, `EXCLUDE` no banco, UF 15 ("Estas informações mudaram..."); decisão de Pedro em 16/11/2026 (guia da API, seção 8). Substituído em 20/11/2026: antes só conflito |
| Limite de taxa excedido | `429` | Lacuna de limites (arq. 3.3); proposta de partida por IP e e-mail |
| Erro do servidor | `500` e `503` | UF 15 ("Algo deu errado do nosso lado..."); enviado ao Sentry com dados filtrados |

Resposta de acesso (`/acesso/codigo`) é a mesma para e-mail cadastrado ou não (RN-CD-02, SEG-04). Erro nunca devolve corpo de reclamação, avaliação ou voto (ADR-010).

**Implementado no RM-24 (23/11/2026).** O filtro global `FiltroDeErros` está em `compartilhado/erros/`, com a hierarquia de erros. O `request_id` é igual ao `X-Request-Id`, gerado no servidor. O `500` não devolve mensagem interna nem stack, e a `HttpException` do Nest é mapeada pelo status. Códigos usados: `REQUISICAO_INVALIDA`, `SESSAO_EXPIRADA`, `SEM_PERMISSAO`, `VINCULO_INVALIDO`, `RECURSO_NAO_ENCONTRADO`, `CONFLITO_DADO_ALTERADO` (ou `<MODULO>_ESTADO_INVALIDO`), `REGRA_DE_NEGOCIO_VIOLADA`, `CHAVE_DE_IDEMPOTENCIA_REUTILIZADA`, `LIMITE_DE_TAXA_EXCEDIDO` e `ERRO_INTERNO`.

**Contrato da API (Proposta de 10/11/2026).** O formato de erro, os valores de `codigo`, a autenticação, o versionamento, a paginação e as demais convenções estão em [`api/01-guia-da-api.md`](api/01-guia-da-api.md); os endpoints, em [`api/README.md`](api/README.md) e `api/openapi/`.

### 4.6 Idempotência

| Ponto | Mecanismo | Origem |
| --- | --- | --- |
| Sincronização offline | `op_id` único por condomínio; reenvio não duplica; carga diferente com o mesmo `op_id` é recusada | ADR-003, MER/DER 4.12 |
| Webhook do gateway | Unicidade em `evento_gateway` por provedor, conta recebedora e id do evento (ou só provedor e id, quando o provedor o garante único); repetição responde `200` sem reprocessar; evento sem correlação válida vai para `evento_gateway_quarentena` | arq. 3.6, MER/DER 4.10, SEG-17 |
| Jobs e rotinas | Cada rotina grava só o que falta; chave única por efeito (ex.: cobrança do mês X da unidade Y) | arq. 3.5, `execucao_rotina.chave_idempotencia` |
| Consumidores do outbox | Idempotentes, sem presumir entrega exatamente uma vez; `chave_idempotencia` em `notificacao` e `evento_saida` | MER/DER 4.12 |
| Ações do cliente que cobram ou reservam (POST) | Cabeçalho `Idempotency-Key` opcional por requisição, guardado por 24 h, em tabela por condomínio, usuário e chave com hash do corpo; mesma chave com corpo diferente responde `422` (E17, aprovada por Pedro em 20/11/2026) | **Proposta técnica (fora das RN)**; a reserva já tem trava por `EXCLUDE` no banco. **Implementado no RM-24 (23/11/2026)** em `compartilhado/idempotencia/`: a guarda é gravada na mesma transação do ato; o hash é sha256 do corpo canonicalizado, com método e rota comparados; resposta de erro não é guardada (o rollback leva a guarda e o reenvio executa de novo); a corrida é resolvida pelo `23505` na PK; chave expirada é sobrescrita por `UPDATE`. Ainda não está ligado a rota de negócio |
| Pagamento em duplicidade | Alerta à administradora, devolução ou abatimento auditados | RN-FI-19 |

### 4.7 Transações, outbox e auditoria

- **Uma requisição, uma transação, um contexto de condomínio.** O caso de uso roda dentro de `TenantContext.executar(contexto, fn)`; não existe acesso ao banco fora dele e o pool não pode ser usado direto (regra de lint, arq. 4.3).
- **Outbox transacional (Proposta, arq. 3.3 e ADR-006).** A mudança de domínio, o `evento_saida` e a linha de `auditoria` são gravados na mesma transação. O worker despacha o outbox (consulta com `FOR UPDATE SKIP LOCKED` e `NOTIFY` para o tempo real) para push, e-mail e WebSocket. Se o processo cair, nada se perde.
- **E-mails de acesso fora do outbox (complemento de Pedro à E13, 23/11/2026).** `evento_saida` continua de tenant; os e-mails de acesso do RM-20 (código e recuperação) saem pela porta `Mailer` direto, sem outbox; se o envio falhar, o usuário pede reenvio (60 s), com resposta igual com ou sem conta (RN-CD-02); o despachante do RM-24 é provado com evento de condomínio.
- **Auditoria append-only (SEG-08, arq. 3.9.1).** O papel de banco da aplicação só tem `INSERT` e `SELECT`; gatilho rejeita alteração e exclusão. Cobre as ações listadas em SEG-08 e RN 14.
- **Despachante do outbox implementado no RM-24 (23/11/2026).** Roda só no worker, em `compartilhado/outbox/despachante.ts`, e descobre os condomínios com pendência pelo escopo `sistema`, que só o worker pode importar (lint `no-restricted-imports` em `packages/config/eslint.mjs`). Depois abre o contexto de cada condomínio, pega um lote com `for update skip locked` e chama o manipulador por `tipo` (Strategy). Em sucesso grava `publicado_em`; em falha grava `tentativas+1` e `ultimo_erro_sanitizado` (só tipo e código do erro). O limite de 10 tentativas é provisório, **a confirmar por Pedro**. A auditoria passa pelo `AuditoriaServico` de `modulos/auditoria`, na transação recebida.
- **Operações indivisíveis** com função ou restrição no banco quando o MER/DER manda: estorno (`estornar_lancamento`), conflito de reserva (`EXCLUDE`), voto (duas inserções na mesma transação, `voto_registro` e `voto_conteudo`, ADR-009).

### 4.8 Logs e auditoria de execução

**Decidido:** Sentry + logs (PRD 10). **Proposta (arq. 6.8):** logs em JSON com `request_id`, `condominio_id`, `usuario_id`, perfil, rota e duração; nunca nome, e-mail, documento nem corpo de reclamação, avaliação ou voto, também no Sentry (ADR-010). O `logger` de `compartilhado/` aplica a lista de campos proibidos e os testes verificam. Cada execução de rotina vai para `execucao_rotina` (RN 14).

**Implementado no RM-24 (23/11/2026).** O logger JSON remove as chaves que contêm termos proibidos (nome, email, documento, cpf, cnpj, telefone, celular, senha, token, authorization, cookie, corpo, relato, descricao, avaliacao, comentario, voto) e mascara em texto os padrões de e-mail, CPF/CNPJ, telefone e Bearer. Um erro é registrado só pelo tipo e pelo código, nunca pela mensagem. A rota é registrada pelo padrão, sem URL, corpo nem query.

### 4.9 Testes

A estratégia completa será escrita em `docs/08-qualidade/`; aqui ficam os níveis esperados no backend (Proposta, reforçando arq. 4.11 e RNF-16).

| Nível | O que cobre | Observação |
| --- | --- | --- |
| Unidade por caso de uso | Regra RN com repositórios em memória e portas falsas; relógio injetável (RNF-16) | Rápido, sem banco; um `.spec.ts` ao lado de cada caso de uso |
| Dublê de adaptador | `PaymentGateway` e `Mailer` simulados, inclusive gateway fora do ar, boleto não pago e reembolso que falha | arq. 6.3 |
| Integração com RLS | PostgreSQL real em contêiner, papel `app_user`, migrações aplicadas pelo papel dono | Gatilhos de `lancamento` e `auditoria`, `EXCLUDE` de reservas |
| Isolamento de tenant | Catálogo de RLS, dois tenants (leitura e escrita), sem contexto, vazamento no pool, jobs, WebSocket, arquivos | Obrigatório no CI, bloqueia o merge (arq. 4.11) |
| Vazamento de identidade | Por DTO sensível e por perfil, ausência dos campos de identidade; limites mínimos (2 funcionários, 3 avaliações) | ADR-010 |
| Rotinas | Idempotência (duas execuções, mesmo resultado), fuso do condomínio, fan-out isolado | Seção 5 |
| Ponta a ponta | Fluxos por perfil contra staging com sandbox do gateway | arq. 6.7 |

## 5. Rotinas agendadas (jobs)

**Decidido:** jobs no backend (PRD 10); 22 rotinas das RN 14 (a 22ª é a conciliação diária com o gateway, decisão de Pedro em 15/11/2026, SEG-17); cada execução registrada em log (RN 14).

### 5.1 Mecanismo

| Item | Proposta | Origem |
| --- | --- | --- |
| Worker | Mesmo código da API, ponto de entrada `main.worker.ts`, sem HTTP, escalável separado. No plano gratuito do Render não há serviço de worker: em dev e staging o worker roda no mesmo serviço web da API, e as rotinas param quando o serviço dorme (ADR-004) | arq. 3.5, D12 |
| Fila e agendador | `pg-boss` (fila e cron sobre o PostgreSQL, enfileiramento na mesma transação do outbox). Alternativa: BullMQ + Redis | ADR-006, estado Proposto |
| Fan-out | Um agendador leve enumera os condomínios ativos e enfileira **um job por condomínio**, com `condominio_id` no payload; cada execução abre o `TenantContext` de **um** condomínio; falha e repete isolada | arq. 3.5, 4.7 |
| Jobs globais | Só os de plataforma listados (ex.: rotina 1), com papel de job de políticas explícitas, ou enumerando condomínios | arq. 4.4, 4.7, D12 |
| Fuso | Campo de fuso por condomínio, padrão `America/Sao_Paulo`; disparo de hora em hora verifica quem entrou em "00:00 local" (rotinas 3, 9, 13), na faixa de madrugada de 00:00 a 06:00 local (rotinas 4, 7, 12, 14, 15, 16, 18, 19 e as etapas de efeito de 10 e 20, em sequência), em "09:00 local" (rotinas 8, 11, 17 e as etapas de aviso de 10 e 20) ou "23:59 local do último dia do mês" (rotina 6) | ADR-012 (Proposto) |
| Idempotência | Cada rotina grava só o que falta, com chave única por efeito; disparo repetido na virada não duplica | arq. 3.5, ADR-012 |
| Registro | Tabela `execucao_rotina` (rotina, janela, início, fim, estado, chave de idempotência, erro sem dado sensível); falhas repetidas geram alerta no Sentry | arq. 3.5, MER/DER 4.12 |
| Template Method | `RotinaBase` em `compartilhado/rotinas/`: o esqueleto abre o contexto, verifica a chave, chama `executar`, grava `execucao_rotina` e trata a falha; cada rotina é uma classe `*.rotina.ts` no módulo dono | Padrão GoF, AGENTS.md |
| Catálogo | `src/rotinas/catalogo.ts` liga cada rotina a frequência, tipo de fan-out e classe; o agendador lê o catálogo | Proposta |

```mermaid
flowchart TB
    CRON["Cron do pg-boss"] --> ENUM["Enumerador<br/>condomínios ativos e fuso"]
    ENUM -->|"um job por condomínio"| FILA[("Fila no PostgreSQL")]
    EVT["Evento de domínio<br/>(rotina 5)"] -.-> FILA
    ATR["Job com atraso<br/>(5.4)"] -.-> FILA
    FILA --> RB["RotinaBase.rodar()"]
    RB --> TC["TenantContext de um condomínio"]
    TC --> EX["rotina.executar()<br/>(classe do módulo dono)"]
    EX --> REG[("execucao_rotina")]
    EX --> OUT[("evento_saida")]
```

**Proposta técnica (fora das RN):** o contrato de `RotinaBase` tem `executar(contexto, janela)` e `chaveDeIdempotencia(contexto, janela)`. A janela é o período a processar (dia local, mês, intervalo de 5 min).

### 5.2 As 22 rotinas

Frequências, fan-out e origem vêm de arq. 3.5 e RN 14. A coluna do módulo dono segue D (4.8), Proposta.

| # | Rotina | Frequência | Fan-out | Módulo dono | Origem |
| --- | --- | --- | --- | --- | --- |
| 1 | Expirar reservas não pagas | A cada 5 min | Global, filtra por prazo | `reservas` | RN-RE-03 |
| 2 | Saída não registrada (visitas com mais de 24 h) | A cada hora | Por condomínio | `visitantes` | RN-VI-07 |
| 3 | Visitantes que não vieram | Diária, meia-noite local | Por condomínio (fuso) | `visitantes` | RN-VI-09 |
| 4 | Recuperação de score (+5 após 2 meses de regularidade) | Diária, madrugada (00:00 a 06:00 local) | Por condomínio | `convivencia` | RN-SC-08 |
| 5 | Bloqueio de reservas gratuitas | A cada alteração de score | Disparado por evento, não por cron | `convivencia` (efeito em `reservas`) | RN-SC-09 |
| 6 | Fechamento da pesquisa | Último dia do mês, 23h59 local | Por condomínio (fuso) | `convivencia` | RN-PE-05 a 08 |
| 7 | Faltas em reservas | Diária, madrugada (00:00 a 06:00 local) | Por condomínio | `reservas` | RN-RE-10 |
| 8 | Lembretes de encomenda | Diária, 09:00 local | Por condomínio | `encomendas` | RN-EN-03, RN-EN-04 |
| 9 | Entregas esperadas que não chegaram | Diária, meia-noite local | Por condomínio (fuso) | `encomendas` | RN-EN-12, RN-EN-13 |
| 10 | Prazos de reclamação e chamado | Diária, duas etapas: efeito na madrugada (00:00 a 06:00 local), aviso às 09:00 local | Por condomínio | `convivencia` e `chamados` | RN-RC-04, RN-RC-06, RN-CH-06 |
| 11 | Lembrete de avaliação de chamado | Diária, 09:00 local | Por condomínio | `chamados` | RN-CH-17 |
| 12 | Encerrar reclamações sem recurso | Diária, madrugada (00:00 a 06:00 local) | Por condomínio | `convivencia` | RN-RC-15 |
| 13 | Limpeza de dados offline | Diária, meia-noite local | Por condomínio (fuso); complementada pela limpeza local no aparelho | `sync` | RN-OF-06, SEG-09 |
| 14 | Anonimização de visitantes | Diária, madrugada (00:00 a 06:00 local) | Por condomínio (`visitante.retencao_meses`) | `visitantes` | RN 8.4, SEG-10 |
| 15 | Gerar cobranças mensais | Diária, madrugada (00:00 a 06:00 local) | Por condomínio | `cobranca` | RN-FI-05 |
| 16 | Marcar cobranças em atraso (multa e juros) | Diária, madrugada (00:00 a 06:00 local) | Por condomínio | `cobranca` | RN-FI-06, RN-FI-09 |
| 17 | Lembretes de cobrança | Diária, 09:00 local | Por condomínio | `cobranca` (canal não definido em RF-FI-11) | RN-FI-16 |
| 18 | Lançamentos recorrentes | Diária, madrugada (00:00 a 06:00 local) | Por condomínio | `financas` | RN-FI-26 |
| 19 | Fechar o mês financeiro | Diária, madrugada (00:00 a 06:00 local); fecha no dia configurado | Por condomínio | `financas` | RN-FI-28 |
| 20 | Fim de contrato de locação | Diária, duas etapas: desativação na madrugada (00:00 a 06:00 local), aviso às 09:00 local | Por condomínio | `condominio` | RN-CD-21 |
| 21 | Lembrete de reserva (envio antecipado para 21:00 da noite anterior se o horário calculado cair entre 00:00 e 08:59 locais) | A cada 5 min | Por condomínio (parâmetro e fuso por condomínio); idempotente por reserva | `reservas` (envio pelo `notificacoes`) | RN-RE-14, RF-RE-10 |
| 22 | Conciliação diária com o gateway | Diária, madrugada (00:00 a 06:00 local; ordem do catálogo, ADR-012) | Global, enumera condomínios | `pagamentos` | SEG-17; arq. 3.6; decisão de Pedro em 15/11/2026 |

**Rotina 21 em detalhe (decidido nas RN).** Envia **uma única vez** um push ao morador que fez a reserva **Confirmada**, com `reserva.lembrete_antecedencia_horas` de antecedência (padrão 24 h, faixa de 1 a 72 h, por condomínio). Ignora reserva aguardando pagamento, cancelada, cancelada pelo condomínio, expirada ou confirmada depois do horário de envio (inclusive depois das 21:00 antecipadas, confirmado por Pedro em 09/11/2026). Canal só push, opcional e ligado por padrão (preferência `lembrete de reserva`), com atalho para ver e cancelar (RN-RE-14, RF-RE-10, MER/DER 4.12). **Horário de envio (decisão de Pedro em 09/11/2026, RN-RE-14).** O horário calculado é `inicio - parametro`, no fuso do condomínio. Se a hora local dele estiver entre 00:00 e 08:59, o envio é antecipado para as 21:00 do dia anterior à data local desse horário calculado, nunca adiado; entre 09:00 e 23:59, o envio é o próprio horário calculado. Exemplo: início sábado 02:00, parâmetro 24 h, calculado sexta 02:00, envio quinta 21:00. A rotina continua a cada 5 min e não passa pela fila das 09:00 do `notificacoes` (6.4).

**Função pura no domínio de reservas (proposta técnica, fora das RN).** O cálculo fica numa função sem relógio, banco ou I/O, o que a torna testável sozinha:

```
horarioEnvioLembrete(inicio: Instante, antecedenciaHoras: number, fuso: string): Instante
  calculado = inicio - antecedenciaHoras horas
  local     = calculado convertido para o fuso
  se local.hora < 9:  retorna (local.data - 1 dia) às 21:00 no fuso, convertido para Instante
  senão:              retorna calculado

deveEnviarLembrete(reserva, agora, antecedenciaHoras, fuso): boolean
  envio = horarioEnvioLembrete(reserva.inicio, antecedenciaHoras, fuso)
  retorna reserva.estado == Confirmada
      e reserva.confirmadaEm <= envio   // confirmada depois do envio: sem lembrete
      e envio <= agora < reserva.inicio
      e lembrete ligado e ainda não enviado
```

Casos de teste mínimos: calculado 00:00, 08:59 e 09:00 (limites); exemplo de 02:00 de sábado com 24 h; parâmetros de 1 e 72 h; confirmação às 20:59 e às 21:01 do envio antecipado (esta sem lembrete); confirmação depois do horário calculado; fuso diferente de `America/Sao_Paulo` (a data e a hora locais mudam, o instante não); reserva cancelada entre o cálculo e o envio. Em transição de horário de verão, as 21:00 locais valem pela hora de parede do fuso. A antecipação máxima é de quase 12 h (calculado 08:59, envio 21:00 da véspera).

Implementação proposta: como o envio pode vir até 12 h antes do horário calculado, a rotina seleciona reservas confirmadas ainda não notificadas com início até `agora + parametro + 12 h` e aplica `deveEnviarLembrete` a cada uma (a seleção só reduz candidatas; a decisão é da função). Para cada reserva aprovada, publica um `evento_saida`, e o `notificacoes` aplica a preferência; a chave de idempotência é a reserva, o que garante envio único mesmo com repetição do job. Como a decisão usa `envio <= agora`, e não uma janela de 5 min, uma execução atrasada ainda envia, desde que o início não tenha passado.

**Notas sobre a tabela.**

- A rotina 5 não é cron: é consumidor do evento de alteração de score (D12).
- Horário das rotinas diárias (decisão de Pedro em 09/11/2026, RN 14): as que não têm horário próprio (4, 7, 12, 14, 15, 16, 18, 19, 22) rodam na faixa de madrugada, de 00:00 a 06:00 no fuso do condomínio, em sequência; as que enviam lembrete ou aviso a pessoas (8, 11, 17) rodam às 09:00 locais. As rotinas 10 e 20 têm duas etapas com horários diferentes, sem virar rotina nova (continuam 22 no total): efeito de regra na madrugada e aviso às 09:00. **Motivo (SRP):** separar a mudança de estado do envio do aviso dá a cada etapa uma única razão para mudar e permite repetir uma etapa sem repetir a outra. Na proposta, cada etapa é um método da mesma classe `*.rotina.ts`, com chave de idempotência própria no catálogo (`executarEfeito` e `executarAviso`). **Push gerado por rotina da madrugada** (4, 7, 12, 15, 16 e etapas de efeito de 10 e 20): o evento sai do outbox na hora, e o `notificacoes` agenda o envio para as 09:00 locais (ver 6.4). **Proposta técnica (fora das RN):** o catálogo guarda a faixa de cada rotina (`meia-noite`, `madrugada` ou `09:00`), o mesmo disparo horário do ADR-012 enfileira o que venceu naquela hora, e dentro da madrugada a ordem é a do catálogo, com a 15 antes da 16 e a 18 antes da 19.
- As rotinas 1 e 21 rodam a cada 5 min. A **rotina 22** compara as cobranças e os pagamentos locais com o gateway (Asaas) e registra as divergências para tratamento (SEG-17); aplica a mesma máquina de estados monotônica do webhook e não duplica baixa. Para a 21, enfileirar um job para todo condomínio a cada 5 min pode ser desperdício em condomínio sem reservas; **Proposta técnica (fora das RN):** o enumerador pode filtrar condomínios com reserva confirmada na janela antes de enfileirar.

### 5.3 Jobs fora da tabela das 22

Também são jobs (D12, arq. 3.6, 3.7, 3.11): processamento de webhook do gateway, conciliação por consulta e processamento de webhook (a conciliação diária é a rotina 22), envio de push e e-mail e debounce da lista de visitantes (RN-VI-17), exportações de finanças (CSV e PDF), relatórios gerenciais privados do catálogo RN-RL-02 e despacho do outbox. Todos abrem o `TenantContext` de um condomínio, exceto o despacho do outbox e a rotina 22 (conciliação global), que enumeram condomínios.

### 5.4 Jobs com atraso programado

Prazos que nascem de um evento, tratados como jobs com `delay` criados no momento do evento, em vez de varredura (arq. 3.5, último parágrafo; D12). Proposta.

| Prazo | Regra | Job criado quando |
| --- | --- | --- |
| Reabertura de chamado em 48 h | RN-CH-07, RN-CH-15 | Conclusão efetiva do chamado |
| Janela de avaliação de 7 dias | RN-CH-17 (`chamado.janela_avaliacao_dias`) | Disponibilização da conclusão efetiva |
| Prazo de recurso de 7 dias | RN-RC-07 | Decisão da reclamação |
| Segundo turno em até 7 dias | RN-VO-07 | Encerramento do primeiro turno |
| Alerta de conselho fiscal ausente | RN-VO-09 | Evento que o gera (a confirmar nas RN) |

Cuidados: o job de atraso precisa ser **cancelável ou reconferido** na execução (por exemplo, a reserva cancelada antes do lembrete); a conclusão superada por correção da conclusão offline não reinicia as 48 h (ADR-014, RN-CH-15), então o job deve usar a disponibilização original, não a correção.

### 5.5 Destaques

#### a) QR Code Pix

**Mapa (o que as fontes definem).**

| Momento | O que acontece | Origem |
| --- | --- | --- |
| Cobrança da taxa condominial | A rotina 15 gera a cobrança de cada unidade 15 dias antes do vencimento pelo gateway; o **boleto registrado já traz QR Code Pix**, e Pix e cartão são as outras formas, conforme `cobranca.formas_pagamento` (ao menos uma ativa) | RF-FI-07, RN-FI-02, RN-FI-05, rotina 15, PRD 10 |
| Reserva paga | O morador paga por Pix (opção principal) ou cartão; o horário fica bloqueado até o prazo de pagamento (padrão 24 h); sem pagamento, a **rotina 1** expira a reserva e libera o horário. Pagamento recusado pode ser tentado de novo no prazo | RF-PG-01, RN-RE-03, RN-RE-04, rotina 1 |
| Segunda via | Sempre sai com o valor **atualizado**, com multa e juros do dia, calculados no servidor | RN-FI-08, RF-FI-07, arq. 3.6 (valores em centavos) |
| Confirmação | Webhook autenticado (no Asaas, por token no cabeçalho `asaas-access-token`) grava `evento_gateway`; job processa; baixa automática, comprovante por e-mail e lançamento financeiro automático | RF-FI-09, RF-PG-04, arq. 3.6, RN-FI-13, RN-FI-23 |
| Pagamento fora do app | Baixa manual com comprovante e motivo, auditada | RF-FI-10 |

**Fluxo proposto de emissão e segunda via (Proposta).** O caso de uso (`modulos/cobranca` ou `modulos/pagamentos`) calcula o valor do dia, chama a porta `PaymentGateway.criarCobranca(...)` com a forma escolhida (Strategy por forma de pagamento) e guarda o identificador externo da cobrança. A segunda via é um caso de uso sob demanda (rota proposta na pasta `morador/` e `proprietario-nao-residente/`, para o responsável financeiro): recalcula multa e juros e pede ao gateway uma nova emissão ou uma atualização, conforme o que o provedor suportar.

**Proposta técnica (fora das RN): renovação de QR dinâmico vencido.** Um job (por condomínio, frequência a definir) encontra cobranças ainda em aberto cujo QR Pix já expirou no provedor e pede novo QR, sem alterar valor nem vencimento da cobrança. Evita que o morador abra uma cobrança válida e encontre um QR morto. Não gera cobrança nova nem notificação obrigatória. Depende do que o provedor chamar de validade do QR.

**Proposta técnica (fora das RN): conciliação por consulta.** Além da conciliação diária (rotina 22, SEG-17), um job consulta o gateway sobre pagamentos pendentes além do prazo esperado de confirmação, para os quais o webhook não chegou, e aplica a mesma máquina de estados monotônica do webhook, de modo que consultar e receber o webhook juntos não duplica a baixa (`evento_gateway` com a unicidade do MER/DER 4.10). Divergências persistentes abrem alerta para a administradora.

**Pendente do ADR-002 (Aceito com ressalvas; falta a prova de conceito no sandbox e os prazos reais):** validade do QR Pix, se o QR é estático ou dinâmico, API de consulta e listagem de recebimentos e prazos reais de confirmação de boleto e Pix. O provedor é o Asaas (decisão de Pedro em 10/11/2026); os jobs acima ficam atrás da porta `PaymentGateway` (`consultar`) e esses pontos se confirmam na prova de conceito no sandbox e no piloto.

#### b) Lembretes de reserva

É a **rotina 21** (seção 5.2): RN-RE-14, RF-RE-10, parâmetro `reserva.lembrete_antecedencia_horas`, a cada 5 min, só reservas confirmadas, push opcional ligado por padrão, envio único, com antecipação para 21:00 da noite anterior quando o horário calculado cair entre 00:00 e 08:59 locais (função pura `horarioEnvioLembrete`). A **rotina 1** (expirar reservas não pagas, RN-RE-03) é complementar: reserva aguardando pagamento não recebe lembrete e expira. A rotina 7 trata faltas (RN-RE-10).

#### c) Limpeza de dados antigos

**Rotinas decididas.**

| # | Rotina | O que apaga ou anonimiza | Regra | Observações |
| --- | --- | --- | --- | --- |
| 13 | Limpeza de dados offline | Manda os aparelhos da portaria e da limpeza apagarem a cópia do dia; o app também apaga sozinho na primeira abertura de um novo dia | RN-OF-06, SEG-09, ADR-003 | Servidor orienta; a limpeza é local. A forma de o aparelho receber a ordem é detalhe do protocolo de sync |
| 14 | Anonimização de visitantes | Nome, documento e arquivos identificáveis de visitas mais antigas que `visitante.retencao_meses` (padrão 6, faixa 1 a 12) | RN 8.4, SEG-10, MER/DER 6.2 | Preserva o fato não identificável |

**Proposta técnica (fora das RN): manutenção de dados técnicos.** Job de limpeza (por condomínio onde o dado é de tenant), fora da lista das 22, para dados que não têm valor de negócio nem de prova:

| Alvo | Critério (Proposta) | Observação |
| --- | --- | --- |
| Sessões e refresh tokens expirados ou revogados | Depois de um prazo curto após o vencimento | Sem afetar sessões ativas |
| Códigos de acesso vencidos | Após o prazo de validade de 15 min mais folga | RF-AC-01 |
| Outbox já despachado (`evento_saida` com `publicado_em`) | Após um intervalo de segurança | Consumidores idempotentes continuam seguros |
| Registros antigos de `execucao_rotina` | Retenção definida por política | Mantém o histórico recente para diagnóstico |
| Tokens de push inválidos (`DeviceNotRegistered`) | Remoção imediata ao receber o recibo | Já previsto em arq. 3.7 |

**O que a limpeza não toca.** A trilha de `auditoria` (append-only, SEG-08); dados que a LGPD ou as regras mandam guardar; lançamentos financeiros e cobranças (mês fechado só se altera por estorno); `evento_gateway` e comprovantes (evidência financeira); votos e reclamações já anonimizados. Os prazos de retenção de logs e auditoria são lacuna (arq. 9.3), assim como a retenção da quarentena de webhooks (MER/DER P-09) e das operações de sync não enviadas (MER/DER P-07): este documento **não inventa prazos**, só o mecanismo.

**Backup** (RNF-13: diário, 7 dias, teste de restauração mensal; ADR-013) é infraestrutura: ver `docs/09-infra/` e arq. 6.9. Atenção à relação com a LGPD: ao restaurar, reaplicar exclusões e anonimizações feitas desde o backup (arq. 6.9, MER/DER 6.2).

## 6. Serviços externos e integrações

Regras comuns (Proposta): cada serviço entra por uma **porta** em `compartilhado/portas/` e um **adaptador** em `integracoes/`; chamadas com tempo limite e nova tentativa com recuo (jobs fazem as tentativas longas); falhas externas não derrubam a transação do usuário quando há alternativa assíncrona (outbox); segredos só no servidor, em variáveis injetadas por cofre de segredos, um conjunto por ambiente, com varredura de segredos no CI e rotação com identificador de chave (arq. 6.5, SEG-02); nenhum dado sensível em log nem no Sentry.

### 6.1 Visão geral

| Serviço | Finalidade | Porta e adaptador | Estado da escolha | ADR |
| --- | --- | --- | --- | --- |
| Gateway de pagamento (Asaas) | Subconta, boleto com QR Pix, Pix, cartão, reembolso, webhook | `PaymentGateway` e `integracoes/pagamento/` (`AdaptadorAsaas`) | **Decidido** por Pedro em 10/11/2026 (aceito com ressalvas) | ADR-002 |
| Webhooks do gateway | Confirmação de pagamento | `interfaces/webhooks/` e `modulos/pagamentos` | Mecanismo Proposta; provedor Asaas (autenticação por token) | ADR-002 |
| E-mail transacional (Resend) | Código de acesso, comprovantes, cópia LGPD | `Mailer` e `integracoes/email/` (adaptador do Resend) | **Decidido** por Pedro em 10/11/2026 (aceito com ressalvas) | ADR-005 |
| Push (Expo Push e FCM) | Notificações | `PushSender` e `integracoes/push/` | **Decidido** (PRD 10) | n/a |
| Armazenamento de objetos (S3 ou equivalente) | Fotos, atas, comprovantes | `ArmazenamentoDeObjetos` e `integracoes/armazenamento/` | Tipo **decidido** (PRD 10); no MVP, Storage do Supabase por API compatível com S3 (dev e staging) | ADR-004 |
| Sentry | Erros e monitoramento | `integracoes/monitoramento/` | **Decidido** (PRD 10) | n/a |
| PostgreSQL com RLS | Dados, fila (pg-boss), outbox | Cliente encapsulado no `TenantContext` | **Decidido** (PRD 10); biblioteca de acesso: Kysely com postgres.js (ADR-008, aceito com ressalvas em 20/11/2026) | ADR-001, ADR-006, ADR-008 |
| Nuvem e região | Hospedagem de API, worker, banco, objetos, cofre | Fora do código | **Decidido** para construir o MVP (Supabase + Render, dev e staging, custo zero); nuvem do piloto **em aberto**, com revisão obrigatória antes do piloto | ADR-004 |

### 6.2 Gateway de pagamento e webhooks

- **Porta (arq. 3.6, Proposta):** `criarSubconta`, `criarCobranca`, `consultar`, `reembolsar`, `validarWebhook`. Decisão do provedor isolada no adaptador.
- **Webhook (SEG-17), Proposta:** (1) o endpoint recebe o **corpo bruto** e valida a autenticação do provedor antes de qualquer outra coisa (no Asaas, o token do cabeçalho `asaas-access-token`, comparado em tempo constante; não há assinatura HMAC do corpo, ADR-002); (2) grava `evento_gateway` com unicidade por provedor, conta recebedora e id do evento, ou só provedor e id quando o provedor o garante único (MER/DER 4.10); evento sem correlação válida (autenticação inválida, conta ou transação desconhecida) vai para `evento_gateway_quarentena`, global, fora do RLS dos condomínios, e ao correlacionar cria o `evento_gateway` no condomínio certo (decisão de Pedro em 08/11/2026); (3) responde `200` rápido; (4) o processamento em job resolve o condomínio pela cobrança referenciada e abre o `TenantContext`; (5) transições monotônicas; (6) confirmado, atualiza reserva ou cobrança, envia comprovante e cria o lançamento automático.
- **Falhas e retentativas:** gateway fora do ar mantém o horário da reserva até o fim do prazo e o vencimento da cobrança (UF 5.1, 13.1); tempo limite, nova tentativa com recuo e disjuntor; reembolso que falha vira estado "falhou" com push ao morador e alerta à administradora (arq. 3.6). O reenvio de webhook pelo provedor é coberto pela idempotência.
- **Segredos:** chave de API do gateway (e a `apiKey` de cada subconta, devolvida uma vez) e o token de autenticação do webhook no cofre; cartão nunca passa pela API, banco nem logs (SEG-12): checkout hospedado ou tokenização no cliente.
- **Sandbox x produção (arq. 6.1, 6.3):** local, dev e staging só com credenciais de **sandbox**; produção com credenciais de produção inacessíveis aos outros ambientes. O adaptador valida o ambiente da credencial ao iniciar e **se recusa a subir em staging com chave de produção** (Proposta). Fluxos de erro simulados no sandbox e no dublê.
- **Conta bancária:** titular pessoa física exige o termo SEG-15; subconta com estado (pendente, ativa, recusada) bloqueia a cobrança enquanto não estiver ativa; KYC é lacuna (arq. 3.6). A conta principal do Asaas precisa ser de pessoa jurídica (CNPJ).
- **Detalhes por serviço:** chamadas, campos devolvidos ao cliente e lacunas em [`api/03-integracoes-externas.md`](api/03-integracoes-externas.md); eventos e webhooks em [`api/02-eventos-e-webhooks.md`](api/02-eventos-e-webhooks.md).

### 6.3 E-mail transacional

- **Porta `Mailer` (ADR-005; adaptador do Resend decidido em 10/11/2026).** Usos: código de 6 dígitos (RF-AC-01), comprovantes (RF-PG-04), cópia LGPD por link expirável em até 15 dias (RF-LG-01). Lembretes de cobrança: canal não especificado em RF-FI-11.
- **Falhas e retentativas:** envio pelo despacho do outbox, com nova tentativa com recuo; falha do código de acesso não revela se o e-mail existe (mesma resposta, RN-CD-02); reenvio pelo usuário após 60 s invalida o código anterior.
- **Segredos:** chave da API do provedor no cofre.
- **Ambientes:** local com captura (por exemplo Mailpit); dev e staging com **caixa de saída falsa**, nenhum e-mail real; produção com provedor real (arq. 6.1, 6.2). Domínio com SPF, DKIM e DMARC.

### 6.4 Push (Expo Push e FCM)

- **Porta `PushSender` (Proposta).** O `notificacoes` consome o outbox, aplica preferências (tipos obrigatórios fixos em código: decisão de reclamação e divergência de sincronização, US-NO-01) e monta texto **sem dado sensível** (arq. 3.7, RN-RC-10, RN-CH-18).
- **Push de rotina da madrugada (decisão de Pedro em 09/11/2026, RN 14):** o evento sai do outbox na hora, mas o `notificacoes` agenda o envio para as 09:00 locais do condomínio (job com atraso programado ou campo de envio "não antes de"). Vale para push gerado por rotina ou por consequência direta dela; push de evento disparado por pessoa sai na hora. Proposta técnica (fora das RN).
- **Falhas e retentativas:** consulta dos recibos do Expo; `DeviceNotRegistered` remove o token; falha de push não apaga a notificação interna (`entrega_notificacao`, MER/DER 4.12); logout remove o token do aparelho.
- **Segredos:** credenciais de FCM e token de acesso do Expo, se usados, no cofre.
- **Ambientes:** local desligado ou aparelho de teste; dev e staging só aparelhos de teste cadastrados; produção real (arq. 6.1).

### 6.5 Armazenamento de objetos (S3)

- **Porta `ArmazenamentoDeObjetos` (Proposta, arq. 3.8).** Bucket privado, chave `c/{condominio_id}/{modulo}/{uuid}`, **URL assinado de envio** com tipo e tamanho limitados e **URL assinado de leitura** de curta duração, emitidos só depois de a API autorizar; nunca URL permanente (arq. 4.5).
- **Falhas e retentativas:** o cliente repete o envio com o mesmo `op_id` quando for foto da fila offline (ADR-003); arquivo órfão (enviado, mas não confirmado) é candidato à manutenção da seção 5.5 c); verificação de vírus é lacuna.
- **Segredos:** credenciais da API restritas ao bucket do ambiente (arq. 4.5).
- **Ambientes:** local com emulador compatível (MinIO); dev, staging e produção com bucket próprio (arq. 6.1).

### 6.6 Sentry

- **Decidido:** Sentry + logs (PRD 10). Erro do servidor com "Tentar de novo" vai ao monitoramento (UF 15). Falhas repetidas de rotina geram alerta (arq. 3.5).
- **Proposta:** filtro de dados sensíveis no SDK, no cliente e no servidor; nunca corpo de requisição de reclamação, avaliação ou voto (ADR-010).
- **Segredos:** token de autenticação do Sentry (mapas de fonte) no cofre; o DSN identifica o projeto e é tratado como configuração do ambiente.
- **Ambientes:** local desligado; projeto próprio em dev, staging e produção (arq. 6.1).

### 6.7 PostgreSQL com RLS e nuvem

- **PostgreSQL:** `app_user` sem `BYPASSRLS`, não dono das tabelas, `FORCE ROW LEVEL SECURITY`; migrações pelo papel dono em etapa separada do deploy, somente para frente, no padrão expandir e contrair (arq. 4.3, 6.6). Biblioteca de acesso: Kysely 0.29.9 com postgres.js, com SQL explícito e controle da transação (ADR-008, aceito com ressalvas em 20/11/2026). Falhas: transação com tempo limite; falha fecha (sem contexto, nenhuma linha).
- **Nuvem e região (ADR-004, aceito com ressalvas):** para construir o MVP, Supabase (só PostgreSQL e Storage, região São Paulo) e Render (API, WebSocket e worker no mesmo serviço web no plano gratuito; o serviço dorme sem tráfego e as rotinas param junto), em dev e staging, sem custo. A nuvem do piloto com dados reais é revisão obrigatória antes do piloto. O código do backend não deve depender dela: tudo passa por porta e por variáveis de ambiente validadas em `compartilhado/config/`.
- **Segredos do banco:** cadeia de conexão dos papéis `app_user` e dono no cofre, separadas.
- **Ambientes:** contêiner local, instância pequena em dev, mesma configuração da produção em staging, gerenciado com backup e PITR em produção (arq. 6.1, 6.9).

## 7. Pontos em aberto e pendências que afetam o backend

| Ponto | Efeito no backend | Origem |
| --- | --- | --- |
| Prazos reais de confirmação de boleto e Pix, KYC da subconta, chargeback e validade do QR Pix no Asaas (gateway decidido em 10/11/2026) | Definem prazos e erros, a API de consulta e os jobs propostos de renovação de QR e conciliação por consulta; verificados na prova de conceito no sandbox e no piloto (dono: produto e engenharia) | ADR-002, UF 17 |
| Nuvem e região do piloto com dados reais | Serviços gerenciados, cofre, bucket, backup e PITR; revisão obrigatória do ADR-004 antes do piloto (dono: Pedro) | ADR-004, ADR-013 |
| Saída de dados de e-mail do Brasil pelo Resend (LGPD) | Ponto de LGPD a tratar na revisão antes do piloto (dono: Pedro) | ADR-005 |
| Fila e agendador (pg-boss ou BullMQ + Redis) e `NOTIFY` ou Redis pub/sub | Implementação de `RotinaBase`, do despacho do outbox e do tempo real | ADR-006 |
| Query builder (Kysely, ADR-008) | Repositórios em `infra/`, migrações | ADR-008 |
| Fuso por condomínio (ADR-012) | Catálogo de rotinas; efeitos fora de hora | ADR-012 |
| Parecer jurídico SEG-16 (reclamações, score, sigilo do voto) | Pode mudar `convivencia` e `governanca` (ADR-009, ADR-010); regras e prazos já são parâmetros | UF 17, arq. 9.2 |
| Canal dos lembretes de cobrança | Rotina 17 e adaptador de e-mail ou push | RF-FI-11 |
| Cobrança em atraso como notificação obrigatória | Lista fixa de tipos obrigatórios em `notificacoes` | UF 17, US-NO-01 |
| Perfil Manutenção | Nova pasta de interface e novos papéis, se entrar no PRD | AGENTS.md (próximos passos 3) |
| Desempate exato e relógio incorreto na conclusão offline | Regra do passo de `sync` e de `chamados` | ADR-014 |
| Retenção de logs, auditoria, quarentena de webhooks e operações de sync não enviadas | Prazos da manutenção da seção 5.5 c); este documento não define prazos | arq. 9.3; MER/DER P-07, P-09 |
| Limites de taxa e anti-abuso; política de versões mínimas do cliente | Guards de versão (`426`) e limitação (`429`) | arq. 3.3, 9.3 |
| Escala de conexões WebSocket por instância | Número de instâncias e possível deploy separado | arq. 3.4, 9.3 |
| Vírus em uploads | Possível serviço externo em `arquivos` | arq. 3.8, 9.3 |
| Formato das exportações CSV e PDF (finanças) | Job assíncrono de exportação | arq. 3.11, 9.3 |
| Detalhes do painel da plataforma | Pasta `plataforma/` e módulo `plataforma` | arq. 9.3 |
| Pasta de migrações e ferramenta de lint de fronteiras | Estrutura de `db/` e regras de 3.2 | Este documento |

**Propostas novas do contrato da API (10/11/2026, a validar pelo Pedro).** Registradas em [`api/01-guia-da-api.md`](api/01-guia-da-api.md); nenhuma é requisito de produto.

| Proposta | Resumo |
| --- | --- |
| Versão no caminho | Prefixo `/v1`; mudança compatível não cria versão; rota obsoleta responde com `Deprecation` e `Sunset`; webhooks ficam fora do prefixo (`/webhooks/...`) |
| Caminho por perfil | `/v1/<perfil>/<recurso>`, com o perfil igual à pasta de interface; sem prefixo para o que é comum (`/v1/acesso`, `/v1/eu`, `/v1/arquivos`, `/v1/score`, `/v1/recursos`, `/v1/denuncias`, `/v1/notas-dos-setores`, `/v1/sync`) |
| Paginação por cursor | Cursor opaco, `?limite=20&cursor=...`, padrão 20 e máximo 100; lista em `{ "dados", "paginacao" }` |
| Cabeçalhos e erro | `X-Condominio-Id`, `X-Unidade-Id`, `X-App-Version`, `Idempotency-Key`, `X-Request-Id`; erro `{ codigo, mensagem, detalhes?, request_id }` |
| Autenticação do webhook do Asaas | Token no cabeçalho `asaas-access-token`, não assinatura do corpo |

**Inconsistências encontradas nas fontes (sem correção aqui).**

Nenhuma pendente após 15/11/2026.

## 8. Rastreabilidade

| Seção deste documento | Fontes e IDs |
| --- | --- |
| 1. Objetivo, status e como ler | AGENTS.md (convenções); ADR (estados Proposto e Em aberto) |
| 2. Visão geral | PRD 10; arq. 3.3, 5.3; D6; ADR-006 |
| 3.1 e 3.2 Estrutura e módulo expandido | arq. 3.3, 5.3, 4.3; D6 e D (4.6, 4.7); ADR-008; Decisão do Pedro (estrutura híbrida, 09/11/2026) |
| 3.3 Perfis e pastas | PRD 3 (10 perfis, matriz, perfis fora da matriz); RN-CD-12, RN-CD-28, RN-CD-19, RN-RC-16; arq. 3.3.1, 4.4; D-02 (UF 16); prototipo/README.md |
| 3.4 Regra de ouro | arq. 3.3.1, 3.9.2, 4.3; D11; ADR-007, ADR-010; UF 15 |
| 4.1 Camadas e fluxo | D11; arq. 3.3.1, 4.3, 4.4; ADR-007 |
| 4.2 Padrões | AGENTS.md (SOLID, GRASP, GoF); arq. 3.3, 3.6, 3.7; RN-FI-02, RN-RC-03, RN-RC-07; ADR-010 |
| 4.3 a 4.4 Nomes e validação | arq. 3.3, 5.3; MER/DER; RN 13 |
| 4.5 Erros | D11; UF 15; arq. 4.11; RN-CD-02, SEG-04; RN-RE-04 |
| 4.6 Idempotência | ADR-003; arq. 3.5, 3.6; SEG-17; MER/DER 4.12; RN-FI-19 |
| 4.7 a 4.8 Transações, logs | arq. 3.3, 3.9.1, 4.3, 6.8; SEG-08; ADR-006, ADR-009, ADR-010; RN 14 |
| 4.9 Testes | arq. 4.11, 6.3, 6.7; RNF-16; ADR-010 |
| 5.1 Mecanismo | arq. 3.5, 4.4, 4.7; D12; ADR-006, ADR-012; MER/DER 4.12 |
| 5.2 As 22 rotinas | RN 14; arq. 3.5; D12 (4.8); RN-RE-14; RF-RE-10; `reserva.lembrete_antecedencia_horas` (RN 13) |
| 5.3 e 5.4 Outros jobs e atrasos | arq. 3.5 (último parágrafo), 3.6, 3.7, 3.11; D12; RN-CH-07, RN-CH-15, RN-CH-17, RN-RC-07, RN-VO-07, RN-VO-09; RF-AD-16; ADR-014 |
| 5.5 a) QR Code Pix | RF-FI-07, RF-PG-01, RF-FI-09, RF-FI-10, RN-FI-02, RN-FI-05, RN-FI-08, RN-RE-03, RN-FI-13, RN-FI-23; arq. 3.6; ADR-002 |
| 5.5 b) Lembretes de reserva | RN-RE-14, RF-RE-10, RN-RE-03, RN-RE-10; MER/DER 4.12 |
| 5.5 c) Limpeza de dados | RN-OF-06, SEG-09, RN 8.4, SEG-10, SEG-08, SEG-11; RNF-13; arq. 3.7, 6.9; ADR-003, ADR-013; MER/DER 6.2, P-07, P-09 |
| 6. Integrações | `api/03-integracoes-externas.md`; `api/02-eventos-e-webhooks.md`; PRD 10; arq. 3.6 a 3.8, 4.5, 5.2, 6.1 a 6.6, 6.8; ADR-002, ADR-004, ADR-005, ADR-006, ADR-008; SEG-02, SEG-12, SEG-15, SEG-17; RF-AC-01, RF-PG-04, RF-LG-01 |
| 7. Pontos em aberto | arq. 9.1 a 9.3; `api/README.md` (pendências consolidadas); D (5.2 a 5.4); UF 17; MER/DER 9 |

## 9. Complementação aprovada em 12/11/2026

> **29/12/2026 (decisão de Pedro, [registro 06, seção 2.2](../01-produto/06-autogestao-e-conducao-eleitoral.md#22-retirada-do-plano-gestão--suporte-e-do-perfil-suporte--29122026)):** o "suporte autorizado" citado neste bloco é histórico.

Aplicar as [decisões de Pedro de 12/11/2026](../01-produto/05-decisoes-de-complementacao.md). Casos de uso de domínio devem implementar motivo/auditoria do cancelamento condominial, registro de recebimento tardio com pendência sem reativação, classificação por instante efetivo, triagem de manutenção reaberta, reatribuição vigente e reversão da perda efetiva no episódio original. Borda por perfil não concede permissão por rota.

Moderação decide sem ação/ocultação em projeção protegida sem score automático. Eleição regular abre/encerra por administradora/suporte autorizado e resultado pode ser inconclusivo. Exportações são jobs assíncronos com acompanhamento e arquivo privado; fontes financeiras individuais restritas alimentam projeções diárias por categoria. Assinatura é assistida/manual e separada do dinheiro condominial.

Aplicar SOLID/GRASP nos casos de uso e portas; Adapter, outbox/Observer e Template Method já propostos continuam adequados. Não criar padrão extra apenas por decisão. LGPD automatiza o definido e bloqueia exceções sem operador autorizado ainda a definir. Fila pendente separada do cache; acesso logout/retenção e tolerância de refresh exigem desenho/revisão. PoC Asaas, parecer jurídico e validações externas não foram realizados. As ressalvas anteriores devem ser lidas com os estados atualizados do registro, sem considerar todo o backend aceito.


## Atualização de autogestão e eleições — 13/11/2026

> **29/12/2026 (decisão de Pedro, [registro 06, seção 2.2](../01-produto/06-autogestao-e-conducao-eleitoral.md#22-retirada-do-plano-gestão--suporte-e-do-perfil-suporte--29122026)):** o que este bloco diz sobre Gestão + Suporte e Suporte da plataforma é histórico.

Regra de produto de 13/11/2026, atualizada em 15/11/2026: ver [`docs/01-produto/06-autogestao-e-conducao-eleitoral.md`](../01-produto/06-autogestao-e-conducao-eleitoral.md) e RN-PL-08/RN-VO-13. Suporte da plataforma atua somente no plano Gestão + Suporte, inclusive na condução eleitoral; não recebe acesso ao Essencial nem a reclamações e scores em qualquer plano.

**Impacto no backend:** a autogestão não é terceiro plano nem novo perfil; a distribuição entre síndico, subsíndico e conselho fiscal é proposta a validar. A exceção financeira de RN-FI-29 permite ao executor da autogestão operar finanças, sem dar ao conselho edição financeira irrestrita; a leitura fiscal continua agregada e as fontes individuais permanecem restritas à finalidade autorizada.

**Impacto técnico da condução eleitoral (regra de produto no registro acima):** a autorização é contextual por condomínio, mandato, ausência/vacância e concessão, e é revalidada em cada leitura e ação. O proprietário designado recebe somente o escopo daquela eleição, sem gestão, finanças, reclamações ou autoconcessão. A auditoria registra ações, nunca voto individual; o resultado só aparece após o encerramento. A restrição eleitoral anterior de 12/11/2026 fica substituída por RN-VO-13/RN-CD-13 atualizadas.

**Proposta técnica a revisar:** separar modalidade de gestão do plano comercial e manter histórico de vigência; políticas de autorização por ação (Strategy), reutilizando serviços de domínio (Information Expert, baixo acoplamento) nas interfaces de síndico, conselho e comum. Não atribuir o papel Administradora ao síndico para reutilizar DTOs. Persistir concessão eleitoral com condomínio, eleição, proprietário, início/fim, origem da designação e revogação, sem prazo arbitrário. Modelo físico, operação de concessão e campos ainda dependem de validação. Não há banco, migrações ou backend implementados.

**Pendências antes do MVP:** comprovar primeiro responsável sem autoridade prévia; registrar ausência/vacância sem autodeclaração privilegiada; definir qual conselheiro atua; designar/revogar proprietário e tratar perda de vínculo ou retorno do titular durante eleição; validar mandatos e mudança de modalidade; revisar a matriz completa de cadastros, cobrança, conciliação, pagamentos e finanças da autogestão. A interface comum contrata condução eleitoral; as 82 operações propostas de `/v1/sindico/gestao/` cobrem cadastros/configurações, cobrança, conciliação e finanças com DTOs específicos referenciados, sem login de administradora. Caminhos, distribuição e DTOs exigem revisão antes de implementar; mandatos/substituições e concessão inicial permanecem lacunas bloqueadoras. Critérios: titular/sub fora condição e conselho sem condição devem ser recusados; proprietário temporário não alcança finanças; suporte é recusado no Essencial; não há resultado parcial. Ver [decisões e questões detalhadas](../01-produto/06-autogestao-e-conducao-eleitoral.md). Esta atualização não aceita ADRs ou contratos inteiros.

## Relatórios gerenciais no MVP — 14/11/2026

> **29/12/2026 (decisão de Pedro, [registro 06, seção 2.2](../01-produto/06-autogestao-e-conducao-eleitoral.md#22-retirada-do-plano-gestão--suporte-e-do-perfil-suporte--29122026)):** a menção ao suporte abaixo é histórica; o perfil não existe.

Escopo decidido: RN-RL-01 a 08 e RF-RL-01 a 11. Desenho técnico continua proposta. Interface HTTP da administradora consome módulo de relatórios com projeções mínimas por domínio e coordenador de exportação, sem copiar regras de cobrança/finanças. Novos relatórios não são herdados pelo suporte ou autogestão.

A consulta usa contexto autorizado e paginação; geração assíncrona é job sob demanda (não nova rotina diária), com solicitante, tenant, filtros normalizados, formato e referência consistente. Revalidar acesso no processamento e na entrega; gravar arquivo privado e auditar pedido/download. Objetos não ficam públicos. Retenção, concorrência, limites, consistência temporal e pequenos grupos dependem de validação.

Controller coordena, serviços de domínio são Information Expert, portas separam armazenamento/formatos (SOLID/GRASP); Adapter implementa a integração de arquivos e Strategy os geradores PDF/CSV/XLSX/PNG/SVG sem duplicar autorização ou cálculos. Não escolher biblioteca geradora nem aceitar ADR por consequência. Render gratuito com sono não garante prazo de geração no piloto. Exportações legadas RF-FI-15/22 permanecem separadas e com permissões atuais. Contrato proposto: catálogo, consulta e jobs em `administradora.yaml`; UI em [painel-web.md](../06-frontend/painel-web.md).

## Alinhamento de autogestão e implantação — 17/11/2026

> **29/12/2026 (decisão de Pedro, [registro 06, seção 2.2](../01-produto/06-autogestao-e-conducao-eleitoral.md#22-retirada-do-plano-gestão--suporte-e-do-perfil-suporte--29122026)):** o "acesso de suporte" e a vigência comercial da transição são históricos; a transição não muda plano nem preço.

Decisões de produto aprovadas e alinhadas: [registro de autogestão, seção 2.1](../01-produto/06-autogestao-e-conducao-eleitoral.md). O desenho técnico deste documento conserva seu estado de proposta; aceite de produto não comprova controles implementados nem aceita ADRs inteiros. Desenvolvimento somente com dados fictícios; nomear operador antes do primeiro condomínio oficial, sem nomear Pedro.

| Recorte | Restrição a transportar para o desenho e verificar antes do uso dependente |
| --- | --- |
| Identidade/representação | Prova por evento e complemento sem concessão provisória; condutor não interessado no fluxo normal, representante independente em exceções e verificação documental restrita do Admin quando necessário; ninguém valida próprio poder |
| Ausência/recuperação | Início/fim ou retorno registrado; emergência/vacância com prova e dois representantes independentes, sem acesso/composição suficiente usa verificação restrita. Recusa motivada/revisão independente; alegação isolada não suspende; sem SLA inventado |
| Eleição/conselho | Designação documentada por eleição, representante/substituto; proprietário temporário com início/fim e até 30 dias, prorrogação somente validada; revogar em conclusivo/cancelamento/expiração/substituição validada; sem acesso a gestão geral |
| Dinheiro | Executor solicita troca de conta; segundo representante local habilitado e independente aprova, inclusive capacidade específica sub/conselho sem execução geral. Sem segundo, aguarda e conta vigente permanece. Baixa/cancelamento/devolução manual exige executor, motivo, prova, reautenticação e auditoria; preservar devoluções devidas e estornos. Sem Admin financeiro |
| Julgamento/transição/atendimento | Sem julgador aguarda elegível, sem punição automática. Transição assistida verifica destino, transfere pendências/arquivos/histórico e revoga acessos na efetivação, sem alterar vigência comercial. Admin só verifica documentação restrita. E-mail técnico/comercial tem pessoa/endereço antes de disponibilizar; sem acesso de suporte ao Essencial ou reclamações/scores |

Persistência, sessões/RLS, proteção/retenção dos comprovantes, representação dos pedidos/aprovações/revisões, concorrência e revogação precisam da revisão técnica do recorte antes de implementar; contratos não podem executar troca de conta unilateral. Lote 4 e liberação da base executável ainda pendentes. Perfil Manutenção retirado; empresas e chamados pelo síndico preservados.
