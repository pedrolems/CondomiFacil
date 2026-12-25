# API do CondomiFacil: contrato

**Estado:** Proposta de 10/11/2026, atualizada em 25/12/2026, não aceita pelo Pedro. É o contrato escrito antes do código (design-first); não existe backend. Tudo o que não vem de decisão do Pedro nem do PRD está marcado **Proposta**.

**Organização e fonte dos contratos — decisão de Pedro em 14/11/2026:** [ADR-015](../../03-arquitetura/adr/015-workspaces-e-contratos-compartilhados.md). OpenAPI 3.1 é a fonte dos contratos HTTP e AsyncAPI 3.0 a fonte das mensagens de tempo real. Tipos e esquemas estruturais serão gerados em `packages/shared-types` na raiz, compartilhados pelo backend/frontend no workspace pnpm único. Não manter esquemas Zod/DTOs manuais equivalentes como segunda fonte. Ferramenta e versão dependem de PoC antes da implementação, cobrindo referências, recursos JSON Schema usados, entradas, respostas por perfil, eventos e consumo Node/Expo. O CI futuro validará as fontes, regenerará os artefatos de forma determinística e detectará diferenças; testes de conformidade complementarão a geração. Nenhum gerador, esquema ou CI está implementado. Essa decisão não aceita o conteúdo ainda proposto dos contratos.

## Índice dos arquivos

| Arquivo | Conteúdo | Estado |
| --- | --- | --- |
| [`01-guia-da-api.md`](01-guia-da-api.md) | Convenções: autenticação, versão, cabeçalhos, paginação, filtros, erros, idempotência | Proposta de 10/11/2026 |
| [`02-eventos-e-webhooks.md`](02-eventos-e-webhooks.md) | Catálogo de eventos de domínio, WebSocket, push e webhooks recebidos | Proposta de 10/11/2026 |
| [`03-integracoes-externas.md`](03-integracoes-externas.md) | APIs externas escolhidas (Asaas, Resend, Supabase Storage, Expo Push e FCM, Sentry) e o que o backend chama em cada uma | Proposta de 10/11/2026 |
| [`redocly.yaml`](redocly.yaml) | Regras de validação | Proposta de 10/11/2026 |
| [`openapi/componentes/comum.yaml`](openapi/componentes/comum.yaml) | Esquemas, parâmetros, cabeçalhos, respostas de erro e segurança comuns | Proposta de 10/11/2026 |
| [`openapi/componentes/enums.yaml`](openapi/componentes/enums.yaml) | Estados dos ciclos de vida | Proposta de 10/11/2026 |
| [`openapi/comum.yaml`](openapi/comum.yaml) | Acesso, sessão, perfil próprio, notificações, dispositivos, arquivos, LGPD, score, recurso, denúncia, notas dos setores, saúde da API | Proposta de 10/11/2026 |
| [`openapi/morador.yaml`](openapi/morador.yaml), [`proprietario-nao-residente.yaml`](openapi/proprietario-nao-residente.yaml) | Interfaces do morador e do proprietário não residente | Proposta de 10/11/2026 |
| [`openapi/sindico.yaml`](openapi/sindico.yaml), [`conselho-fiscal.yaml`](openapi/conselho-fiscal.yaml) | Interfaces do síndico (e subsíndico) e do conselho fiscal | Proposta de 10/11/2026 |
| [`openapi/portaria.yaml`](openapi/portaria.yaml), [`limpeza.yaml`](openapi/limpeza.yaml), [`sync.yaml`](openapi/sync.yaml) | Interfaces da portaria, da limpeza e da sincronização offline | Proposta de 10/11/2026 |
| [`openapi/administradora.yaml`](openapi/administradora.yaml), [`plataforma.yaml`](openapi/plataforma.yaml) | Interfaces da administradora (e suporte) e da plataforma | Proposta de 10/11/2026 |
| [`openapi/webhooks.yaml`](openapi/webhooks.yaml) | Webhooks recebidos (Asaas, Resend) | Proposta de 10/11/2026 |
| [`asyncapi/tempo-real.yaml`](asyncapi/tempo-real.yaml) | Canais e mensagens do Socket.IO | Proposta de 10/11/2026 |

Nenhum arquivo foi aceito pelo Pedro. As escolhas de Asaas, Supabase + Render e Resend são decisões dele (10/11/2026, aceitas com ressalvas nos ADRs 002, 004 e 005); todo o resto é Proposta.

Os relatórios RF-RL-01 a 11 foram antecipados ao MVP e alinhados por decisão do Pedro em 14/11/2026; isso não equivale a aceitar o desenho técnico do contrato.


Cada arquivo de `openapi/` é um documento OpenAPI 3.1 válido sozinho e usa os componentes comuns por `$ref: './componentes/comum.yaml#/components/...'`.

## Como visualizar

Nada precisa ser instalado no repositório; as ferramentas rodam por `npx`, a partir da raiz.

| Objetivo | Comando |
| --- | --- |
| Validar um arquivo | `npx --yes @redocly/cli lint docs/05-backend/api/openapi/<arquivo>.yaml --config docs/05-backend/api/redocly.yaml` |
| Validar todos | `npx --yes @redocly/cli lint docs/05-backend/api/openapi/*.yaml --config docs/05-backend/api/redocly.yaml` |
| Ver no navegador (Redoc) | `npx --yes @redocly/cli preview-docs docs/05-backend/api/openapi/<arquivo>.yaml` |
| Ver no Swagger UI | Subir o YAML em um Swagger UI local (por exemplo, `docker run -p 8080:8080 -e SWAGGER_JSON=/api/<arquivo>.yaml -v <pasta>:/api swaggerapi/swagger-ui`) ou colar no editor online do Swagger. **Dados do projeto não devem ir a editores online**; prefira a execução local |
| Validar o AsyncAPI | `npx --yes @asyncapi/cli validate docs/05-backend/api/asyncapi/tempo-real.yaml` |

Os arquivos de perfil referenciam `./componentes/...` por caminho relativo; abra-os a partir da pasta `openapi/` para os `$ref` resolverem.

## Cobertura RF -> operação

Gerada inicialmente em 10/11/2026 a partir do `x-rastreabilidade` de cada operação dos arquivos de `openapi/` (script temporário, fora do repositório), contra os RF da tabela do PRD seções 4 a 9. Revisada em 14/11/2026: o PRD declara 150 RF e a contagem real é **150**: **142 têm ao menos uma operação** e **8 não têm**, cada um com o motivo na coluna Observação. Estado: Proposta.

