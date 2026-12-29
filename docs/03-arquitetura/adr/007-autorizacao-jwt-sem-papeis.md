# ADR-007: Autorização com papéis no servidor, JWT sem papéis e refresh rotativo

- **Estado:** Aceito, com ressalvas (jose; refresh com retry B+E de 30 s). Decisão de Pedro em 20/11/2026
- **Data:** 06/11/2026
- **Atualizado em:** 29/12/2026
- **Decisores:** Pedro Lemos
- **Depende de:** revisão de segurança
- **Relacionado a:** [ADR-001](001-multi-tenant-rls.md), [ADR-008](008-orm-query-builder-migracoes.md)

**Nota de 29/12/2026 (decisão de Pedro):** o plano Gestão + Suporte e o perfil Suporte da plataforma foram retirados. Fica um plano só, o Essencial, e ninguém da plataforma opera dentro de um condomínio ([registro 06, seção 2.2](../../01-produto/06-autogestao-e-conducao-eleitoral.md)). As menções ao suporte neste ADR são registro da decisão e da prova; não mudam o estado nem o restante da decisão.

## Contexto

O PRD seção 10 diz "JWT no armazenamento seguro do aparelho". Os documentos não definem o conteúdo do token nem como os vínculos do usuário chegam à autorização (lacuna 9.3).

Fatos que moldam a escolha:

- Ninguém se cadastra sozinho; pré-cadastro pela administradora ou suporte (RF-AD-01, RN-CD-01). Primeiro acesso por código de 6 dígitos, válido 15 min, 5 tentativas, reenvio após 60 s, senha com no mínimo 8 caracteres, pausa de 15 min após 5 senhas erradas (RF-AC-01, RN-CD-02, SEG-04). Senha com Argon2 ou bcrypt.
- Papéis **mudam**: substituição do síndico (RN-CD-12, RN-CD-28), fim de mandato, troca de morador habilitado (RN-CD-04). O subsíndico em substituição ganha as permissões de síndico, exceto ativar ou desativar a substituição.
- Um usuário tem vários vínculos (vários condomínios e unidades) e o app mostra uma unidade ativa por vez (RN-CD-05, RF-AC-04).
- A matriz de permissões está decidida no PRD seção 3. Regras de dono do dado por unidade em SEG-17.
- UF 15 define sessão expirada: volta ao login e depois à tela.
- A web não tem armazenamento seguro equivalente ao do aparelho.

## Opções consideradas

| Opção | Prós | Contras |
| --- | --- | --- |
| **A. JWT com papéis e condomínios dentro do token** | Sem consulta por requisição | Permissão velha até expirar o token; token cresce com vários vínculos; troca de papel (substituição) demora a valer |
| **B. JWT mínimo (`sub`, `sid`), papéis resolvidos no servidor a cada requisição** | Permissão sempre atual; token pequeno; revogação por sessão | Uma consulta por requisição, mitigável com cache em processo de poucos segundos |
| **C. Sessão de servidor por cookie** | Revogação simples | Não é o que o PRD indica; pior para o app nativo |

## Decisão (proposta)

Opção **B**.

**Tokens**

| Item | Proposta |
| --- | --- |
| Access token | JWT assinado, curto (15 min), só com `sub` (usuário) e `sid` (sessão). Sem papéis nem condomínios |
| Refresh token | Opaco e aleatório, guardado como hash no banco, **rotativo**: cada uso gera outro; replay indevido revoga a sessão; retry legítimo deve ter tolerância controlada conforme direção de 12/11/2026, com mecanismo e duração ainda sujeitos à revisão de segurança; ligado ao aparelho |
| Revogação | Tabela de sessões; sair da conta, troca de senha e exclusão LGPD revogam |
| App | Tokens no `expo-secure-store` |
| Web | Refresh token em cookie `httpOnly`, `Secure`, `SameSite=Lax`; access token só em memória, para evitar roubo por XSS. Exige proteção CSRF para o cookie de refresh |
| Chaves | Identificador de chave (`kid`) para rotação sem derrubar sessões |

