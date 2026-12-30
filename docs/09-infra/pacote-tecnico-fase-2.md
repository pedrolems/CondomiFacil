# Pacote técnico da fase 2 — acesso, condomínio e permissões (RM-20 a RM-25)

**Data:** 20/11/2026. **Atualizado em:** 30/12/2026 (RM-22, entrega 5b implementada, seção 6.3); antes, na mesma data (RM-22, plano da etapa 5 aprovado e entrega 5a implementada, seção 6.3); antes, na mesma data (RM-22, etapa 4 implementada, seção 6.3); antes, 29/12/2026 (retirada do plano Gestão + Suporte e do perfil Suporte, seção 6.3, e estado da etapa 3); antes, na mesma data (RM-22, etapa 2 concluída no commit `218099a`, resultado e pendências na seção 6.3); antes, 28/12/2026 (RM-22, etapa 1 concluída: 20 decisões de Pedro, contrato no commit `23ff212`, seção 6.3; antes, na mesma data: plano do RM-22 aprovado; antes, na mesma data: RM-23 executado, seção 6.2, e revisão da E15: papel sem cache; antes, na mesma data: prova do passo 10 no simulador de iPhone, com três correções, e CI no commit `4803736`; antes, na mesma data: prova do passo 10 em emulador Android e três correções no painel de gestão, nota na seção 6.1; antes, 27/12/2026: decisões D42 e D43: substituições agendadas em períodos separados e conferência da reeleição no módulo de eleições; decisões D37 a D41: telas, dados no app, provas de ponta a ponta, três campos na API e último dia da substituição, do passo 10, implementado, com commit e envio aprovados; passo 9 enviado e CI disparado manualmente; decisões D35 e D36: datas do contrato na carência e responsável financeiro, e passo 9 da seção 6.1 implementado; o que falta no RM-21, seção 6.1; decisões D32 a D34: posse marcada, início da substituição e regras de mandato e substituição, texto de `SUBSTITUICAO_SEM_SINDICO` e passo 8 da seção 6.1 implementado; decisão D31: cancelamento de mandato que ainda não começou; decisões D28 a D30: motivos em lista fechada, vacância do síndico com administradora e data de encerramento de mandato; decisões D26 e D27: convite de primeiro acesso e recusa de contrato com início futuro, passos 3 e 4 da seção 6.1; passos 2 a 7 da seção 6.1 implementados; antes, 26/12/2026, próximos passos do RM-21, seção 6.1; decisões D20 a D25: leitura de nome e e-mail, conta no pré-cadastro, pré-cadastro do proprietário na carência, aviso ao titular, lista de vínculos vigentes e limite do pré-cadastro; antes, 25/12/2026, decisões D10 a D14: contrato vencido, renovação, início da carência e dependentes do proprietário; decisões D4 a D9: carência, listar e renovar contratos e data futura no desligamento; encerramento sem data futura, carência no acesso e blocos e portarias no recorte do RM-21; data de saída do morador não pode ser futura; divergência C21-19 do bloco opcional resolvida; antes, 25/11/2026). **Autor do produto e responsável pelas decisões:** Pedro Lemos.

**Estado:** fase 2 liberada por Pedro em 20/11/2026. **Pacote aprovado por Pedro em 21/11/2026, com todas as decisões E1 a E22 na opção A (E1, E6, E7 e E17 já aprovadas em A em 20/11/2026; as demais em 21/11/2026; seção 7).** O código de produto da fase 2 está liberado, na ordem RM-25 e RM-24, RM-20 e RM-21, RM-23 e RM-22, na branch `feat/fase-2-acesso`, com commit por pacote RM aprovado um a um por Pedro (E22). O recorte do MER, da política de acesso e do contrato descrito aqui vale pelo aceite em E1 (opção A); o restante desses documentos continua proposta não aceita. Nada aqui libera deploy no Render ou no Supabase, dados reais, integração com o Asaas, commit, push ou merge. O formato segue o [pacote da fase 1](pacote-tecnico-fase-1.md). As fontes são o [roadmap](../roadmap.md) (seções 5.5, 5.6, 5.8 e 7), os [resultados das PoCs P2 a P5](../03-arquitetura/criterios-de-poc.md) e os relatórios em `pocs/rm-16/*/RELATORIO.md`. RM-25 executado em 21/11/2026 (commit `b883ba8`); RM-24 executado em 23/11/2026. RM-20 executado em 24/11/2026 (commit `97a8b93`) e dado como concluído por Pedro em 25/11/2026, depois da prova E21 no iPhone.

## Índice