| RF | Requisito (resumo) | Operação (`operationId`) | Arquivo | Observação |
| --- | --- | --- | --- | --- |
| RF-RL-01 | Financeiro do condomínio | `administradoraListarCatalogoRelatorios`, `administradoraConsultarRelatorio` | `administradora.yaml` | MVP de 14/11/2026; só administradora |
| RF-RL-02 | Cobranças e pagamentos | `administradoraListarCatalogoRelatorios`, `administradoraConsultarRelatorio` | `administradora.yaml` | MVP de 14/11/2026; só administradora |
| RF-RL-03 | Inadimplência | `administradoraListarCatalogoRelatorios`, `administradoraConsultarRelatorio` | `administradora.yaml` | MVP de 14/11/2026; só administradora |
| RF-RL-04 | Unidades, ocupação e locação | `administradoraListarCatalogoRelatorios`, `administradoraConsultarRelatorio` | `administradora.yaml` | MVP de 14/11/2026; só administradora |
| RF-RL-05 | Funcionários e empresas | `administradoraListarCatalogoRelatorios`, `administradoraConsultarRelatorio` | `administradora.yaml` | MVP de 14/11/2026; só administradora |
| RF-RL-06 | Solicitações administrativas | `administradoraListarCatalogoRelatorios`, `administradoraConsultarRelatorio` | `administradora.yaml` | MVP de 14/11/2026; só administradora |
| RF-RL-07 | Avaliações de atendimento | `administradoraListarCatalogoRelatorios`, `administradoraConsultarRelatorio` | `administradora.yaml` | MVP de 14/11/2026; só administradora |
| RF-RL-08 | Reclamações gerenciais | `administradoraListarCatalogoRelatorios`, `administradoraConsultarRelatorio` | `administradora.yaml` | MVP de 14/11/2026; só administradora |
| RF-RL-09 | Reservas gerenciais | `administradoraListarCatalogoRelatorios`, `administradoraConsultarRelatorio` | `administradora.yaml` | MVP de 14/11/2026; só administradora |
| RF-RL-10 | Exportar relatório no formato permitido | `administradoraSolicitarExportacaoRelatorio` | `administradora.yaml` | Tipo/formato/alvo validados |
| RF-RL-11 | Acompanhar e baixar arquivo privado | `administradoraSolicitarExportacaoRelatorio`, `administradoraListarExportacoesRelatorios`, `administradoraObterExportacaoRelatorio`, `administradoraAutorizarDownloadRelatorio` | `administradora.yaml` | Somente solicitante/tenant/função vigente |
| RF-AC-01 | No primeiro acesso, enviar código ao e-mail pré-cadastrado; validad... | `comumAtivar`, `comumPedirCodigo`, `webhookResendReceberEvento` | `comum.yaml`, `webhooks.yaml` | |
| RF-AC-02 | Aceitar termos de uso, política de privacidade e regimento do condo... | `administradoraListarDocumentosDoCondominio`, `sindicoAutogestaoListarDocumentosDoCondominio`, `administradoraPublicarVersaoDeDocumento`, `sindicoAutogestaoPublicarVersaoDeDocumento`, `comumListarAceitesPendentes`, `comumRegistrarAceites` |`administradora.yaml`, `comum.yaml`, `sindico.yaml` | |
| RF-AC-03 | Recuperar senha por e-mail | `comumPedirCodigo`, `comumRedefinirSenha` | `comum.yaml` | |
| RF-AC-04 | Escolher a unidade ativa; painéis e métricas separados por unidade | `comumListarContextos`, `moradorConsultarUnidadeAtiva` | `comum.yaml`, `morador.yaml` | |
| RF-AC-05 | Alternar tema claro e escuro | `comumAtualizarPerfil`, `comumObterPerfil` | `comum.yaml` | |
| RF-AC-06 | Acessar o app pelo navegador (versão web) | sem operação | n/a | Requisito de interface: a versão web usa o mesmo código do app (React Native Web) e a mesma API; `comum.yaml` só registra a plataforma do cliente. |
| RF-AC-07 | Exibir a página "Como funciona" com as regras de score, reclamações... | `comumListarAceitesPendentes`, `comumRegistrarAceites` | `comum.yaml` | |
| RF-AC-08 | Onboarding guiado no primeiro acesso, por perfil | sem operação | n/a | Requisito de interface: onboarding guiado é só de tela, sem dado no servidor. |
| RF-AC-09 | Trocar a senha com a sessão aberta, sem o código do e-mail | `comumTrocarSenha` | `comum.yaml` | |
| RF-AD-01 | Pré-cadastrar moradores, funcionários, síndico e subsíndico | `administradoraListarVinculos`, `sindicoAutogestaoListarVinculos`, `administradoraPreCadastrarEmLote`, `sindicoAutogestaoPreCadastrarEmLote`, `administradoraPreCadastrarPessoa`, `sindicoAutogestaoPreCadastrarPessoa` |`administradora.yaml`, `sindico.yaml` | |
| RF-AD-02 | Solicitar cadastro, alteração ou remoção de moradores e funcionários | `administradoraListarSolicitacoesDeCadastro`, `proprietarioNaoResidenteListarSolicitacoesDeLocacao`, `sindicoCriarSolicitacao`, `sindicoListarSolicitacoes` | `administradora.yaml`, `proprietario-nao-residente.yaml`, `sindico.yaml` | |
| RF-AD-03 | Atender ou recusar solicitação, com motivo | `administradoraAtenderSolicitacaoDeCadastro`, `administradoraListarSolicitacoesDeCadastro`, `administradoraRecusarSolicitacaoDeCadastro`, `sindicoListarSolicitacoes` | `administradora.yaml`, `sindico.yaml` | |
| RF-AD-04 | Definir o morador habilitado de cada unidade | `administradoraDefinirMoradorHabilitado`, `sindicoAutogestaoDefinirMoradorHabilitado`, `administradoraListarUnidades`, `sindicoAutogestaoListarUnidades`, `administradoraObterUnidade`, `sindicoAutogestaoObterUnidade` |`administradora.yaml`, `sindico.yaml` | |
| RF-AD-05 | Registrar mudança de morador | `administradoraRegistrarMudancaDeMorador`, `sindicoAutogestaoRegistrarMudancaDeMorador` |`administradora.yaml`, `sindico.yaml` | |
| RF-AD-06 | Cadastrar e desligar funcionários, próprios ou terceirizados | `administradoraDesligarFuncionario`, `sindicoAutogestaoDesligarFuncionario`, `administradoraListarFuncionarios`, `sindicoAutogestaoListarFuncionarios` |`administradora.yaml`, `sindico.yaml` | |
| RF-AD-07 | Cadastrar áreas comuns como pagas ou gratuitas, com regras | `administradoraAtualizarArea`, `sindicoAutogestaoAtualizarArea`, `administradoraCriarArea`, `sindicoAutogestaoCriarArea`, `administradoraDefinirParametro`, `sindicoAutogestaoDefinirParametro`, `administradoraDefinirParametroDaArea`, `sindicoAutogestaoDefinirParametroDaArea`, `administradoraListarAreas`, `sindicoAutogestaoListarAreas`, `administradoraListarHistoricoDoParametro`, `sindicoAutogestaoListarHistoricoDoParametro`, `administradoraListarParametros`, `sindicoAutogestaoListarParametros`, `administradoraListarParametrosDaArea`, `sindicoAutogestaoListarParametrosDaArea`, `administradoraObterArea`, `sindicoAutogestaoObterArea` |`administradora.yaml`, `sindico.yaml` | |
| RF-AD-08 | Cadastrar a conta bancária que recebe pagamentos de reservas e da t... | `administradoraCadastrarContaRecebedora`, `sindicoAutogestaoCadastrarContaRecebedora`, `administradoraObterContaRecebedora`, `sindicoAutogestaoObterContaRecebedora`, `administradoraObterTermoDoTitularPF`, `sindicoAutogestaoObterTermoDoTitularPF` |`administradora.yaml`, `sindico.yaml` | |
| RF-AD-09 | Registrar mandatos de síndico e subsíndico | `administradoraListarMandatos`, `administradoraRegistrarMandato` | `administradora.yaml` | |
| RF-AD-10 | Configurar regras de reeleição do síndico morador | `administradoraDefinirRegraDeReeleicao`, `sindicoAutogestaoDefinirRegraDeReeleicao`, `administradoraObterRegraDeReeleicao`, `sindicoAutogestaoObterRegraDeReeleicao` |`administradora.yaml`, `sindico.yaml` | |
| RF-AD-11 | Registrar contratação, recontratação ou desligamento de síndico pro... | `administradoraEncerrarMandato`, `administradoraListarMandatos`, `administradoraRegistrarMandato` | `administradora.yaml` | |
| RF-AD-12 | Encerrar mandato antes do prazo (renúncia ou destituição) | `administradoraEncerrarMandato` | `administradora.yaml` | |
| RF-AD-13 | Ativar e desativar a substituição do síndico pelo subsíndico | `administradoraAtivarSubstituicao`, `administradoraDesativarSubstituicao`, `administradoraObterSubstituicao`, `sindicoAtivarSubstituicao`, `sindicoDesativarSubstituicao`, `sindicoObterSubstituicao` | `administradora.yaml`, `sindico.yaml` | |
| RF-AD-14 | Cadastrar empresas de manutenção | `administradoraAtualizarEmpresaDeManutencao`, `sindicoAutogestaoAtualizarEmpresaDeManutencao`, `administradoraCadastrarEmpresaDeManutencao`, `sindicoAutogestaoCadastrarEmpresaDeManutencao`, `administradoraListarEmpresasDeManutencao`, `sindicoAutogestaoListarEmpresasDeManutencao`, `sindicoCadastrarEmpresaManutencao`, `sindicoListarEmpresasManutencao` | `administradora.yaml`, `sindico.yaml` | |
| RF-AD-15 | Manter lista de pessoas com entrada bloqueada | `administradoraBloquearEntrada`, `sindicoAutogestaoBloquearEntrada`, `administradoraEncerrarBloqueioDeEntrada`, `sindicoAutogestaoEncerrarBloqueioDeEntrada`, `administradoraListarBloqueiosDeEntrada`, `sindicoAutogestaoListarBloqueiosDeEntrada`, `portariaListarBloqueios`, `sindicoListarBloqueiosDeEntrada` | `administradora.yaml`, `portaria.yaml`, `sindico.yaml` | |
| RF-AD-16 | Contar solicitações de suporte por mês | `plataformaContarSolicitacoesDeSuporte`, `sindicoObterFranquiaSolicitacoes` | `plataforma.yaml`, `sindico.yaml` | |
| RF-AD-17 | Cadastrar blocos (torres ou quadras) e portarias | `administradoraAtualizarBloco`, `sindicoAutogestaoAtualizarBloco`, `administradoraAtualizarPortaria`, `sindicoAutogestaoAtualizarPortaria`, `administradoraAtualizarUnidade`, `sindicoAutogestaoAtualizarUnidade`, `administradoraCriarBloco`, `sindicoAutogestaoCriarBloco`, `administradoraCriarPortaria`, `sindicoAutogestaoCriarPortaria`, `administradoraCriarUnidade`, `sindicoAutogestaoCriarUnidade`, `administradoraListarBlocos`, `sindicoAutogestaoListarBlocos`, `administradoraListarPortarias`, `sindicoAutogestaoListarPortarias`, `administradoraListarUnidades`, `sindicoAutogestaoListarUnidades`, `moradorConsultarCondominio`, `portariaListarPortariasEBlocos` |`administradora.yaml`, `morador.yaml`, `portaria.yaml`, `sindico.yaml` | |
| RF-AD-18 | Cadastrar o inquilino com as datas de início e fim do contrato de l... | `administradoraCadastrarContratoDeLocacao`, `sindicoAutogestaoCadastrarContratoDeLocacao`, `administradoraListarContratosDeLocacao`, `sindicoAutogestaoListarContratosDeLocacao`, `administradoraRenovarContratoDeLocacao`, `sindicoAutogestaoRenovarContratoDeLocacao`, `proprietarioNaoResidenteConsultarContratoDeLocacao` |`administradora.yaml`, `proprietario-nao-residente.yaml`, `sindico.yaml` | |
| RF-AD-19 | Pedir o cadastro, a renovação ou o encerramento do inquilino | `administradoraListarSolicitacoesDeCadastro`, `proprietarioNaoResidenteConsultarUnidade`, `proprietarioNaoResidenteListarSolicitacoesDeLocacao`, `proprietarioNaoResidenteSolicitarCadastroRenovacaoOuEncerramento` | `administradora.yaml`, `proprietario-nao-residente.yaml` | |
| RF-AD-20 | Avisar o fim do contrato e desativar o inquilino sem renovação | `administradoraEncerrarContratoDeLocacao`, `sindicoAutogestaoEncerrarContratoDeLocacao`, `administradoraListarContratosDeLocacao`, `sindicoAutogestaoListarContratosDeLocacao`, `proprietarioNaoResidenteConsultarContratoDeLocacao` |`administradora.yaml`, `proprietario-nao-residente.yaml`, `sindico.yaml` | |
| RF-AD-21 | Marcar a unidade como desocupada | `administradoraMarcarUnidadeDesocupada`, `sindicoAutogestaoMarcarUnidadeDesocupada` |`administradora.yaml`, `sindico.yaml` | |
| RF-RE-01 | Ver disponibilidade das áreas em calendário | `moradorConsultarDisponibilidadeArea`, `moradorListarAreas` | `morador.yaml` | |
| RF-RE-02 | Fazer reserva gratuita | `moradorConsultarReserva`, `moradorCriarReserva`, `moradorListarReservas` | `morador.yaml` | |
| RF-RE-03 | Fazer reserva paga | `moradorCriarReserva`, `moradorListarAreas`, `moradorListarReservas` | `morador.yaml` | |
| RF-RE-04 | Cancelar com reembolso com antecedência ≥12h, igualdade incluída | `moradorCancelarReserva`, `moradorConsultarReserva`, `sindicoListarReservasCancelaveis`, `administradoraListarReservasCancelaveis`, `sindicoAutogestaoListarReservasCancelaveis`, `sindicoCancelarReservaPeloCondominio`, `administradoraCancelarReservaPeloCondominio`, `sindicoAutogestaoCancelarReservaPeloCondominio` | `comum.yaml`, `morador.yaml`, `sindico.yaml`, `administradora.yaml` | |
| RF-RE-05 | Cancelar sem reembolso depois do prazo | `moradorCancelarReserva`, `moradorListarReservas`, `sindicoCancelarReservaPeloCondominio`, `administradoraCancelarReservaPeloCondominio`, `sindicoAutogestaoCancelarReservaPeloCondominio` | `morador.yaml`, `sindico.yaml`, `administradora.yaml` ||
| RF-RE-06 | Bloquear reservas gratuitas para a pessoa com score baixo naquela u... | `moradorConsultarDisponibilidadeArea`, `moradorCriarReserva` | `morador.yaml` | |
| RF-RE-07 | Configurar prazos, antecedência, limites e valores | `administradoraDefinirParametro`, `sindicoAutogestaoDefinirParametro`, `administradoraDefinirParametroDaArea`, `sindicoAutogestaoDefinirParametroDaArea`, `administradoraListarHistoricoDoParametro`, `sindicoAutogestaoListarHistoricoDoParametro`, `administradoraListarParametros`, `sindicoAutogestaoListarParametros`, `administradoraListarParametrosDaArea`, `sindicoAutogestaoListarParametrosDaArea` |`administradora.yaml`, `sindico.yaml` | |
| RF-RE-08 | Consultar reservas do dia e acompanhar o uso; registrar vistoria e... | `comumPedirEnvioArquivo`, `limpezaListarReservasParaVistoria`, `limpezaRegistrarVistoria`, `portariaListarReservasDoDia`, `portariaMarcarReservaEmAndamento`, `portariaRegistrarVistoria` | `comum.yaml`, `limpeza.yaml`, `portaria.yaml` | |
| RF-RE-09 | Registrar Não comparecimento em reserva paga ou gratuita na vistoria | `limpezaRegistrarVistoria`, `portariaRegistrarVistoria` | `limpeza.yaml`, `portaria.yaml` | |
| RF-RE-10 | Enviar lembrete de reserva por push, com atalho para ver e cancelar | sem operação | n/a | Rotina sem endpoint: o lembrete sai do outbox (evento `reserva.lembrete_devido`, `02-eventos-e-webhooks.md`); o desligamento é por preferência de notificação (RF-NO-01). |
| RF-PG-01 | Pagar reserva por Pix ou cartão no app | `moradorPagarReserva` | `morador.yaml` | |
| RF-PG-02 | Repassar o valor à conta bancária do condomínio | `moradorPagarReserva` | `morador.yaml` | |
| RF-PG-03 | Reembolsar automaticamente cancelamentos dentro do prazo | `administradoraListarDevolucoes`, `sindicoAutogestaoListarDevolucoes` |`administradora.yaml`, `sindico.yaml` | |
| RF-PG-04 | Emitir comprovante de pagamento e de reembolso | `administradoraListarDevolucoes`, `sindicoAutogestaoListarDevolucoes`, `moradorConsultarReserva`, `moradorListarReservas`, `webhookAsaasReceberEvento`, `webhookResendReceberEvento` |`administradora.yaml`, `morador.yaml`, `webhooks.yaml`, `sindico.yaml` | |
| RF-VI-01 | Cadastrar visitante avulso a qualquer momento antes da chegada | `moradorCadastrarVisitante`, `moradorConsultarVisitante`, `moradorListarVisitantes` | `morador.yaml` | |
| RF-VI-02 | Cadastrar visitante recorrente com dias da semana | `moradorCadastrarVisitante`, `moradorListarVisitantes` | `morador.yaml` | |
| RF-VI-03 | Editar ou cancelar visitantes | `moradorCancelarVisitante`, `moradorConsultarVisitante`, `moradorEditarVisitante`, `moradorListarVisitantes` | `morador.yaml` | |
| RF-VI-04 | Ver a lista de visitantes em tempo real | `portariaListarPortariasEBlocos`, `portariaListarVisitas`, `syncLerAlteracoes` | `portaria.yaml`, `sync.yaml` | |
| RF-VI-05 | Consultar a lista do dia sem internet, com a hora da última sincron... | `syncEnviarOperacoes`, `syncLerAlteracoes` | `sync.yaml` | |
| RF-VI-06 | Registrar entrada e saída, também sem internet | `portariaDesfazerRegistroVisita`, `portariaRegistrarEntrada`, `portariaRegistrarSaida`, `syncEnviarOperacoes` | `portaria.yaml`, `sync.yaml` | |
| RF-VI-07 | Registrar entrada de visitante não cadastrado, autorizado pelo mora... | `portariaBuscarUnidades`, `portariaRegistrarEntradaPorInterfone` | `portaria.yaml` | |
| RF-VI-08 | Encerrar a visita com status "saída não registrada" 24h após a entrada | `portariaRegistrarSaida` | `portaria.yaml` | |
| RF-VI-09 | Alertar a portaria quando o visitante estiver na lista de bloqueio | `portariaRegistrarEntrada`, `portariaRegistrarEntradaNegada` | `portaria.yaml` | |
| RF-VI-10 | Notificar o morador da entrada do visitante | `moradorListarVisitantes`, `portariaRegistrarEntrada` | `morador.yaml`, `portaria.yaml` | |
| RF-VI-11 | Avisar o porteiro de divergência ao sincronizar e exigir confirmaçã... | `portariaConfirmarDivergencia`, `portariaListarDivergencias`, `syncEnviarOperacoes` | `portaria.yaml`, `sync.yaml` | |
| RF-VI-12 | Modo de treinamento da portaria, com visitantes e encomendas fictícios | sem operação | n/a | Lacuna registrada em `x-lacunas` de `portaria.yaml`: como o cliente aciona o modo de treinamento na API não está definido. |
| RF-VI-13 | Cadastrar hóspede de temporada em unidade desocupada | `proprietarioNaoResidenteCadastrarHospedeDeTemporada`, `proprietarioNaoResidenteListarHospedesDeTemporada` | `proprietario-nao-residente.yaml` | |
| RF-VI-14 | Montar lista de visitantes | `moradorAdicionarPessoasNaLista`, `moradorCancelarListaDeVisitantes`, `moradorConsultarListaDeVisitantes`, `moradorCriarListaDeVisitantes`, `moradorListarListasDeVisitantes`, `moradorListarModelosDeLista`, `moradorListarSugestoesDeVisitantes`, `moradorRemoverPessoaDaLista`, `moradorSalvarModeloDeLista` | `morador.yaml` | |
| RF-VI-15 | Ver as pessoas de uma lista agrupadas e dar entrada individual | `portariaListarListasVisitantes`, `portariaListarVisitas` | `portaria.yaml` | |
| RF-EN-01 | Registrar encomenda recebida | `portariaBuscarUnidades`, `portariaCorrigirUnidadeEncomenda`, `portariaRegistrarEncomenda` | `portaria.yaml` | |
| RF-EN-02 | Notificar o morador | `moradorListarEncomendas`, `portariaRegistrarEncomenda` | `morador.yaml`, `portaria.yaml` | |
| RF-EN-03 | Registrar retirada e quem retirou | `portariaListarEncomendas`, `portariaListarRetirantes`, `portariaRegistrarRetirada` | `portaria.yaml` | |
| RF-EN-04 | Lembrar o morador de retirar | `moradorListarEncomendas` | `morador.yaml` | |
| RF-EN-05 | Listar encomendas com prazo de guarda vencido e marcar a devolução | `sindicoListarEncomendasVencidas`, `sindicoMarcarEncomendaDevolvida` | `sindico.yaml` | |
| RF-EN-06 | Avisar uma entrega esperada | `moradorAvisarEntregaEsperada`, `moradorConsultarEntregaEsperada`, `moradorListarEntregasEsperadas` | `morador.yaml` | |
| RF-EN-07 | Ver as entregas esperadas do dia e vinculá-las ao registrar a encom... | `portariaListarEntregasEsperadas`, `portariaRegistrarEncomenda` | `portaria.yaml` | |
| RF-EN-08 | Editar, cancelar e reagendar entregas esperadas; marcar "Não chegou" | `moradorCancelarEntregaEsperada`, `moradorEditarEntregaEsperada`, `moradorListarEntregasEsperadas` | `morador.yaml` | |
| RF-CH-01 | Abrir chamado de limpeza ou manutenção, com foto | `moradorAbrirChamado`, `portariaAbrirChamado`, `sindicoAbrirChamado` | `morador.yaml`, `portaria.yaml`, `sindico.yaml` | |
| RF-CH-02 | Ver e concluir chamados de limpeza | `limpezaConcluirChamado`, `limpezaIniciarAtendimento`, `limpezaListarChamados`, `limpezaObterChamado` | `limpeza.yaml` | |
| RF-CH-03 | Consultar e concluir chamados de limpeza sem internet | `limpezaConcluirChamado`, `limpezaListarChamados`, `syncEnviarOperacoes`, `syncLerAlteracoes` | `limpeza.yaml`, `sync.yaml` | |
| RF-CH-04 | Acompanhar chamados de manutenção, indicar a empresa e concluir | `sindicoAvancarEstadoChamado`, `sindicoConcluirChamado`, `sindicoIndicarEmpresaChamado`, `sindicoListarChamados`, `sindicoObterChamado` | `sindico.yaml` | |
| RF-CH-05 | Acompanhar o status, ver as fotos do serviço concluído e reabrir em... | `moradorConsultarChamado`, `moradorListarChamados`, `moradorReabrirChamado` | `morador.yaml` | |
| RF-CH-06 | Classificar a urgência ao abrir o chamado (alta, média ou leve), ve... | `limpezaListarChamados`, `moradorAbrirChamado`, `moradorListarChamados`, `portariaAbrirChamado`, `sindicoListarChamados` | `limpeza.yaml`, `morador.yaml`, `portaria.yaml`, `sindico.yaml` | |
| RF-CH-07 | Ajustar a urgência de um chamado já aberto | `moradorConsultarChamado`, `sindicoAjustarUrgenciaChamado` | `morador.yaml`, `sindico.yaml` | |
| RF-CH-08 | Avaliar o atendimento de um chamado concluído, com 1 a 5 estrelas e... | `moradorAvaliarAtendimento` | `morador.yaml` | |
| RF-CH-09 | Oferecer reabrir o chamado após avaliação baixa (1 ou 2 estrelas) e... | `moradorAvaliarAtendimento`, `moradorReabrirChamado`, `sindicoListarAvaliacoesBaixas` | `morador.yaml`, `sindico.yaml` | |
| RF-CH-10 | Consultar as avaliações do atendimento, agregadas por funcionário d... | `administradoraListarAvaliacoesEmpresas`, `sindicoAutogestaoListarAvaliacoesEmpresas`, `administradoraListarAvaliacoesFuncionarios`, `sindicoAutogestaoListarAvaliacoesFuncionarios`, `sindicoListarAvaliacoesEmpresas`, `sindicoListarAvaliacoesFuncionarios`, `sindicoObterChamado` | `administradora.yaml`, `sindico.yaml` | A administradora vê só o agregado (matriz do PRD 3). |
| RF-CH-11 | Ver as próprias avaliações recebidas, com média, distribuição e com... | `limpezaConsultarMinhasAvaliacoes`, `limpezaListarComentariosAvaliacao` | `limpeza.yaml` | |
| RF-RS-01 | Registrar reclamação identificada contra um funcionário, uma unidad... | `moradorAbrirReclamacao`, `moradorBuscarAlvosDeReclamacao`, `moradorConsultarReclamacao`, `moradorListarCategoriasDeReclamacao` | `morador.yaml` | |
| RF-RS-02 | Classificar por categoria com gravidade padrão | `moradorAbrirReclamacao`, `moradorListarCategoriasDeReclamacao` | `morador.yaml` | |
| RF-RS-03 | Painel de reclamações com o score do reclamante e do alvo | `administradoraListarReclamacoes`, `administradoraObterReclamacao`, `comumObterScore`, `conselhoFiscalListarReclamacoes`, `conselhoFiscalObterReclamacao`, `sindicoListarReclamacoes`, `sindicoObterReclamacao` | `administradora.yaml`, `comum.yaml`, `conselho-fiscal.yaml`, `sindico.yaml` | |
| RF-RS-04 | Encaminhar reclamações contra o síndico ao subsíndico, e contra o s... | `conselhoFiscalListarReclamacoes`, `moradorAbrirReclamacao`, `sindicoListarReclamacoes` | `conselho-fiscal.yaml`, `morador.yaml`, `sindico.yaml` | |
| RF-RS-05 | Conversar com o alvo antes da decisão | `administradoraIniciarConversaComAlvo`, `conselhoFiscalIniciarConversaReclamacao`, `conselhoFiscalObterReclamacao`, `moradorConsultarReclamacaoRecebida`, `moradorListarReclamacoesRecebidas`, `moradorResponderReclamacaoRecebida`, `sindicoIniciarConversaReclamacao`, `sindicoObterReclamacao` | `administradora.yaml`, `conselho-fiscal.yaml`, `morador.yaml`, `sindico.yaml` | |
| RF-RS-06 | Validar ou negar; ao negar, informar o motivo | `administradoraDecidirReclamacao`, `conselhoFiscalDecidirReclamacao`, `sindicoDecidirReclamacao` | `administradora.yaml`, `conselho-fiscal.yaml`, `sindico.yaml` | |
| RF-RS-07 | Notificar o alvo sem revelar quem reclamou | `conselhoFiscalDecidirReclamacao`, `conselhoFiscalIniciarConversaReclamacao`, `moradorAbrirReclamacao`, `moradorConsultarReclamacaoRecebida`, `moradorListarReclamacoesRecebidas`, `sindicoDecidirReclamacao`, `sindicoIniciarConversaReclamacao` | `conselho-fiscal.yaml`, `morador.yaml`, `sindico.yaml` | |
| RF-RS-08 | Aplicar pontos ao alvo ou ao reclamante conforme a decisão | `administradoraDecidirReclamacao`, `conselhoFiscalDecidirReclamacao`, `sindicoDecidirReclamacao` | `administradora.yaml`, `conselho-fiscal.yaml`, `sindico.yaml` | |
| RF-RS-09 | Recorrer uma vez, em até 7 dias, de decisão que tirou pontos | `comumCriarRecurso`, `comumDecidirRecurso`, `comumObterRecurso` | `comum.yaml` | |
| RF-RS-10 | Recuperar +5 pontos a cada 2 meses de regularidade, até 100 | `comumListarMovimentosScore` | `comum.yaml` | |
| RF-RS-11 | Ver o próprio score e o histórico de ganhos e perdas | `comumListarMovimentosScore`, `comumObterScore` | `comum.yaml` | |
| RF-RS-12 | Ver o score do síndico e a nota de cada setor | `comumConsultarNotasDosSetores`, `comumObterScore` | `comum.yaml` | |
| RF-RS-13 | Consultar todas as reclamações, com identidade e score do reclamant... | `administradoraListarReclamacoes`, `administradoraObterReclamacao`, `comumObterScore` | `administradora.yaml`, `comum.yaml` | |
| RF-RS-14 | Filtrar palavras ofensivas e denunciar conteúdo | `comumDenunciarConteudo`, `comumListarDenunciasRecebidas`, `comumDecidirDenuncia` | `comum.yaml` ||
| RF-RS-15 | Avisar o proprietário não residente de reclamação validada contra a... | `proprietarioNaoResidenteListarReclamacoesValidadasDaUnidade` | `proprietario-nao-residente.yaml` | |
| RF-RS-16 | Mostrar o semáforo do prazo de decisão nas reclamações aguardando d... | `conselhoFiscalListarReclamacoes`, `conselhoFiscalObterReclamacao`, `moradorConsultarReclamacao`, `moradorListarReclamacoes`, `sindicoListarReclamacoes`, `sindicoObterReclamacao` | `conselho-fiscal.yaml`, `morador.yaml`, `sindico.yaml` | |
| RF-CO-01 | Enviar comunicado geral por público (moradores, funcionários, todos) | `limpezaListarComunicados`, `moradorConfirmarLeituraComunicado`, `moradorListarComunicados`, `portariaListarComunicados`, `proprietarioNaoResidenteConfirmarLeituraComunicadoGeral`, `proprietarioNaoResidenteConsultarComunicadoGeral`, `proprietarioNaoResidenteListarComunicadosGerais`, `sindicoEnviarComunicado`, `sindicoEnviarSugestaoComunicado`, `sindicoListarComunicados`, `sindicoListarLeiturasComunicado` | `limpeza.yaml`, `morador.yaml`, `portaria.yaml`, `proprietario-nao-residente.yaml`, `sindico.yaml` | |
| RF-CO-02 | Enviar comunicado individual com resposta | `moradorConsultarComunicado`, `moradorListarComunicados`, `sindicoEnviarComunicado`, `sindicoListarComunicados` | `morador.yaml`, `sindico.yaml` | |
| RF-CO-03 | Responder comunicado individual | `limpezaListarComunicados`, `limpezaResponderComunicado`, `moradorConsultarComunicado`, `moradorResponderComunicado`, `moradorResponderReclamacaoRecebida`, `portariaListarComunicados`, `portariaResponderComunicado` | `limpeza.yaml`, `morador.yaml`, `portaria.yaml` | |
| RF-CO-04 | Sugerir comunicado ao síndico | `sindicoDescartarSugestaoComunicado`, `sindicoEnviarSugestaoComunicado`, `sindicoListarSugestoesComunicado`, `sindicoSugerirComunicado` | `sindico.yaml` | |
| RF-VO-01 | Convocar reunião com data, local e pautas | `moradorConsultarReuniao`, `moradorListarReunioes`, `proprietarioNaoResidenteConsultarReuniao`, `proprietarioNaoResidenteListarReunioes`, `sindicoConvocarReuniao`, `sindicoListarReunioes`, `sindicoObterReuniao` | `morador.yaml`, `proprietario-nao-residente.yaml`, `sindico.yaml` | |
| RF-VO-02 | Votar em cada pauta, um voto por unidade | `moradorConsultarReuniao`, `moradorVotar`, `proprietarioNaoResidenteConsultarReuniao`, `proprietarioNaoResidenteVotar` | `morador.yaml`, `proprietario-nao-residente.yaml` | |
| RF-VO-03 | Indicar procurador para uma votação | `moradorBuscarPossiveisProcuradores`, `moradorListarProcuracoes`, `moradorNomearProcurador`, `moradorVotar`, `proprietarioNaoResidenteBuscarPossiveisProcuradores`, `proprietarioNaoResidenteListarProcuracoes`, `proprietarioNaoResidenteNomearProcurador`, `proprietarioNaoResidenteVotar` | `morador.yaml`, `proprietario-nao-residente.yaml` | |
| RF-VO-04 | Registrar votos presenciais por unidade | `sindicoListarReunioes`, `sindicoRegistrarVotosPresenciais` | `sindico.yaml` | |
| RF-VO-05 | Abrir eleição de síndico e subsíndico com candidaturas | `comumAbrirEleicao`, `comumEncerrarEleicao`, `comumListarEleicoes`, `comumObterEleicao`, `moradorCandidatar`, `moradorConsultarEleicao`, `moradorListarEleicoes`, `administradoraAbrirEleicao`, `sindicoListarEleicoes`, `administradoraListarEleicoes`, `administradoraObterEleicao`, `administradoraEncerrarEleicao` | `morador.yaml`, `sindico.yaml`, `administradora.yaml` ||
| RF-VO-06 | Bloquear candidaturas inelegíveis | `administradoraDefinirRegraDeReeleicao`, `sindicoAutogestaoDefinirRegraDeReeleicao`, `moradorCandidatar`, `moradorConsultarEleicao`, `administradoraAbrirEleicao`, `sindicoObterEleicao` | `administradora.yaml`, `morador.yaml`, `sindico.yaml` | |
| RF-VO-07 | Exibir resultado só após o encerramento | `moradorConsultarEleicao`, `moradorConsultarReuniao`, `proprietarioNaoResidenteConsultarReuniao`, `sindicoEncerrarReuniao`, `sindicoListarEleicoes`, `sindicoObterEleicao`, `sindicoObterResultadosReuniao`, `administradoraEncerrarEleicao`, `administradoraListarEleicoes`, `administradoraObterEleicao`, `proprietarioConsultarEleicao` | `morador.yaml`, `proprietario-nao-residente.yaml`, `sindico.yaml`, `administradora.yaml` ||
| RF-VO-08 | Abrir segundo turno em caso de empate | `moradorConsultarEleicao` | `morador.yaml` | |
| RF-VO-09 | Anexar ata e lista de presença | `comumPedirEnvioArquivo`, `moradorListarReunioes`, `proprietarioNaoResidenteListarReunioes`, `sindicoAnexarAtaReuniao` | `comum.yaml`, `morador.yaml`, `proprietario-nao-residente.yaml`, `sindico.yaml` | |
| RF-VO-10 | Marcar cada pauta com votação como "envolve despesa extraordinária"... | `moradorConsultarReuniao`, `proprietarioNaoResidenteConsultarReuniao`, `sindicoConvocarReuniao`, `sindicoObterReuniao` | `morador.yaml`, `proprietario-nao-residente.yaml`, `sindico.yaml` | |
| RF-VO-11 | Votar pela unidade alugada nas pautas sem despesa extraordinária | `moradorConsultarReuniao`, `moradorVotar`, `proprietarioNaoResidenteConsultarReuniao`, `proprietarioNaoResidenteVotar` | `morador.yaml`, `proprietario-nao-residente.yaml` | |
| RF-PE-01 | Avaliar cada funcionário ativo no mês com 1 a 5 estrelas | `moradorAvaliarFuncionario`, `moradorConsultarPesquisaMensal` | `morador.yaml` | |
| RF-PE-02 | Ajustar o score do funcionário pela média mensal | sem operação | n/a | Rotina sem endpoint: ajuste do score do funcionário pela média mensal (RN-PE-05). |
| RF-PE-03 | Calcular a nota do setor como média das notas dos funcionários | `comumConsultarNotasDosSetores` | `comum.yaml` | |
| RF-PE-04 | Exibir a nota do setor a todos quando ele tiver 2 ou mais funcionár... | `comumConsultarNotasDosSetores` | `comum.yaml` | |
| RF-NO-01 | Push para visitante, encomenda, reserva, chamado, comunicado, votaç... | `comumAtualizarPreferenciasNotificacao`, `comumListarNotificacoes`, `comumListarPreferenciasNotificacao`, `comumRegistrarDispositivo`, `comumRemoverDispositivo` | `comum.yaml` | |
| RF-LG-01 | Pedir cópia dos próprios dados | `comumCriarPedidoLgpd`, `webhookResendReceberEvento` | `comum.yaml`, `webhooks.yaml` | |
| RF-LG-02 | Pedir exclusão da conta | `comumCriarPedidoLgpd` | `comum.yaml` | |
| RF-FI-01 | Ativar ou desativar o módulo de cobrança no condomínio | `administradoraDefinirConfiguracaoDeCobranca`, `sindicoAutogestaoDefinirConfiguracaoDeCobranca`, `administradoraObterConfiguracaoDeCobranca`, `sindicoAutogestaoObterConfiguracaoDeCobranca`, `moradorConsultarCondominio`, `proprietarioNaoResidenteConsultarCondominio` |`administradora.yaml`, `morador.yaml`, `proprietario-nao-residente.yaml`, `sindico.yaml` | |
| RF-FI-02 | Escolher as formas de pagamento aceitas: boleto (com QR Code Pix),... | `administradoraDefinirConfiguracaoDeCobranca`, `sindicoAutogestaoDefinirConfiguracaoDeCobranca`, `administradoraObterConfiguracaoDeCobranca`, `sindicoAutogestaoObterConfiguracaoDeCobranca`, `moradorConsultarCondominio`, `proprietarioNaoResidenteConsultarCondominio` |`administradora.yaml`, `morador.yaml`, `proprietario-nao-residente.yaml`, `sindico.yaml` | |
| RF-FI-03 | Definir o valor da taxa de cada unidade e o dia de vencimento | `administradoraDefinirConfiguracaoDeCobranca`, `sindicoAutogestaoDefinirConfiguracaoDeCobranca`, `administradoraDefinirValorDaTaxaDaUnidade`, `sindicoAutogestaoDefinirValorDaTaxaDaUnidade`, `administradoraObterConfiguracaoDeCobranca`, `sindicoAutogestaoObterConfiguracaoDeCobranca` |`administradora.yaml`, `sindico.yaml` | |
| RF-FI-04 | Definir o responsável financeiro de cada unidade, um para as despes... | `administradoraDefinirResponsaveisFinanceiros`, `sindicoAutogestaoDefinirResponsaveisFinanceiros`, `administradoraObterResponsaveisFinanceiros`, `sindicoAutogestaoObterResponsaveisFinanceiros` |`administradora.yaml`, `sindico.yaml` | |
| RF-FI-05 | Gerar as cobranças mensais automaticamente | `administradoraListarCobrancas`, `sindicoAutogestaoListarCobrancas`, `moradorListarCobrancas`, `proprietarioNaoResidenteListarCobrancas` |`administradora.yaml`, `morador.yaml`, `proprietario-nao-residente.yaml`, `sindico.yaml` | |
| RF-FI-06 | Lançar cobranças extras (rateio, fundo de reserva, multa por infração) | `administradoraCancelarCobranca`, `sindicoAutogestaoCancelarCobranca`, `administradoraLancarCobrancaExtra`, `sindicoAutogestaoLancarCobrancaExtra`, `sindicoSolicitarCobrancaExtra` | `administradora.yaml`, `sindico.yaml` | |
| RF-FI-07 | Emitir boleto registrado com QR Code Pix, Pix e pagamento por cartão | `administradoraListarCobrancas`, `sindicoAutogestaoListarCobrancas`, `administradoraObterCobranca`, `sindicoAutogestaoObterCobranca`, `moradorConsultarCobranca`, `moradorListarCobrancas`, `moradorPagarCobranca`, `proprietarioNaoResidenteConsultarCobranca`, `proprietarioNaoResidenteListarCobrancas`, `proprietarioNaoResidentePagarCobranca` |`administradora.yaml`, `morador.yaml`, `proprietario-nao-residente.yaml`, `sindico.yaml` | |
| RF-FI-08 | Ver as cobranças da unidade, pagar no app e baixar comprovantes | `moradorConsultarCobranca`, `moradorListarCobrancas`, `moradorPagarCobranca`, `proprietarioNaoResidenteConsultarCobranca`, `proprietarioNaoResidenteListarCobrancas`, `proprietarioNaoResidentePagarCobranca` | `morador.yaml`, `proprietario-nao-residente.yaml` | |
| RF-FI-09 | Dar baixa automática quando o pagamento é confirmado | `administradoraListarDivergenciasDePagamento`, `sindicoAutogestaoListarDivergenciasDePagamento`, `administradoraResolverDivergenciaDePagamento`, `sindicoAutogestaoResolverDivergenciaDePagamento`, `moradorPagarCobranca`, `proprietarioNaoResidentePagarCobranca`, `webhookAsaasReceberEvento` |`administradora.yaml`, `morador.yaml`, `proprietario-nao-residente.yaml`, `webhooks.yaml`, `sindico.yaml` | |
| RF-FI-10 | Registrar pagamento feito fora do app | `administradoraRegistrarBaixaManual`, `sindicoAutogestaoRegistrarBaixaManual`, `comumPedirEnvioArquivo` |`administradora.yaml`, `comum.yaml`, `sindico.yaml` | |
| RF-FI-11 | Lembrar o responsável antes e depois do vencimento | sem operação | n/a | Rotina sem endpoint: lembretes de cobrança (rotina 17); o canal não está definido no RF (`02-eventos-e-webhooks.md`). |
| RF-FI-12 | Calcular multa e juros por atraso | sem operação | n/a | Cálculo no servidor, sem endpoint próprio: multa e juros entram no valor da cobrança e da segunda via. |
| RF-FI-13 | Painel de inadimplência | `administradoraListarInadimplencia`, `sindicoAutogestaoListarInadimplencia`, `sindicoListarInadimplencia` | `administradora.yaml`, `sindico.yaml` | |
| RF-FI-14 | Negociar débitos em parcelas (acordo) | sem operação | n/a | Fora do MVP: acordos de parcelamento são da versão 2. |
| RF-FI-15 | Exportar cobranças e pagamentos | `administradoraExportarCobrancas`, `sindicoAutogestaoExportarCobrancas` |`administradora.yaml`, `sindico.yaml` | |
| RF-FI-16 | Classificar cada cobrança como ordinária ou extraordinária | `administradoraLancarCobrancaExtra`, `sindicoAutogestaoLancarCobrancaExtra`, `administradoraListarCobrancas`, `sindicoAutogestaoListarCobrancas`, `moradorListarCobrancas`, `proprietarioNaoResidenteListarCobrancas`, `sindicoSolicitarCobrancaExtra` | `administradora.yaml`, `morador.yaml`, `proprietario-nao-residente.yaml`, `sindico.yaml` | |
| RF-FI-17 | Painel financeiro do condomínio: resumo do mês (receitas, despesas,... | `administradoraObterPainelFinanceiro`, `sindicoAutogestaoObterPainelFinanceiro`, `conselhoFiscalListarLancamentosFinanceiros`, `conselhoFiscalObterLancamentoFinanceiro`, `conselhoFiscalObterResumoFinanceiro`, `sindicoListarLancamentosFinanceiros`, `sindicoObterLancamentoFinanceiro`, `sindicoObterResumoFinanceiro` | `administradora.yaml`, `conselho-fiscal.yaml`, `sindico.yaml` | |
| RF-FI-18 | Lançar como receita, sozinho, o que o condomínio recebe pelo app: c... | `administradoraObterPainelFinanceiro`, `sindicoAutogestaoObterPainelFinanceiro` |`administradora.yaml`, `sindico.yaml` | |
| RF-FI-19 | Registrar despesa ou receita avulsa com data, categoria, valor, for... | `administradoraAtualizarLancamento`, `sindicoAutogestaoAtualizarLancamento`, `administradoraCriarLancamento`, `sindicoAutogestaoCriarLancamento`, `administradoraExcluirLancamento`, `sindicoAutogestaoExcluirLancamento`, `administradoraListarCategoriasFinanceiras`, `sindicoAutogestaoListarCategoriasFinanceiras` |`administradora.yaml`, `sindico.yaml` | |
| RF-FI-20 | Repetir todo mês um lançamento marcado como recorrente | `administradoraCriarRecorrencia`, `sindicoAutogestaoCriarRecorrencia`, `administradoraEncerrarRecorrencia`, `sindicoAutogestaoEncerrarRecorrencia`, `administradoraListarRecorrencias`, `sindicoAutogestaoListarRecorrencias` |`administradora.yaml`, `sindico.yaml` | |
| RF-FI-21 | Filtrar os lançamentos por período, categoria, tipo e texto | `administradoraListarLancamentos`, `sindicoAutogestaoListarLancamentos`, `administradoraObterLancamento`, `sindicoAutogestaoObterLancamento`, `conselhoFiscalListarLancamentosFinanceiros`, `conselhoFiscalObterTotaisLancamentosFinanceiros`, `sindicoListarLancamentosFinanceiros`, `sindicoObterTotaisLancamentosFinanceiros` | `administradora.yaml`, `conselho-fiscal.yaml`, `sindico.yaml` | |
| RF-FI-22 | Exportar o resumo e os lançamentos filtrados em CSV e PDF | `administradoraObterExportacaoFinanceira`, `sindicoAutogestaoObterExportacaoFinanceira`, `administradoraSolicitarExportacaoFinanceira`, `sindicoAutogestaoSolicitarExportacaoFinanceira`, `conselhoFiscalObterExportacaoFinancas`, `conselhoFiscalPedirExportacaoFinancas`, `sindicoObterExportacaoFinancas`, `sindicoPedirExportacaoFinancas` | `administradora.yaml`, `conselho-fiscal.yaml`, `sindico.yaml` | |
| RF-FI-23 | Fechar o mês e estornar lançamentos de mês fechado | `administradoraEstornarLancamento`, `sindicoAutogestaoEstornarLancamento`, `administradoraFecharMesFinanceiro`, `sindicoAutogestaoFecharMesFinanceiro`, `administradoraListarMesesFinanceiros`, `sindicoAutogestaoListarMesesFinanceiros`, `conselhoFiscalListarMesesFinanceiros`, `sindicoListarMesesFinanceiros` | `administradora.yaml`, `conselho-fiscal.yaml`, `sindico.yaml` | |
| RF-FI-24 | Comentar um lançamento ou o mês, inclusive depois do fechamento | `administradoraListarComentariosFinanceiros`, `sindicoAutogestaoListarComentariosFinanceiros`, `conselhoFiscalComentarFinancas`, `conselhoFiscalListarComentariosFinanceiros`, `sindicoComentarFinancas`, `sindicoListarComentariosFinanceiros` | `administradora.yaml`, `conselho-fiscal.yaml`, `sindico.yaml` | |

### Operações por arquivo

| Arquivo | Operações (`operationId`) |
| --- | --- |
| `administradora.yaml` | 105 |
| `comum.yaml` | 38 |
| `conselho-fiscal.yaml` | 13 |
| `limpeza.yaml` | 10 |
| `morador.yaml` | 61 |
| `plataforma.yaml` | 20 |
| `portaria.yaml` | 24 |
| `proprietario-nao-residente.yaml` | 21 |
| `sindico.yaml` | 136 |
| `sync.yaml` | 2 |
| `webhooks.yaml` | 2 |
| **Total** | **432** |

Os 432 já incluem as 82 operações de `/v1/sindico/gestao/` (contadas em `sindico.yaml`), as 6 operações de relatórios (contadas em `administradora.yaml`), a operação técnica de saúde `comumConsultarSaude` e a troca de senha `comumTrocarSenha` (24/11/2026, RF-AC-09), ambas contadas em `comum.yaml`; não há soma adicional. Conferido em 24/11/2026 contra os YAML.

As rotas de tempo real não são operações OpenAPI: estão em `asyncapi/tempo-real.yaml`. `webhooks.yaml` tem 2 operações (Asaas e Resend).

## Pendências para o Pedro decidir

Colhidas dos `x-lacunas` dos arquivos YAML e agrupadas por tema (30 itens; os de produto primeiro; os itens 26 a 30 foram acrescentados na correção final). O quadro foi originalmente levantado antes das decisões de 12/11/2026; o estado atualizado dos itens afetados está na seção seguinte e, para as decisões de 16/11/2026, na seção "Atualização das pendências em 16/11/2026". Não se considera todo o quadro resolvido; cada arquivo tem o texto completo e o contexto em seu `x-lacunas`.

**Produto e regra de negócio**

| # | Pendência | Onde está |
| --- | --- | --- |
| 1 | Cobrança em atraso como notificação obrigatória (proposta fora das RN e do US-NO-01) | `comum.yaml` (11), User Flows 17 |
| 2 | Denúncia: revisão e resultados sem ação/ocultação com motivo/histórico definidos em 12/11/2026; projeção contra desanonimização e ciclo técnico completo ainda exigem revisão | `comum.yaml` (0, 2), `sindico.yaml` (5) |
| 3 | Eleição: produto aprovado no registro 06, seção 2.1 (17/11/2026), incluindo provas/validadores, conselho por eleição e proprietário por até 30 dias, prorrogável somente mediante validação; desenho técnico/DTOs/revogação e evidências ainda pendentes | `sindico.yaml` (16, 24), `administradora.yaml` |
| 4 | Cancelamento pelo condomínio: atores/motivo/auditoria resolvidos e contratados em 12/11/2026; cadastro de administradoras e lista de condomínios ainda pendentes | `administradora.yaml` (0, 10), `plataforma.yaml` (1) |
| 5 | Ações sem RF ou RN: revogação de procuração, retirada por quem não mora na unidade, portaria acompanhar chamados que abriu, confirmação de leitura de comunicado por funcionários, editar e desativar empresa de manutenção | `morador.yaml` (14), `portaria.yaml` (3, 6, 7), `limpeza.yaml` (4), `sindico.yaml` (25) |
| 6 | Voto presencial de unidade em atraso (RN-VO-16); formato de `quorum_regra`; ciclos de vida de reunião, eleição e candidatura | `sindico.yaml` (13, 14, 15) |
| 7 | Débito oferecido pela fatura do Asaas frente a RN-PG-06 (só crédito); quais dados do morador seguem ao Asaas (LGPD) | `03-integracoes-externas.md` |
| 8 | Catálogos sem definição: categorias de chamado, itens e obrigatoriedade do checklist de vistoria, limite de fotos, motivos de negativa de reclamação, finalidades de cobrança extra, setores da pesquisa | `morador.yaml`, `portaria.yaml`, `limpeza.yaml`, `administradora.yaml` (7, 9), `comum.yaml` (1) |
| 9 | Valor da cobrança extra (por unidade ou total a ratear); a categoria avulsa de fundo de reserva está no item 28 | `administradora.yaml` (6) |
| 10 | Aviso de 30 dias do novo preço (RN-PL-07): canal e texto | `plataforma.yaml` (8) |

**Gateway, integrações e nuvem**

| # | Pendência | Dono |
| --- | --- | --- |
| 11 | Prazos reais de confirmação de boleto e Pix, estados da tentativa de pagamento, validade do QR Pix (prova de conceito no sandbox e piloto) | Produto e engenharia (ADR-002) |
| 12 | KYC da subconta no Asaas, motivo de recusa e como o titular pessoa física aceita o termo (SEG-15); conta principal em CNPJ | Pedro e engenharia (ADR-002) |
| 13 | Chargeback; token do webhook único ou por subconta; formato dos eventos `ACCOUNT_STATUS_*` e campos exatos de `payment`; reenvio do Asaas (a documentação não informa) | Engenharia (ADR-002, `webhooks.yaml`) |
| 14 | Nuvem, região, backup e PITR do piloto com dados reais; RPO e RTO não são atendidos no plano gratuito (revisão obrigatória do ADR-004 antes do piloto) | Pedro (ADR-004, ADR-013) |
| 15 | Saída de dados de e-mail do Brasil pelo Resend (LGPD). **Resolvida em 16/11/2026 a parte do webhook:** fica no contrato, com verificação obrigatória da assinatura do Resend e `401` para assinatura ausente ou inválida; a parte LGPD continua pendente | Pedro (ADR-005) |

**Sincronização offline e portaria**

| # | Pendência | Onde está |
| --- | --- | --- |
| 16 | Fila separada/protegida decidida em 12/11/2026; retenção e acesso após logout ainda requerem desenho. Empate/desvio de relógio, lote e cursor continuam pendentes | `sync.yaml`, MER P-07, ADR-014 |
| 17 | Operações offline sem tipo definido nas RN-OF: entrada por interfone, entrada negada, desfazer, iniciar atendimento, confirmação de divergência; janela do Desfazer na API | `sync.yaml` (4), `portaria.yaml` (0, 12) |
| 18 | Modo de treinamento da portaria (RF-VI-12): como o cliente o aciona; reentradas do mesmo visitante no mesmo dia (MER P-10) | `portaria.yaml` (8, 11) |

**Transversais técnicos (guia da API)**

| # | Pendência | Onde está |
| --- | --- | --- |
| 19 | Limites de taxa (`429`), tempo de guarda da `Idempotency-Key` (decidido em 20/11/2026, E17) e política de versão mínima do app (`426`, `X-App-Version` ausente); decisão de 24/11/2026: `X-App-Version` e versão mínima ficam fora do RM-20, como lacuna | `comum.yaml` (3, 12), `01-guia-da-api.md` |
| 20 | Retenções: quarentena de webhooks (MER P-09), logs, auditoria da plataforma e do suporte, arquivos | `webhooks.yaml` (6), `plataforma.yaml` (7), `comum.yaml` (5) |
| 21 | Arquivos: tempo de expiração dos URLs assinados, tipos de mídia, hash e verificação de vírus | `comum.yaml` (4, 5) |
| 22 | ~~Tolerância controlada a retry legítimo: mecanismo/janela pendentes~~ **Resolvida em 20/11/2026** ([ADR-007](../../03-arquitetura/adr/007-autorizacao-jwt-sem-papeis.md)): reuso único do refresh anterior por 30 s; fora disso, replay revoga a sessão; implementação e prova na fase 2. Rotas sem ID de produto seguem propostas | `comum.yaml` (7, 8, 9, 14), ADR-007 |
| 23 | Exportação assíncrona com acompanhamento/arquivo privado decidida em 12/11/2026; duração, TTL e retenção continuam pendentes | `administradora.yaml`, `sindico.yaml`, `conselho-fiscal.yaml` |
| 24 | Estados sem lista no MER/DER (devolução, divergência de conciliação, exportação, `pedido_lgpd`, `lista_visitantes`, `contrato_locacao`, condomínio, fatura da plataforma) e códigos propostos de erro e de motivo. **Resolvidos em 16/11/2026:** voto repetido (`409` `VOTACAO_VOTO_JA_REGISTRADO`) e transição de estado não permitida (`409` `<MODULO>_ESTADO_INVALIDO`), inclusive os `*_JA_<ESTADO>` e afins que estavam em `422` (seção "Atualização das pendências em 16/11/2026", item 7); os demais códigos e textos seguem Proposta | vários `x-lacunas` |
| 25 | Planilha de pré-cadastro (formato e limite de linhas); campos exatos dos dados bancários; preço e franquia acima de 600 unidades (sob consulta) | `administradora.yaml` (2, 3), `plataforma.yaml` (5) |

**Acrescentadas na correção final**

| # | Pendência | Onde está |
| --- | --- | --- |
| 26 | Granularidade dos horários reserváveis (hora cheia, blocos fixos ou intervalo livre) e horário de funcionamento da área | `morador.yaml` (0) |
| 27 | Consulta da quarentena de eventos do gateway: o MER/DER 4.10 diz que o Admin da plataforma a lê, mas não há ID de produto nem operação | `plataforma.yaml` (2) |
| 28 | **Resolvida em 15/11/2026:** "Fundo de reserva" avulsa (cobrança desligada) tem o código `fundo_reserva` (RN-FI-24, RN-FI-32); "Taxa condominial" avulsa usa `taxa_condominial` | `administradora.yaml` |
| 29 | Módulo `visitantes` ausente para o proprietário não residente em `01-backend.md` 3.3, embora RF-VI-13 e RN-VI-10 deem a ele o cadastro de hóspede de temporada | `proprietario-nao-residente.yaml` (5) |
| 30 | A administradora pode denunciar conteúdo? A RN-RC-13 diz "qualquer usuário"; a matriz do PRD 3 dá "—" a ela em "Denunciar conteúdo ofensivo" | `comum.yaml` (0), PRD 3 |

## Atualização das pendências em 12/11/2026

[Registro das 19 escolhas](../../01-produto/05-decisoes-de-complementacao.md). Itens 2/3/4: moderação e autorização eleitoral/cancelamento resolvidos no aspecto de produto, com operações novas; projeção privada da denúncia e demais temas desses itens continuam pendentes. Itens 16/22: separação fila/cache e direção de tolerância refresh aprovadas, parâmetros/protocolo ainda pendentes. Item 23: processamento assíncrono decidido; duração/TTL continuam abertos. Item 24: exportação ganhou códigos técnicos propostos de acompanhamento, sem fechar ciclos de devolução, LGPD ou fatura. Granularidade diária por categoria aceita, sem ampliar acesso. Não permanecem pendentes igualdade12h, destino da manutenção reaberta, reatribuição por mandato, episódio original, reversão efetiva ou dinheiro tardio; as respectivas validações técnicas/externas continuam exigidas.

Operações acrescentadas: cancelamento condominial por síndico/administradora; lista/decisão de denúncias atribuídas na interface comum; encerramento eleitoral na administradora. Em 12/11 a abertura foi transferida para administradora; esta restrição foi substituída em 13/11 pela sequência de RN-VO-13, contratada na interface comum. Continuam sem autorização implícita o operador LGPD e a criação de denúncia pela administradora. Nenhuma implementação ou PoC foi executada.


## Atualização de autogestão e eleições — 13/11/2026

Regra de produto de 13/11/2026, atualizada em 15/11/2026: ver `docs/01-produto/06-autogestao-e-conducao-eleitoral.md` e RN-PL-08/RN-VO-13. Suporte da plataforma atua somente no plano Gestão + Suporte, inclusive na condução eleitoral; não recebe acesso ao Essencial nem a reclamações e scores em qualquer plano.

**Impacto no contrato:** a condução eleitoral é atendida pelas interfaces de síndico, conselho e comum (e, para administradora e suporte autorizado, pela interface da administradora). A autorização é contextual por condomínio, mandato, ausência/vacância e concessão, e é revalidada em cada leitura e ação; administradora e suporte não são pré-requisito. O proprietário designado recebe somente o escopo daquela eleição, sem gestão, finanças, reclamações ou autoconcessão. A auditoria registra ações, nunca voto individual; resultado só após encerramento. Suporte autorizado em condomínio do plano Essencial recebe `403`.

**Proposta técnica a revisar:** separar modalidade de gestão do plano comercial e manter histórico de vigência; políticas de autorização por ação (Strategy), reutilizando serviços de domínio (Information Expert, baixo acoplamento) nas interfaces de síndico, conselho e comum. Não atribuir o papel Administradora ao síndico para reutilizar DTOs. Persistir concessão eleitoral com condomínio, eleição, proprietário, início/fim, origem da designação e revogação, respeitando até 30 dias e prorrogação somente validada conforme decisão de 17/11/2026. Modelo físico, operação de concessão e campos ainda dependem de validação. Não há banco, migrações ou backend implementados.

**Estado em 17/11/2026:** concessão inicial, ausência/vacância, conselho, proprietário temporário, mandatos e transição têm decisões de produto aprovadas no [registro 06, seção 2.1](../../01-produto/06-autogestao-e-conducao-eleitoral.md). Permanecem desenho de dados/contratos, autorização/RLS, revogação, concorrência e prova dos controles. As operações propostas não implementam por si a dupla aprovação da conta ou a concessão documental; o recorte estrutural precisa revisão antes do uso. Sem aceite de contrato/ADR inteiro.


### Cobertura administrativa da autogestão — proposta de 13/11/2026

82 operações em `/v1/sindico/gestao/` reutilizam parâmetros, corpos e respostas específicos da administradora por referências, mantendo IDs próprios e autorização de síndico/substituto no Essencial autogestão. Cobrem cadastro de unidades, pessoas, funcionários, empresas, áreas, parâmetros, documentos, locação, cobrança, conta recebedora, conciliação e finanças. Não são CRUD genérico. RFs correspondentes mantêm cobertura nas linhas acima. Não incluem contratos completos de concessão inicial, validação da própria autoridade, designação eleitoral ou mandatos/substituições: produto definido em 17/11/2026, desenho estrutural ainda bloqueado para uso dependente. Conselho conserva leitura/comentário/exportação e condução eleitoral nas condições de RN-VO-13; aprovação específica independente da troca de conta na autogestão foi aceita em 17/11/2026 e não concede execução financeira geral; a operação de aprovação ainda exige desenho estrutural. A validação técnica do contrato não aprova automaticamente essas propostas de DTO e autorização.

## Relatórios antecipados para MVP — 14/11/2026

RF-RL-01 a 11 / RN-RL-01 a 08 / US-RL-01 a 03. Seis novas operações da interface administradora cobrem catálogo, consulta, criação/listagem/detalhe de jobs próprios e autorização temporária de download. Não são acessíveis pelo suporte/autogestão por equivalência. Desenho técnico continua proposto; retenção/links, limites, consistência temporal e privacidade de pequenos grupos permanecem pendentes. Exportações financeiras anteriores não mudam de permissão.

## Atualização das pendências em 16/11/2026

Decisões de Pedro de 16/11/2026, registradas em [decisões de complementação](../../01-produto/05-decisoes-de-complementacao.md). Não aceitam o contrato como um todo.

1. **Webhook do Asaas com token inválido responde `401`** (decisão de 08/11/2026, confirmada): token válido sem correlação vai para a quarentena com `200`. Já estava em `openapi/webhooks.yaml` e `02-eventos-e-webhooks.md`; os textos passaram a citar a confirmação.
2. **Webhook do Resend fica no contrato** (`webhookResendReceberEvento`), com verificação obrigatória da assinatura do Resend (esquema Svix já citado) antes de processar; ausente ou inválida responde `401`. Resolve a parte "webhook sem requisito de origem" do item 15; a saída de dados de e-mail do Brasil (LGPD, ADR-005), o algoritmo e a tolerância de relógio continuam a confirmar.
3. **Cancelamento com reembolso: maior ou igual a 12 h antes do início, igualdade incluída** (RN-CA-02). Textos do contrato ajustados (`morador.yaml`, exemplo de `administradora.yaml`, linha RF-RE-04 desta tabela, que agora segue o texto do PRD).
4. **Reserva paga nasce Aguardando pagamento; gratuita nasce Confirmada** (RN-RE-02, RN-RE-03). Exemplos de criação em `morador.yaml`, enum `EstadoReserva` e modelo do guia alinhados.
5. **Códigos de erro:** voto repetido responde `409` `VOTACAO_VOTO_JA_REGISTRADO` (RN-VO-01); transição de estado não permitida responde `409` `<MODULO>_ESTADO_INVALIDO`; `422` fica para regra violada sem conflito de estado. Regra no guia, seção 8. Padronizados `RESERVA_ESTADO_INVALIDO`, `VISITA_ESTADO_INVALIDO`, `ENCOMENDA_ESTADO_INVALIDO` e `CHAMADO_ESTADO_INVALIDO` (`morador.yaml`, `proprietario-nao-residente.yaml`, `sindico.yaml`, `limpeza.yaml`, `portaria.yaml`). **Ficou pendente nesta etapa (resolvida no item 7):** decidir se os códigos `*_JA_<ESTADO>` e afins em `422` (por exemplo, `SOLICITACAO_JA_RESOLVIDA`, `MANDATO_JA_ENCERRADO`, `LANCAMENTO_JA_ESTORNADO`, `VOTACAO_ENCERRADA`, `VISTORIA_NAO_COMPARECIMENTO_EM_ANDAMENTO`) também viram `<MODULO>_ESTADO_INVALIDO` em `409`.
6. **Chaves de regra de área do morador seguem o catálogo de parâmetros (RN 13):** `reserva.antecedencia_min_horas`, `reserva.antecedencia_max_dias`, `reserva.limite_mensal_por_unidade`, `reserva.prazo_cancelamento_reembolso_horas` e `reserva.prazo_pagamento_horas` em `AreaComumMorador.regras` (`morador.yaml`). Administradora, síndico e plataforma já usavam as chaves do catálogo.
7. **Códigos `*_JA_<ESTADO>` e afins padronizados** (decisão de Pedro de 16/11/2026; resolve a pendência do item 5 e completa o item 24 do quadro): os códigos em `422` que descreviam conflito de estado do recurso passaram a `409` `<MODULO>_ESTADO_INVALIDO`, com a mesma `mensagem` (texto Proposta) e a RN de origem citada no `summary` do exemplo. Novos códigos: `VINCULO_ESTADO_INVALIDO`, `SOLICITACAO_ESTADO_INVALIDO`, `CONTRATO_ESTADO_INVALIDO`, `BLOQUEIO_ESTADO_INVALIDO`, `MANDATO_ESTADO_INVALIDO`, `SUBSTITUICAO_ESTADO_INVALIDO`, `COBRANCA_ESTADO_INVALIDO`, `DUPLICIDADE_ESTADO_INVALIDO`, `DIVERGENCIA_ESTADO_INVALIDO`, `LANCAMENTO_ESTADO_INVALIDO`, `MES_FINANCEIRO_ESTADO_INVALIDO`, `RECORRENCIA_ESTADO_INVALIDO` (`administradora.yaml`), `AUTORIZACAO_ESTADO_INVALIDO`, `ACESSO_ESTADO_INVALIDO` (`plataforma.yaml`), `VOTACAO_ESTADO_INVALIDO` (`morador.yaml`, `proprietario-nao-residente.yaml`, `sindico.yaml`), `REUNIAO_ESTADO_INVALIDO` (`sindico.yaml`) e `ENTREGA_ESTADO_INVALIDO` (`morador.yaml`); passaram a usar os já existentes `RESERVA_ESTADO_INVALIDO` (`morador.yaml`, `limpeza.yaml`, `portaria.yaml`), `CHAMADO_ESTADO_INVALIDO` (`morador.yaml`, `sindico.yaml`) e `ENCOMENDA_ESTADO_INVALIDO` (`sindico.yaml`). A lista de códigos substituídos está no guia, seção 8. Ficam em `422`, por serem regra de prazo, horário ou cadastro, ou porque o significado mudaria: `RESERVA_JA_INICIADA`, `RESERVA_PRAZO_DE_PAGAMENTO_VENCIDO`, `LISTA_ENCERRADA_PARA_EDICAO`, `PESQUISA_FECHADA`, `CHAMADO_AVALIACAO_JANELA_ENCERRADA`, `RECURSO_PRAZO_ENCERRADO`, `MES_AINDA_NAO_ENCERRADO`, `RECLAMACAO_DECISAO_BLOQUEADA`, `PROCURACAO_UNIDADE_JA_VOTOU`, `PROCURADOR_JA_REPRESENTA_OUTRA_UNIDADE`, `CONDOMINIO_JA_TEM_ADMINISTRADORA`, `UNIDADE_JA_TEM_MORADOR_HABILITADO`, `UNIDADE_COM_CONTRATO_ATIVO`, `UNIDADE_COM_INQUILINO_ATIVO`, `RECEITA_AVULSA_COM_COBRANCA_ATIVA` e `SOLICITACAO_SEM_CONTRATO_ATIVO`. **Continuam a decidir:** ~~`LANCAMENTO_EM_MES_FECHADO`, `LANCAMENTO_DE_MES_FECHADO_SO_ESTORNA` e `ESTORNO_SO_EM_MES_FECHADO` (dependem do estado do mês, mas o código orienta a ação alternativa, editar ou estornar)~~ (decidido no item 8: ficam em `422`), `ESTORNO_NAO_SE_ESTORNA`, `LISTA_PESSOA_JA_ENTROU`, `VISITANTE_NAO_EDITAVEL` e `LISTA_RESERVA_NAO_CONFIRMADA` (misturam estado com tipo ou prazo); e os códigos de estado que já respondem `409` com nome fora do padrão (`RECLAMACAO_JA_DECIDIDA`, `RECLAMACAO_CONVERSA_JA_INICIADA`, `SUGESTAO_JA_DECIDIDA`, `REUNIAO_JA_ENCERRADA`, `SUBSTITUICAO_JA_ATIVA` e `SUBSTITUICAO_JA_INATIVA` em `sindico.yaml`, `RECURSO_JA_DECIDIDO`, `RECURSO_JA_REGISTRADO`, `CHAMADO_JA_AVALIADO`, `EVENTO_JA_DESFEITO`, `DIVERGENCIA_JA_CONFIRMADA`), que não foram renomeados nesta etapa (resolvidos no item 8, salvo os que lá seguem a decidir).
8. **Códigos de estado em `409` com nome fora do padrão e mês financeiro fechado** (decisão de Pedro de 16/11/2026; resolve a parte final do item 7): os `409` `*_JA_*` que descreviam estado do recurso passaram a `<MODULO>_ESTADO_INVALIDO`, com a mesma `mensagem` (texto Proposta) e "código padronizado em 16/11/2026, antes X" com a RN no `summary` do exemplo: `RECLAMACAO_JA_DECIDIDA` e `RECLAMACAO_CONVERSA_JA_INICIADA` → `RECLAMACAO_ESTADO_INVALIDO` (`sindico.yaml`, `conselho-fiscal.yaml`; RN-RC-04, RN-RC-05), `SUGESTAO_JA_DECIDIDA` → `SUGESTAO_ESTADO_INVALIDO` (RN-CO-05), `REUNIAO_JA_ENCERRADA` → `REUNIAO_ESTADO_INVALIDO` (RN-VO-10), `SUBSTITUICAO_JA_ATIVA` e `SUBSTITUICAO_JA_INATIVA` → `SUBSTITUICAO_ESTADO_INVALIDO` (`sindico.yaml`; RN-CD-12), `RECURSO_JA_DECIDIDO` → `RECURSO_ESTADO_INVALIDO` (`comum.yaml`; RN-RC-07), `EVENTO_JA_DESFEITO` → `VISITA_ESTADO_INVALIDO` (`portaria.yaml`; RN-VI-17) e `DIVERGENCIA_JA_CONFIRMADA` → `DIVERGENCIA_ESTADO_INVALIDO` (`portaria.yaml`; RN-OF-04). `LANCAMENTO_EM_MES_FECHADO`, `LANCAMENTO_DE_MES_FECHADO_SO_ESTORNA` e `ESTORNO_SO_EM_MES_FECHADO` ficam em `422` com os nomes atuais, como exceção documentada no guia, seção 8: dizem ao app qual ação oferecer (editar ou estornar, RN-FI-25, RN-FI-28). **Seguem a decidir, não renomeados:** `RECURSO_JA_REGISTRADO` (`comum.yaml`, `comumCriarRecurso`: unicidade de criação, um recurso por decisão, não estado do recurso), `CHAMADO_JA_AVALIADO` (`morador.yaml`, `moradorAvaliarAtendimento`: unicidade da avaliação por conclusão efetiva, RN-CH-17; a mesma operação já usa `CHAMADO_ESTADO_INVALIDO` para chamado não concluído, e o renome juntaria os dois casos) e `ENCOMENDA_ENTREGA_JA_VINCULADA` (`portaria.yaml`, `portariaRegistrarEncomenda`: vínculo um para um entre encomenda e entrega esperada, mais unicidade que estado). `SAIDA_JA_ENCERRADA_PELA_ROTINA` (`sync.yaml`) é aviso dentro de resposta `200`, não erro, e não entra na regra.

## Complementos de autogestão — 17/11/2026

Escolhas **1C, 2A, 3A, 4A, 5A, 6A, 7A, 8B, 9A, 10A, 11A, 12A, 13A, 14A**, no [registro 06, seção 2.1](../../01-produto/06-autogestao-e-conducao-eleitoral.md). YAML recebe limites descritivos nesta revisão, sem criar operações/DTOs novos. O contrato estrutural continua proposta e não está pronto para implementar os novos controles: faltam representação de comprovantes, aprovação/revisão independente, início/fim programados e prazo/prorrogação eleitoral, transição/revogação e políticas de arquivos/sessões. As operações antigas de conta não autorizam troca unilateral na autogestão; nova aprovação específica de sub/conselho exige contrato próprio a revisar. Baixas/cancelamentos/devoluções manuais exigem motivo, prova, reautenticação e auditoria; preservar devoluções devidas. Sem julgador, aguardar elegível sem punição automática. Somente dados fictícios; nomear operador e responsável/endereço de e-mail técnico antes do primeiro condomínio oficial/disponibilização. Próxima rodada lote 4; nenhum ADR aceito ou MVP liberado. Extensões de produto aguardam o módulo afetado, mantendo escopo vigente.

## Operação de saúde e recorte da primeira entrega — 17/11/2026

Divergência BL-DV-03 da [baseline de escopo do MVP](../../baseline-de-escopo-mvp.md) (seções 7 e 8.1), aplicada por autorização de Pedro em 17/11/2026. A primeira entrega exige que o app alcance a saúde da API (IN-01 A, RM-13), e o contrato não tinha essa operação.

- **Operação nova:** `GET /v1/saude` (`comumConsultarSaude`, tag `saude`, `comum.yaml`), sem autenticação nem cabeçalhos de contexto. `200` devolve só `estado` e `versao`; `503` usa o `Erro503` comum. Nenhum dado de condomínio, usuário, dependência ou configuração. Responder `200` não significa acesso, tenant ou segurança implementados.
- **Operação técnica sem RF:** fica fora da tabela de cobertura RF -> operação; a rastreabilidade é `BL-DV-03`, `IN-01` e `RM-13` no `x-rastreabilidade`.
- **Recorte de geração da primeira entrega:** a saúde mais `comum.yaml` inteiro, só gerado (ADR-015), sem implementar as demais operações de `comum.yaml`. Gerador e versão continuam dependentes de PoC.
- **Contagem:** `comum.yaml` 36 -> 37; total 430 -> 431.
- **Pendência:** o guia (`01-guia-da-api.md`, seção 4) diz que todo caminho de `comum/` fora de `/v1/acesso/*` e `/v1/eu/*` leva `X-Condominio-Id`; `/v1/saude` é exceção ainda não registrada no guia. Resolvida em 18/11/2026: exceção registrada no guia (seção 1 e tabela de cabeçalhos de contexto da seção 3).

## Contrato do RM-21 fixado antes do código — 29/11/2026

Pedro aprovou em 29/11/2026 o inventário de lacunas do contrato de condomínios, unidades e vínculos (opção A em C21-01 a C21-18, exceto C21-09 na opção B, e os ajustes mecânicos C21-20 a C21-28; E9 A). Contagem e tabela de cobertura RF -> operação **não mudam**: nenhuma operação foi criada nem removida; `administradoraEncerrarContratoDeLocacao` e `sindicoAutogestaoEncerrarContratoDeLocacao` já existiam e entram no recorte (C21-03).

- **Substituição do síndico:** forma única para administradora (`/v1/administradora/substituicao*`) e síndico (`/v1/sindico/substituicao*`, fora de `/gestao`), só para ausência programada (`inicio`, `fim_previsto`, estado derivado de `[inicio, fim_previsto)` na leitura, retorno pela desativação, `201` ao ativar nos dois perfis). Emergência e vacância ficam para o RM-22.
- **Respostas de erro:** `Erro403AceitesPendentes` (traz `ACEITES_PENDENTES`, `VINCULO_INVALIDO` e `SEM_PERMISSAO`) em todas as operações de negócio do recorte; `Erro403Gestao` (traz `MODALIDADE_NAO_PERMITE_ACAO`) em `/v1/sindico/gestao/*`; `Idempotency-Key` em todo POST do recorte.
- **Códigos novos, texto Proposta:** `MODALIDADE_NAO_PERMITE_ACAO`, `UNIDADE_IDENTIFICACAO_JA_EXISTE`, `MANDATO_VIGENTE_JA_EXISTE`, `CONTRATO_ATIVO_JA_EXISTE`, `CONTRATO_DATAS_INVALIDAS` e `SUBSTITUICAO_PERIODO_INVALIDO` (guia, seção 8). O texto de `VINCULO_INVALIDO` está aprovado.
- **Resolvida em 25/12/2026 (C21-19, decisão de Pedro):** o bloco é opcional (E2 A); RN-CD-17 e RF-AD-17 foram ajustados.
- **Lacunas de bloco (`x-lacunas` de `administradora.yaml`):** `listarUnidades` não tem valor "sem bloco" no filtro `bloco_id`, e o contrato não define código de erro para unidade sem bloco em condomínio que tem blocos.
- **Data de saída (decisão de Pedro em 25/12/2026, RN-CD-07):** `saida_em` futura é recusada na mudança de morador, sem agendamento. **Lacunas (`x-lacunas` de `administradora.yaml`):** não há código de erro para isso; falta decidir se `encerrado_em` da locação e `desde` da desocupação podem ser futuros (o banco hoje recusa fim de vigência futuro) e como a carência de 7 dias da RN-CD-21 encerra o acesso do inquilino.
- **Geração de tipos:** `packages/shared-types` precisa ser regenerado (E10) e cobre agora `administradora.yaml`, `sindico.yaml`, `morador.yaml` e `proprietario-nao-residente.yaml`; tarefa à parte.