**Autorização em quatro camadas** (matriz decidida no PRD 3):

1. **Contexto:** a requisição declara condomínio e unidade ativos (`X-Condominio-Id`, `X-Unidade-Id`); a API valida o vínculo do usuário com ambos.
2. **Perfil e papel por mandato:** guards do NestJS consultam o papel efetivo do usuário naquele condomínio, hoje. A substituição do síndico é dado (tabela de substituição), não código.
3. **Unidade:** regras de dono do dado (ex.: situação financeira só ao responsável financeiro, à administradora e ao síndico, SEG-17).
4. **RLS:** última barreira no banco ([ADR-001](001-multi-tenant-rls.md)); o papel resolvido vai para `app.papel`.

Outras decisões associadas: senha com Argon2id; comparação do código em tempo constante; limites de taxa por IP e e-mail nos endpoints de acesso (SEG-04) e por usuário nos demais; resposta 404, nunca 403 que confirme existência de recurso de outro condomínio. A ação sem permissão "nem aparece" no cliente, mas a API valida sempre.

## Consequências

**Positivas**

- Papel e mandato sempre atuais; a substituição do síndico vale na próxima requisição.
- Token pequeno, independente do número de vínculos.
- Sessões revogáveis de verdade, apesar do uso de JWT.

**Negativas**

- Uma consulta por requisição para resolver o papel. Mitigação: cache em processo de poucos segundos (com a janela de defasagem que isso implica).
- Mais peças de servidor: tabela de sessões, rotação, detecção de reuso.

**Riscos**

- Cache de papel mantém permissão antiga por alguns segundos após uma mudança.
- Rotação de refresh pode derrubar sessão legítima em rede instável, se a resposta da renovação se perder. Pedro aprovou em 12/11/2026 a direção de tolerância controlada a retry legítimo; mecanismo, janela e proteção contra replay continuam pendentes de revisão de segurança.
- Cookie na web exige CORS restrito e proteção CSRF bem feitos.
- Política de versões mínimas do cliente e limites de taxa são lacunas.

## Critérios de validação e o que falta para aceitar

- Revisão de segurança (`docs/07-seguranca`) do desenho de sessão, rotação e cookie.
- Medir o custo da consulta de papel por requisição contra RNF-01 e definir o tempo do cache.
- Testes: replay indevido de refresh revoga a sessão; retry legítimo exige mecanismo e janela ainda sujeitos à revisão; troca de papel vale dentro do tempo do cache; cabeçalho de condomínio sem vínculo é recusado; suporte sem plano Gestão + Suporte não abre contexto.
- Aprovação do Pedro.

## Referências

- `docs/03-arquitetura/01-arquitetura.md`: seções 3.2, 3.3, 3.3.1, 4.3, 4.4, 7 (SEG-03, SEG-04), 9.3.
- `docs/01-produto/02-prd.md`: seção 3 (permissões) e 10; SEG-03, SEG-04, SEG-17; RF-AC-01 a 04, RF-AD-01.
- `docs/01-produto/03-regras-de-negocio.md`: RN-CD-01, RN-CD-02, RN-CD-04, RN-CD-05, RN-CD-12, RN-CD-28.
- `docs/02-design/02-user-flows.md`: seções 3.1 a 3.3 e 15.

## Complementação de 12/11/2026

Direção aprovada por Pedro: distinguir retry legítimo após resposta perdida de replay indevido, com tolerância controlada. Não há duração arbitrária nem mecanismo aprovado nesta revisão. Até revisão, não implementar exceção ampla ao reuso. O contrato registra esse bloqueio. Esta decisão não aceita integralmente o ADR. Registro: [19 escolhas](../../01-produto/05-decisoes-de-complementacao.md), item 16A.


## Atualização de autogestão e eleições — 13/11/2026