1. [Decisões de Pedro na liberação](#1-decisões-de-pedro-na-liberação-20112026)
2. [Objetivo e limites](#2-objetivo-e-limites)
3. [Recorte de dados](#3-recorte-de-dados)
4. [Recorte de contrato](#4-recorte-de-contrato)
5. [Estrutura no monorepo](#5-estrutura-no-monorepo-preserva-esqueletos-existentes)
6. [Etapas e verificações](#6-etapas-e-verificações-na-ordem-decidida)
7. [Decisões E1 a E22 — aprovadas (opção A)](#7-decisões-e1-a-e22--aprovadas-opção-a)
8. [Riscos](#8-riscos)
9. [Rastreabilidade](#9-rastreabilidade)

## 1. Decisões de Pedro na liberação (20/11/2026)

| Nº | Decisão |
| --- | --- |
| 1 | **Fase 2 liberada.** A reprodução da instalação por outra pessoa continua pendente da fase 1 e corre em paralelo, sem bloquear a fase 2 |
| 2 | **Pacote técnico primeiro.** Nenhum código de produto antes de Pedro aprovar as decisões deste pacote (aprovadas em 21/11/2026, decisão 5). O recorte do MER, da política de acesso e do contrato para RM-20 a RM-25 é aprovado por meio do pacote |
| 3 | **Banco:** PostgreSQL 17 local em Docker, a versão principal do Supabase, como nas PoCs, sem Supabase nem Render. Deploy continua bloqueado. No CI, um Postgres de serviço para os testes de isolamento |
| 4 | **Ordem:** primeiro a fundação (RM-25 com dados, migrations e fixtures; RM-24 com erros, idempotência, transações, auditoria, outbox e observabilidade mínima). Depois RM-20 (conta, acesso e sessões) e RM-21 (condomínios, unidades e vínculos). Em seguida RM-23 (autorização em todos os canais) e, por último, RM-22 (implantação por modalidade) |
| 5 | **Pacote aprovado (21/11/2026).** Pedro aprovou todas as decisões E1 a E22 na opção A (E1, E6, E7 e E17 já em 20/11/2026). Código de produto liberado na ordem da decisão 4, com commit por pacote RM aprovado um a um (E22). Deploy, dados reais e commit, merge ou push sem aprovação específica seguem bloqueados |

**Já fechado e aplicado aqui, sem reabrir:**

- **Acesso a dados e migrations:** Kysely 0.29.9 com postgres.js (`kysely-postgres-js` 5.1.0) e Flyway 13.12.2 OSS, com as regras da P5.
- **RLS:** conforme a P3.
- **Sessões:** conforme a P2, com jose, refresh rotativo e retry B+E de 30 s.
- **Módulo de autenticação:** módulo `autenticacao` com papel de banco próprio e tabelas sem RLS como exceção explícita.
- **Validação e tipos:** sem Zod. A borda é validada pelo Ajv gerado do contrato e os tipos do banco vêm do kysely-codegen.
- **Código das PoCs:** `pocs/` é descartável. O código é reescrito a partir dos relatórios, não copiado sem revisão.

## 2. Objetivo e limites

**Saída da fase 2** ([roadmap](../roadmap.md), seção 7):

- O fluxo de acesso até a tela permitida funciona com persistência.
- Mudar ou revogar o contexto não conserva o acesso antigo.
- Os testes usam os privilégios reais da aplicação.
- Dados de outro condomínio ou unidade não aparecem em resposta, arquivo ou cache.
- Aprovação visual sozinha não fecha o pacote.

**Entra:** RM-20 a RM-25, com jornadas entre tela, API e banco local, inclusive os estados de erro e de acesso negado, no recorte das seções 3 e 4 e no escopo de telas de E12.

**Fica de fora:**

- deploy no Render ou no Supabase, Supavisor, nuvem do piloto e qualquer serviço provisionado;
- dados reais, pessoas reais e documentos pessoais: só dados fictícios ([autogestão](../01-produto/06-autogestao-e-conducao-eleitoral.md), decisão 1C);
- Asaas, conta recebedora e KYC (RF-AD-08, US-AD-05), cobrança, pagamentos e reservas (fase 3);
- portaria, visitantes, offline e sync (fase 3), inclusive a mitigação da lista do dia (E19);
- demais módulos das fases 3 e 4 (chamados, reclamações e score, comunicados, eleições, pesquisa, finanças, relatórios, LGPD além da revogação de sessões);
- envio real de e-mail pelo Resend (E14), push, Sentry com dados e WebSocket;
- aceite dos ADRs ainda propostos, exceto o que E13 pedir explicitamente do ADR-006.

## 3. Recorte de dados

Os nomes vêm do [MER/DER](../04-banco-de-dados/01-mer-e-der.md) e as ações por entidade vêm da [política de acesso](../04-banco-de-dados/02-politica-de-acesso-a-dados.md), seção 5. "G" é entidade global e "T" é entidade de tenant (com `condominio_id`). Em toda tabela T, a RLS fica habilitada e forçada, e as FKs são compostas com `condominio_id` (MER, seção 6). Colunas, constraints, índices e estados são detalhados na migration de cada pacote e revisados com ela.

### 3.1 Tabelas por pacote

| Pacote | Tabelas (MER) | Classe | Política resumida (política de acesso, 5.1 a 5.12) |
| --- | --- | --- | --- |
| RM-25/RM-24 | `parametro_definicao`, `parametro_padrao` | G | Catálogo carregado por migration versionada; o processo lê; Admin publica padrões. Autoria da carga (E4, solução de Pedro em 21/11/2026): coluna `origem` (`carga_versionada` ou `usuario`) com `versao_migracao`; `registrado_por_id` nulo só na carga, por constraint; carga dos 36 parâmetros da RN 13 na migration `V202611210003__carga_parametros.sql`; FK para `usuario` no RM-20 |
| RM-20 (decisão de Pedro, 21/11/2026; antes RM-25/RM-24) | `parametro_condominio` | T | Administradora configura, pelo processo; RN-GE-01 (autor, data, valor antigo e novo) |
| RM-24 | `auditoria` | T | Só inserção e leitura pelo `app_user`, gravada na mesma transação do ato; sem alteração nem exclusão (P5) |
| RM-24 | `auditoria_plataforma` | G | Inserção pelo processo; consulta humana não definida (8.2) |
| RM-24 | `evento_saida` | T | Gravado na transação do fato; sem acesso humano (E13) |
| RM-24 | `requisicao_idempotente` | T | Registrada no MER em 23/11/2026 (E17) |
| RM-20 | `usuario` | G | Titular lê o próprio e altera senha e tema; pré-cadastro só pelo processo; sem DELETE operacional. Nome e e-mail também são lidos por vínculo com o condomínio aberto (D20), e o pré-cadastro procura a conta pelo e-mail exato (D21). Colunas de credencial só pelo papel de autenticação (E6). Modelo físico de 24/11/2026: RLS forçada; `email_normalizado` obrigatório até a anonimização; `estado` `pre_cadastrado`/`ativo`/`desativado`; tema `aparelho`/`claro`/`escuro` ([MER §4.1](../04-banco-de-dados/01-mer-e-der.md#41-identidade-acesso-e-aceites)) |
| RM-20 | `sessao`, `desafio_acesso`, `controle_login` | G | Só o módulo `autenticacao`, **sem RLS como exceção explícita**, listada no teste de catálogo (P2, seção 6, item 2). Modelo físico de 24/11/2026: `sessao` com uma linha por sessão e colunas do retry B+E; refresh `<sessao_id>.<segredo>` ([ADR-007](../03-arquitetura/adr/007-autorizacao-jwt-sem-papeis.md)) |
| RM-20 | `documento`, `documento_versao`, `aceite` | G/T | Documento só existe com versão publicada (P-15); aceite imutável do titular; novo aceite por versão (RN-CD-03). Publicação global sem autor definido (8.2): só fixture na fase 2. Modelo físico de 24/11/2026: um documento global por tipo e um por tipo e condomínio; versão sem rascunho; `conteudo_texto` obrigatório até existir `arquivo`, com o XOR de volta quando `arquivo` entrar |
| RM-21 | `condominio` | T (raiz) | Admin cria pelo processo (E7); `modalidade_gestao` e `fuso_horario` (E3) |
| RM-21 | `bloco`, `unidade`, `portaria`, `portaria_bloco` | T | Administradora ou responsável local administra; morador ou proprietário lê a própria unidade; sem DELETE. Bloco opcional (E2) |
| RM-21 | `vinculo_condominio` | T | Titular lê os próprios contextos sem condomínio aberto (E7); administradora ou responsável local cria e encerra; sem DELETE |
| RM-21 | `vinculo_unidade`, `episodio_moradia`, `habilitacao_unidade` | T | Alteração com vigência `[inicio, fim)`. Exatamente um morador habilitado em unidade ocupada e nenhum em desocupada (RN-CD-04, MER, seção 6). Novo episódio sem herdar o anterior (RN-CD-25) |
| RM-21 | `contrato_locacao`, `versao_locacao` | T | Só o necessário para inquilino e proprietário não residente (RN-CD-20; P-14: o contrato é a fonte); aviso e efeito de fim de contrato são rotinas, fora da fase 2; a carência é conferida na hora do acesso, sem rotina (25/12/2026, seção 4) |
| RM-21 | `mandato`, `substituicao`, `funcionario` | T | Operadores por modalidade; síndico e subsíndico de unidades diferentes (RN-CD-10); preservar histórico |
| RM-22 | `plano`, `preco_plano`, `assinatura_condominio` | G/T | Admin mantém pelo processo; sem recalcular o passado; sem fatura na fase 2 |
| RM-22 | `administradora`, `usuario_administradora`, `administracao_condominio` | G/T | Criação de administradora e equipe pelo Admin: RF-AD-22, US-PL-03 e RN-PL-09 (a lacuna apontada em 20/11/2026, E11, estava desatualizada); CNPJ obrigatório e único; no máximo uma vigente (E2) |
| RM-22 | `solicitacao` | T | Solicitante lê as próprias; administradora atende; o solicitante não marca como atendida (RN-CD-06) |
| RM-22 | `atribuicao_plataforma` | G | Só o Admin da plataforma; primeira atribuição em E5 (`autorizacao_suporte` e `acesso_suporte` retiradas em 29/12/2026) |
| RM-22 | `arquivo` | T | Entra com os comprovantes (E11 resolvida; antes: condicional). Armazenamento local, só dados fictícios, sem nome de arquivo (6.3, decisão 15) |
| RM-22 | `pedido_verificacao`, `comprovante_verificacao`, `decisao_verificacao` (nomes propostos, [MER §4.13](../04-banco-de-dados/01-mer-e-der.md#413-verificação-e-transição-de-gestão-rm-22)) | T | Só a identidade `app_verificacao`; `app_user` não lê comprovante; ninguém valida o próprio poder (Q-05) |
| RM-22 | `transicao_gestao` (nome proposto, MER §4.13) | T | Admin registra pelo processo; única via que muda modalidade, plano e administradora (6.3, decisão 1) |

**Fora do recorte:** `lotacao_funcionario`, `funcionario_portaria` (E1, 20/11/2026), `parametro_area`, `pedido_lgpd` (só a revogação de sessões que ele causa), `dispositivo`, `operacao_sync`, `notificacao`, `entrega_notificacao`, `preferencia_notificacao`, `execucao_rotina` e todos os domínios das fases 3 e 4.

### 3.2 Identidades técnicas de banco (proposta; decisão em E6)

| Identidade | Poder | Onde existe |
| --- | --- | --- |
| Provisionamento | Superusuário do contêiner. Cria banco, schemas (`condomifacil`, histórico do Flyway em schema próprio), papéis e extensões (`btree_gist` em `extensoes`) | Só no script de inicialização do Docker local e do CI |
| `migrador` | Dono dos objetos; só o Flyway o usa; sem BYPASSRLS | Flyway local e no CI |
| `app_user` | `NOSUPERUSER NOBYPASSRLS NOINHERIT`, não dono, sem `TRUNCATE`, `REFERENCES` e `TRIGGER`. Só pelo `TenantContext` com `set_config(..., true)` (P3, P5) | API e worker |
| `app_autenticacao` (nome proposto) | Privilégios por coluna em `usuario` (credencial) e em `sessao`, `desafio_acesso` e `controle_login`; sem acesso a tabelas de tenant | Só o módulo `autenticacao` da API |
| `fixtures` | BYPASSRLS, só para preparar dados; encerra a sessão antes dos testes, que rodam como `app_user` | Só banco descartável local e CI; nunca em staging, piloto ou produção |
| `app_verificacao` (RM-22, plano aprovado por Pedro em 28/12/2026) | Sexta identidade: só pedidos de verificação e comprovantes (Q-05); sem acesso ao conteúdo de gestão, reclamações ou scores | Só o caminho de verificação da API. Privilégios criados na etapa 2 (commit `218099a`): [política de acesso, 3.3](../04-banco-de-dados/02-politica-de-acesso-a-dados.md#33-globais-e-travessias-da-fronteira) |

Além do contexto do condomínio, o `app_user` usa a variável local `app.escopo` (`plataforma`, única condição para inserir em `auditoria_plataforma`; `sistema`, só para o despachante do worker ler `evento_saida` pendentes sem condomínio aberto), com o mesmo modelo de confiança de `app.condominio_id` (ADR-001).

Regras da P5 herdadas: `validate` estrito (`-ignoreMigrationPatterns=` vazio); `transactional.lock=false`; todo `CONCURRENTLY` reexecutável (drop e create) com `.conf` explícito; `connectRetries`; migrations só por ligação direta; listener de erro no driver; `inflightQueryAbortStrategy` padrão, sem conexão de controle; teste de catálogo de RLS a cada migration; guarda no driver e `no-restricted-imports` impedem consulta fora do `TenantContext`. A P3 acrescenta que é proibido `SET` de sessão.

## 4. Recorte de contrato

O contrato está em [`docs/05-backend/api/`](../05-backend/api/README.md), proposta de 10/11/2026, e as convenções estão no [guia da API](../05-backend/api/01-guia-da-api.md). Aceitar o recorte (E1) só vale para estas operações.

| Pacote | Arquivo | Operações (operationId) |
| --- | --- | --- |
| RM-24 (todas) | `componentes/comum.yaml` | Esquema `Erro` (`codigo`, `mensagem`, `request_id`, `detalhes`), `X-Request-Id`, `Idempotency-Key`, respostas de erro reutilizáveis (`Erro403`, `Erro404`, `Erro426`, `Erro429` e as demais do guia, seção 8) |
| RM-20 | `openapi/comum.yaml` | `comumPedirCodigo`, `comumAtivar`, `comumEntrar`, `comumRedefinirSenha`, `comumRenovar`, `comumSair`, `comumListarAceitesPendentes`, `comumRegistrarAceites`, `comumObterPerfil`, `comumAtualizarPerfil` (tema), `comumListarSessoes`, `comumEncerrarSessao` |
| RM-21 | `openapi/comum.yaml` | `comumListarContextos` (o contexto vai por `X-Condominio-Id` e `X-Unidade-Id` em cada requisição; não existe operação de troca) |
| RM-21 | `openapi/morador.yaml`, `openapi/proprietario-nao-residente.yaml` | `moradorConsultarCondominio`, `moradorConsultarUnidadeAtiva`, `proprietarioNaoResidenteConsultarUnidade` |
| RM-21 | `openapi/administradora.yaml` | Blocos e portarias (listar, criar, atualizar), unidades (listar, criar, obter, atualizar), `administradoraDefinirMoradorHabilitado`, `administradoraRegistrarMudancaDeMorador`, `administradoraMarcarUnidadeDesocupada`, `administradoraRegistrarRetornoDoProprietario`, `administradoraListarVinculos`, `administradoraPreCadastrarPessoa`, `administradoraListarFuncionarios`, `administradoraDesligarFuncionario`, `administradoraCadastrarContratoDeLocacao`, `administradoraEncerrarContratoDeLocacao` (C21-03), `administradoraListarContratosDeLocacao` e `administradoraRenovarContratoDeLocacao` (D7), mandatos (listar, registrar, encerrar), substituição (obter, ativar, desativar) |
| RM-21/RM-22 | `openapi/sindico.yaml` | Prefixo `/v1/sindico/gestao/*` da autogestão (blocos, portarias, unidades, morador habilitado, mudança, desocupação, retorno, vínculos, pré-cadastro, funcionários, contrato de locação, seu encerramento, listagem e renovação); `sindicoListarSolicitacoes`, `sindicoCriarSolicitacao` (RM-22); substituição (obter, ativar, desativar) em `/v1/sindico/substituicao`, **fora de `/gestao`**, porque vale em todas as modalidades |
| RM-22 | `openapi/administradora.yaml` | `administradoraListarSolicitacoesDeCadastro`, `administradoraAtenderSolicitacaoDeCadastro`, `administradoraRecusarSolicitacaoDeCadastro` |
| RM-22 | `openapi/plataforma.yaml` | `plataformaListarCondominios`, `plataformaCadastrarCondominio`, `plataformaObterCondominio`, `plataformaAtualizarCondominio`, `plataformaAlterarAssinatura` (só o valor negociado); as seis operações de suporte saíram em 29/12/2026 |
| RM-22 | `openapi/plataforma.yaml` (administradoras e equipe) | `plataformaListarAdministradoras`, `plataformaCadastrarAdministradora`, `plataformaEncerrarAdministradora`, `plataformaListarEquipeDaAdministradora`, `plataformaAdicionarPessoaNaEquipe`, `plataformaEncerrarPessoaDaEquipe` |
| RM-22 | `openapi/plataforma.yaml` (transição) | `plataformaTransicionarGestao` |
| RM-22 | `openapi/plataforma.yaml` (verificação) | `plataformaListarVerificacoes`, `plataformaRegistrarVerificacao`, `plataformaObterVerificacao`, `plataformaAnexarComprovante`, `plataformaBaixarComprovante`, `plataformaPedirComplemento`, `plataformaAprovarVerificacao`, `plataformaRecusarVerificacao`, `plataformaContestarVerificacao`, `plataformaRevisarVerificacao` |

**Revisão de 28/12/2026 (RM-22):** `plataformaRegistrarContratacaoDeAdministradora` saiu do recorte e do contrato (6.3, decisão 1).

**Fora do recorte de contrato:** `administradoraPreCadastrarEmLote` (formato da planilha é lacuna), conta recebedora e termo do titular pessoa física, bloqueios de entrada, dispositivos, pedidos LGPD e todas as demais operações.

**O que falta no contrato (E9, E10 e E11):**

- Decidido em 24/11/2026, por Pedro: os caminhos `/v1/acesso/entrar`, `/redefinir-senha`, `/renovar`, `/sair` e `/v1/eu/sessoes` ficam fixados como estão; `renovar`, `sair` e sessões são rastreados em ADR-007 e SEG-04 (antes: marcados como Proposta e sem RF). Contrato alinhado em 24/11/2026 (`comum.yaml`, com `comumTrocarSenha` e o parâmetro `ClienteWeb`).
- Decidido em 24/11/2026, por Pedro: a troca de senha com sessão aberta é `POST /v1/eu/senha`, com RF-AC-09, RN-CD-29 e US-AC-07 novos (antes: sem operação; a P2 usou `/v1/eu/senha`).
- Decidido em 24/11/2026, por Pedro: web e app se distinguem pelo cabeçalho `X-CondomiFacil-Web: 1` com `Origin` na lista permitida; a web usa o cookie httpOnly e, sem o cabeçalho, o cliente é o app e o refresh vai no corpo. O mesmo sinal serve de proteção CSRF.
- Decidido em 24/11/2026, por Pedro: `X-App-Version` e versão mínima ficam fora do RM-20, como lacuna antes do piloto. Continuam sem valor definido o limite de taxa e a guarda da `Idempotency-Key` (API README, pendência 19).
- O DTO de substituição é legado e "exige revisão antes de implementar" (`sindico.yaml`).
- Decidido em 29/11/2026, por Pedro (C21-01 a C21-28; inventário do contrato do RM-21, E9 A): opção A em C21-01 a C21-18, exceto C21-09, que ficou na opção B. Resumo: a unidade nasce `desocupada` (C21-01); `regularizacao_pendente` na unidade (C21-02); `administradoraEncerrarContratoDeLocacao` e o equivalente da autogestão entram no RM-21 (C21-03); enum único `proprietario_representante|inquilino|dependente` e `tipo_vinculo` no pré-cadastro (C21-04); a mudança de morador desativa o vínculo, não a conta (C21-05); contadores de reservas, visitas e chamados valem `0` até os módulos existirem (C21-06); substituição com forma única, só ausência programada, estado derivado de `[inicio, fim_previsto)` na leitura, emergência e vacância no RM-22 (C21-07); o titular registra a ausência em qualquer modalidade, exceção à RN-CD-06 (C21-08); `403 MODALIDADE_NAO_PERMITE_ACAO` na autogestão (C21-09, texto Proposta); aceites antes do contexto, declarados em todas as operações (C21-10); texto de `VINCULO_INVALIDO` aprovado (C21-11); novos 409 e 422 de unidade, mandato e contrato, com `versao` na unidade (C21-12 e C21-17); `Data` contratual no fuso do condomínio, fim inclusivo (C21-13); `Idempotency-Key` em todo POST do recorte (C21-14); `cobranca_ativa` e `meios_cobranca_aceitos` fixos até a cobrança (C21-15); `modalidade_gestao` nos contextos (C21-16); histórico de morador sem operação de leitura (C21-18). A divergência do bloco opcional com RN-CD-17 e RF-AD-17 (C21-19) foi resolvida em 25/12/2026, por decisão de Pedro: os dois textos foram ajustados.
- Decidido em 25/12/2026, por Pedro: na mudança de morador, data de saída futura é recusada, sem agendamento (RN-CD-07); o `fim_contratual` da locação continua aceitando data futura. O banco já aplica (migration V202612250002, constraint `fim_nao_futuro`).
- Decidido em 25/12/2026, por Pedro (D1): o encerramento do contrato de locação não aceita data futura, como a saída de morador; registra-se no dia ou depois (RN-CD-21).
- Decidido em 25/12/2026, por Pedro (D2): a carência do inquilino (`locacao.carencia_fim_contrato_dias`, padrão 7) é calculada na hora do acesso, sem rotina: inquilino e dependentes entram até o fim do 7º dia após o fim da locação (encerramento ou, sem renovação nem encerramento, o `fim_contratual` vigente), no fuso do condomínio. A rotina diária da RN 14 (aviso e efeito) continua prevista para depois da fase 2. A data de que se conta a carência foi ajustada por D13.
- Decidido em 25/12/2026, por Pedro (D3): o cadastro de blocos e portarias (listar, criar, atualizar) entra na API do RM-21, na administradora e nos equivalentes `sindicoAutogestao*`.
- Decidido em 25/12/2026, por Pedro (D4): a mudança de morador registrada para um inquilino corta na hora o acesso dele e dos dependentes; a carência de 7 dias vale só para o fim ou encerramento do contrato de locação (RN-CD-07, RN-CD-21).
- Decidido em 25/12/2026, por Pedro (D5): se, durante a carência, a unidade for marcada como desocupada, receber novo contrato ou tiver o retorno do proprietário, a carência termina naquele momento.
- Decidido em 25/12/2026, por Pedro (D6): sem rotina na fase 2, a saída do inquilino depois da carência (fim do vínculo e da habilitação, situação `desocupada`) é gravada na próxima ação sobre a unidade, com a data do fim da carência; o acesso já é recusado antes, pelo cálculo na hora do acesso.
- Decidido em 25/12/2026, por Pedro (D7): listar e renovar contratos de locação entram no RM-21, na administradora e nos equivalentes `sindicoAutogestao*`.
- Decidido em 25/12/2026, por Pedro (D8): o desligamento de funcionário não aceita data futura (`422 DATA_FUTURA_NAO_PERMITIDA`).
- Decidido em 25/12/2026, por Pedro (D9): encerramento de contrato com data anterior ao início responde `422 CONTRATO_DATAS_INVALIDAS`, com texto próprio (aprovado por Pedro em 25/12/2026: "A data de encerramento não pode ser anterior à de início do contrato.").
- Decidido em 25/12/2026, por Pedro (D10): o contrato vencido (`fim_contratual` vigente passado) e não encerrado não precisa ser encerrado antes de desocupar a unidade, cadastrar novo contrato ou registrar o retorno do proprietário: a própria ação o encerra, com a data em que venceu. `UNIDADE_COM_CONTRATO_ATIVO`, `CONTRATO_ATIVO_JA_EXISTE`, `UNIDADE_COM_INQUILINO_ATIVO` e `UNIDADE_JA_TEM_MORADOR_HABILITADO` não se aplicam por causa de contrato vencido ou de inquilino na carência; continuam valendo para contrato vigente. Ajustada por D18 quanto ao pré-cadastro na carência.
- Decidido em 25/12/2026, por Pedro (D11): a mudança de morador registrada para o inquilino também encerra o contrato, na data da saída.
- Decidido em 25/12/2026, por Pedro (D12): não se renova contrato depois de vencida a carência (cadastra-se um contrato novo); dentro da carência a renovação continua permitida. Código: `409 CONTRATO_ESTADO_INVALIDO`, com texto próprio (aprovado por Pedro em 25/12/2026: "O prazo para renovar este contrato terminou. Cadastre um contrato novo.").
- Decidido em 25/12/2026, por Pedro (D13): a carência conta da data que vier primeiro, o encerramento ou o `fim_contratual` vigente; registrar o encerramento com atraso não amplia nem reabre o acesso (contrato até 30/11, encerrado em 03/12: acesso até 07/12).
- Decidido em 25/12/2026, por Pedro (D14): o dependente do proprietário só tem acesso de morador enquanto o proprietário residir na unidade; com ela alugada ou desocupada, não tem acesso por ela (RN-CD-19, RN-CD-24).
- Decidido em 25/12/2026, por Pedro (D15): contrato de locação já encerrado não se renova, nem durante a carência de 7 dias; só o contrato vencido e não encerrado se renova dentro da carência. Recusa: `409 CONTRATO_ESTADO_INVALIDO`.
- Decidido em 25/12/2026, por Pedro (D16): na mudança do inquilino registrada depois do vencimento, o contrato é encerrado na data do vencimento (a que veio primeiro), não na da saída. Complementa D11 e D13.
- Decidido em 25/12/2026, por Pedro (D17): renovação com nova data de fim no passado é recusada; saída de morador anterior ao início do contrato é recusada.
- Decidido em 25/12/2026, por Pedro (D18): durante a carência não se pré-cadastra outro morador responsável na unidade; antes é preciso desocupar, cadastrar novo contrato ou registrar o retorno do proprietário.
- Decidido em 25/12/2026, por Pedro (D19): não se pré-cadastra dependente de proprietário que não reside na unidade (ele não teria acesso, D14).
- Decidido em 26/12/2026, por Pedro (D20): o banco libera, por política de RLS explícita (sem `SECURITY DEFINER`, E7 A), a leitura de nome e e-mail de quem tem ou teve vínculo com o condomínio aberto; a API limita quais perfis veem. Os dados não são copiados para o vínculo. A permissão passa por análise de segurança.
- Decidido em 26/12/2026, por Pedro (D21): o pré-cadastro procura a conta pelo e-mail exato (normalizado) e a cria se não existir; conta existente é reaproveitada sem alterar nome nem outro dado dela. A permissão passa por análise de segurança.
- Decidido em 26/12/2026, por Pedro (D22): durante a carência do inquilino, dá para pré-cadastrar o proprietário, tenha ou não conta no app, sem torná-lo morador responsável (complementa D18).
- Decidido em 26/12/2026, por Pedro (D23): conta ativa vinculada por pré-cadastro terá aviso ao titular, obrigatório antes do primeiro dado real, com texto a aprovar por Pedro; fora do RM-21.
- Decidido em 26/12/2026, por Pedro (D24): a lista de vínculos devolve só os vigentes; quem saiu não aparece (o histórico fica no banco).
- Decidido em 26/12/2026, por Pedro (D25): o pré-cadastro é limitado a 20 por minuto por usuário autenticado (provisório, configurável e em memória, como E16); o excesso responde `429 LIMITE_DE_TAXA_EXCEDIDO` com `Retry-After`.
- Decidido em 27/12/2026, por Pedro (D26): o convite de primeiro acesso (US-AD-01, fluxo 4.1) é enviado no pré-cadastro e no cadastro de contrato (inquilino e dependentes), só a quem ainda não ativou a conta. Texto aprovado, assunto "Seu acesso ao CondomiFacil" e corpo "Olá! O condomínio {nome do condomínio} cadastrou você no CondomiFacil. Para ativar seu acesso, abra o app, informe este e-mail e peça o código de 6 dígitos. Se você não reconhece este cadastro, ignore esta mensagem.". Sem link, sem nome da pessoa nem unidade; o código continua sendo pedido no app (RN-CD-02). O aviso a quem já tem conta ativa continua fora do RM-21 (D23).
- Decidido em 27/12/2026, por Pedro (D27): contrato de locação com início futuro é recusado. O contrato é cadastrado no dia em que começa ou depois (fuso do condomínio), com `422 DATA_FUTURA_NAO_PERMITIDA` e o texto "A data não pode ser futura.". Motivo: antes, o inquilino entrava no app e a unidade virava alugada já no cadastro. Substitui o cancelamento antes do início previsto no passo 4 da seção 6.1: não há cancelamento; cadastro errado se corrige pela mudança de morador, que corta o acesso na hora (RN-CD-07, D4, D11). D9 segue valendo.
- Decidido em 27/12/2026, por Pedro (D28): o motivo é escolhido em lista fechada, porque a auditoria não se apaga e texto livre poderia guardar dado pessoal. Sempre opcional; "Outro" não abre texto. Mudança de morador: Venda do imóvel, Mudança de endereço, Fim da locação, Cadastro errado, Outro. Encerramento de contrato de locação: Fim do prazo, Saída antecipada, Acordo entre as partes, Outro. Desligamento de funcionário: Pedido do funcionário, Dispensa, Fim do contrato com a empresa, Cadastro errado, Outro. Substituição do síndico: Férias, Viagem, Afastamento temporário, Outro. Renovação de contrato e retorno do síndico não têm campo de motivo; o encerramento de mandato mantém a lista que já tem.
- Decidido em 27/12/2026, por Pedro (D29): na vacância com administradora, encerrado o mandato do síndico antes do prazo (renúncia, destituição ou desligamento do profissional), o subsíndico vigente passa na hora a ter as funções do síndico, sem outra ação, até começar um novo mandato de síndico (RN-CD-13; mantém o limite da RN-CD-28). A vacância na autogestão, que exige comprovação (RN-CD-12, RN-VO-15), continua no RM-22.
- Decidido em 27/12/2026, por Pedro (D30): encerramento de mandato com data futura é recusado, com `422 DATA_FUTURA_NAO_PERMITIDA` e o texto "A data não pode ser futura."; registra-se no dia ou depois. O início de um mandato novo pode ser futuro (posse marcada).
- Decidido em 27/12/2026, por Pedro (D31): encerrar um mandato que ainda não começou o cancela na hora; ele nunca passa a valer, não faz o subsíndico assumir (D29), libera o período para outro mandato e fica no histórico com o motivo escolhido. Os motivos continuam sendo renúncia, destituição ou desligamento do profissional; não há "cadastro errado". Complementa a D30.
- Decidido em 27/12/2026, por Pedro (D32): posse marcada. Se o mandato do síndico atual não tem fim registrado, ou termina depois da posse, o registro antecipado do próximo síndico é recusado (`409 MANDATO_VIGENTE_JA_EXISTE`). No dia da posse, a administradora encerra o mandato atual e registra o novo. Nunca há dois síndicos no mesmo período. Mantém o comportamento existente e complementa a D30.
- Decidido em 27/12/2026, por Pedro (D33): o `inicio` da substituição pode ser qualquer horário de hoje, no fuso do condomínio, ou uma data futura; dia anterior é recusado com `400` no campo `inicio`, para o histórico não mostrar uma substituição que não valia.
- Texto aprovado por Pedro em 27/12/2026: `422 SUBSTITUICAO_SEM_SINDICO`, "O condomínio não tem síndico com mandato vigente." (a administradora registra ausência em condomínio sem síndico vigente).
- Decidido em 27/12/2026, por Pedro (D34): regras de mandato e substituição já implementadas. (1) A substituição não passa do fim registrado dos mandatos do síndico e do subsíndico; (2) encerrar o mandato de um dos dois encerra as substituições ligadas a ele; (3) quem opera como administradora e é o subsíndico beneficiário não a aciona (RN-CD-28); (4) síndico morador e subsíndico precisam ter vínculo em aberto com a unidade de referência; (5) a D29 vale também no Gestão + Suporte (plano retirado em 29/12/2026); (6) funcionário desligado ou mandatário encerrado, sem outro vínculo nem função, perde o vínculo com o condomínio na hora.
- Decidido em 27/12/2026, por Pedro (D35): contrato terminado, com o inquilino ainda na carência e a unidade ainda alugada: as consultas do inquilino, do dependente dele e do proprietário não residente mostram a data em que o contrato terminou de fato, a que veio primeiro entre o vencimento e o encerramento (último dia, inclusivo). `contrato_vence_em_dias` é 0 no último dia e nulo depois de terminado; nunca negativo.
- Decidido em 27/12/2026, por Pedro (D36): até a cobrança existir, `responsavel_financeiro` segue o padrão da RN-FI-03: morador habilitado proprietário, ordinárias e extraordinárias; habilitado inquilino, só as ordinárias; nas consultas do morador, quem não é habilitado, nenhuma.
- Decidido em 27/12/2026, por Pedro (D37): escopo de telas do passo 10 (seção 6.1). Entram as telas da E12 (contexto, seletor e início por perfil; no painel web, unidades, pré-cadastro e morador habilitado) e as ações cujos textos e motivos o passo 10 cita: mudança de morador, desocupação e retorno do proprietário, contratos de locação, desligamento de funcionário, mandatos e substituição. Blocos e portarias seguem só pela API. As solicitações, citadas na E12, ficam para o RM-22, quando a API delas existir.
- Decidido em 27/12/2026, por Pedro (D38): o TanStack Query, previsto no [frontend.md](../06-frontend/frontend.md) (seção 4.1), passa a ser usado para os dados do servidor, em memória. A decisão aceita só essa escolha, não o documento inteiro.
- Decidido em 27/12/2026, por Pedro (D39): provas de ponta a ponta com Playwright na versão web, com API e banco reais e dados fictícios, local e no CI em cada PR. Android e iPhone não são cobertos por esse teste.
- Decidido em 27/12/2026, por Pedro (D40): três campos a mais nas respostas, sem mudar regra, migration nem RLS: `fuso_horario` em cada contexto de `/v1/eu/contextos` (identificador IANA, para montar e exibir data e hora do condomínio); `papel` em cada unidade do contexto (`morador` ou `proprietario_nao_residente`, informativo, o guard segue sendo a verdade); e `contrato_vence_em_dias` na unidade ativa do morador, com a regra da D35.
- Decidido em 27/12/2026, por Pedro (D41): na substituição por ausência programada, o dia informado como "Fim previsto" conta inteiro: o subsíndico mantém as funções até o fim daquele dia, no fuso do condomínio (mesmo critério do fim do contrato e do fim do mandato nas telas), e é possível substituir por um só dia (fim igual ao dia do início). A API não muda: `fim_previsto` segue instante exclusivo (`[inicio, fim_previsto)`), e a tela envia 00:00 do dia seguinte, sem passar do fim dos mandatos. O retorno registrado antes continua encerrando na hora.
- Decidido em 27/12/2026, por Pedro (D42): aprovada como está a parte da RN-CD-12 que era Proposta: pode haver mais de uma substituição agendada em períodos separados, e desativar encerra a vigente ou, sem ela, a próxima agendada. Já está no código; o comportamento não muda.
- Decidido em 27/12/2026, por Pedro (D43): a conferência do parâmetro `mandato.reeleicao_permitida` (RN-VO-05) fica para o módulo de eleições, onde está a candidatura. Até lá, o registro manual de mandato não confere a opção (limitação registrada). O padrão permite reeleição; nenhum código ou contrato muda.
- Não há operação para cadastrar administradora nem para listar os condomínios da administradora (`administradora.yaml` e `plataforma.yaml`, `x-lacunas`). **Resolvido em 28/12/2026 (RM-22):** o Admin cadastra administradoras; os condomínios dela vêm em `/v1/eu/contextos`.
- Não há operação para a primeira atribuição de Admin ou Suporte, nem para a primeira habilitação com comprovantes, ausência, contestação e transição (BL-DV-05 e BL-DV-06 da [baseline](../baseline-de-escopo-mvp.md)). **Atualização de 28/12/2026 (RM-22):** habilitação com comprovantes, ausência, contestação e transição contratadas; a primeira atribuição de Admin continua fora do contrato (E5). O perfil Suporte foi retirado em 29/12/2026.
- `packages/shared-types` hoje gera só `comum.yaml` e o AsyncAPI (D3 da fase 1). Os demais arquivos do recorte precisam entrar na geração (E10).

## 5. Estrutura no monorepo (preserva esqueletos existentes)

| Local | O que entra | Fonte |
| --- | --- | --- |
| `backend/apps/api/db/migracoes/` | SQL do Flyway (`VAAAAMMDDNNNN__descricao.sql`, `.conf` para os não transacionais); papéis e grants na migration da entidade | [Estratégia de migrations](../04-banco-de-dados/03-estrategia-de-migrations-e-seeds.md), 3.1 e 3.2; P5 |
| `backend/apps/api/db/` (local) | Compose do PostgreSQL 17 com o digest fixado, script de provisionamento local e configuração do Flyway sem segredo | Decisão 3 |
| `backend/apps/api/db/seeds/` | Base fictícia mínima para uso manual (três condomínios com pelo menos duas unidades), carregada pela identidade `fixtures` | Estratégia, 6.1 e 7 |
| `backend/apps/api/src/compartilhado/tenant/` | `TenantContext` (`sql.begin` + `set_config` local), guarda no driver, única porta para dados de tenant | P3, P5; ADR-001, item 4 |
| `compartilhado/autorizacao/` | Guards de autenticação (verificação do JWT numa função só, com algoritmo, emissor e audiência fixos), contexto (`X-Condominio-Id`), papel efetivo, lido a cada requisição (E15, revista em 28/12/2026) e unidade | P2, seção 6; guia, seção 3 |
| `compartilhado/erros/`, `logger/`, `outbox/`, `parametros/`, `portas/` | Filtro global com `Erro`; log JSON com `request_id`, sem nome, e-mail ou documento; gravação do `evento_saida`; `ParametrosService`; porta `Mailer` | [Backend](../05-backend/01-backend.md), 4.5 a 4.8 |
| `src/modulos/autenticacao/` (**novo**) | Login, código, ativação, recuperação, renovação, sessões; conexão com `app_autenticacao`, fora do `TenantContext` | Decisão já fechada; P2, seção 6, item 2 |
| `src/modulos/acesso/` (existe) | Aceites, perfil, contextos do titular, papel efetivo | Backend 3.1 |
| `src/modulos/condominio/` (existe) | Condomínio, blocos, unidades, portarias, vínculos, habilitação, locação mínima, funcionários | Backend 3.3 |
| `src/modulos/governanca/` (existe) | Mandatos e substituição (sem eleições) | Backend 3.3 |
| `src/modulos/plataforma/`, `configuracao/`, `auditoria/` (existem) | Cadastro de condomínio, planos e assinatura; catálogo de parâmetros; auditoria | Backend 3.3 |
| `src/interfaces/http/comum/` (existe) | `/v1/acesso/*`, `/v1/eu/*`, além da saúde | Backend 3.3, decisão 5 |
| `src/interfaces/http/{administradora,sindico,morador,proprietario-nao-residente,plataforma}/` (existem) | Controllers do recorte da seção 4 | Backend 3.3 |
| `src/integracoes/email/` (existe) | Caixa de saída falsa (E14) | Backend 3.1 |
| `backend/apps/api/test/{isolamento,integracao,e2e}/` | Banco real com `app_user`; dois condomínios, unidades e funções; concorrência com conexões independentes; factories determinísticas | Backend 3.1; estratégia, 6.2 e 7 |
| `frontend/apps/mobile/src/app/(acesso)/` e `(autenticado)/_layout.tsx` (existem) | Login, código, senha, recuperação e aceites; guarda de sessão e contexto | [Frontend](../06-frontend/frontend.md), 2.1 |
| `src/modulos/acesso/`, `src/modulos/contexto/`, `src/infraestrutura/{api,seguranca}/` (existem) | Sessão, renovação single-flight com trava entre abas e processos, expo-secure-store, limpeza do cache no logout e na revogação | Frontend, 2.1; ADR-007; P2, seção 7 |
| `src/app/(web)/` (existe) | Telas administrativas conforme E12 | Frontend, 2.1; ADR-016 |
| `frontend/packages/ui` e `frontend/apps/catalogo-componentes` | Componentes do acesso (campo de texto, campo de código, senha, seletor de contexto), com stories e axe | D4 da fase 1 |
| `packages/shared-types` | Geração ampliada aos arquivos do recorte (E10); tipos do banco do kysely-codegen ficam no backend (E18) | ADR-015; P1, P5 |
| `.github/workflows/ci.yml` | Job de banco com Postgres de serviço e Flyway (E18), sem deploy; tipos do banco gerados por `pnpm db:tipos` (kysely-codegen 0.20.0) em `src/compartilhado/tenant/gerado/` e conferidos por `git diff --exit-code` no job `banco` (RM-24, 23/11/2026) | Decisão 3; D6 |

Regras mantidas: a pasta organiza, não protege (backend 3.4); `dominio/` sem NestJS nem banco; módulos se falam só pelo `index.ts`; pacotes não dependem de apps (ADR-015); a camada de acesso é a única que importa o driver.

## 6. Etapas e verificações (na ordem decidida)

| Ordem | RM | Entrega | Prova objetiva |
| --- | --- | --- | --- |
| 1 | RM-25 | PostgreSQL 17 em Docker; papéis da seção 3.2; Flyway com as regras da P5; teste de catálogo de RLS; factories determinísticas (UUID estável, namespace rejeitado se já existir); harness de isolamento com dois condomínios; catálogos (E4) | Instalação limpa por um comando documentado; `validate` estrito recusa migration alterada, removida ou fora de ordem; o catálogo aponta uma tabela de tenant criada sem RLS; testes rodam como `app_user` (não dono, sem BYPASSRLS); a carga de fixtures é recusada fora de banco descartável; restauração do cenário de teste (recriar e recarregar) dá o mesmo estado |
| 2 | RM-24 | Erro padronizado, `X-Request-Id`, idempotência (E17), `TenantContext` como única porta, auditoria e `evento_saida` na mesma transação, despachante (E13), log estruturado sem dado pessoal, porta `Mailer` com a caixa falsa | Toda resposta de erro valida contra `Erro`; mesma chave e mesmo corpo devolvem a resposta original e corpo diferente dá 422; falha depois do ato desfaz ato, auditoria e evento juntos; consulta fora do `TenantContext` é recusada antes do banco; busca no log não acha e-mail nem nome |
| 3 | RM-20 | Pedir código, ativar, entrar, recuperar, renovar (B+E de 30 s), sair, sessões, troca de senha, aceites por versão, tema; telas do app e da web | Os critérios da P2 repetidos sobre o código novo, mais: retry dentro de 30 s com sucessor não usado passa uma única vez; fora disso revoga; resposta igual para e-mail existente ou não (RN-CD-02); código de 6 dígitos, 15 min, 5 tentativas e reenvio em 60 s; pausa de 15 min após 5 senhas erradas (SEG-04); troca de senha encerra as outras sessões (US-AC-04); nova versão de documento bloqueia até novo aceite (RN-CD-03; decisão de Pedro, 24/11/2026: o bloqueio é um guard no servidor, 403 `ACEITES_PENDENTES`, para todas as rotas de negócio, com `/v1/acesso/*`, `/v1/eu` (perfil e tema), `/v1/eu/sessoes*`, `/v1/eu/senha` e saúde liberados; o código entra no contrato no RM-20 e o guard passa a valer no RM-21, quando existirem as rotas de negócio); sessão no expo-secure-store provada em aparelho (E21) |
| 4 | RM-21 | Condomínio, blocos, unidades, portarias, vínculos, morador habilitado, proprietário, inquilino e dependente, funcionários, mandatos e substituição, contextos do titular | Unidade ocupada com exatamente um habilitado e desocupada com nenhum, inclusive sob duas transações concorrentes; mudança de morador encerra o acesso e preserva o histórico (RN-CD-07); novo vínculo não herda score nem acessos (RN-CD-25); síndico e subsíndico de unidades diferentes; FK cruzando condomínio é recusada (23503); com aceite pendente, rota de negócio dá 403 `ACEITES_PENDENTES` e as rotas liberadas (ver RM-20) seguem abertas |
| 5 | RM-23 | Autorização em HTTP e RLS, papel sem cache (E15, revista em 28/12/2026), cache do cliente; escopo dos canais ainda inexistentes em E20 | Revogar função, vínculo ou tenant tira a capacidade na requisição seguinte (E15, revista em 28/12/2026), inclusive por rota direta; `X-Condominio-Id` sem vínculo dá a resposta de E8 com corpo idêntico para existente e inexistente; recurso de outro condomínio dá 404; logout e revogação limpam o cache do app; administradora sem acesso a reclamações e scores segue por guard e RLS |
| 6 | RM-22 | Cadastro de condomínio com plano e modalidade pela plataforma; administradora vinculada; autogestão (síndico executa, sub em substituição, conselho fiscaliza, AG-01 A); solicitações; primeira habilitação conforme E11 | Ninguém concede poder a si mesmo (decisão 3A); solicitação só é atendida por outro perfil; transição de modalidade auditada (RN-PL, 11.1); primeiro responsável só com a comprovação aprovada em E11; todas as ações em `auditoria` ou `auditoria_plataforma` |
| Saída | Fase 2 | Jornada completa: pré-cadastro, primeiro acesso, aceites, contexto, tela permitida por perfil | Critérios do roadmap, seção 7; `pnpm check`, job de banco do CI e `test:a11y` passando; relatório com versões, hashes, saída dos testes e falhas, sem segredo |

### 6.1 Próximos passos do RM-21 (registrados a pedido de Pedro em 26/12/2026)

**Situação em 26/12/2026:** itens 1 e 2 e parte 1 do item 3 enviados à `feat/fase-2-acesso` (até `1dbd817`). A parte 2 do item 3 (vínculos, pré-cadastro, ocupação e contratos de locação) está implementada, revisada e testada (267 testes com banco), com os dois commits aprovados por Pedro para a mesma branch.

**Situação em 27/12/2026:** passos 1 a 8 implementados e enviados à `feat/fase-2-acesso` (código até `5fade2f`; protótipo alinhado em `0df8509`), com 332 testes com banco e o `pnpm check` passando na máquina local. O passo 9 também está implementado, com 347 testes com banco e o `pnpm check` passando na máquina local, e foi enviado em `6ea03f4`. O passo 10 está implementado, com commit e envio aprovados por Pedro em 27/12/2026. O que falta está no fim desta seção.

Seguir nesta ordem:

1. **Commits da parte 2:** aprovados por Pedro (`docs(api): registrar decisões de pré-cadastro e alinhar contrato` e `feat(condominio): gerir pessoas, ocupação e contratos na API`). Concluído; seguir do passo 2.
2. **Vínculo com a unidade no contrato da API:** incluir, na lista de vínculos e na resposta do pré-cadastro, as unidades de cada pessoa com o `vinculo_unidade_id`. Sem ele, o app não registra o retorno do proprietário (RN-CD-25) nem a saída de um dependente (RN-CD-07). **Implementado em 27/12/2026** (270 testes com banco passando): o campo `unidades` sai nas quatro operações de listar vínculos e pré-cadastrar (`administradora*` e `sindicoAutogestao*`); nenhuma regra mudou e nenhuma operação foi criada ou removida.
3. **Convite de primeiro acesso por e-mail** (US-AD-01, fluxo 4.1): enviar no pré-cadastro e no cadastro de contrato, só para quem ainda não ativou a conta. O texto precisa da aprovação de Pedro antes. O aviso a quem já tem conta ativa continua fora do RM-21 (D23). **Decisão de 27/12/2026 (D26):** texto aprovado por Pedro; ver D26. **Implementado em 27/12/2026.**
4. **Contrato com início futuro:** permitir cancelá-lo antes do início, cortando na hora o acesso do inquilino e dos dependentes. Hoje um cadastro errado fica preso até a data de início (exceção a definir em relação a D9). **Substituído em 27/12/2026 pela D27:** não há cancelamento; o contrato com início futuro é recusado. **Implementado em 27/12/2026.**
5. **Contrato cadastrado com `fim_contratual` já passado:** recusar com `422 CONTRATO_DATAS_INVALIDAS` e o texto "A data de fim do contrato não pode estar no passado." **Implementado em 27/12/2026.**
6. **Limite no cadastro de contrato:** manter o mesmo teto da D25, contando cada pessoa, e recusar com `400` o contrato com mais de 20 pessoas. Hoje ele recebe sempre `429`. **Implementado em 27/12/2026.** Texto aprovado por Pedro em 27/12/2026: "O máximo é de 20 pessoas: o inquilino e 19 dependentes."
7. **Guia da API, seção 9:** nas operações da parte 2, repetir a mesma `Idempotency-Key` não repete o efeito, mas devolve o estado atual, e não a resposta original (a guarda não armazena nome nem e-mail). Ajustar a frase. **Implementado em 27/12/2026.**
8. **Parte 3 do item 3:** funcionários, mandatos e substituição. Toda escrita que cria ou encerra vínculo precisa passar por `travarVinculos` (`unidade-em-uso.ts`). **Implementado em 27/12/2026:** listar e desligar funcionários, com recontratação de quem foi desligado (autorizada por Pedro); listar, registrar e encerrar mandatos (com a D29, D30 a D32); ativar, consultar e desativar a substituição (D33). As regras de mandato e substituição estão na D34; várias substituições agendadas em períodos separados ficaram como Proposta (RN-CD-12), aprovada depois (D42).
9. **Parte 4 do item 3:** consultas do morador e do proprietário não residente: `moradorConsultarCondominio`, `moradorConsultarUnidadeAtiva` e `proprietarioNaoResidenteConsultarUnidade`. Conferir se cada perfil vê só o que a regra permite, inclusive que o proprietário não residente não veja a rotina do inquilino (RN-CD-19). **Implementado em 27/12/2026:** as três consultas, só leitura, sem auditoria nem gravação; o proprietário não residente recebe só a situação da unidade e as datas do contrato, sem dado do inquilino (RN-CD-19); inquilino além da carência com saída ainda não gravada (D6) já aparece ao proprietário como unidade desocupada, sem contrato; `cobranca_ativa` falso e `meios_cobranca_aceitos` vazio até a cobrança existir (C21-15); datas do contrato na carência (D35) e responsável financeiro (D36). Próximo: passo 10.
10. **Itens 4 e 5 do RM-21:** telas mínimas (E12) e provas de ponta a ponta. Usar os textos aprovados no fluxo 4.4 e as listas de motivos dos fluxos 4.3 a 4.5. **Implementado em 27/12/2026, com textos, commit e envio aprovados por Pedro na mesma data**, em três entregas (base e telas da E12; demais ações; provas com Playwright), conforme D37 a D39. Andamento: entregas 1 (contexto, Início e painel) e 2 (mudança, desocupação, retorno, contratos, desligamento, mandatos e substituição) prontas; entrega 3 pronta: 12 provas Playwright (Chromium) do app web exportado contra a API NestJS e o PostgreSQL 17 reais, 12 de 12 passando, com `pnpm e2e` na raiz ([como rodar](../../backend/apps/api/test/e2e/web/README.md)) e job `e2e` no CI. Cobrem troca de unidade; isolamento entre condomínios por URL; unidade, pré-cadastro, morador habilitado, contrato, encerramento, mudança, desocupação e retorno; corte de acesso; desligamento; mandatos; substituição (D41); e fuso São Paulo x Manaus. O perfil administradora só é liberado no servidor de teste; na API real segue negado a todos até o RM-22. Verificado primeiro em cópia limpa: `pnpm e2e` 12/12, `pnpm check` 19/19, `test:banco` 350/350, a11y 108/108, `format:check` e `lint:openapi`. Depois, no CI do GitHub, por disparo manual autorizado por Pedro em 27/12/2026 ([execução 52189169854](https://github.com/pedrolems/CondomiFacil/actions/runs/52189169854), commit `5936ec9`), passaram os três jobs: `verificar` (`check` 19/19, a11y 108/108), `banco` (350/350) e `e2e` (12/12, primeira execução no GitHub). Depois, `pnpm e2e` passou a ter 13 provas (nova: troca de condomínio no painel). Android provado em emulador em 27 e 28/12/2026, inclusive o fuso no Hermes, e no simulador de iPhone em 28/12/2026 ([nota do passo 10](#nota-do-passo-10-prova-em-emulador-e-no-simulador)). Correção autorizada por Pedro em 27/12/2026 no pré-cadastro: a abertura do período de moradia do dependente passou a usar a função comum, que não sobrepõe o período anterior quando o relógio da API está atrás do relógio do banco (antes, erro 500).

Os passos 2 a 6 mudam regra ou contrato: ao executá-los, atualizar a cadeia de rastreabilidade (RN, RF, US, fluxo e contrato).

**A confirmar:** o campo `motivo` da mudança de morador e do encerramento é texto livre gravado na auditoria, que não se apaga; alguém pode escrever um nome ali. **Resolvido em 27/12/2026 pela D28:** o motivo passa a ser escolhido em lista fechada.

**O que falta, registrado a pedido de Pedro em 27/12/2026** (o passo 10 está implementado e aprovado):

| Tema | O que falta | Quando |
| --- | --- | --- |
| CI | Os commits até `5936ec9` passaram nos três jobs do CI do GitHub (`verificar`, `banco` e `e2e`) por disparo manual em 27/12/2026 ([execução 52189169854](https://github.com/pedrolems/CondomiFacil/actions/runs/52189169854)). O commit `4803736` também passou nos três jobs, por disparo manual em 28/12/2026 ([execução 52226245443](https://github.com/pedrolems/CondomiFacil/actions/runs/52226245443)). Falta rodar o CI nos commits seguintes: ele só roda com pull request aberto ou disparo manual | Antes de integrar a branch |
| Passo 10 em aparelho | Android provado em emulador em 27 e 28/12/2026; iPhone provado no simulador em 28/12/2026. Falta só o aparelho físico. Ver a [nota do passo 10](#nota-do-passo-10-prova-em-emulador-e-no-simulador) | Antes do piloto |
| Barra de status | Só no Android: ícones escuros sobre o azul nas telas com cabeçalho nativo (Início, Minha conta), no tema claro | A definir |
| Horário de verão antigo (P3) | Com meia-noite inexistente no dia de início (ex.: 04/11/2018, São Paulo), `instanteNoFuso` devolve 1 hora antes; só datas históricas | A definir |
| Voltar após registrar mandato | Voltar mostra Mandatos outra vez | A definir |
| Início após a substituição | O Início aberto não se atualiza sozinho quando a substituição termina | A definir |
| Perfil administradora | Negado a todos na API real; só o servidor de teste das provas o libera | RM-22 |
| Reeleição | O parâmetro `mandato.reeleicao_permitida` existe, mas o registro de mandato não o confere, e o contrato não tem erro para isso (US-AD-06, RN-VO-05) | Módulo de eleições (D43) |
| Mandato com data retroativa | Encerrar um mandato em data anterior ao início da substituição ligada a ele grava nela um fim anterior ao início, como se fosse uma agendada cancelada; a ativação continua na auditoria | Limitação conhecida; avaliar se incomoda |
| Unidade do mandato | A conferência aceita o vínculo de inquilino que já passou da carência, enquanto a saída não é gravada (D6) | Corrigir ou aceitar antes do piloto |
| Vacância e emergência na autogestão | Exigem comprovação e validação independente (RN-CD-12, RN-VO-15) | RM-22 |
| E-mail real | O envio usa só a caixa falsa (E14); falta o adaptador do Resend. O aviso a quem já tem conta ativa também falta, com texto a aprovar (D23) | Antes do primeiro dado real |
| Protótipo | O aviso "Convite enviado" aparece mesmo para quem já ativou a conta; não há tela para registrar mandato novo (D32); em 390 px, o formulário da administradora encosta na borda e o nome do condomínio quebra no topo; o leitor de tela não foi testado | A definir |

#### Nota do passo 10: prova em emulador e no simulador

**Resultado no Android (27 e 28/12/2026).** Emulador `pixel_8`, Android 16 (API 36) arm64, 3 GB. Expo Go 58.0.7 (não 58.0.5; não atualizar, porque a versão seguinte só suporta o SDK 59), Expo 58.0.26, React Native 0.88 com Hermes e `expo-secure-store` 58.0.3. API local em `http://10.0.2.2:3000`, banco separado, só dados fictícios, com dois fusos (São Paulo e Manaus).

| O que foi provado | Resultado |
| --- | --- |
| Login e Início por perfil (proprietário, inquilino, síndico, subsíndico com e sem substituição) | Passou |
| Seletor de unidade e painel no celular | Passou |
| Envio de funcionário e de contrato: data do condomínio gravada certa no banco | Passou |
| Mandato: o instante 10/03/2026 03:30 UTC aparece como 10/03/2026 em São Paulo e 09/03/2026 em Manaus | Passou |
| "Hoje" pré-preenchido segue o condomínio com o aparelho em outro dia (Tóquio e Pago Pago), inclusive na virada da meia-noite (São Paulo dia 28, Manaus dia 27) | Passou |
| Fim previsto inclusivo (D41) | Passou |
| Substituição imediata, agendada e limitada pelo mandato | Passou |
| Funções de data executadas no Hermes | Passou |
| Botão voltar e tema escuro | Passou |

**Defeitos encontrados,** corrigidos com autorização de Pedro em 28/12/2026 e reconferidos no emulador:

| Gravidade | Defeito | Correção |
| --- | --- | --- |
| P1 | "Trocar condomínio" dentro do painel entrava em laço ("Maximum update depth exceeded"), no celular e na web. As telas do painel empilhadas disputavam o contexto ativo | Só a tela em foco sincroniza o contexto. Testes novos no Jest e no Playwright |
| P2 | Topo do painel e de "Escolher condomínio" sob a barra de status | Margens da área segura aplicadas |
| P2 | Teclado cobria o campo ativo e o botão em "Cadastrar pessoa" | Campo e botão ficam acessíveis |

Depois das correções, na cópia de trabalho: `pnpm check` 19/19, Jest do app com 143 testes, `pnpm lint`, `pnpm format:check` e `pnpm e2e` 13/13.

**Não provado no Android:** aparelho físico; build fora do Expo Go; uso sem rede; TalkBack; fonte ampliada; rotação; tablet; envio de unidade nova, renovação e encerramento de contrato, encerramento e cancelamento de mandato, desligamento e mudança de morador.

**Resultado no simulador de iPhone (28/12/2026).** Simulador iPhone 18 Pro, iOS 27.3 (não é aparelho físico). Expo Go 58.0.9, Expo 58.0.26, React Native 0.88.1 com Hermes, Xcode 27.3 e Maestro 2.14.0. API local e banco separado, só dados fictícios.

| # | O que foi provado | Resultado |
| --- | --- | --- |
| 1 | Troca de condomínio no painel (administradora; São Paulo, Manaus, São Paulo), sem erro | Passou |
| 2 | Áreas seguras no painel e em "Escolher condomínio". Ícones da barra de status brancos sobre o azul em Início, Minha conta e painel; pretos sobre branco em "Escolher condomínio". Os ícones escuros sobre o azul aparecem só no Android | Passou |
| 3 | Teclado em "Empresa": campo visível e "Cadastrar" alcançável por rolagem | Passou |
| 4 | Datas, com o app em Pacific/Auckland (dia 29; condomínios no dia 28): "Início do mandato" veio 28/12/2026 em São Paulo e em Manaus; 10/03/2026 03:30 UTC aparece 10/03/2026 em São Paulo e 09/03/2026 em Manaus. As funções de data deram, no Hermes do iOS, o mesmo desvio já registrado do horário de verão antigo (P3) | Passou |
| 5 | Substituição de 29/12 a 29/12 pelo síndico de São Paulo: aparece "Agendada", gravada de 29/12/2026 00:00 a 30/12/2026 00:00, hora local (fim exclusivo) | Passou |
| 6 | Login e Início de proprietário, inquilino, síndico e subsíndico (São Paulo), voltar por gesto e tema escuro | Passou |

**Defeitos encontrados no iPhone,** corrigidos com autorização de Pedro em 28/12/2026:

| Gravidade | Defeito | Correção | Conferido em |
| --- | --- | --- | --- |
| P3 | "Fechar" da folha inferior ficava dentro da área segura de baixo | No `Dialog`, a folha soma a margem segura; vale para Menu, seletor de unidade e campos de seleção. No Android, a folha passou a ir até a borda da tela, com o fundo escurecido também sob as barras do sistema, para a margem não contar em dobro | Simulador de iPhone e emulador Android |
| P3 | No tema escuro, o item ativo do Menu não se distinguia (fundo com contraste de 1,01:1) | Ícone `check` à direita do item ativo, nos dois temas; sem cor nem token novo | Simulador de iPhone e emulador Android |
| P2 | O teclado cobria as opções e o "Fechar" da folha com busca (ex.: Unidade, em "Cadastrar pessoa") e os botões de "Registrar ausência" | Folhas e diálogos sobem com o teclado no iOS e não passam sob o relógio | Simulador de iPhone; no emulador Android, onde já funcionava, sem regressão |

Depois das correções, na cópia de trabalho: Jest do `ui` com 26 testes e do app com 144, lint, formato, tipos, `pnpm e2e` 13/13 e acessibilidade do catálogo com 108 testes, tudo passando.

**Não provado no iPhone:** aparelho físico (recomendado antes do piloto, [plano de testes](../08-qualidade/01-plano-de-testes.md)); build fora do Expo Go; VoiceOver; fonte ampliada; rotação; itens 5 e 6 em Manaus; lista longa de condomínios; seletor de unidade.

### 6.2 Resultado do RM-23 (28/12/2026)

Executado em 28/12/2026, no escopo da E20, opção A. **Implementado; o commit aprovado por Pedro em 28/12/2026.** RM-22 em andamento: etapa 1 (contrato e documentação) concluída em 28/12/2026, contrato no commit `23ff212`; próxima: etapa 2 (banco) (seção 6.3).

**Papel sem cache (revisão da E15, decisão de Pedro).** O papel é lido a cada requisição e a perda de acesso vale na requisição seguinte. Motivo: ganho pequeno do cache e menos código. Medição local em 28/12/2026 (Apple M5, PostgreSQL 17.12 em Docker, 50 condomínios com 200 unidades, 2.000 chamadas sequenciais por perfil, sem concorrência), com 7 a 8 comandos por chamada:

| Perfil | p95 |
| --- | --- |
| Morador | 1,46 ms |
| Síndico | 1,45 ms |
| Subsíndico em substituição | 1,64 ms |

A referência da PoC P2 é 1,69 ms. Não medidos: inquilino (tem uma consulta a mais, pela carência), concorrência e produção. Reavaliar o cache se a consulta ficar lenta.

**Entregue**

- Prova reutilizável de revogação ([apoio-revogacao.ts](../../backend/apps/api/test/isolamento/apoio-revogacao.ts)), que arquivos, WebSocket, jobs e exportações terão de usar quando existirem. São 10 testes nas rotas reais (mandato, substituição, funcionário, unidade, condomínio, sessão e `X-Condominio-Id` forjado), com leitura e escrita; escrita negada não grava nada.
- Trava ([rotas-protegidas.test.ts](../../backend/apps/api/test/rotas-protegidas.test.ts)): rota nova sem `AutenticadoGuard`, `ContextoGuard` e `Exige` reprova; há 15 exceções explícitas.
- App: ao perder só a função, ou um condomínio, os dados obtidos com ela saem da memória, e resposta atrasada não volta.
- Revisão de segurança interna (análise técnica, não é parecer jurídico): nenhum P0 ou P1. Dois P2 que já existiam, corrigidos com autorização de Pedro em 28/12/2026:
  - web: se outra conta entrar em outra aba, a aba antiga encerra a própria sessão local ao renovar, apaga os dados e não repete o pedido;
  - substituição: ativar e desativar conferem de novo, na transação, se quem pede ainda é o síndico; senão, 403 `SEM_PERMISSAO`.

**Critério de aceite atendido só em parte**

- Suporte e administradora são negados a todos na API real. O suporte por plano é do RM-22. (Histórico: o perfil foi retirado em 29/12/2026.)
- "Administradora sem reclamações e scores" não é verificável, porque esses módulos não existem.
- Portaria e limpeza não têm rota própria; foi provado pelo contexto.
- Fim de mandato e fim do vínculo do síndico foram gravados por SQL no teste, por falta de rota real até o RM-22.
- A prova com duas abas reais no navegador não foi feita.

**Pendências**

| Pendência | Quando tratar |
| --- | --- |
| As rotas `/v1/administradora` aceitam `administradora` e `suporte` sem conferir a modalidade. Ao liberar o suporte, conferir o plano Gestão + Suporte no resolvedor de contexto, com teste nas três modalidades | Condição para o RM-22; sem efeito desde 29/12/2026, com a retirada do suporte |
| Corrida em registro e encerramento de mandato: reavaliar | RM-22 |
| A RLS isola por condomínio, não por papel nem unidade: exigir RLS mais fina ou nova conferência na transação | Antes de reclamações, votos e score |
| O mesmo para mandatos, conta recebedora e finanças | Antes de reclamações, votos e score |
| P3: escrita já aceita pode terminar logo após a revogação (sem ganho de poder; a seguinte é negada) | Registrada |
| P3: o log de negação não traz o código do erro nem o condomínio pedido | Registrada |
| P3: restos temporários em memória no app (papel mantido por outra unidade; dados de envios) até sair ou expirar | Registrada |
| P3, já existia: "Sair" sem internet numa aba antiga deixa a marca de saída pendente, que é do navegador e não da conta; a próxima abertura com internet pode encerrar a sessão de outra conta | A definir por Pedro, antes de publicar o painel |
| Se outra conta entrar sem a primeira ter saído, a aba antiga só percebe quando o acesso dela vence (até 15 min) | Registrada |

### 6.3 Plano do RM-22 (28/12/2026)

**Plano aprovado por Pedro em 28/12/2026. RM-22 em andamento: etapa 1 (contrato e documentação) concluída em 28/12/2026, contrato no commit `23ff212`; próxima: etapa 2 (banco); etapas 2 a 6 não iniciadas.** Nenhuma migration ou código de produto do RM-22 foi escrito. **Atualização de 29/12/2026:** etapa 2 (banco) concluída no commit `218099a`; próxima: etapa 3; etapas 3 a 6 não iniciadas ([resultado e pendências](#etapa-2-resultado-e-pendências-29122026)). **Estado em 29/12/2026:** etapa 3 e retirada do Gestão + Suporte concluídas (até `1e5f073`), com CI do GitHub verde nos PRs #15 a #18 e as branches `develop`, `staging`, `main` e `docs/design-system-e-user-flows` no mesmo commit; próxima: etapa 4 ([resultado](#etapa-4-resultado-e-pendências-30122026)). **Estado em 30/12/2026:** etapa 4 (solicitações de cadastro na API) implementada; próxima: etapa 5, que depende da decisão dele sobre a leitura do `app_verificacao` ([resultado e pendências](#etapa-4-resultado-e-pendências-30122026)). A aprovação do plano não vale para commits: cada etapa pede a sua. **Atualização de 30/12/2026:** a leitura do `app_verificacao` foi decidida (opção A), o plano da etapa 5 foi aprovado e a entrega 5a foi implementada; próxima: 5b ([resultado](#etapa-5a-resultado-30122026)). Depois, na mesma data, a entrega 5b foi implementada; próxima: 5c ([resultado](#etapa-5b-resultado-30122026)).

#### Decisão de 29/12/2026: retirada do Gestão + Suporte e do perfil Suporte

Decisão de Pedro, [registro 06, seção 2.2](../01-produto/06-autogestao-e-conducao-eleitoral.md#22-retirada-do-plano-gestão--suporte-e-do-perfil-suporte--29122026), a fazer antes da etapa 4. Um plano só (Essencial), mesmo preço por faixa nas duas modalidades; o único papel de plataforma é o Admin, que não opera dentro de condomínio; sem franquia nem custo por solicitação; a transição é imediata e só muda o acesso. No texto abaixo, o que cita suporte, franquia ou `gestao_suporte` nas decisões e propostas de 28/12/2026 é histórico.

| Etapa | Efeito |
| --- | --- |
| 1 e 2 | Concluídas com o recorte antigo; corrigidas pela migration `V202612290002` e pelo contrato sem as 8 operações de suporte e franquia |
| 3 | Implementada nos commits `36ec3ca`, `745ebdb` e `3e37325`; a retirada veio em seguida, em 29/12/2026 |
| 4 | Solicitações só para a administradora, sem franquia |
| 5 e 6 | Verificação, telas, e2e e parecer de segurança sem suporte |

Verificações da retirada, rodadas em 29/12/2026: lint, typecheck, teste e build 18/18; `test:banco` 460 testes em 30 arquivos; e2e 13 de 13; formatação sem diferença.

#### Contexto

O RM-22 é o último pacote da fase 2. Hoje a API nega os papéis `administradora` e `suporte` a todos, os condomínios só nascem por fixture e não há como habilitar o primeiro síndico na autogestão. O pacote resolve isso:

- o Admin da plataforma cadastra condomínios e administradoras;
- a administradora e o suporte passam a ter acesso real, cada um na sua modalidade;
- o síndico envia solicitações;
- a primeira gestão da autogestão só começa com comprovação.

**Pronto quando:** ninguém concede poder a si mesmo; solicitação só é atendida por outro perfil; a transição de modalidade é auditada; o primeiro responsável só entra com comprovação aprovada; toda ação fica em `auditoria` ou `auditoria_plataforma`.

**Fontes:** pacote da fase 2 (seções 3.1, 4, 6, 6.2 e 7: E2, E5, E7, E11, E12); RN-CD-01, 06, 12, 13 e 16; RN 3.1; RN-VO-15; RN-PL-01 a 09; RN 11.1; RF-AD-02, 03, 16 e 22 a 25; US-AD-02 e US-PL-01 a 05; baseline Q-05.

#### O que o levantamento mostrou

| Achado | Consequência |
| --- | --- |
| RF-AD-22 a 25 e US-PL-03 a 05 já existem | Não é preciso criar requisito, só completar o contrato |
| `plataforma.yaml` não tem operação para criar administradora e sua equipe, verificar habilitação nem fazer a transição completa; o cadastro de condomínio não recebe a modalidade | A etapa 1 é de contrato, antes do código |
| `ContextoServico.resolver` exige `vinculo_condominio`; quem é da administradora ou do suporte não tem esse vínculo | O contexto precisa aceitar acesso sem vínculo |
| As rotas `/v1/administradora` aceitam os dois papéis sem conferir a modalidade | O resolvedor passa a conferir (condição registrada no RM-23) |
| Mandato de síndico morador exige unidade e vínculo com ela | A primeira habilitação cria unidade, vínculos e mandato na mesma transação |
| A idempotência só funciona com condomínio aberto | Nas rotas da plataforma, a proteção contra repetição vem de restrições únicas no banco |

#### Decisões de Pedro (28/12/2026)

1. O **Admin registra** o pedido de primeira habilitação. Não há rota pública.
2. Os comprovantes entram como **arquivo guardado localmente**, só com dados fictícios.
3. Vacância e emergência na autogestão: **só o caminho do Admin**. A confirmação por dois representantes fica para o módulo de eleições.
4. Na troca de gestão, o **acesso muda na efetivação** e o preço no ciclo seguinte.

#### Propostas aprovadas com o plano

- **Contexto sem vínculo:** `vinculo_condominio_id` passa a aceitar nulo no contrato, para administradora e suporte. Criar um vínculo por pessoa e condomínio deixaria dois lugares para revogar.
- **Papel de banco `app_verificacao`:** sexta identidade, só para pedidos de verificação e comprovantes. Cumpre a Q-05 e altera a lista de cinco da E6.
- **Duas operações a mais no recorte:** `sindicoObterFranquiaSolicitacoes` (a US-AD-02 exige mostrar a franquia antes do envio) e `plataformaAlterarAssinatura` (troca de plano, RF-AD-23). Ajustado pela decisão 2 abaixo: a operação só altera valor e franquia negociados; o plano muda pela transição.
- **Equipe da administradora:** cadastrada pelo Admin nesta fase. A administradora gerir a própria equipe fica para depois.
- **Transição só imediata**, sem agendar data: a fase 2 não tem rotinas.

#### Decisões de Pedro sobre o contrato (28/12/2026), todas na opção A

| N.º | Decisão |
| --- | --- |
| 1 | A transição (`plataformaTransicionarGestao`) também troca uma administradora por outra, sem mudar a modalidade. `plataformaRegistrarContratacaoDeAdministradora` sai do contrato. Só a transição muda modalidade, plano e administradora. |
| 2 | `plataformaAlterarAssinatura` fica, só para valor e franquia negociados. |
| 3 | O Admin concede suporte por e-mail exato. O condomínio aparece em `/v1/eu/contextos` do suporte com autorização vigente, antes de abrir o acesso; o suporte abre o acesso informando a finalidade e só com acesso aberto opera. |
| 4 | `recuperacao` aprovada registra mandato, como a posse; com mandato vigente da mesma função é recusada (`409`). |
| 5 | Só pedido recusado pode ser contestado, uma única vez; a revisão é de um Admin que não decidiu nem é interessado. |
| 6 | Renúncia ou destituição, vacância e emergência só são verificadas na autogestão. Primeira habilitação, posse e recuperação valem em qualquer modalidade, para habilitar o síndico antes da transição. |
| 7 | No Gestão + Suporte, pedidos pendentes contam para o aviso e a confirmação de excedente; o consumo e o custo contam só os atendidos. |
| 8 | Documento (CNPJ) obrigatório e único para condomínio e para administradora. |
| 9 | Condomínio novo sem unidades começa na primeira faixa de preço. |
| 10 | Pessoa nova da equipe não recebe e-mail nesta fase; pede o código no app. |
| 11 | A transição registra quem pediu (`administradora`, `sindico`, `subsindico`, `conselho_fiscal`, `assembleia`) e a representação verificada (`mandato_vigente`, `habilitacao_aprovada`, `contrato_administracao`, `contrato_gestao_suporte`), em listas fechadas, sem texto livre. |
| 12 | Franquia fora do Gestão + Suporte: `aplica_franquia=false`, sem erro. |
| 13 | A observação ao atender a solicitação foi removida. |
| 14 | Morador criado na habilitação entra como `proprietario_representante` e vira o habilitado se a unidade não tiver outro; unidade existente é reaproveitada. |
| 15 | Comprovante: corpo binário, PDF, JPG ou PNG, até 10 MB, sem guardar o nome do arquivo, armazenamento local, só dados fictícios. |
| 16 | O pedido passa a `em_analise` sozinho quando todos os tipos exigidos chegam. |
| 17 | Encerrar a administradora encerra a equipe dela; o encerramento é recusado com administração vigente. |
| 18 | Limites: nome 120, descrição 1000, motivo 500 caracteres. |
| 19 | Textos de tela aprovados: "Restam N solicitações na franquia deste mês." (com uma só, "Resta 1 solicitação na franquia deste mês."); "As N solicitações do mês já foram usadas ou estão pendentes. Esta pode custar R$ 15 na próxima fatura."; diálogo "Enviar solicitação extra?" com "Enviar por R$ 15,00" e "Esperar o próximo mês"; "Enviar solicitação" e o aviso "Solicitação enviada."; estados Pendente, Concluída e Recusada; "Nenhuma solicitação por aqui."; "Marcar como concluída", "Recusar" e "Motivo da recusa". Erros: os textos do contrato. |
| 20 | Pendência fora do RM-22: a gestão competente validar a entrega das pendências na transição (RN, seção 11.1) não tem operação. |

#### Etapas

Cada etapa termina com revisão minha, verificação completa e **pedido de aprovação do commit** na `feat/fase-2-acesso`. Um subagente por tarefa.

##### 1. Contrato e documentação (`desenvolvedor-backend`, `documentador`)
- `docs/05-backend/api/openapi/plataforma.yaml`: administradoras e equipe (criar, listar, encerrar), modalidade no cadastro, verificação (registrar, anexar, pedir complemento, aprovar, recusar, contestar, revisar) e transição.
- `comum.yaml` (contexto sem vínculo), `sindico.yaml` e `administradora.yaml` (solicitações).
- Corrigir a data de perda do acesso do suporte e a lacuna que diz não haver RF para administradora.
- Registrar as decisões no pacote técnico, MER, política de acesso e cobertura RF -> operação.
- Incluir `plataforma` em `packages/shared-types/scripts/gerar.mjs`.
- **Parada:** trago a Pedro o inventário de DTOs, erros e textos de tela. O código começa depois das respostas.
- **Estado (28/12/2026):** respostas dadas (tabela acima); contrato e documentação concluídos; contrato no commit `23ff212`.

##### 2. Banco (`engenheiro-de-dados`)
- Migrations em `backend/apps/api/db/migracoes/`: planos, preços e assinatura; administradora, equipe e administração; atribuição de plataforma, autorização e acesso de suporte; solicitação; verificação, comprovante e `arquivo`.
- Garantias no banco: uma administradora e uma assinatura vigentes por condomínio; decisão e revisão por pessoas diferentes; verificador diferente do interessado.
- Carga dos preços da RN 11, seguindo o padrão da E4. Admin fictício só por fixture (E5).
- Escopo `plataforma` passa a criar e ler apenas dados cadastrais do condomínio.
- **Estado (29/12/2026):** concluída (abaixo).

##### 3. Plataforma e administradora (`desenvolvedor-backend`)

- Módulo `src/modulos/plataforma` e rotas em `src/interfaces/http/plataforma`, com guard próprio que confere a atribuição vigente a cada requisição.
- Implementar a porta `FONTE_PAPEL_ADMINISTRADORA` em `ContextoServico`.
- **Administradora:** só na modalidade `com_administradora` e com administração vigente.
- **Transição:** troca modalidade ou administradora, encerra os acessos antigos e abre os novos numa transação, sem mudar plano, faixa, ciclo ou valor. Ir para autogestão exige fila de solicitações resolvida e síndico com mandato vigente ou habilitação aprovada.
- Reavaliar a corrida em `mandatos.servico.ts`, reconferindo o papel depois da trava, como em `substituicao.servico.ts`.
- **Estado (29/12/2026):** implementada; a parte de suporte foi retirada em seguida (acima).

##### 4. Solicitações (`desenvolvedor-backend`)
- Síndico cria e lista; a administradora atende ou recusa com motivo, uma única vez.
- Quem pediu nunca atende, mesmo tendo os dois papéis.
- Sem limite, franquia ou custo.
- A descrição livre não vai para auditoria nem log.
- **Estado (30/12/2026):** implementada ([resultado e pendências](#etapa-4-resultado-e-pendências-30122026)).

##### 5. Verificação e primeira habilitação (`desenvolvedor-backend`)
- Porta de armazenamento em `modulos/arquivos`, com adaptador em pasta local fora do Git. PDF, JPG e PNG conferidos pelo conteúdo, tamanho limitado, download só pelo verificador.
- Estados: aguardando comprovantes, em análise, aprovada, recusada e em revisão. Sem poder provisório; contestação sem segundo Admin fica aguardando.
- Eventos: primeira habilitação, posse, renúncia ou destituição, vacância, emergência e recuperação.
- Aprovar efetiva tudo na mesma transação. Vacância aprovada faz o subsíndico assumir na autogestão (hoje bloqueado em `ContextoServico.mandatos`).
- **Risco a provar primeiro:** efetivar com o `app_verificacao` sem lhe dar leitura do conteúdo de gestão. Se não couber, paro e trago opções.

##### 6. Telas, provas e segurança
- `desenvolvedor-frontend`: Solicitações para síndico e administradora, em `src/modulos/administracao`. O painel passa a funcionar com a administradora real. Plataforma e verificação ficam só na API (E12).
- `engenheiro-de-qualidade`: jornada completa no Playwright com papéis reais, sem a fonte simulada de `test/e2e/web/servidor.ts`.
- `especialista-seguranca-lgpd`: parecer antes do último commit.
- `documentador`: resultado, limites e pendências no pacote técnico, roadmap e `AGENTS.md`, com o CI do RM-23.

#### Etapa 2: resultado e pendências (29/12/2026)

Concluída e commitada em `218099a` na `feat/fase-2-acesso`, depois enviada (`origin/feat/fase-2-acesso`): sete migrations (`V202612280001` a `V202612280007`); `test:banco` com 399 de 399. As decisões de modelagem, técnicas, estão no [README das migrations](../../backend/apps/api/db/migracoes/README.md).

**Para a etapa 3:**

- Validar no serviço a faixa de preço: após uma transição com troca de plano, o banco aceita trocar a faixa da assinatura agendada sem nova transição.
- Não alterar o CNPJ na mesma transação da transição (deu impasse `40P01` no teste).
- Inserir `transicao_gestao` primeiro e depois os efeitos.
- `ciclo_dia` é opcional no contrato e obrigatório no banco: sem valor informado, usar o dia do cadastro, limitado a 28 (decisão de Pedro, 29/12/2026).
- Preço negociado só acima de 600 unidades (regra do serviço).
- Mudança de faixa sem transição não tem operação no RM-22.

**Decidido em 30/12/2026 (opção A; [etapa 5a](#etapa-5a-resultado-30122026)):** como o `app_verificacao` lê as linhas do caso durante a aprovação. Prova em banco descartável em 28/12/2026: aprovar e efetivar na mesma transação coube sem mudar tabela; só dentro da transação da aprovação ficaram visíveis 1 de 7 unidades e 2 de 6 mandatos; antes e depois, nenhuma linha.

| Opção | Como | Observação |
| --- | --- | --- |
| A (recomendada) | Janela de leitura restrita ao pedido aprovado, na própria transação, em migration da etapa 5 | A prova mediu o que fica visível dentro da transação |
| B | `set local role app_user` | — |
| C | Duas transações | Contradiz o plano (efetivar na mesma transação) |

Não cobertos pela prova: revisão que aprova, substituição aberta no encerramento, encerramento com data passada, posse futura, unidade alugada sem habilitado e concorrência. A prova não foi repetida após os ajustes em `0001`, `0002` e `0006`.

**Também para a etapa 5** (lacunas resolvidas pelas decisões do [plano](#etapa-5-plano-30122026)):

- Lacunas do contrato: unidade com outro proprietário, unidade alugada sem habilitado e bloco inexistente.
- `verificacao_sem_interessado`, quando vier da revisão, deve virar `REVISOR_NAO_INDEPENDENTE`.
- O banco deixa o Admin interessado ler o pedido e os metadados dos comprovantes: a recusa da leitura e do download cabe ao serviço.

#### Etapa 4: resultado e pendências (30/12/2026)

Implementada em 30/12/2026. Cinco operações na API, sem migration e sem mudança de contrato; as telas ficam na etapa 6.

| Operação | Rota | Quem |
| --- | --- | --- |
| `sindicoCriarSolicitacao` | `POST /v1/sindico/solicitacoes` | Síndico, ou subsíndico em substituição |
| `sindicoListarSolicitacoes` | `GET /v1/sindico/solicitacoes` | Síndico, ou subsíndico em substituição |
| `administradoraListarSolicitacoesDeCadastro` | `GET /v1/administradora/solicitacoes-de-cadastro` | Administradora |
| `administradoraAtenderSolicitacaoDeCadastro` | `POST .../{solicitacao_id}/atendimento` | Administradora |
| `administradoraRecusarSolicitacaoDeCadastro` | `POST .../{solicitacao_id}/recusa` | Administradora |

**Decisões de Pedro (30/12/2026)**

- Na autogestão, quem era da administradora recebe `403 VINCULO_INVALIDO`, como nas demais rotas, e o síndico recebe `403 MODALIDADE_NAO_PERMITE_ACAO` nas duas rotas dele. Isso ressalva o critério de aceite "as cinco respondem `MODALIDADE_NAO_PERMITE_ACAO`". A modalidade segue declarada nas cinco, como segunda barreira.
- O subsíndico fora da substituição recebe o texto do contrato só nas rotas de solicitações do síndico; as demais rotas do síndico seguem com o texto genérico.

**Escolhas técnicas**

- Papel e modalidade são reconferidos na transação, depois da trava de vínculos, pela mesma regra do guard (`ContextoServico.resolverEm`).
- A corrida com a transição para a autogestão é resolvida pelo gatilho do banco.
- `solicitante.papel` vem do registro `solicitacao.criar` da auditoria, porque a tabela não guarda o papel.
- Descrição e motivo ficam fora da auditoria, da guarda de idempotência e do log.

**Verificação (30/12/2026):** `pnpm check` com 19 de 19 tarefas; `format:check` sem diferença; `test:banco` com 480 testes em 31 arquivos (20 novos); `e2e` com 13 de 13. Commit `e7d6be0`, com o CI local em clone limpo e o CI do GitHub ([execução 52680742727](https://github.com/pedrolems/CondomiFacil/actions/runs/52680742727)) verdes.

**Pendências**

- Resolvida em 30/12/2026: o contrato de atendimento e recusa passou a listar o `422 CHAVE_DE_IDEMPOTENCIA_REUTILIZADA`, que a API já respondia (decisão de Pedro).
- A modalidade declarada nas rotas da administradora não tem teste próprio, porque o guard responde `VINCULO_INVALIDO` antes.

**Banco local:** só para usar a API localmente, recriar o banco com `pnpm --filter @condomifacil/api db:instalar` e depois `db:seed`. Isso **apaga os dados locais** e depende da aprovação de Pedro. O seed antigo tem dados do Gestão + Suporte, e a `V202612290002` falha nele. Os testes usam banco próprio e não dependem disso.

**Próxima etapa:** a 5. Pedro escolheu em 30/12/2026 a opção A para a leitura do `app_verificacao` ([opções](#etapa-2-resultado-e-pendências-29122026)): leitura restrita ao pedido aprovado, só na transação da aprovação. O plano está em [Etapa 5: plano](#etapa-5-plano-30122026).

#### Etapa 5: plano (30/12/2026)

**Estado:** plano aprovado por Pedro em 30/12/2026. Entregas 5a ([resultado](#etapa-5a-resultado-30122026)) e 5b ([resultado](#etapa-5b-resultado-30122026)) implementadas em 30/12/2026; próxima: 5c. As quatro primeiras decisões abaixo resolvem as lacunas do contrato e a leitura do `app_verificacao` listadas na [etapa 2](#etapa-2-resultado-e-pendências-29122026).

Na autogestão ninguém consegue habilitar o primeiro síndico. O Admin registra um pedido em nome do interessado, anexa comprovantes e outro Admin não envolvido decide; aprovar efetiva tudo numa transação (RN-CD-01, RN 3.1, RN-VO-15, RF-AD-25, US-PL-05). Tabelas, ciclo de vida e independência de quem decide já estão no banco (`V202612280007`); na data do plano, o contrato tinha 10 operações sem implementação (após a 5b, faltam 3: aprovar, recusar e revisar). Sem telas (E12).

**Decisões de Pedro (30/12/2026)**

- Leitura do `app_verificacao`: opção A, só o caso aprovado e só na transação da aprovação.
- Unidade com outro proprietário: recusar com `409 UNIDADE_COM_OUTRO_PROPRIETARIO`, "Esta unidade já tem outro proprietário cadastrado."; nada é gravado e o pedido segue em análise.
- Unidade alugada sem habilitado: o proprietário recebe vínculo e mandato, sem ser habilitado; a unidade segue alugada e com regularização pendente.
- Bloco inexistente: criado junto com a unidade.

**Aceitas por Pedro com o plano (30/12/2026), como propostas**

- Pedido de emergência sem síndico ou sem subsíndico vigente, e encerramento sem síndico vigente, respondem `422`.
- O Admin interessado não vê o próprio pedido na lista nem o abre; hoje o contrato só bloqueia o download e a decisão.
- A API só sobe com a nova variável `DATABASE_VERIFICACAO_URL`, que precisa entrar no ambiente local (a partir da 5b).

**Decisões novas de Pedro (30/12/2026)**

- O Admin interessado também não registra, não anexa nem contesta o próprio pedido (`403 VERIFICADOR_ENVOLVIDO`; no registro, antes do `409 VERIFICACAO_JA_ABERTA`).
- Ao encerrar o mandato do síndico, fecha-se também o vínculo com o condomínio de quem fica sem unidade nem função, como no encerramento pela administradora.
- Quem recebe mandato pela aprovação recebe o convite de primeiro acesso por e-mail.
- Interessado já inquilino ou dependente na unidade: `409 INTERESSADO_COM_OUTRO_VINCULO`, "Esta pessoa já tem outro vínculo com esta unidade."; nada é gravado e o pedido segue no estado em que estava.
- Contestar com outro pedido em andamento do mesmo evento no condomínio: `409 VERIFICACAO_JA_ABERTA` (contrato atualizado).
- Quem registrou o pedido não aprova, não recusa nem revisa: exige outro Admin. Vale para a 5c, com pequena migration e ajuste do contrato. Consequência: ao menos dois Admins para habilitar e um terceiro para revisar contestação.

##### Entrega 5a. Prova, migration e contrato

1. **Provar antes** (`engenheiro-de-dados`, banco descartável): o que a prova de 28/12/2026 não cobriu, isto é, revisão que aprova, substituição aberta no encerramento, encerramento com data passada, posse futura, unidade alugada e concorrência. Se a opção A não couber, parar e perguntar a Pedro.
2. **Migration**: função que só é verdadeira na transação que gravou a decisão `aprovada` do titular (`decidido_em = now()`, coluna que o aplicativo não grava). As políticas do `app_verificacao` em bloco, unidade, vínculos, moradia, habilitação, mandato, substituição e usuário dependem dela e se limitam ao condomínio, à unidade e às pessoas do pedido. Sem `SECURITY DEFINER`. Fora da aprovação: zero linhas.
3. **Contrato** (`desenvolvedor-backend`), com tipos regenerados:
   - `409 UNIDADE_COM_OUTRO_PROPRIETARIO` na aprovação e na revisão; ressalvas do habilitado e do bloco.
   - `422 SUBSTITUICAO_SEM_SUBSINDICO` e `SUBSTITUICAO_SEM_SINDICO`, com os textos que já existem, na emergência; o segundo também no encerramento sem síndico vigente.
   - `403 VERIFICADOR_ENVOLVIDO` também ao detalhar o pedido; na lista, o Admin interessado não vê o próprio.

##### Entrega 5b. Pedido e comprovantes (`desenvolvedor-backend`)

- Conexão própria do `app_verificacao`, no molde de `compartilhado/tenant/autenticacao.ts`; variável `DATABASE_VERIFICACAO_URL`, obrigatória para subir a API.
- Porta de armazenamento em `modulos/arquivos` e adaptador de pasta local em `integracoes/armazenamento`, fora do Git, só com `APP_ENV=dev`. Objeto guardado pelo id do arquivo; nome original nunca é guardado.
- Tipo conferido pelos primeiros bytes do conteúdo, limite de 10 MB lido em fluxo, hash SHA-256. Falha no banco apaga o objeto gravado.
- Sete operações em `modulos/plataforma` e `interfaces/http/plataforma`: registrar, listar, detalhar, anexar, baixar (auditado), pedir complemento e contestar.

##### Entrega 5c. Decisão e efetivação (`desenvolvedor-backend`)

- Aprovar, recusar e revisar. O interessado recebe `VERIFICADOR_ENVOLVIDO`; na revisão, `REVISOR_NAO_INDEPENDENTE`.
- Efeitos na mesma transação, reaproveitando as funções de `modulos/condominio` (conta, vínculos, habilitação, encerramento de mandato e substituição) e a trava de vínculos:
  - primeira habilitação, posse e recuperação: conta, bloco e unidade se faltarem, vínculos e mandato;
  - renúncia, destituição e vacância: encerram o mandato e as substituições abertas;
  - emergência: registra a substituição.
- `ContextoServico.mandatos`: na autogestão, o subsíndico passa a assumir na vacância, porque ali o encerramento só ocorre por verificação aprovada. O teste prova que não há outro caminho.
- Nome, e-mail e motivos ficam fora de auditoria e log.

##### Testes

Por HTTP, com papéis reais do banco e respostas conferidas no contrato: os 6 eventos, nas modalidades permitidas; estados inválidos; falha no meio da efetivação desfaz tudo; interessado e revisor não independente; duas aprovações e aprovação contra transição de gestão; arquivo falso, vazio e acima de 10 MB; leitura do `app_verificacao` antes, durante e depois da aprovação; e a jornada autogestão nova, habilitação, síndico entra e opera.

##### Fora desta etapa

Telas; confirmação por dois representantes locais; suspensão de poderes; armazenamento em nuvem; dados reais; retenção de comprovantes (P-09).

##### Execução

Um subagente por entrega, em sequência; o orquestrador revisa o diff e roda `pnpm check`, `format:check`, `lint:openapi`, `test:banco` e e2e em cada uma. Em 5b e 5c, `especialista-seguranca-lgpd` revisa arquivo, isolamento e efetivação. `documentador` registra o resultado. Cada entrega para num pedido de aprovação de commit; push só depois do CI local.

#### Etapa 5a: resultado (30/12/2026)

Implementada em 30/12/2026: prova, migration e contrato.

- **Prova:** a opção A coube em todos os casos que faltavam: revisão que aprova, substituição aberta no encerramento, data passada, posse futura, unidade alugada, concorrência entre aprovações e contra transição.
- **Migration:** [`V202612300001__janela_da_aprovacao_de_verificacao.sql`](../../backend/apps/api/db/migracoes/V202612300001__janela_da_aprovacao_de_verificacao.sql), com a função `aprovacao_em_curso()`, sem `SECURITY DEFINER`; fora da aprovação, zero linhas. A janela por tabela está na [política de acesso, seção 5.13](../04-banco-de-dados/02-politica-de-acesso-a-dados.md#513-verificação-e-transição-de-gestão-rm-22--4-entidades). Fora dela ficam contrato de locação, auditoria do condomínio e idempotência; a auditoria vai para `auditoria_plataforma`.
- **Além do previsto no plano:** leitura do nome de todos os blocos do condomínio; projeções `apuracao_condominio` e `vigencia_sindico` por gatilho; `funcionario` e outros mandatos só do síndico que sai; inclusão do convite na outbox (`evento_saida`), sem leitura; e, no encerramento, todos os mandatos de subsíndico do condomínio, para fechar substituição com subsíndico vencido ou futuro.
- **Testes:** `test/isolamento/aprovacao-verificacao.test.ts` com 26 testes; `test:banco` com 506 de 506.
- **Teste intermitente:** "papel perdido na espera da trava não grava" (`solicitacoes-api.test.ts`, etapa 4) falhou uma vez em 30/12/2026 e passou em todas as repetições; causa desconhecida.
- **Não verificado:** e2e e desempenho com volume. O banco local de Pedro ainda não tem a migration.

**Para a 5c**

- Quem registrou o pedido não aprova, não recusa nem revisa (pequena migration e ajuste do contrato).
- Ordem ao habilitar: decisão; `travarVinculos`; conta e vínculo; bloco; unidade e `travarUnidade`; vínculo da unidade; habilitação, episódio e ocupação; mandato; `registrarConvite`.
- Ordem ao encerrar: decisão; `travarVinculos`; mandato; substituições; `encerrarSemLaco(tx, c, [{ id, vinculo_condominio_id }], ateAgora(fim), [])`.
- Mandato visível no encerramento não quer dizer vigente: usar `mandatoVigente`.
- Se o condomínio tem blocos e o pedido não traz um, recusar antes de criar a unidade com `422 UNIDADE_BLOCO_OBRIGATORIO`, "Escolha o bloco da unidade." (decisão de Pedro de 30/12/2026, opção A); nada é gravado e o pedido segue no estado em que estava. Falta incluir no contrato da aprovação e da revisão.
- Unidade alugada: não chamar `habilitar` nem `gravarUnidade` (o banco não impede).
- Usar `meiaNoite(data, fuso)` na data; o motivo `desligamento` vira `desligamento_profissional`.
- Não usar `abrirUnidade`, `saidasPendentes` nem `terminarLocacao` (`42501`).
- Não trocar `app.usuario_id` antes do commit. Adaptar o tipo `Transaction<DbApp>`.
- Ao aprovar profissional, uma transição concorrente para autogestão pode receber `transicao_gestao_sem_sindico`; repetir resolve.

**Para retomar:** começar pela 5c, quando Pedro liberar; ver o que está em aberto no [resultado da 5b](#etapa-5b-resultado-30122026).

#### Etapa 5b: resultado (30/12/2026)

Implementada em 30/12/2026: sete operações de `/v1/plataforma/verificacoes` (registrar, listar, detalhar, anexar, baixar, pedir complemento e contestar). Faltam aprovar, recusar e revisar (5c).

- **Conexão:** própria do `app_verificacao` (`compartilhado/tenant/verificacao.ts`), usada só pelo módulo `plataforma`. `DATABASE_VERIFICACAO_URL` é obrigatória para a API subir, não para o worker.
- **Armazenamento:** porta `ArmazenamentoDeObjetos` em `modulos/arquivos` e adaptador de pasta local (`.armazenamento`, fora do Git, ou `ARMAZENAMENTO_DIR`), só com `APP_ENV=dev`. Fora de dev a API sobe e anexar e baixar respondem `503`.
- **Acesso e arquivos:** o Admin interessado é barrado em todas as operações e não aparece para ele na lista. Comprovante conferido pelos primeiros bytes e pelo `Content-Type`, 10 MB lidos em fluxo, SHA-256, sem nome original; download auditado.
- **Testes:** `test/isolamento/verificacoes-api.test.ts` com 21 testes; `test:banco` com 527 de 527; e2e com 13 de 13. Uma execução do e2e teve 3 falhas por espera de tela (10 s), com os primeiros testes muito lentos; causa provável, não provada: máquina sobrecarregada (carga de 41 medida logo depois). As duas execuções seguintes passaram.
- **Segurança:** parecer do `especialista-seguranca-lgpd` sem P0 ou P1; um P2 (memória em envio fragmentado) e dois P3 (cliente que cai antes da leitura; erro original perdido na limpeza) corrigidos. O parecer técnico não substitui o SEG-16.

**Limitações, a resolver antes de dados reais**

- Sem limite de envios simultâneos.
- Sessão encerrada durante o envio não o interrompe (a perda do papel de Admin, sim).
- Queda no momento da gravação pode deixar arquivo sem registro, e conexão perdida após o commit pode deixar registro sem arquivo; não há varredura de órfãos.
- Tipo conferido só pelos primeiros bytes, sem antivírus.
- `guardar` e `ler` rodam dentro da transação, a rever no adaptador S3.
- A sondagem de pedido em andamento com outro e-mail segue possível, por causa da unicidade.

**Entrega:** 5a e 5b enviadas até `ee94fce`, com CI do GitHub verde; PRs #19 a #22 concluídos por fast-forward em 30/12/2026, com `develop`, `staging`, `main` e `docs/design-system-e-user-flows` no mesmo commit.

**Em aberto (30/12/2026)**

| Item | O que falta | Depende de |
| --- | --- | --- |
| Entrega 5c | Não iniciada, a pedido de Pedro. Aprovar, recusar e revisar, com a lista [Para a 5c](#etapa-5a-resultado-30122026) | Pedro liberar o início |
| `.env` da API | Incluir `DATABASE_VERIFICACAO_URL=postgres://app_verificacao:<senha>@127.0.0.1:54320/condomifacil`, com a senha `DB_SENHA_APP_VERIFICACAO` de `backend/apps/api/db/.env`. Sem ela a API não sobe | Pedro |
| Banco local | Recriar com `pnpm --filter @condomifacil/api db:instalar` e depois `db:seed`: faltam as migrations novas, e a `V202612290002` falha com o seed antigo. **Apaga os dados locais** | Aprovação de Pedro |
| Protótipo recarregando sozinho | Causa provável: a extensão Live Preview do VS Code, que recarrega a página a cada arquivo gravado no repositório. Recarga automática desligada em `.vscode/settings.json` (`ee94fce`); depois de editar o protótipo, recarregar a página à mão | Pedro reabrir a aba e confirmar se parou |

#### Fora do RM-22

- Faturas, publicação de preços e parâmetros pela plataforma.
- Validação, pela gestão competente, da entrega das pendências na transição (RN, seção 11.1): sem operação (decisão 20).
- Pedidos de locação do proprietário (RN-CD-23).
- Notificação do resultado da solicitação: o síndico vê o estado e o motivo na lista; a US-AD-02 fica atendida em parte até o módulo de notificações.
- Confirmação por dois representantes locais.
- Reclamações e scores.
- Deploy, dados reais e a decisão sobre "Sair" sem internet.

#### Verificação

- **Por etapa:** `pnpm check`, `pnpm format:check`, `pnpm --filter @condomifacil/api test:banco` e `pnpm e2e`. Na etapa 1, também lint do OpenAPI e geração de tipos sem diferença.
- **Admin da plataforma:** não abre contexto em condomínio.
- **Revogação:** reutilizar `provarRevogacao` para administração encerrada, equipe desligada e transição; a requisição seguinte é negada.
- **Isolamento:** administradora com dois condomínios não cruza dados; Admin não lê conteúdo de gestão; `app_user` não lê comprovantes.
- **Autoconcessão:** verificador interessado, revisor igual ao decisor e solicitante atendendo o próprio pedido são recusados.
- **Concorrência:** duas decisões simultâneas sobre o mesmo pedido geram uma só.
- **Rotas:** `rotas-protegidas.test.ts` passa a cobrir também o guard da plataforma.
- **Antes de cada push:** CI local em clone limpo; depois, CI do GitHub por disparo manual.

## 7. Decisões E1 a E22 — aprovadas (opção A)

**Vigente: a opção A de todas as decisões.** Aprovadas por Pedro em 20/11/2026: E1, E6, E7 e E17. Aprovadas por Pedro em 21/11/2026: E2, E3, E4, E5, E8 a E16 e E18 a E22. As colunas abaixo preservam as opções e a recomendação apresentadas na época. **Exceção:** a parte da E15 sobre o cache de papel foi revista em 28/12/2026.

| ID | Decisão | Opções e consequência | Recomendação e motivo |
| --- | --- | --- | --- |
| E1 | Aceite do recorte do MER, da política e do contrato | **A.** Aceitar só as tabelas da seção 3 e as operações da seção 4, para implementar a fase 2; o resto segue proposta. **B.** Aceitar os documentos inteiros. **C.** Revisar cada documento por completo antes | **A.** É o que a decisão 2 pede. Aceitar o todo antes da hora congelaria pendências das fases 3 e 4 (P-03, P-06, P-09), e a opção C atrasa sem reduzir risco no recorte **Aprovada por Pedro em 20/11/2026: opção A.** |
| E2 | P-10 no recorte (cardinalidades) | Blocos: **A.** opcionais (`bloco_id` nulo); **B.** obrigatórios. Administradora: **A.** no máximo uma operacional vigente, com restrição de vigência; **B.** sem restrição física, só regra na aplicação. Listas, reentrada e procuração ficam fora (fases 3 e 4) | Blocos **A** e administradora **A**. Prédio sem bloco é caso legítimo, e uma restrição obrigatória recusaria esse caso. Uma administradora vigente segue RN-PL-06 e a proposta do MER, e a restrição física evita duas administradoras ao mesmo tempo. **Muda o MER (seção 9):** registrar a resposta |
| E3 | Outras pendências do MER que tocam o recorte | **P-05 (fuso):** vigências em `timestamptz` e `condominio.fuso_horario` com o padrão `America/Sao_Paulo`, sem rotinas na fase 2, ou decidir o ADR-012 agora. **P-09 (retenção):** sem expurgo na fase 2 (só dados fictícios) ou fixar prazos. **P-11:** criar `episodio_moradia` sem crédito após troca de responsável | Adiar as três, com as salvaguardas citadas. Sem rotinas nem dados reais, nenhuma delas muda o resultado da fase 2. O ADR-012 e a retenção ficam como bloqueio antes das rotinas (fase 3) e do piloto |
| E4 | Autoria técnica da primeira carga de catálogos (roadmap 5.5, passo 3; estratégia, linha 204) | **A.** Coluna de origem: `registrado_por_id` nulo só quando `origem = 'carga_versionada'`, com a versão da migration, garantido por constraint. **B.** Tabela de ator técnico ("sistema") referenciada pela FK. **C.** Não carregar `parametro_padrao` na fase 2 | **A.** Não inventa administrador humano nem senha global (a estratégia proíbe), deixa a autoria rastreável pelo histórico do Flyway e é a menor mudança. B cria uma identidade que parece usuário. C adia o problema e deixa a `ParametrosService` sem dados. **Muda o MER** (`parametro_padrao`, linha 318) |
| E5 | Primeira atribuição de Admin da plataforma | **A.** Na fase 2, só um Admin fictício criado pela identidade `fixtures`; a atribuição real fica num procedimento de provisionamento auditado, definido antes do primeiro condomínio oficial. **B.** Criar agora a operação de API para isso | **A.** O operador ainda não foi nomeado e Pedro não assume como Admin (decisão 1C, AG-02 A). Não há dado real na fase 2. A lacuna 8.2 da política continua aberta para o pré-piloto |
| E6 | Identidades técnicas de banco | **A.** As cinco da seção 3.2 (provisionamento, `migrador`, `app_user`, `app_autenticacao`, `fixtures`), com o worker usando `app_user`. **B.** Seguir a estratégia à risca: `fixtures` sem BYPASSRLS, com política auxiliar temporária removida antes dos testes | **A**, com `fixtures` BYPASSRLS só em banco descartável. Foi o que a P3 e a P5 provaram, é mais simples e não chega à API. **Diverge da estratégia (4.1, linha 114):** registrar a escolha lá **Aprovada por Pedro em 20/11/2026: opção A.** **Revisão de 28/12/2026 (plano do RM-22):** entra a sexta identidade, `app_verificacao` (seção 3.2). |
| E7 | Leituras sem condomínio aberto e contexto de plataforma | **A.** Políticas explícitas sob `app_user`: titular lê os próprios `vinculo_condominio` por `app.usuario_id`; escopo `plataforma` (atribuição conferida no servidor) cria `condominio`, assinatura e administradora. Sem `SECURITY DEFINER`. **B.** Funções `SECURITY DEFINER` de travessia | **A.** O teste de catálogo da P5 exige ausência de `SECURITY DEFINER`, e políticas explícitas ficam visíveis no catálogo e testáveis. A travessia da administradora com vários condomínios continua por contexto, um condomínio por vez **Aprovada por Pedro em 20/11/2026: opção A.** |
| E8 | 403 ou 404 para `X-Condominio-Id` sem vínculo (P2, seção 7) | **A.** 403 com corpo idêntico para existente e inexistente, e 404 para recurso de outro condomínio. **B.** 404 também no contexto | **A.** É o que o guia (seção 3) e o `comum.yaml` já dizem, e a P2 provou que o corpo idêntico não confirma existência. B mudaria o contrato sem ganho real |
| E9 | Lacunas do contrato em RM-20 e RM-21 (seção 4) | **A.** Uma tarefa de contrato antes do código de cada pacote: fixar caminhos, troca de senha, distinção web/app, códigos de erro e substituição, e levar a Pedro. **B.** Implementar o contrato como está e corrigir depois | **A.** O ADR-015 põe o contrato como fonte da geração, e corrigir depois obriga a regenerar e refazer clientes. As operações sem RF (renovar, sair, sessões) precisam do vínculo com ADR-007 e SEG-04 na rastreabilidade |
| E10 | Ampliar a geração de `shared-types` | **A.** Gerar todos os arquivos OpenAPI do recorte (comum, morador, proprietário não residente, administradora, síndico, plataforma). **B.** Gerar todos os 11 arquivos de uma vez | **A.** Segue o D3 (gera só o que se usa) e mantém pequeno o diff de geração verificado no CI. Os demais entram com seus módulos |
| E11 | Operações ausentes para o RM-22 (BL-DV-05 e BL-DV-06) | **A.** Pedro autoriza escrever RF, US e contrato da primeira habilitação comprovada (AG-02 A, decisões 2A e 5A), do cadastro de administradora e da lista de condomínios, antes do RM-22, com a rastreabilidade completa. **B.** O RM-22 fica só com o que já tem contrato, e a primeira habilitação é feita por fixture. **C.** Adiar o RM-22 | **A**, feita em paralelo aos pacotes anteriores (o RM-22 é o último). A saída do RM-22 exige "primeiro responsável comprovado", e B não prova isso. Se A incluir comprovantes, entram `arquivo` e um armazenamento local (sem Supabase Storage) **Resolvida em 28/12/2026:** RF-AD-22 a 25 e US-PL-03 a 05 já existiam e o contrato foi escrito (seção 6.3). |
| E12 | Escopo de telas na fase 2 | **A.** App e web: acesso, aceites, contexto e tela inicial permitida por perfil; painel web mínimo para pré-cadastro, unidades, morador habilitado e solicitações (administradora e `/sindico/gestao`); plataforma só por API e testes de ponta a ponta (escopo do passo 10 detalhado na D37). **B.** Telas para todas as operações do recorte. **C.** Só API, sem telas administrativas | **A.** Cobre a jornada "pré-cadastro, primeiro acesso e tela permitida" que a saída pede, com o menor volume de UI. A plataforma tem um único operador, ainda não nomeado. C não fecha o critério "entre tela, API e banco" |
| E13 | Outbox e ADR-006 (Proposto) | **A.** Aceitar do ADR-006 só o outbox transacional em PostgreSQL e um despachante em laço no processo worker (no plano gratuito, no mesmo serviço), sem decidir fila nem agendador. **B.** Só gravar `evento_saida` na fase 2, sem despachante. **C.** Aceitar o ADR-006 inteiro | **A.** O RM-24 pede outbox e o e-mail do código precisa sair por algum caminho. B deixaria o outbox sem prova de entrega, e C decide carga sem dado. O despachante lê `evento_saida` por condomínio, com `app_user`. **Complemento de Pedro em 23/11/2026:** `evento_saida` continua de tenant; os e-mails de acesso do RM-20 (código e recuperação) saem pela porta `Mailer` direto, sem outbox; se o envio falhar, o usuário pede reenvio (60 s), com resposta igual com ou sem conta (RN-CD-02); o despachante do RM-24 é provado com evento de condomínio. **Decisão de Pedro em 23/11/2026:** o despachante descobre os condomínios com pendência pelo escopo `sistema` do `app_user`, que lê só `evento_saida` pendentes e não publica; só o worker usa esse escopo. |
| E14 | E-mail na fase 2 | **A.** Só a caixa de saída falsa (adaptador em memória ou arquivo, mais Mailpit opcional no Docker). **B.** Resend em sandbox | **A.** Não envia nada para fora nem testa entregabilidade, que é outra prova (ADR-005). Evita dado em serviço externo |
| E15 | Parâmetros de sessão herdados da P2 | Checagem do `sid`: **A.** sem cache, uma consulta por PK a cada requisição; **B.** com cache igual ao do papel. Cache do papel: 5 s (P2) configurável. Algoritmo: **A.** HS256 na fase 2; **B.** EdDSA ou ES256 já | `sid` **A**, cache de papel de 5 s configurável e HS256 **A**. A revogação imediata custa uma consulta barata. Só a API verifica o JWT na fase 2, e a troca de algoritmo fica como condição antes do WebSocket (fase 3). **Revisão de 28/12/2026 (decisão de Pedro), só sobre o papel:** o papel não fica em cache; é lido a cada requisição e a perda de acesso vale na requisição seguinte (ganho pequeno e menos código; medição na seção 6.2). `sid` sem cache e HS256 não mudam |
| E16 | Limites de taxa e Argon2 | **A.** Implementar SEG-04 e RN-CD-02 persistidos em `controle_login` e `desafio_acesso`, mais um limitador por IP e e-mail em memória com valores provisórios configuráveis. **B.** Fixar valores definitivos agora | **A.** Os limites do produto já estão nas regras, e os valores de abuso dependem de medição (API README, pendência 19). Argon2 com parâmetros padrão, só registrado como risco (seção 8) |
| E17 | Guarda da `Idempotency-Key` | **A.** Tabela de idempotência por condomínio, usuário e chave, com hash do corpo e resposta, guarda provisória de 24 h e 422 para corpo diferente. **B.** Só restrições naturais na fase 2 | **A.** O RM-24 exige idempotência e a P4 mostrou que o React Native reenvia POST sozinho. **Muda o MER**: a tabela não existe nele **Aprovada por Pedro em 20/11/2026: opção A.** |
| E18 | CI do banco e imagem do Flyway | **A.** Job próprio `banco` em PR: `postgres:17` como serviço e imagem `flyway/flyway:13.12.2` fixada por digest com cache; kysely-codegen regenerado e conferido por diff. **B.** Java 25 com o pacote da CLI. **C.** Rodar o job só quando `db/` mudar | **A**, em paralelo ao job `verificar`. Fixar o digest torna o resultado reproduzível, e o job separado isola o peso de cerca de 1,1 GB. Antes, conferir na documentação oficial a telemetria do Flyway e como desligá-la. C deixaria passar mudança de código que quebra a RLS |
| E19 | Lista do dia da portaria sob RLS (P3) | **A.** Não mitigar na fase 2, porque não toca o recorte; reavaliar na fase 3. **B.** Mitigar já | **A.** A portaria é fase 3. A ressalva continua no ADR-001 |
| E20 | Escopo do RM-23 nos canais que ainda não existem | **A.** Provar HTTP, RLS e cache do servidor e do cliente agora, mais um teste reutilizável de revogação que arquivos, WebSocket, jobs e exportações terão de passar quando chegarem. **B.** Criar canais mínimos só para testar | **A.** Não cria código sem uso. O roadmap continua exigindo o teste quando cada canal entrar |
| E21 | Prova de expo-secure-store em aparelho (ressalva do ADR-007) | **A.** Expo Go no emulador Android e no iPhone (o expo-secure-store vem no Expo Go), mais a web com cookie. **B.** Dev build | **A.** É o mesmo caminho do D8 e fecha a ressalva sem conta de loja. Dev build só se o Expo Go não bastar. **Resultado:** Android provado (24/11/2026) e iPhone provado (25/11/2026); E21 fechada. Ver as notas abaixo |
| E22 | Branch e destino do código | **A.** Este pacote e o código na `feat/fase-2-acesso` (de `develop`, commit `108ae7a`), com commits por pacote RM aprovados um a um e PR para `develop` quando Pedro indicar. **B.** Uma branch por RM | **A.** A ordem é sequencial e uma branch evita rebases entre pacotes. Promoção a `staging`, `main` ou à branch de docs só por indicação de Pedro (regra de Git) |

**Nota da E21: resultado no Android (24/11/2026, registro aprovado por Pedro).** Caminho A, Expo Go, sem dev build. Versões: Expo Go 58.0.5 (SDK 58), Android 16 (API 36) no emulador, `expo-secure-store` 58.0.3. API local em `http://10.0.2.2:3000`, com usuário fictício.

Os 7 passos passaram:

1. Login e aceite dos 3 documentos; o app chegou ao Início.
2. Force-stop e reabertura: voltou logado, renovação 200.
3. Reinício do emulador e reabertura: voltou logado, renovação 200.
4. A sessão aparece como "Este aparelho" na lista de sessões.
5. Sair: 204; reabertura nas boas-vindas; renovação sem token 401.
6. Revogação da sessão por outro cliente: DELETE 204, renovação seguinte 401, app voltou ao login.
7. Nenhum token nos logs do Android (logcat), do Metro e da API. O código usa só `SecureStore` com `WHEN_UNLOCKED_THIS_DEVICE_ONLY`, sem `AsyncStorage`.

Limite: o conteúdo físico do armazenamento seguro não foi lido (exigiria root). A prova se apoia no comportamento dos passos 2, 3 e 5 e na leitura do código. As evidências (capturas e logs) ficaram fora do repositório.

**Nota da E21: resultado no iPhone (25/11/2026, registro aprovado por Pedro).** Caminho A, Expo Go, sem dev build. iPhone real com iOS 27.2.1, Expo Go 58.0.5 (SDK suportado 58.0.0), `expo-secure-store` 58.0.3, usuário fictício (`e21@exemplo.test`) e banco local em Docker. A rede local (API em `http://192.168.0.16:3000`) serviu no início; depois do reinício do iPhone ela deixou de alcançar o computador, e a prova seguiu pelo túnel do Expo (`--tunnel`) para o Metro e por túnel temporário do cloudflared para a API (mesmo caminho da prova D8 de 20/11/2026), ambos fechados ao final.

Os 7 passos passaram, com evidência pelo log da API:

1. Login; o app chegou ao Início (os 3 documentos já tinham sido aceitos na prova do Android, então a tela de aceite não apareceu).
2. Fechamento pelo seletor de apps e reabertura: voltou logado, renovação 200.
3. Reinício do iPhone e reabertura: voltou logado, renovação 200 com o refresh guardado desde o login, sem novo login; a sessão também sobreviveu à troca do endereço do Metro (rede local para túnel).
4. A sessão aparece como "Este aparelho" na lista de sessões (GET 200).
5. Sair: 204; reabertura nas boas-vindas, sem renovação.
6. Revogação da sessão por outro cliente: DELETE 204, renovação seguinte 401, app voltou ao login.
7. Nenhum token (JWT, refresh ou nomes dos campos) nos logs da API, do Metro e dos túneis. No iOS não há equivalente ao logcat lido no Android.

Limite: o conteúdo físico do Keychain não foi lido; a prova se apoia no comportamento dos passos e na leitura do código. As evidências ficaram fora do repositório.

A web com cookie httpOnly está coberta pelos testes automáticos da API. Com Android e iPhone provados, **a E21 está fechada** e o item "sessão no expo-secure-store provada em aparelho (E21)" do critério do RM-20 (linha 167) está atendido.

## 8. Riscos

- **Argon2 e memória no Render:** com os parâmetros padrão (64 MiB, 3 passes, paralelismo 4), cada login simultâneo aloca 64 MiB, e o plano gratuito tem 512 MiB. Não medido, e o deploy está fora da fase 2. Medir e ajustar antes de qualquer deploy (P2, seção 7).
- **Retry B+E:** durante 30 s, um refresh roubado também renova. É um risco aceito, mas ainda sem prova; a trava entre abas na web não foi testada na P2.
- **HS256 simétrico:** qualquer processo que verifica também emite. Rever antes do WebSocket.
- **Supavisor e Supabase real não testados:** os prepared statements pelo pooler podem exigir `prepare: false`.
- **Carga com Kysely e NestJS não medida:** RNF-01 e RNF-17 da API inteira ficam para a carga antes do lançamento.
- **Imagem do Flyway de cerca de 1,1 GB:** pesa no CI, e a telemetria da CLI não foi verificada.
- **Docker no Windows:** variação de desempenho entre rodadas e limite de 260 caracteres de caminho no build nativo (P4).
- **Contrato e MER propostos:** E2, E4 e E17 mudam o MER, e E9 e E11 mudam o contrato. Implementar antes de registrar essas mudanças quebraria a rastreabilidade. Em 21/11/2026, a E4 já foi registrada no MER (P-17 e `parametro_padrao`) e a E2 também já consta (P-10); a E17 foi incluída no MER em 23/11/2026 (`requisicao_idempotente`); E9 e E11 seguem como estão. A E11 foi resolvida em 28/12/2026 (contrato do RM-22, seção 6.3).
- **Divergências encontradas, não corrigidas (fora do pedido):**
  - RN-CD-18 (`03-regras-de-negocio.md`, linha 94) tem texto embaralhado.
  - RF-AD-01, 04 e 05 (PRD) citam só a administradora, enquanto RN-CD-01 inclui o responsável local da autogestão.
  - O guia da API (linha 311) e o `frontend.md` (linhas 23, 193 e 391) ainda tratam o refresh e os ADRs 003 e 007 como em aberto.
  - RF-AC-07 diz "texto revisado pelo parecer" e a baseline diz "texto provisório".
  - Política (5.3, linha 171) e estratégia (6.1, linha 200) divergem sobre quem mantém planos e preços.
- **Auditoria dos eventos de acesso adiada (24/11/2026):** ativação, troca e redefinição de senha e revogação de sessão não têm regra de produto que exija auditoria. Decidir antes do piloto, junto com a retenção (P-09). A tabela `sessao` guarda criação e revogação.
- **Limitador de taxa e reenvio de 60 s em memória:** valem para uma instância só e se perdem ao reiniciar. Rever antes de mais de uma instância ou do deploy.
- **Proxy:** atrás de proxy, configurar `trust proxy` para o limite por IP funcionar. Configurar o **número exato de saltos**: sem isso, todos caem num balde único; com `true` irrestrito, o `X-Forwarded-For` pode ser falsificado. Antes do deploy ou do staging.
- **Decisões de Pedro de 24/11/2026, depois da revisão de segurança do RM-20:** (1) **teto acumulado do código:** além das 5 tentativas por código (RN-CD-02), 10 códigos errados em 24 horas para o mesmo e-mail, somando todos os códigos, pausam o pedido e o uso de código por 24 horas, no primeiro acesso e na recuperação, para e-mail cadastrado ou não, com a mesma resposta ("Por segurança, novos códigos foram pausados por 24 horas. Tente de novo mais tarde."; erro `CODIGO_PAUSADO`, 429); (2) **teto absoluto da sessão:** 90 dias depois do login, mesmo em uso, mantida a janela deslizante de 30 dias; parâmetro configurável (ressalva de 24/11/2026 do ADR-007). Nenhum RF, US ou fluxo falava da duração da sessão, então não houve RF novo.
- **Riscos da revisão de segurança do RM-20, para antes do deploy ou do staging web:**
  - **Revogação só com o `sid`:** quem obtiver um access token vazado pode revogar a sessão da vítima (negação de serviço contra ela). Risco aceito.
  - **Cookie `SameSite=Lax` entre sites diferentes do `onrender.com`** (Public Suffix List): decidir domínio próprio ou proxy da API sob a origem do app antes do staging web.
  - **Expurgo de `controle_login`, `sessao` e `desafio_acesso`:** condição antes do piloto (P-09), pois o HMAC de e-mail é pseudonimização, não anonimização.
  - **Identificador da instalação persistente no `localStorage` da web:** registrar no inventário LGPD.
- **Regimento por condomínio nos aceites pendentes:** fica para o RM-21 (vínculos).
- **Pendências paralelas:** reprodução da instalação por outra pessoa (fase 1) e operador da plataforma não nomeado (1C).

## 9. Rastreabilidade

- **Roadmap:** RM-20 a RM-25; seções 5.5, 5.6 e 5.8.
- **Decisões:** IN-01 A ([decisões](../decisoes-para-iniciar-o-desenvolvimento.md)).
- **ADRs:** ADR-001, 003 (achados da P4), 007, 008 e 015 (aceitos); ADR-006 e ADR-012 (propostos, E13 e E3); ADR-004, 005 e 016 (fora da fase 2); ADR-014 (condicionado, fora).
- **PoCs:** P2, P3 e P5 ([critérios](../03-arquitetura/criterios-de-poc.md)).
- **Regras de negócio:** RN-CD-01 a 07, 10 a 13, 16, 17, 19 a 28; RN-PL-01 a 09; RN-GE-01; RN-VO-15.
- **Requisitos:** RF-AC-01 a 08; RF-AD-01 a 06, 09 a 13, 16 a 25.
- **Histórias:** US-AC-01 a 06; US-AD-01 a 03, 06 a 12; US-PL-01 a 05.
- **Segurança e não funcionais:** SEG-03, 04, 05, 08 e 13; RNF-01, 11 e 17.
- **Autogestão:** AG-01 A, AG-02 A e as decisões 1C, 2A, 3A, 4A e 5A ([autogestão](../01-produto/06-autogestao-e-conducao-eleitoral.md)).
- **Pendências:** MER P-05, P-09, P-10, P-11, P-14 e P-15; BL-DV-05, 06, 09, 10 e 11 ([baseline](../baseline-de-escopo-mvp.md)).