Regra de produto de 13/11/2026, atualizada em 15/11/2026: ver `docs/01-produto/06-autogestao-e-conducao-eleitoral.md` e RN-PL-08/RN-VO-13.

**Nota de 29/12/2026 (decisão de Pedro):** o plano Gestão + Suporte e o perfil Suporte da plataforma foram retirados. Fica um plano só, o Essencial, e ninguém da plataforma opera dentro de um condomínio ([registro 06, seção 2.2](../../01-produto/06-autogestao-e-conducao-eleitoral.md)).

**Impacto neste ADR:** a autorização por ação é contextual (condomínio, mandato, ausência/vacância e concessão) e revalidada em cada leitura e ação, sem papéis no JWT; a concessão eleitoral temporária do proprietário designado é resolvida no servidor e não amplia gestão, finanças, reclamações nem autoconcessão. O mecanismo técnico continua proposto; esta atualização não aceita o ADR.

## Decisão de Pedro em 20/11/2026 (aceite com ressalvas)

Após a PoC P2 ([relatório](../../../pocs/rm-16/p2/RELATORIO.md); [critérios, resultado da P2](../criterios-de-poc.md)), Pedro aceitou o ADR com ressalvas. Os trechos acima que dizem "proposta" e "continua pendente de revisão" valem com o que segue; o texto de 12/11/2026 sobre retry e a linha 40 ficam como histórico, **substituídos** nos pontos abaixo.

**Retry legítimo do refresh: alternativa B+E do relatório da P2**

- O token anterior vale **uma única vez por 30 s**, enquanto o sucessor ainda não foi usado. Fora disso, o reuso é tratado como replay e revoga a sessão.
- O cliente impede renovações simultâneas: single-flight por processo, trava entre abas na web (Web Locks API ou BroadcastChannel) e trava entre processos no app.
- Risco aceito: durante esses 30 s, um token roubado também renova.
- Ainda não implementado nem provado; a prova fica para a fase 2.

**Exceção do plano de autenticação à regra "nada fora do TenantContext"**

- Fica num módulo `autenticacao` com um papel de banco próprio, que acessa só as tabelas de usuário, sessão e refresh, com privilégio por coluna e sem acesso a nenhuma tabela de condomínio.
- Essas tabelas ficam sem RLS e aparecem como exceção explícita no teste de catálogo de RLS ([ADR-001](001-multi-tenant-rls.md)).
- Nenhum outro módulo usa esse papel.

**Biblioteca e ressalvas**

- Biblioteca: **jose**. O `@nestjs/jwt` só serve com verificação numa função única que fixe algoritmo, emissor e audiência.
- A chave HS256 é simétrica: rever EdDSA ou ES256 se mais componentes verificarem o JWT.
- O `expo-secure-store` não foi provado em aparelho.
- Continuam não provados: várias abas na web, carga RNF-17, limites de taxa e memória do Argon2 no Render.
- Mudanças de contrato decorrentes (por exemplo, `/v1/acesso/renovar`) não foram feitas; ver a entrega da tarefa.

## Ressalva de 24/11/2026 (modelo físico do RM-20)

Registro técnico, sem mudar a decisão de 20/11/2026.

- O texto acima que diz que as tabelas de usuário ficam sem RLS foi **superado** pelo pacote da fase 2: `usuario` tem RLS forçada, com política própria para o `app_autenticacao`. Seguem sem RLS, por exceção explícita no teste de catálogo, `sessao`, `desafio_acesso` e `controle_login`.
- O refresh token tem o formato `<sessao_id>.<segredo>`, opaco para o cliente: o servidor acha a sessão pelo id; um segredo que não seja o vigente nem o retry válido é replay e revoga a sessão.
- Modelo de **uma linha por sessão** para o B+E (`renovacao_hash_anterior`, `rotacionada_em`, `anterior_reusado_em`), que substitui a tabela de hashes aposentados da P2.
- **Teto absoluto da sessão (decisão de Pedro de 24/11/2026, depois da revisão de segurança do RM-20):** a sessão expira **90 dias depois do login**, mesmo em uso. A janela deslizante de 30 dias continua valendo; o teto é parâmetro configurável. Acrescenta-se à decisão de 20/11/2026, sem reescrevê-la.

## Ressalva de 24/11/2026 (prova E21 no Android)

Registro técnico, sem mudar a decisão de 20/11/2026. Atualiza parcialmente o item "O `expo-secure-store` não foi provado em aparelho", que fica preservado acima como texto da decisão.

- **Provado no Android (24/11/2026):** Expo Go 58.0.5 (SDK 58), Android 16 (API 36) no emulador, `expo-secure-store` 58.0.3, API local em `http://10.0.2.2:3000`, usuário fictício, sem dev build (opção A da E21).
- Os 7 passos passaram: login e aceite dos 3 documentos; reabertura após force-stop e após reinício do emulador, logado, com renovação 200; sessão listada como "Este aparelho"; sair com 204 e renovação sem token 401; revogação por outro cliente com DELETE 204, renovação 401 e retorno ao login; nenhum token nos logs do Android, do Metro e da API.
- O código usa só `SecureStore` com `WHEN_UNLOCKED_THIS_DEVICE_ONLY`, sem `AsyncStorage`.
- **Limite:** o conteúdo físico do armazenamento seguro não foi lido (exigiria root). A prova se apoia no comportamento dos passos e na leitura do código.
- **Pendente:** prova no iPhone via Expo Go. Até lá, a ressalva do `expo-secure-store` segue aberta para o iOS. A web com cookie httpOnly está coberta pelos testes automáticos da API.
- Evidências (capturas e logs) ficaram fora do repositório.

## Ressalva de 25/11/2026 (prova E21 no iPhone)

Registro técnico, sem mudar a decisão de 20/11/2026. Complementa a ressalva de 24/11/2026 (Android).

- **Provado no iPhone (25/11/2026):** iPhone real com iOS 27.2.1, Expo Go 58.0.5 (SDK suportado 58.0.0), `expo-secure-store` 58.0.3, usuário fictício, banco local em Docker, sem dev build (opção A da E21). A rede local serviu no início; depois do reinício do aparelho a prova seguiu pelo túnel do Expo para o Metro e por túnel temporário do cloudflared para a API, fechados ao final.
- Os 7 passos passaram, com evidência pelo log da API: login; reabertura após fechar pelo seletor de apps e após reiniciar o iPhone, logado, com renovação 200 e o refresh guardado desde o login (a sessão sobreviveu à troca do endereço do Metro); sessão listada como "Este aparelho"; sair com 204 e reabertura nas boas-vindas sem renovação; revogação por outro cliente com DELETE 204, renovação 401 e retorno ao login; nenhum token nos logs da API, do Metro e dos túneis.
- **Limite:** o conteúdo físico do Keychain não foi lido; a prova se apoia no comportamento dos passos e na leitura do código. No iOS não há equivalente ao logcat lido no Android.
- **Fechamento:** a ressalva do `expo-secure-store` fica fechada para Android e iOS. A web com cookie httpOnly está coberta pelos testes automáticos da API.
- Evidências (capturas e logs) ficaram fora do repositório.

## Ressalva de 28/12/2026 (papel sem cache)

Decisão de Pedro em 28/12/2026, que revê a parte da E15 sobre o papel. O estado do ADR não muda. O papel **não fica em cache**: é lido a cada requisição e a perda de acesso vale na requisição seguinte. Motivo: ganho pequeno e menos código. Os trechos acima sobre cache de papel de poucos segundos, inclusive "troca de papel vale dentro do tempo do cache", ficam como histórico; o resultado da PoC P2 (cache de 5 s) não muda. `sid` sem cache e HS256 seguem iguais. Reavaliar o cache se a consulta ficar lenta. Medição e resultado do RM-23: [pacote técnico da fase 2, seção 6.2](../../09-infra/pacote-tecnico-fase-2.md#62-resultado-do-rm-23-28122026).
