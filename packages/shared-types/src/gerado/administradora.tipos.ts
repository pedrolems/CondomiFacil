// Gerado por scripts/gerar.mjs a partir dos contratos. Não editar.
export interface paths {
    "/v1/administradora/blocos": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Lista os blocos do condomínio
         * @description Lista blocos (torres ou quadras) do condomínio do contexto (RN-CD-17). Suporte da plataforma usa a mesma rota no plano Gestão + Suporte.
         */
        get: operations["administradoraListarBlocos"];
        put?: never;
        /**
         * Cadastra um bloco
         * @description Cadastra bloco ou quadra; condomínio sem blocos deixa `bloco_id` nulo nas unidades (RN-CD-17).
         */
        post: operations["administradoraCriarBloco"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/administradora/blocos/{bloco_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /**
         * Atualiza um bloco
         * @description Renomeia o bloco (RN-CD-17).
         */
        put: operations["administradoraAtualizarBloco"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/administradora/portarias": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Lista as portarias
         * @description Lista portarias e os blocos que cada uma atende (RN-CD-17).
         */
        get: operations["administradoraListarPortarias"];
        put?: never;
        /**
         * Cadastra uma portaria
         * @description Cada portaria atende todos os blocos ou só os escolhidos (RN-CD-17).
         */
        post: operations["administradoraCriarPortaria"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/administradora/portarias/{portaria_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /**
         * Atualiza uma portaria
         * @description Altera nome e blocos atendidos (RN-CD-17).
         */
        put: operations["administradoraAtualizarPortaria"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/administradora/unidades": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Lista as unidades
         * @description Lista unidades com a situação de ocupação e o morador habilitado (RN-CD-04). Situação de ocupação não é inadimplência.
         */
        get: operations["administradoraListarUnidades"];
        put?: never;
        /**
         * Cadastra uma unidade
         * @description Cadastra apartamento, casa ou sala. O bloco é opcional (`bloco_id` nulo; E2 A, 21/11/2026; RN-CD-17 ajustada em 25/12/2026). A unidade nasce `desocupada`, sem morador habilitado (RN-CD-04, RN-CD-24; decisão de Pedro em 29/11/2026, C21-01); ela passa a ocupada por `administradoraCadastrarContratoDeLocacao` (inquilino) ou por `administradoraRegistrarRetornoDoProprietario` (proprietário representante já pré-cadastrado).
         */
        post: operations["administradoraCriarUnidade"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/administradora/unidades/{unidade_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Detalha uma unidade
         * @description Devolve a unidade com o morador habilitado atual (RN-CD-04).
         */
        get: operations["administradoraObterUnidade"];
        /**
         * Atualiza uma unidade
         * @description Altera bloco, identificação ou fração ideal. Se o corpo trouxer `versao` diferente da atual, responde `409 CONFLITO_DADO_ALTERADO` (outra pessoa alterou antes; C21-12). Identificação repetida no mesmo bloco responde `409 UNIDADE_IDENTIFICACAO_JA_EXISTE`.
         */
        put: operations["administradoraAtualizarUnidade"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/administradora/unidades/{unidade_id}/morador-habilitado": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /**
         * Define o morador habilitado da unidade
         * @description Define o único morador habilitado; a troca fica registrada com data (RN-CD-04). Unidade desocupada não tem morador habilitado (RN-CD-24). Ação auditada (SEG-08). O vínculo precisa ser de proprietário representante residente ou de inquilino da mesma unidade (MER, `habilitacao_unidade`). Dois pedidos simultâneos para a mesma unidade: o segundo responde `409 CONFLITO_DADO_ALTERADO`, porque a restrição física de um único habilitado vale (C21-12).
         */
        put: operations["administradoraDefinirMoradorHabilitado"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/administradora/unidades/{unidade_id}/mudancas-de-morador": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Registra a mudança de um morador
         * @description Desativa o vínculo do morador que sai com a unidade (e com o condomínio, se não restar outro vínculo ou função), mantém o histórico e deixa a unidade com `regularizacao_pendente` até a administradora definir o novo habilitado, sem mudar a situação de ocupação (RN-CD-07, RN-CD-18; decisão de Pedro em 29/11/2026, C21-02 e C21-05). Data de saída futura responde `422 DATA_FUTURA_NAO_PERMITIDA`, sem agendamento (RN-CD-07; decisão de Pedro em 25/12/2026). A conta só deixa de entrar quando não resta nenhum vínculo vigente (RN-CD-05). Dependentes do inquilino saem junto (RN-CD-20). Mudança registrada para um inquilino encerra o contrato de locação na data da saída (ou na do vencimento, se ele veio antes) e corta na hora o acesso dele e dos dependentes: a carência da RN-CD-21 vale só para o fim ou encerramento do contrato de locação (decisão de Pedro em 25/12/2026). `saida_em` anterior a `inicio_contratual` responde `422 CONTRATO_DATAS_INVALIDAS` (decisão de Pedro em 25/12/2026). Reservas futuras, visitas recorrentes e chamados ainda não existem na fase 2: os contadores da resposta são `0` e, quando esses módulos entrarem, a mesma transação os trata (o reembolso passa pelo gateway por outbox, então `reservas_futuras_canceladas` conta cancelamentos, não devoluções pagas; C21-06). Ação auditada (SEG-08).
         */
        post: operations["administradoraRegistrarMudancaDeMorador"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/administradora/unidades/{unidade_id}/desocupacao": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Marca a unidade como desocupada
         * @description Sem morador habilitado: o proprietário vota e paga tudo; ninguém reserva, cadastra visitantes (exceto RN-VI-10) nem abre chamados (RN-CD-24). Ação auditada (SEG-08). Unidade alugada com contrato vigente exige encerrar o contrato antes (`administradoraEncerrarContratoDeLocacao`). Contrato vencido e não encerrado é encerrado pela própria ação, com a data em que venceu; `UNIDADE_COM_CONTRATO_ATIVO` não se aplica a contrato vencido nem a inquilino na carência, que termina naquele momento (RN-CD-21; decisões de Pedro em 25/12/2026).
         */
        post: operations["administradoraMarcarUnidadeDesocupada"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/administradora/unidades/{unidade_id}/retorno-do-proprietario": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Registra o retorno do proprietário à unidade
         * @description O proprietário volta a ser o morador habilitado e inicia novo score pessoal na unidade, sem alterar o histórico anterior nem os scores de outras unidades (RN-CD-25). Ação auditada (SEG-08). É também o caminho para ocupar pela primeira vez uma unidade `desocupada` com o proprietário representante (C21-01). Unidade alugada com contrato vigente exige encerrar o contrato antes (`administradoraEncerrarContratoDeLocacao`). Contrato vencido e não encerrado é encerrado pela própria ação, com a data em que venceu; `UNIDADE_COM_INQUILINO_ATIVO` não se aplica por causa de contrato vencido nem de inquilino na carência, que termina naquele momento (RN-CD-21; decisões de Pedro em 25/12/2026).
         */
        post: operations["administradoraRegistrarRetornoDoProprietario"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/administradora/vinculos": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Lista as pessoas com vínculo no condomínio
         * @description Consulta moradores, funcionários e demais vínculos do condomínio; base do pré-cadastro e das mudanças (RN-CD-01). Devolve só vínculos vigentes; quem saiu não aparece, e o histórico fica no banco (decisão de Pedro em 26/12/2026).
         */
        get: operations["administradoraListarVinculos"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/administradora/pre-cadastros": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Pré-cadastra uma pessoa
         * @description Ninguém se cadastra sozinho: a administradora (ou o suporte no plano Gestão + Suporte) pré-cadastra moradores, funcionários, síndico, subsíndico e conselho fiscal (RN-CD-01). A pessoa recebe o código de primeiro acesso por e-mail (RN-CD-02). Para `tipo` `morador`, `tipo_vinculo` e `unidade_id` são obrigatórios (`400` sem eles); inquilino só entra por `administradoraCadastrarContratoDeLocacao`. `setor` é obrigatório para `tipo` `funcionario` (`400` sem ele) e é gravado em minúsculas (Proposta, 26/12/2026). Proprietário representante já vigente na unidade, pessoa já vinculada à unidade ou funcionário já cadastrado respondem `409 CONFLITO_DADO_ALTERADO` (Proposta, 26/12/2026). `empresa_nome` só vale para `tipo` `funcionario` e marca o terceirizado (RN-CD-09); preenchido em outro tipo responde `400`. Com a unidade ocupada por outro morador habilitado, o proprietário representante não habilitado entra com `tipo` `proprietario_nao_residente`, e a pessoa pode ser pré-cadastrada como dependente; `tipo` `morador` com `tipo_vinculo` `proprietario_representante` responde `422 UNIDADE_JA_TEM_MORADOR_HABILITADO` (Proposta, 26/12/2026); o habilitado muda só por mudança de morador ou retorno (RN-CD-04). Durante a carência não se pré-cadastra outro morador responsável na unidade: antes é preciso desocupar, cadastrar novo contrato ou registrar o retorno do proprietário (`422 UNIDADE_JA_TEM_MORADOR_HABILITADO`, RN-CD-21). O dependente do proprietário só tem acesso de morador enquanto o proprietário residir na unidade, e não se pré-cadastra dependente de proprietário que não reside nela (`422 VINCULO_PROPRIETARIO_NAO_RESIDENTE`, código aprovado por Pedro em 26/12/2026; RN-CD-19, RN-CD-24; decisões de Pedro em 25/12/2026). O pré-cadastro procura a conta pelo e-mail exato (normalizado) e a cria se não existir; conta existente é reaproveitada sem alterar nome nem outro dado dela (RN-CD-01). Durante a carência do inquilino, dá para pré-cadastrar o proprietário, tenha ou não conta no app, sem torná-lo morador responsável (RN-CD-21; decisões de Pedro em 26/12/2026).
         */
        post: operations["administradoraPreCadastrarPessoa"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/administradora/funcionarios": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Lista os funcionários
         * @description Lista funcionários próprios e terceirizados (campo `empresa_nome`, RN-CD-09). Só os ativos, como na lista de vínculos; não aparecem quem foi desligado nem conta anonimizada (D24; Proposta). O score dos funcionários fica em `GET /v1/score` com `escopo=funcionarios` (`comum.yaml`).
         */
        get: operations["administradoraListarFuncionarios"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/administradora/funcionarios/{funcionario_id}/desligamento": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Desliga um funcionário
         * @description Os chamados abertos dele voltam à fila do setor e as notas da pesquisa ficam no histórico (RN-CD-08). Ação auditada (SEG-08). Na fase 2 não há chamados: `chamados_devolvidos_a_fila` é `0` até o módulo de chamados entrar (C21-06). `desligado_em` futuro responde `422 DATA_FUTURA_NAO_PERMITIDA`, sem agendamento (RN-CD-08; decisão de Pedro em 25/12/2026).
         */
        post: operations["administradoraDesligarFuncionario"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/administradora/solicitacoes-de-cadastro": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Lista as solicitações de cadastro
         * @description Fila de pedidos (RN-CD-06, RN-CD-23); nesta fase só há pedidos do síndico. Atendida pela administradora ou, no Gestão + Suporte, pelo suporte. Pedido atendido conta como solicitação no Gestão + Suporte; recusado não conta (RN-PL-03). Na autogestão responde `403 MODALIDADE_NAO_PERMITE_ACAO` (RN-PL-08).
         */
        get: operations["administradoraListarSolicitacoesDeCadastro"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/administradora/solicitacoes-de-cadastro/{solicitacao_id}/atendimento": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Atende uma solicitação
         * @description Marca o pedido como concluída depois do cadastro feito; sem corpo (decisão de Pedro de 28/12/2026); o síndico vê o resultado na lista, sem notificação nesta fase (RF-AD-03). Conta na franquia do Gestão + Suporte (RN-PL-03). Quem enviou a solicitação não a decide (`403 SOLICITACAO_PROPRIA`). Decisão única. Repetir a `Idempotency-Key` não repete o efeito e devolve o estado atual (decisão de Pedro de 28/12/2026). Na autogestão responde `403 MODALIDADE_NAO_PERMITE_ACAO` (RN-PL-08).
         */
        post: operations["administradoraAtenderSolicitacaoDeCadastro"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/administradora/solicitacoes-de-cadastro/{solicitacao_id}/recusa": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Recusa uma solicitação
         * @description Recusa com motivo obrigatório; o síndico vê o motivo na lista, sem notificação nesta fase, e o pedido não conta na franquia (RF-AD-03, RN-PL-03). Quem enviou a solicitação não a decide (`403 SOLICITACAO_PROPRIA`). Decisão única. Repetir a `Idempotency-Key` não repete o efeito e devolve o estado atual (decisão de Pedro de 28/12/2026). Na autogestão responde `403 MODALIDADE_NAO_PERMITE_ACAO` (RN-PL-08).
         */
        post: operations["administradoraRecusarSolicitacaoDeCadastro"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/administradora/contratos-de-locacao": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Lista os contratos de locação
         * @description Contratos com as datas vigentes da última versão; o aviso de fim do contrato é do sistema (RN-CD-21).
         */
        get: operations["administradoraListarContratosDeLocacao"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/administradora/unidades/{unidade_id}/contratos-de-locacao": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Cadastra o inquilino com o contrato de locação
         * @description O inquilino passa a ser o morador habilitado e o proprietário vira não residente; sem data de fim, o prazo é indeterminado; dependentes saem junto (RN-CD-20). Ação auditada (SEG-08). `inicio_contratual` e `fim_contratual` são datas no fuso do condomínio; `fim_contratual` é inclusivo na API e guardado como fim exclusivo (início do dia seguinte), na convenção `[inicio, fim)` de E3 (C21-13). Novo contrato durante a carência do inquilino anterior (RN-CD-21) encerra a carência naquele momento. Contrato anterior vencido e não encerrado é encerrado pela própria ação, com a data em que venceu; `CONTRATO_ATIVO_JA_EXISTE` não se aplica por causa dele nem de inquilino na carência (decisões de Pedro em 25/12/2026). Esta operação não responde `UNIDADE_JA_TEM_MORADOR_HABILITADO`: o proprietário residente vira não residente (RN-CD-20). Pessoa já vinculada à unidade responde `409 CONFLITO_DADO_ALTERADO` (Proposta, 26/12/2026). Recusas do cadastro, sem gravar nada (decisão de Pedro em 27/12/2026): `inicio_contratual` posterior a hoje responde `422 DATA_FUTURA_NAO_PERMITIDA` (RN-CD-20); `fim_contratual` anterior a hoje responde `422 CONTRATO_DATAS_INVALIDAS`; mais de 20 pessoas (inquilino e até 19 `dependentes`) responde `400`, sem contar no limite de taxa. Começar ou terminar hoje é aceito; hoje é a data no fuso do condomínio. Cadastro errado se corrige com a mudança de morador, que corta o acesso na hora.
         */
        post: operations["administradoraCadastrarContratoDeLocacao"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/administradora/contratos-de-locacao/{contrato_id}/renovacao": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Renova o contrato de locação
         * @description Registra nova versão com a nova data de fim, sem apagar a anterior; limites de reserva e visitas recorrentes passam a seguir a nova data (RN-CD-21, RN-CD-22). Ação auditada (SEG-08). Contrato vencido pode ser renovado dentro da carência; vencida a carência responde `409 CONTRATO_ESTADO_INVALIDO` e é preciso cadastrar um contrato novo (decisão de Pedro em 25/12/2026). Contrato já encerrado não se renova, nem durante a carência (`409 CONTRATO_ESTADO_INVALIDO`); nova `fim_contratual` no passado responde `422 CONTRATO_DATAS_INVALIDAS` (decisões de Pedro em 25/12/2026).
         */
        post: operations["administradoraRenovarContratoDeLocacao"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/administradora/contratos-de-locacao/{contrato_id}/encerramento": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Encerra o contrato de locação
         * @description Encerra o contrato no dia ou depois: `encerrado_em` futuro responde `422 DATA_FUTURA_NAO_PERMITIDA` (decisão de Pedro em 25/12/2026; o `fim_contratual` pode ser futuro). O inquilino e os dependentes entram até o fim do 7º dia (`locacao.carencia_fim_contrato_dias`) após o encerramento ou o `fim_contratual` vigente, o que vier primeiro, no fuso do condomínio, e depois são recusados (registrar o encerramento com atraso não amplia nem reabre o acesso); na fase 2 isso é calculado na hora do acesso, sem rotina (RN-CD-21). Desocupar, cadastrar novo contrato ou registrar o retorno do proprietário durante a carência a encerra naquele momento. Sem rotina na fase 2, a saída do inquilino depois da carência (fim do vínculo e da habilitação e situação `desocupada`) é gravada na próxima ação sobre a unidade, com a data do fim da carência (decisões de Pedro em 25/12/2026). `encerrado_em` anterior a `inicio_contratual` responde `422 CONTRATO_DATAS_INVALIDAS`. Ação auditada (SEG-08). Entra no recorte do RM-21 (C21-03, 29/11/2026): é a condição de `administradoraMarcarUnidadeDesocupada` e de `administradoraRegistrarRetornoDoProprietario` em unidade alugada com contrato vigente; contrato vencido não precisa ser encerrado antes (RN-CD-21).
         */
        post: operations["administradoraEncerrarContratoDeLocacao"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/administradora/mandatos": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Lista os mandatos
         * @description Mandatos de síndico, subsíndico e conselho fiscal, vigentes, passados e futuros (RN-VO-15). Ordem: início mais recente primeiro (`inicio` e `id`, decrescentes; Proposta).
         */
        get: operations["administradoraListarMandatos"];
        put?: never;
        /**
         * Registra um mandato
         * @description Registra início e fim do mandato; bloqueia síndico e subsíndico da mesma unidade (RN-CD-10, RN-VO-04). Síndico profissional não tem unidade nem regra de reeleição (RN-VO-06). Ação auditada (SEG-08). `vinculo_condominio_id` é um vínculo em aberto deste condomínio. `unidade_referencia_id` é obrigatória para `sindico_morador` e `subsindico` e opcional para `conselho_fiscal`; quando enviada, a pessoa precisa ter vínculo em aberto com a unidade (RN-SC-02). Fora disso, `400` no campo. Síndico profissional com unidade: `422 MANDATO_PROFISSIONAL_SEM_UNIDADE`. `inicio` pode ser passado ou futuro (D30); `fim`, se enviado, é maior que `inicio`, senão `400`. Sobrepondo o período de outro mandato de síndico, de subsíndico ou do mesmo conselheiro, responde `409 MANDATO_VIGENTE_JA_EXISTE` (C21-12).
         */
        post: operations["administradoraRegistrarMandato"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/administradora/mandatos/{mandato_id}/encerramento": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Encerra um mandato antes do prazo
         * @description Renúncia, destituição ou desligamento do síndico profissional. Com administradora, o subsíndico vigente passa na hora a ter as funções do síndico, até começar um novo mandato de síndico (RN-CD-13, D29); sem subsíndico, aplica-se a sequência de condução eleitoral em qualquer plano de RN-CD-13/RN-VO-13. `fim` futuro: `422 DATA_FUTURA_NAO_PERMITIDA` (D30); em mandato iniciado, `fim` anterior a `inicio`: `400`. Encerrar um mandato que ainda não começou o cancela: grava `fim` igual a `inicio`, qualquer que seja o `fim` válido enviado; ele nunca passa a valer e fica no histórico com o motivo (D31). Quem fica sem outro vínculo nem função perde o vínculo com o condomínio. Encerrar mandato de síndico ou de subsíndico encerra, na mesma ação, as substituições agendadas ou vigentes ligadas a ele, na data do encerramento do mandato; se quem encerra é o subsíndico beneficiário de uma delas, `403 SEM_PERMISSAO` (RN-CD-12, RN-CD-28). Ação auditada (SEG-08).
         */
        post: operations["administradoraEncerrarMandato"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/administradora/substituicao": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Consulta a substituição do síndico
         * @description Devolve a substituição agendada ou vigente, ou `substituicao` nulo, com o estado derivado de `[inicio, fim_previsto)` na leitura (RN-CD-12). `subsindico_disponivel` é falso sem subsíndico com mandato vigente.
         */
        get: operations["administradoraObterSubstituicao"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/administradora/substituicao/ativacao": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Ativa a substituição do síndico pelo subsíndico
         * @description Registra a ausência programada do síndico, com início e fim previsto, e dá ao subsíndico todas as funções de síndico, exceto ativar e desativar a substituição (RN-CD-12, RN-CD-28). A forma é única para administradora e síndico (C21-07, 29/11/2026). O estado é derivado de `[inicio, fim_previsto)` na leitura, sem rotina agendada: `agendada` antes do início, `vigente` dentro do período e `encerrada` depois do fim previsto ou do retorno registrado. O titular registra a própria ausência em qualquer modalidade, inclusive com administradora, como exceção à RN-CD-06 apoiada em RN-CD-12 e RF-AD-13; a administradora também pode registrá-la por esta rota, salvo se for o próprio subsíndico beneficiário (`403 SEM_PERMISSAO`, RN-CD-28). `inicio` informado vale de hoje em diante: qualquer horário de hoje, no fuso do condomínio, ou data futura; dia anterior responde `400` em `inicio` (D33, decisão de Pedro em 27/12/2026). `fim_previsto` já passado, ou posterior ao fim registrado do mandato do síndico ou do subsíndico (a ausência não passa do mandato), responde `400` no campo (D34). Emergência e vacância (comprovação e dois representantes independentes) não estão aqui: ficam em `x-lacunas` para o RM-22. Ação registrada no histórico e auditada (SEG-08).
         */
        post: operations["administradoraAtivarSubstituicao"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/administradora/substituicao/desativacao": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Desativa a substituição do síndico
         * @description Registra o retorno do síndico: encerra a substituição vigente na hora (`fim` recebe o instante do retorno) ou cancela a agendada. Pode ser feita a qualquer momento por quem tem o poder de ativar, nunca pelo subsíndico (RN-CD-12, RN-CD-28). Havendo vigente e agendada, encerra a vigente e a resposta mostra a próxima agendada. Registrada no histórico e auditada (SEG-08).
         */
        post: operations["administradoraDesativarSubstituicao"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        /**
         * Format: uuid
         * @description Identificador UUID. Todo identificador da API é UUID (Proposta).
         * @example 3f6c1a52-8b1e-4d3a-9a0e-5c1d2b7e9f10
         */
        Uuid: string;
        BlocoAdministradora: {
            id: components["schemas"]["Uuid"];
            /** @example Torre A */
            nome: string;
        };
        /**
         * @description Bloco de paginação por cursor opaco devolvido em toda lista (Proposta).
         * @example {
         *       "proximo_cursor": "eyJpZCI6IjNmNmMxYTUyIn0",
         *       "tem_mais": true
         *     }
         */
        Paginacao: {
            /**
             * @description Cursor opaco para pedir a próxima página em `?cursor=`. Nulo quando `tem_mais` é falso.
             * @example eyJpZCI6IjNmNmMxYTUyIn0
             */
            proximo_cursor: string | null;
            /** @description Indica se há mais itens depois desta página. */
            tem_mais: boolean;
        };
        /**
         * @description Formato único de erro (Proposta; `01-backend.md` 4.5). O texto de `mensagem` é o que o
         *     cliente pode mostrar ao usuário; os valores de `codigo` estão no guia, seção 8. O erro nunca
         *     devolve corpo de reclamação, avaliação ou voto (ADR-010).
         */
        Erro: {
            /**
             * @description Código estável em `SNAKE_MAIUSCULO`, definido em `shared-types`. O cliente decide por ele, não pela mensagem.
             * @example SESSAO_EXPIRADA
             */
            codigo: string;
            /** @description Texto em português do Brasil, pronto para exibição. */
            mensagem: string;
            /** @description Detalhes por campo ou por regra, quando houver (entrada inválida, faixa de parâmetro). */
            detalhes?: {
                /** @description Nome do campo do corpo ou do parâmetro, em `snake_case`. */
                campo?: string;
                mensagem: string;
                codigo?: string;
            }[];
            /**
             * @description Mesmo valor do cabeçalho `X-Request-Id` da resposta. Serve para suporte e para o Sentry.
             * @example req_01JD9ZQ3K8M2T7V5W0X4Y6A1BC
             */
            request_id: string;
        };
        BlocoEntradaAdministradora: {
            /**
             * @description Nome do bloco (torre ou quadra).
             * @example Torre A
             */
            nome: string;
        };
        PortariaAdministradora: {
            id: components["schemas"]["Uuid"];
            /** @example Portaria Principal */
            nome: string;
            /**
             * @description Quando verdadeiro, a portaria atende todos os blocos.
             * @example true
             */
            atende_todos_blocos: boolean;
            /** @description Blocos que a portaria atende; vazio quando atende todos. */
            blocos_ids: components["schemas"]["Uuid"][];
        };
        PortariaEntradaAdministradora: {
            /** @example Portaria Torre B */
            nome: string;
            /** @example false */
            atende_todos_blocos: boolean;
            /** @description Obrigatório (ao menos um) quando `atende_todos_blocos` é falso. */
            blocos_ids?: components["schemas"]["Uuid"][];
        };
        UnidadeAdministradora: {
            id: components["schemas"]["Uuid"];
            bloco_id?: components["schemas"]["Uuid"] | null;
            /** @example Apto 101 */
            identificacao: string;
            /**
             * @description Fração ideal, positiva quando usada na cobrança.
             * @example 0.0125
             */
            fracao_ideal?: number | null;
            /**
             * @description Situação de ocupação. Os nomes oficiais são "alugada" e "desocupada" (RN-CD-20, RN-CD-24); o código do proprietário residente é Proposta.
             * @example alugada
             * @enum {string}
             */
            situacao_ocupacao: "residida_pelo_proprietario" | "alugada" | "desocupada";
            /**
             * @description Unidade ocupada que ficou sem morador habilitado (mudança de morador ou exclusão de conta, RN-CD-07, RN-CD-18) e aguarda a administradora definir o substituto; diferente de `desocupada` (RN-CD-24). Ausente é falso (MER `unidade.regularizacao_pendente`; decisão de 29/11/2026, C21-02).
             * @example false
             */
            regularizacao_pendente?: boolean;
            morador_habilitado?: components["schemas"]["MoradorHabilitadoAdministradora"] | null;
            /**
             * @description Versão da unidade para o controle de concorrência do `PUT` (C21-12).
             * @example 3
             */
            versao?: number;
        };
        MoradorHabilitadoAdministradora: {
            vinculo_unidade_id: components["schemas"]["Uuid"];
            vinculo_condominio_id?: components["schemas"]["Uuid"];
            /** @example Ana Souza */
            nome: string;
            /**
             * @description Tipo do vínculo na unidade (MER `vinculo_unidade.tipo`; enum único `proprietario_representante|inquilino|dependente` em todo o contrato, C21-04). O habilitado nunca é dependente.
             * @example proprietario_representante
             * @enum {string}
             */
            tipo: "proprietario_representante" | "inquilino";
            inicio: components["schemas"]["DataHora"];
        };
        /**
         * Format: date-time
         * @description Data e hora em ISO 8601 com deslocamento de fuso (Proposta).
         * @example 2026-11-10T14:30:00-03:00
         */
        DataHora: string;
        /** @description Dados da unidade. A unidade nasce `desocupada` (C21-01). `bloco_id` nulo é válido (E2 A). */
        UnidadeEntradaAdministradora: {
            bloco_id?: components["schemas"]["Uuid"] | null;
            /** @example Apto 102 */
            identificacao: string;
            /** @example 0.0125 */
            fracao_ideal?: number | null;
            /**
             * @description Versão lida da unidade; no `PUT`, se enviada e diferente da atual, `409 CONFLITO_DADO_ALTERADO` (C21-12).
             * @example 3
             */
            versao?: number;
        };
        DefinirMoradorHabilitadoAdministradora: {
            /** @description Vínculo de proprietário residente ou de inquilino da mesma unidade. */
            vinculo_unidade_id: components["schemas"]["Uuid"];
            inicio?: components["schemas"]["DataHora"];
        };
        MudancaMoradorEntradaAdministradora: {
            /** @description Vínculo do morador que sai. */
            vinculo_unidade_id: components["schemas"]["Uuid"];
            /** @description Momento da saída já ocorrida. Data futura é recusada (`422 DATA_FUTURA_NAO_PERMITIDA`); não há agendamento (RN-CD-07). */
            saida_em: components["schemas"]["DataHora"];
            /**
             * @description Lista fechada, opcional (a auditoria não se apaga, por isso não há texto livre): `venda_do_imovel` (Venda do imóvel), `mudanca_de_endereco` (Mudança de endereço), `fim_da_locacao` (Fim da locação), `cadastro_errado` (Cadastro errado), `outro` (Outro).
             * @example venda_do_imovel
             * @enum {string|null}
             */
            motivo?: "venda_do_imovel" | "mudanca_de_endereco" | "fim_da_locacao" | "cadastro_errado" | "outro" | null;
        };
        MudancaMoradorAdministradora: {
            unidade_id: components["schemas"]["Uuid"];
            /**
             * @description Verdadeiro quando o vínculo com a unidade foi desativado (e o vínculo com o condomínio, se não restou outro vínculo ou função). Não desativa a conta (RN-CD-05; C21-05).
             * @example true
             */
            acesso_desativado: boolean;
            /**
             * @description Canceladas com reembolso integral (RN-CD-07); `0` na fase 2, sem módulo de reservas (C21-06).
             * @example 2
             */
            reservas_futuras_canceladas: number;
            /**
             * @description `0` na fase 2, sem módulo de visitantes (C21-06).
             * @example 1
             */
            visitas_recorrentes_encerradas: number;
            /**
             * @description Verdadeiro sempre que a unidade fica sem morador habilitado, inclusive desocupada (Proposta, 26/12/2026). Até a administradora definir o novo habilitado, a unidade ocupada fica com `regularizacao_pendente` (RN-CD-04, RN-CD-18).
             * @example true
             */
            unidade_sem_morador_habilitado: boolean;
        };
        DesocuparUnidadeAdministradora: {
            desde: components["schemas"]["DataHora"];
        };
        RetornoProprietarioAdministradora: {
            /** @description Vínculo de propriedade que passa a morador. */
            vinculo_unidade_id: components["schemas"]["Uuid"];
            inicio?: components["schemas"]["DataHora"];
        };
        VinculoAdministradora: {
            /** @description Identificador do vínculo com o condomínio (`vinculo_condominio`). */
            id: components["schemas"]["Uuid"];
            usuario_id?: components["schemas"]["Uuid"];
            /** @example Ana Souza */
            nome: string;
            /**
             * Format: email
             * @example ana.souza@exemplo.com.br
             */
            email: string;
            /** @description Funções vigentes; valores usados: `morador`, `proprietario_nao_residente`, `funcionario`, `sindico`, `subsindico`, `conselho_fiscal` (Proposta, 26/12/2026). */
            funcoes?: string[];
            inicio: components["schemas"]["DataHora"];
            fim?: components["schemas"]["DataHora"] | null;
            /** @description Vínculos da pessoa com unidades que ainda não foram encerrados (vazio para quem não tem unidade). Não equivale a acesso vigente; inquilino e dependentes além da carência do contrato não aparecem. */
            unidades: components["schemas"]["VinculoDeUnidadeAdministradora"][];
        };
        VinculoDeUnidadeAdministradora: {
            /** @description Identificador do vínculo da pessoa com a unidade (`vinculo_unidade`). */
            vinculo_unidade_id: components["schemas"]["Uuid"];
            unidade_id: components["schemas"]["Uuid"];
            /** @example 101 */
            identificacao: string;
            /** @example Bloco A */
            bloco_nome: string | null;
            /** @enum {string} */
            tipo_vinculo: "proprietario_representante" | "inquilino" | "dependente";
        };
        PreCadastroAdministradora: {
            /** @example Ana Souza */
            nome: string;
            /**
             * Format: email
             * @example ana.souza@exemplo.com.br
             */
            email: string;
            /**
             * @description Tipo de pessoa pré-cadastrada, conforme RF-AD-01 e US-AD-09 (códigos Proposta). Síndico e subsíndico recebem o mandato em `/mandatos`.
             * @example morador
             * @enum {string}
             */
            tipo: "morador" | "proprietario_nao_residente" | "funcionario" | "sindico" | "subsindico" | "conselho_fiscal";
            unidade_id?: components["schemas"]["Uuid"] | null;
            /**
             * @description Obrigatório quando `tipo` é `morador` (C21-04): `proprietario_representante` (só o representante, RN-CD-26) ou `dependente`. Inquilino entra só pelo contrato de locação (RN-CD-20).
             * @example proprietario_representante
             * @enum {string|null}
             */
            tipo_vinculo?: "proprietario_representante" | "dependente" | null;
            /** @description Para `dependente`: vínculo da unidade do morador responsável (proprietário representante ou inquilino); os dependentes do inquilino saem junto com ele (RN-CD-20). */
            responsavel_vinculo_unidade_id?: components["schemas"]["Uuid"] | null;
            /**
             * @description Obrigatório quando `tipo` é `funcionario` (`400` sem ele); gravado em minúsculas (Proposta, 26/12/2026).
             * @example limpeza
             */
            setor?: string | null;
            /** @description Só para funcionário terceirizado: preenchido marca o terceirizado (RN-CD-09); com `tipo` diferente de `funcionario`, `400`. */
            empresa_nome?: string | null;
        };
        FuncionarioAdministradora: {
            id: components["schemas"]["Uuid"];
            vinculo_condominio_id?: components["schemas"]["Uuid"];
            /** @example Carlos Lima */
            nome: string;
            /** @example portaria */
            setor: string;
            /** @example Vigilância Exemplo Ltda */
            empresa_nome?: string | null;
            admitido_em: components["schemas"]["Data"];
            desligado_em?: components["schemas"]["Data"] | null;
        };
        /**
         * Format: date
         * @description Data em ISO 8601, sem hora (`aaaa-mm-dd`). Nos textos de interface vale dd/mm/aaaa.
         * @example 2026-11-10
         */
        Data: string;
        DesligarFuncionarioEntradaAdministradora: {
            /** @description Data no fuso do condomínio (C21-13), hoje ou passada; futura é recusada (`422 DATA_FUTURA_NAO_PERMITIDA`, RN-CD-08). */
            desligado_em: components["schemas"]["Data"];
            /**
             * @description Lista fechada, opcional (a auditoria não se apaga, por isso não há texto livre): `pedido_do_funcionario` (Pedido do funcionário), `dispensa` (Dispensa), `fim_do_contrato_com_a_empresa` (Fim do contrato com a empresa), `cadastro_errado` (Cadastro errado), `outro` (Outro).
             * @example pedido_do_funcionario
             * @enum {string|null}
             */
            motivo?: "pedido_do_funcionario" | "dispensa" | "fim_do_contrato_com_a_empresa" | "cadastro_errado" | "outro" | null;
        };
        DesligamentoFuncionarioAdministradora: {
            funcionario: components["schemas"]["FuncionarioAdministradora"];
            /**
             * @description Chamados abertos que voltam à fila do setor (RN-CD-08); `0` na fase 2, sem módulo de chamados (C21-06).
             * @example 1
             */
            chamados_devolvidos_a_fila: number;
        };
        SolicitacaoCadastroAdministradora: {
            id: components["schemas"]["Uuid"];
            /**
             * @description Tipo do pedido (códigos Proposta; RF-AD-02 e RN-CD-23).
             * @example cadastro
             */
            tipo: components["schemas"]["TipoSolicitacao"];
            solicitante: {
                /** @example Marta Rocha */
                nome: string;
                /** @example sindico */
                papel: string;
            };
            unidade_id?: components["schemas"]["Uuid"] | null;
            /** @example Cadastrar nova moradora do Apto 101. */
            descricao: string;
            /**
             * @description Estado da fila (RF-AD-02).
             * @example pendente
             * @enum {string}
             */
            estado: "pendente" | "concluida" | "recusada";
            enviada_em: components["schemas"]["DataHora"];
            atendida_em?: components["schemas"]["DataHora"] | null;
            motivo_recusa?: string | null;
            /** @example false */
            importacao_inicial?: boolean;
        };
        /**
         * @description Tipo de solicitação da fila atendida pela administradora (RF-AD-02; RN-CD-23). Enum único
         *     (15/11/2026), união dos valores antes espalhados por perfil, com sinônimos unificados.
         *     O síndico envia `cadastro`, `alteracao`, `remocao` (e `cobranca_extra`, nome Proposto); o
         *     proprietário não residente envia só `cadastro_inquilino`, `renovacao_inquilino` e
         *     `encerramento_inquilino`; outro valor para o perfil responde `422`.
         * @example cadastro
         * @enum {string}
         */
        TipoSolicitacao: "cadastro" | "alteracao" | "remocao" | "cadastro_inquilino" | "renovacao_inquilino" | "encerramento_inquilino" | "cobranca_extra";
        RecusarSolicitacaoEntradaAdministradora: {
            /**
             * @description Motivo obrigatório, visível ao síndico na lista (RF-AD-03; limite decidido por Pedro em 28/12/2026).
             * @example Documento do contrato ilegível.
             */
            motivo: string;
        };
        ContratoLocacaoAdministradora: {
            id: components["schemas"]["Uuid"];
            unidade_id: components["schemas"]["Uuid"];
            inquilino_vinculo_id?: components["schemas"]["Uuid"];
            /** @example João Alves */
            inquilino_nome: string;
            inicio_contratual: components["schemas"]["Data"];
            /** @description Nulo significa prazo indeterminado (RN-CD-20). Data inclusiva no fuso do condomínio (C21-13). */
            fim_contratual?: components["schemas"]["Data"] | null;
            /**
             * @description Número da última versão (`versao_locacao`).
             * @example 1
             */
            versao_numero: number;
            /** @description Data no fuso do condomínio, inclusiva, hoje ou passada (RN-CD-21). Grava-se o menor entre o início do dia seguinte e o instante atual, porque o banco recusa instante futuro; na leitura, a data é a do instante imediatamente anterior. */
            encerrado_em?: components["schemas"]["Data"] | null;
        };
        ContratoLocacaoEntradaAdministradora: {
            inquilino: {
                /** @example João Alves */
                nome: string;
                /**
                 * Format: email
                 * @example joao.alves@exemplo.com.br
                 */
                email: string;
            };
            /** @description Data no fuso do condomínio (C21-13). Hoje ou passada; futura responde `422 DATA_FUTURA_NAO_PERMITIDA` (RN-CD-20; decisão de Pedro em 27/12/2026). */
            inicio_contratual: components["schemas"]["Data"];
            /** @description Data no fuso do condomínio, inclusiva na API e guardada como fim exclusivo (`[inicio, fim)`, E3); nula é prazo indeterminado (RN-CD-20). Não pode ser anterior a `inicio_contratual` nem, no cadastro, a hoje (`422 CONTRATO_DATAS_INVALIDAS`; decisão de Pedro em 27/12/2026). */
            fim_contratual?: components["schemas"]["Data"] | null;
            /** @description Dependentes do inquilino; saem junto com ele (RN-CD-20). No máximo 19, 20 pessoas com o inquilino; acima disso responde `400` (decisão de Pedro em 27/12/2026). */
            dependentes?: {
                /** @example João Alves */
                nome: string;
                /**
                 * Format: email
                 * @example joao.alves@exemplo.com.br
                 */
                email: string;
            }[];
        };
        RenovarContratoEntradaAdministradora: {
            /** @description Nova data de fim; nulo para prazo indeterminado. */
            fim_contratual: components["schemas"]["Data"] | null;
        };
        EncerrarContratoEntradaAdministradora: {
            /** @description Data no fuso do condomínio, inclusiva, hoje ou passada (RN-CD-21). Grava-se o menor entre o início do dia seguinte e o instante atual, porque o banco recusa instante futuro; na leitura, a data é a do instante imediatamente anterior. */
            encerrado_em: components["schemas"]["Data"];
            /**
             * @description Lista fechada, opcional (a auditoria não se apaga, por isso não há texto livre): `fim_do_prazo` (Fim do prazo), `saida_antecipada` (Saída antecipada), `acordo_entre_as_partes` (Acordo entre as partes), `outro` (Outro).
             * @example fim_do_prazo
             * @enum {string|null}
             */
            motivo?: "fim_do_prazo" | "saida_antecipada" | "acordo_entre_as_partes" | "outro" | null;
        };
        MandatoAdministradora: {
            id: components["schemas"]["Uuid"];
            vinculo_condominio_id: components["schemas"]["Uuid"];
            /** @example Marta Rocha */
            nome: string;
            /**
             * @example sindico_morador
             * @enum {string}
             */
            funcao: "sindico_morador" | "sindico_profissional" | "subsindico" | "conselho_fiscal";
            unidade_referencia_id?: components["schemas"]["Uuid"] | null;
            inicio: components["schemas"]["DataHora"];
            fim?: components["schemas"]["DataHora"] | null;
            encerramento_motivo?: string | null;
        };
        MandatoEntradaAdministradora: {
            vinculo_condominio_id: components["schemas"]["Uuid"];
            /**
             * @example sindico_morador
             * @enum {string}
             */
            funcao: "sindico_morador" | "sindico_profissional" | "subsindico" | "conselho_fiscal";
            /** @description Unidade do mandato: obrigatória para `sindico_morador` e `subsindico`, opcional para `conselho_fiscal`, com vínculo em aberto da pessoa; fora disso, `400` (C21-27). Nula para o profissional; se enviada, `422 MANDATO_PROFISSIONAL_SEM_UNIDADE` (RN-SC-02, RN-VO-06). */
            unidade_referencia_id?: components["schemas"]["Uuid"] | null;
            inicio: components["schemas"]["DataHora"];
            fim?: components["schemas"]["DataHora"] | null;
        };
        EncerrarMandatoEntradaAdministradora: {
            fim: components["schemas"]["DataHora"];
            /**
             * @description Motivo do encerramento antes do prazo (códigos Proposta; RF-AD-11, RF-AD-12).
             * @example renuncia
             * @enum {string}
             */
            encerramento_motivo: "renuncia" | "destituicao" | "desligamento_profissional";
        };
        EncerramentoMandatoAdministradora: {
            mandato: components["schemas"]["MandatoAdministradora"];
            /**
             * @description O encerrado é de síndico, já tinha começado e há subsíndico vigente, que assume até a nova eleição (RN-CD-13); com administradora, na hora (D29).
             * @example true
             */
            subsindico_assume: boolean;
            /**
             * @description O encerrado é de síndico, já tinha começado e não há subsíndico vigente. Sem subsíndico, a condução eleitoral segue conselho fiscal e, sem este, proprietário designado; administradora também pode conduzir, e o suporte autorizado só no Gestão + Suporte (RN-CD-13, RN-VO-13).
             * @example false
             */
            alerta_sem_subsindico: boolean;
        };
        SubstituicaoAdministradora: {
            /**
             * @description Verdadeiro só quando há substituição `vigente` agora.
             * @example true
             */
            ativa: boolean;
            /**
             * @description Sem subsíndico com mandato vigente a substituição é indisponível (UF 4.4).
             * @example true
             */
            subsindico_disponivel: boolean;
            substituicao: {
                id: components["schemas"]["Uuid"];
                /**
                 * @description Derivado de `[inicio, fim_previsto)` e do retorno registrado, na leitura, sem rotina agendada (RN-CD-12; códigos Proposta).
                 * @example vigente
                 * @enum {string}
                 */
                estado: "agendada" | "vigente" | "encerrada";
                mandato_sindico_id: components["schemas"]["Uuid"];
                mandato_subsindico_id: components["schemas"]["Uuid"];
                /** @description Subsíndico que passa a ter as funções de síndico (RN-CD-28). */
                beneficiario: {
                    vinculo_condominio_id: components["schemas"]["Uuid"];
                    /** @example Carlos Menezes */
                    nome: string;
                };
                inicio: components["schemas"]["DataHora"];
                fim_previsto: components["schemas"]["DataHora"];
                /** @description Instante do retorno registrado pela desativação; nulo enquanto não houve retorno. */
                fim?: components["schemas"]["DataHora"] | null;
                ativado_por: {
                    /** @example Paula Dias */
                    nome: string;
                };
                /**
                 * @description Lista fechada, opcional (a auditoria não se apaga, por isso não há texto livre): `ferias` (Férias), `viagem` (Viagem), `afastamento_temporario` (Afastamento temporário), `outro` (Outro).
                 * @example ferias
                 * @enum {string|null}
                 */
                motivo?: "ferias" | "viagem" | "afastamento_temporario" | "outro" | null;
            } | null;
        };
        /** @description Ausência programada do síndico (RN-CD-12); emergência e vacância ficam para o RM-22. */
        SubstituicaoEntradaAdministradora: {
            /** @description Início da substituição; omitido, vale o instante do pedido. Aceita qualquer horário de hoje, no fuso do condomínio, ou data futura; dia anterior responde `400` neste campo (D33). */
            inicio?: components["schemas"]["DataHora"];
            /** @description Fim previsto da ausência, posterior ao início (`422 SUBSTITUICAO_PERIODO_INVALIDO`). */
            fim_previsto: components["schemas"]["DataHora"];
            /**
             * @description Lista fechada, opcional (a auditoria não se apaga, por isso não há texto livre): `ferias` (Férias), `viagem` (Viagem), `afastamento_temporario` (Afastamento temporário), `outro` (Outro).
             * @example ferias
             * @enum {string|null}
             */
            motivo?: "ferias" | "viagem" | "afastamento_temporario" | "outro" | null;
        };
        /** @description Retorno do síndico (RN-CD-12). */
        DesativarSubstituicaoEntradaAdministradora: Record<string, never>;
    };
    responses: {
        /** @description Sessão expirada, inválida ou revogada. O cliente volta ao login e depois à tela onde estava (UF 15). */
        Erro401: {
            headers: {
                "X-Request-Id": components["headers"]["XRequestId"];
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["Erro"];
            };
        };
        /** @description 403 das rotas de negócio (decisão de Pedro em 29/11/2026, C21-10). A ordem das checagens é autenticação, aceites pendentes, contexto e papel (guia, seção 3): há aceite de documento pendente (`ACEITES_PENDENTES`, RN-CD-03), ou o usuário não tem vínculo com o condomínio ou a unidade (`VINCULO_INVALIDO`, E8, corpo idêntico para existente e inexistente), ou não tem permissão para o papel efetivo (`SEM_PERMISSAO`). Ficam liberados do guard de aceites `/v1/acesso/*`, `/v1/eu` (perfil e tema), `/v1/eu/sessoes*`, `/v1/eu/senha` e a saúde. */
        Erro403AceitesPendentes: {
            headers: {
                "X-Request-Id": components["headers"]["XRequestId"];
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["Erro"];
            };
        };
        /** @description Versão do app abaixo do mínimo (guard de versão, Proposta). O cliente mostra o link para a loja (UF 15). */
        Erro426: {
            headers: {
                "X-Request-Id": components["headers"]["XRequestId"];
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["Erro"];
            };
        };
        /** @description Limite de taxa excedido. Traz `Retry-After`. Os valores dos limites são lacuna. */
        Erro429: {
            headers: {
                "X-Request-Id": components["headers"]["XRequestId"];
                "Retry-After": components["headers"]["RetryAfter"];
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["Erro"];
            };
        };
        /** @description Erro do servidor. Enviado ao Sentry com dados filtrados. */
        Erro500: {
            headers: {
                "X-Request-Id": components["headers"]["XRequestId"];
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["Erro"];
            };
        };
        /** @description Serviço indisponível (manutenção, dependência fora do ar). */
        Erro503: {
            headers: {
                "X-Request-Id": components["headers"]["XRequestId"];
                "Retry-After": components["headers"]["RetryAfter"];
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["Erro"];
            };
        };
        /** @description Entrada inválida (validação pelo Ajv gerado do contrato). Corpo ou parâmetro fora do esquema. */
        Erro400: {
            headers: {
                "X-Request-Id": components["headers"]["XRequestId"];
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["Erro"];
            };
        };
        /**
         * @description Recurso não encontrado. Recurso de outro condomínio também responde `404`, indistinguível de
         *     "não existe", nunca `403` que confirme a existência (arquitetura 4.11).
         */
        Erro404: {
            headers: {
                "X-Request-Id": components["headers"]["XRequestId"];
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["Erro"];
            };
        };
        /** @description 403 da fila: autogestão, papel sem permissão, aceite pendente ou sem vínculo. */
        Erro403FilaDeSolicitacoes: {
            headers: {
                "X-Request-Id": components["headers"]["XRequestId"];
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["Erro"];
            };
        };
        /** @description 403 ao decidir: os da fila e o de quem enviou o pedido. */
        Erro403Solicitacao: {
            headers: {
                "X-Request-Id": components["headers"]["XRequestId"];
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["Erro"];
            };
        };
    };
    parameters: {
        /**
         * @description **Proposta.** Condomínio ativo da requisição. Obrigatório nas operações que o declaram;
         *     não vale para `/v1/acesso/*` nem para `/v1/eu/*` (guia, seção 3). A API valida que o usuário tem vínculo válido com ele;
         *     senão responde `403` (guard de contexto). Recurso de outro condomínio responde `404`.
         *     Corpo idêntico (`VINCULO_INVALIDO`) para condomínio existente e inexistente (E8).
         */
        CondominioId: components["schemas"]["Uuid"];
        /**
         * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
         *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
         *     falta também (lacuna).
         */
        AppVersion: string;
        /** @description Itens por página. Padrão 20, máximo 100 (Proposta). */
        Limite: number;
        /** @description Cursor opaco devolvido em `paginacao.proximo_cursor`. Não interpretar nem montar. */
        Cursor: string;
        /** @description Chave de idempotência por requisição, opcional, nos POST que cobram, reservam ou alteram estado (E17, 20/11/2026; no recorte do RM-21, todo POST de cadastro e de estado, C21-14, 29/11/2026). Tabela por condomínio, usuário e chave, com hash do corpo e guarda de 24 h. Repetir a mesma chave com o mesmo corpo devolve a resposta original sem repetir o efeito; corpo diferente com a mesma chave responde `422 CHAVE_DE_IDEMPOTENCIA_REUTILIZADA`. Resposta de erro não é guardada. `PUT` é idempotente por natureza e não usa a chave. */
        IdempotencyKey: string;
    };
    requestBodies: never;
    headers: {
        /** @description Identificador da requisição, devolvido em toda resposta (Proposta). Igual a `request_id` do corpo de erro. */
        XRequestId: string;
        /** @description Segundos inteiros, arredondados para cima e nunca 0, até a próxima tentativa, nas respostas `429` (e `503`, quando houver). Os valores de limite de taxa são lacuna. */
        RetryAfter: number;
    };
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    administradoraListarBlocos: {
        parameters: {
            query?: {
                /** @description Itens por página. Padrão 20, máximo 100 (Proposta). */
                limite?: components["parameters"]["Limite"];
                /** @description Cursor opaco devolvido em `paginacao.proximo_cursor`. Não interpretar nem montar. */
                cursor?: components["parameters"]["Cursor"];
            };
            header: {
                /**
                 * @description **Proposta.** Condomínio ativo da requisição. Obrigatório nas operações que o declaram;
                 *     não vale para `/v1/acesso/*` nem para `/v1/eu/*` (guia, seção 3). A API valida que o usuário tem vínculo válido com ele;
                 *     senão responde `403` (guard de contexto). Recurso de outro condomínio responde `404`.
                 *     Corpo idêntico (`VINCULO_INVALIDO`) para condomínio existente e inexistente (E8).
                 */
                "X-Condominio-Id": components["parameters"]["CondominioId"];
                /**
                 * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
                 *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
                 *     falta também (lacuna).
                 */
                "X-App-Version"?: components["parameters"]["AppVersion"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Página de resultados. */
            200: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "dados": [
                     *         {
                     *           "id": "0000000b-0000-4000-8000-00000000000b",
                     *           "nome": "Torre A"
                     *         }
                     *       ],
                     *       "paginacao": {
                     *         "proximo_cursor": null,
                     *         "tem_mais": false
                     *       }
                     *     }
                     */
                    "application/json": {
                        dados: components["schemas"]["BlocoAdministradora"][];
                        paginacao: components["schemas"]["Paginacao"];
                    };
                };
            };
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403AceitesPendentes"];
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    administradoraCriarBloco: {
        parameters: {
            query?: never;
            header: {
                /**
                 * @description **Proposta.** Condomínio ativo da requisição. Obrigatório nas operações que o declaram;
                 *     não vale para `/v1/acesso/*` nem para `/v1/eu/*` (guia, seção 3). A API valida que o usuário tem vínculo válido com ele;
                 *     senão responde `403` (guard de contexto). Recurso de outro condomínio responde `404`.
                 *     Corpo idêntico (`VINCULO_INVALIDO`) para condomínio existente e inexistente (E8).
                 */
                "X-Condominio-Id": components["parameters"]["CondominioId"];
                /**
                 * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
                 *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
                 *     falta também (lacuna).
                 */
                "X-App-Version"?: components["parameters"]["AppVersion"];
                /** @description Chave de idempotência por requisição, opcional, nos POST que cobram, reservam ou alteram estado (E17, 20/11/2026; no recorte do RM-21, todo POST de cadastro e de estado, C21-14, 29/11/2026). Tabela por condomínio, usuário e chave, com hash do corpo e guarda de 24 h. Repetir a mesma chave com o mesmo corpo devolve a resposta original sem repetir o efeito; corpo diferente com a mesma chave responde `422 CHAVE_DE_IDEMPOTENCIA_REUTILIZADA`. Resposta de erro não é guardada. `PUT` é idempotente por natureza e não usa a chave. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "nome": "Torre A"
                 *     }
                 */
                "application/json": components["schemas"]["BlocoEntradaAdministradora"];
            };
        };
        responses: {
            /** @description Bloco criado. */
            201: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "0000000b-0000-4000-8000-00000000000b",
                     *       "nome": "Torre A"
                     *     }
                     */
                    "application/json": components["schemas"]["BlocoAdministradora"];
                };
            };
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403AceitesPendentes"];
            /** @description Conflito de estado ou de dado. */
            409: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            /** @description Regra de negócio violada. */
            422: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    administradoraAtualizarBloco: {
        parameters: {
            query?: never;
            header: {
                /**
                 * @description **Proposta.** Condomínio ativo da requisição. Obrigatório nas operações que o declaram;
                 *     não vale para `/v1/acesso/*` nem para `/v1/eu/*` (guia, seção 3). A API valida que o usuário tem vínculo válido com ele;
                 *     senão responde `403` (guard de contexto). Recurso de outro condomínio responde `404`.
                 *     Corpo idêntico (`VINCULO_INVALIDO`) para condomínio existente e inexistente (E8).
                 */
                "X-Condominio-Id": components["parameters"]["CondominioId"];
                /**
                 * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
                 *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
                 *     falta também (lacuna).
                 */
                "X-App-Version"?: components["parameters"]["AppVersion"];
            };
            path: {
                /** @description Identificador do bloco. */
                bloco_id: components["schemas"]["Uuid"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "nome": "Torre A"
                 *     }
                 */
                "application/json": components["schemas"]["BlocoEntradaAdministradora"];
            };
        };
        responses: {
            /** @description Bloco atualizado. */
            200: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "0000000b-0000-4000-8000-00000000000b",
                     *       "nome": "Torre A"
                     *     }
                     */
                    "application/json": components["schemas"]["BlocoAdministradora"];
                };
            };
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403AceitesPendentes"];
            404: components["responses"]["Erro404"];
            /** @description Conflito de estado ou de dado. */
            409: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    administradoraListarPortarias: {
        parameters: {
            query?: {
                /** @description Itens por página. Padrão 20, máximo 100 (Proposta). */
                limite?: components["parameters"]["Limite"];
                /** @description Cursor opaco devolvido em `paginacao.proximo_cursor`. Não interpretar nem montar. */
                cursor?: components["parameters"]["Cursor"];
            };
            header: {
                /**
                 * @description **Proposta.** Condomínio ativo da requisição. Obrigatório nas operações que o declaram;
                 *     não vale para `/v1/acesso/*` nem para `/v1/eu/*` (guia, seção 3). A API valida que o usuário tem vínculo válido com ele;
                 *     senão responde `403` (guard de contexto). Recurso de outro condomínio responde `404`.
                 *     Corpo idêntico (`VINCULO_INVALIDO`) para condomínio existente e inexistente (E8).
                 */
                "X-Condominio-Id": components["parameters"]["CondominioId"];
                /**
                 * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
                 *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
                 *     falta também (lacuna).
                 */
                "X-App-Version"?: components["parameters"]["AppVersion"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Página de resultados. */
            200: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "dados": [
                     *         {
                     *           "id": "00000015-0000-4000-8000-000000000015",
                     *           "nome": "Portaria Principal",
                     *           "atende_todos_blocos": false,
                     *           "blocos_ids": [
                     *             "0000000b-0000-4000-8000-00000000000b"
                     *           ]
                     *         }
                     *       ],
                     *       "paginacao": {
                     *         "proximo_cursor": null,
                     *         "tem_mais": false
                     *       }
                     *     }
                     */
                    "application/json": {
                        dados: components["schemas"]["PortariaAdministradora"][];
                        paginacao: components["schemas"]["Paginacao"];
                    };
                };
            };
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403AceitesPendentes"];
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    administradoraCriarPortaria: {
        parameters: {
            query?: never;
            header: {
                /**
                 * @description **Proposta.** Condomínio ativo da requisição. Obrigatório nas operações que o declaram;
                 *     não vale para `/v1/acesso/*` nem para `/v1/eu/*` (guia, seção 3). A API valida que o usuário tem vínculo válido com ele;
                 *     senão responde `403` (guard de contexto). Recurso de outro condomínio responde `404`.
                 *     Corpo idêntico (`VINCULO_INVALIDO`) para condomínio existente e inexistente (E8).
                 */
                "X-Condominio-Id": components["parameters"]["CondominioId"];
                /**
                 * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
                 *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
                 *     falta também (lacuna).
                 */
                "X-App-Version"?: components["parameters"]["AppVersion"];
                /** @description Chave de idempotência por requisição, opcional, nos POST que cobram, reservam ou alteram estado (E17, 20/11/2026; no recorte do RM-21, todo POST de cadastro e de estado, C21-14, 29/11/2026). Tabela por condomínio, usuário e chave, com hash do corpo e guarda de 24 h. Repetir a mesma chave com o mesmo corpo devolve a resposta original sem repetir o efeito; corpo diferente com a mesma chave responde `422 CHAVE_DE_IDEMPOTENCIA_REUTILIZADA`. Resposta de erro não é guardada. `PUT` é idempotente por natureza e não usa a chave. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "nome": "Portaria Principal",
                 *       "atende_todos_blocos": false,
                 *       "blocos_ids": [
                 *         "0000000b-0000-4000-8000-00000000000b"
                 *       ]
                 *     }
                 */
                "application/json": components["schemas"]["PortariaEntradaAdministradora"];
            };
        };
        responses: {
            /** @description Portaria criada. */
            201: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "00000015-0000-4000-8000-000000000015",
                     *       "nome": "Portaria Principal",
                     *       "atende_todos_blocos": false,
                     *       "blocos_ids": [
                     *         "0000000b-0000-4000-8000-00000000000b"
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["PortariaAdministradora"];
                };
            };
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403AceitesPendentes"];
            /** @description Regra de negócio violada. */
            422: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    administradoraAtualizarPortaria: {
        parameters: {
            query?: never;
            header: {
                /**
                 * @description **Proposta.** Condomínio ativo da requisição. Obrigatório nas operações que o declaram;
                 *     não vale para `/v1/acesso/*` nem para `/v1/eu/*` (guia, seção 3). A API valida que o usuário tem vínculo válido com ele;
                 *     senão responde `403` (guard de contexto). Recurso de outro condomínio responde `404`.
                 *     Corpo idêntico (`VINCULO_INVALIDO`) para condomínio existente e inexistente (E8).
                 */
                "X-Condominio-Id": components["parameters"]["CondominioId"];
                /**
                 * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
                 *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
                 *     falta também (lacuna).
                 */
                "X-App-Version"?: components["parameters"]["AppVersion"];
            };
            path: {
                /** @description Identificador da portaria. */
                portaria_id: components["schemas"]["Uuid"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "nome": "Portaria Principal",
                 *       "atende_todos_blocos": true,
                 *       "blocos_ids": []
                 *     }
                 */
                "application/json": components["schemas"]["PortariaEntradaAdministradora"];
            };
        };
        responses: {
            /** @description Portaria atualizada. */
            200: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "00000015-0000-4000-8000-000000000015",
                     *       "nome": "Portaria Principal",
                     *       "atende_todos_blocos": false,
                     *       "blocos_ids": [
                     *         "0000000b-0000-4000-8000-00000000000b"
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["PortariaAdministradora"];
                };
            };
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403AceitesPendentes"];
            404: components["responses"]["Erro404"];
            /** @description Regra de negócio violada. */
            422: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    administradoraListarUnidades: {
        parameters: {
            query?: {
                /** @description Itens por página. Padrão 20, máximo 100 (Proposta). */
                limite?: components["parameters"]["Limite"];
                /** @description Cursor opaco devolvido em `paginacao.proximo_cursor`. Não interpretar nem montar. */
                cursor?: components["parameters"]["Cursor"];
                /** @description Filtra por bloco. Não combina com `sem_bloco` (`400`). */
                bloco_id?: components["schemas"]["Uuid"];
                /**
                 * @description Um ou mais valores, separados por vírgula.
                 * @example [
                 *       "alugada"
                 *     ]
                 */
                situacao_ocupacao?: ("residida_pelo_proprietario" | "alugada" | "desocupada")[];
                /** @description Texto livre na identificação da unidade. */
                busca?: string;
                /** @description Ordenação. Padrão `identificacao`. */
                ordenar?: "identificacao" | "-identificacao";
                /** @description Quando verdadeiro, traz só as unidades sem bloco. Junto com `bloco_id`, `400`. */
                sem_bloco?: boolean;
            };
            header: {
                /**
                 * @description **Proposta.** Condomínio ativo da requisição. Obrigatório nas operações que o declaram;
                 *     não vale para `/v1/acesso/*` nem para `/v1/eu/*` (guia, seção 3). A API valida que o usuário tem vínculo válido com ele;
                 *     senão responde `403` (guard de contexto). Recurso de outro condomínio responde `404`.
                 *     Corpo idêntico (`VINCULO_INVALIDO`) para condomínio existente e inexistente (E8).
                 */
                "X-Condominio-Id": components["parameters"]["CondominioId"];
                /**
                 * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
                 *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
                 *     falta também (lacuna).
                 */
                "X-App-Version"?: components["parameters"]["AppVersion"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Página de resultados. */
            200: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "dados": [
                     *         {
                     *           "id": "0000001f-0000-4000-8000-00000000001f",
                     *           "bloco_id": "0000000b-0000-4000-8000-00000000000b",
                     *           "identificacao": "Apto 101",
                     *           "fracao_ideal": 0.0125,
                     *           "situacao_ocupacao": "alugada",
                     *           "morador_habilitado": {
                     *             "vinculo_unidade_id": "00000029-0000-4000-8000-000000000029",
                     *             "vinculo_condominio_id": "0000002a-0000-4000-8000-00000000002a",
                     *             "nome": "João Alves",
                     *             "tipo": "inquilino",
                     *             "inicio": "2026-03-01T00:00:00-03:00"
                     *           }
                     *         }
                     *       ],
                     *       "paginacao": {
                     *         "proximo_cursor": null,
                     *         "tem_mais": false
                     *       }
                     *     }
                     */
                    "application/json": {
                        dados: components["schemas"]["UnidadeAdministradora"][];
                        paginacao: components["schemas"]["Paginacao"];
                    };
                };
            };
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403AceitesPendentes"];
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    administradoraCriarUnidade: {
        parameters: {
            query?: never;
            header: {
                /**
                 * @description **Proposta.** Condomínio ativo da requisição. Obrigatório nas operações que o declaram;
                 *     não vale para `/v1/acesso/*` nem para `/v1/eu/*` (guia, seção 3). A API valida que o usuário tem vínculo válido com ele;
                 *     senão responde `403` (guard de contexto). Recurso de outro condomínio responde `404`.
                 *     Corpo idêntico (`VINCULO_INVALIDO`) para condomínio existente e inexistente (E8).
                 */
                "X-Condominio-Id": components["parameters"]["CondominioId"];
                /**
                 * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
                 *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
                 *     falta também (lacuna).
                 */
                "X-App-Version"?: components["parameters"]["AppVersion"];
                /** @description Chave de idempotência por requisição, opcional, nos POST que cobram, reservam ou alteram estado (E17, 20/11/2026; no recorte do RM-21, todo POST de cadastro e de estado, C21-14, 29/11/2026). Tabela por condomínio, usuário e chave, com hash do corpo e guarda de 24 h. Repetir a mesma chave com o mesmo corpo devolve a resposta original sem repetir o efeito; corpo diferente com a mesma chave responde `422 CHAVE_DE_IDEMPOTENCIA_REUTILIZADA`. Resposta de erro não é guardada. `PUT` é idempotente por natureza e não usa a chave. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "bloco_id": "0000000b-0000-4000-8000-00000000000b",
                 *       "identificacao": "Apto 102",
                 *       "fracao_ideal": 0.0125
                 *     }
                 */
                "application/json": components["schemas"]["UnidadeEntradaAdministradora"];
            };
        };
        responses: {
            /** @description Unidade criada. */
            201: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "0000001f-0000-4000-8000-00000000001f",
                     *       "bloco_id": "0000000b-0000-4000-8000-00000000000b",
                     *       "identificacao": "Apto 102",
                     *       "fracao_ideal": 0.0125,
                     *       "situacao_ocupacao": "desocupada",
                     *       "morador_habilitado": null
                     *     }
                     */
                    "application/json": components["schemas"]["UnidadeAdministradora"];
                };
            };
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403AceitesPendentes"];
            /** @description Conflito de estado ou de dado. */
            409: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            /** @description Regra de negócio violada. */
            422: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    administradoraObterUnidade: {
        parameters: {
            query?: never;
            header: {
                /**
                 * @description **Proposta.** Condomínio ativo da requisição. Obrigatório nas operações que o declaram;
                 *     não vale para `/v1/acesso/*` nem para `/v1/eu/*` (guia, seção 3). A API valida que o usuário tem vínculo válido com ele;
                 *     senão responde `403` (guard de contexto). Recurso de outro condomínio responde `404`.
                 *     Corpo idêntico (`VINCULO_INVALIDO`) para condomínio existente e inexistente (E8).
                 */
                "X-Condominio-Id": components["parameters"]["CondominioId"];
                /**
                 * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
                 *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
                 *     falta também (lacuna).
                 */
                "X-App-Version"?: components["parameters"]["AppVersion"];
            };
            path: {
                /** @description Identificador da unidade. */
                unidade_id: components["schemas"]["Uuid"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Unidade. */
            200: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "0000001f-0000-4000-8000-00000000001f",
                     *       "bloco_id": "0000000b-0000-4000-8000-00000000000b",
                     *       "identificacao": "Apto 101",
                     *       "fracao_ideal": 0.0125,
                     *       "situacao_ocupacao": "alugada",
                     *       "morador_habilitado": {
                     *         "vinculo_unidade_id": "00000029-0000-4000-8000-000000000029",
                     *         "vinculo_condominio_id": "0000002a-0000-4000-8000-00000000002a",
                     *         "nome": "João Alves",
                     *         "tipo": "inquilino",
                     *         "inicio": "2026-03-01T00:00:00-03:00"
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["UnidadeAdministradora"];
                };
            };
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403AceitesPendentes"];
            404: components["responses"]["Erro404"];
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    administradoraAtualizarUnidade: {
        parameters: {
            query?: never;
            header: {
                /**
                 * @description **Proposta.** Condomínio ativo da requisição. Obrigatório nas operações que o declaram;
                 *     não vale para `/v1/acesso/*` nem para `/v1/eu/*` (guia, seção 3). A API valida que o usuário tem vínculo válido com ele;
                 *     senão responde `403` (guard de contexto). Recurso de outro condomínio responde `404`.
                 *     Corpo idêntico (`VINCULO_INVALIDO`) para condomínio existente e inexistente (E8).
                 */
                "X-Condominio-Id": components["parameters"]["CondominioId"];
                /**
                 * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
                 *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
                 *     falta também (lacuna).
                 */
                "X-App-Version"?: components["parameters"]["AppVersion"];
            };
            path: {
                /** @description Identificador da unidade. */
                unidade_id: components["schemas"]["Uuid"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "bloco_id": "0000000b-0000-4000-8000-00000000000b",
                 *       "identificacao": "Apto 101",
                 *       "fracao_ideal": 0.0125
                 *     }
                 */
                "application/json": components["schemas"]["UnidadeEntradaAdministradora"];
            };
        };
        responses: {
            /** @description Unidade atualizada. */
            200: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "0000001f-0000-4000-8000-00000000001f",
                     *       "bloco_id": "0000000b-0000-4000-8000-00000000000b",
                     *       "identificacao": "Apto 101",
                     *       "fracao_ideal": 0.0125,
                     *       "situacao_ocupacao": "alugada",
                     *       "morador_habilitado": {
                     *         "vinculo_unidade_id": "00000029-0000-4000-8000-000000000029",
                     *         "vinculo_condominio_id": "0000002a-0000-4000-8000-00000000002a",
                     *         "nome": "João Alves",
                     *         "tipo": "inquilino",
                     *         "inicio": "2026-03-01T00:00:00-03:00"
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["UnidadeAdministradora"];
                };
            };
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403AceitesPendentes"];
            404: components["responses"]["Erro404"];
            /** @description Conflito de estado ou de dado. */
            409: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            /** @description Regra de negócio violada. */
            422: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    administradoraDefinirMoradorHabilitado: {
        parameters: {
            query?: never;
            header: {
                /**
                 * @description **Proposta.** Condomínio ativo da requisição. Obrigatório nas operações que o declaram;
                 *     não vale para `/v1/acesso/*` nem para `/v1/eu/*` (guia, seção 3). A API valida que o usuário tem vínculo válido com ele;
                 *     senão responde `403` (guard de contexto). Recurso de outro condomínio responde `404`.
                 *     Corpo idêntico (`VINCULO_INVALIDO`) para condomínio existente e inexistente (E8).
                 */
                "X-Condominio-Id": components["parameters"]["CondominioId"];
                /**
                 * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
                 *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
                 *     falta também (lacuna).
                 */
                "X-App-Version"?: components["parameters"]["AppVersion"];
            };
            path: {
                /** @description Identificador da unidade. */
                unidade_id: components["schemas"]["Uuid"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "vinculo_unidade_id": "00000029-0000-4000-8000-000000000029",
                 *       "inicio": "2026-11-10T00:00:00-03:00"
                 *     }
                 */
                "application/json": components["schemas"]["DefinirMoradorHabilitadoAdministradora"];
            };
        };
        responses: {
            /** @description Unidade com o novo morador habilitado. */
            200: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "0000001f-0000-4000-8000-00000000001f",
                     *       "bloco_id": "0000000b-0000-4000-8000-00000000000b",
                     *       "identificacao": "Apto 101",
                     *       "fracao_ideal": 0.0125,
                     *       "situacao_ocupacao": "alugada",
                     *       "morador_habilitado": {
                     *         "vinculo_unidade_id": "00000029-0000-4000-8000-000000000029",
                     *         "vinculo_condominio_id": "0000002a-0000-4000-8000-00000000002a",
                     *         "nome": "João Alves",
                     *         "tipo": "inquilino",
                     *         "inicio": "2026-03-01T00:00:00-03:00"
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["UnidadeAdministradora"];
                };
            };
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403AceitesPendentes"];
            404: components["responses"]["Erro404"];
            /** @description Conflito de estado ou de dado. */
            409: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            /** @description Regra de negócio violada. */
            422: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    administradoraRegistrarMudancaDeMorador: {
        parameters: {
            query?: never;
            header: {
                /**
                 * @description **Proposta.** Condomínio ativo da requisição. Obrigatório nas operações que o declaram;
                 *     não vale para `/v1/acesso/*` nem para `/v1/eu/*` (guia, seção 3). A API valida que o usuário tem vínculo válido com ele;
                 *     senão responde `403` (guard de contexto). Recurso de outro condomínio responde `404`.
                 *     Corpo idêntico (`VINCULO_INVALIDO`) para condomínio existente e inexistente (E8).
                 */
                "X-Condominio-Id": components["parameters"]["CondominioId"];
                /**
                 * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
                 *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
                 *     falta também (lacuna).
                 */
                "X-App-Version"?: components["parameters"]["AppVersion"];
                /** @description Chave de idempotência por requisição, opcional, nos POST que cobram, reservam ou alteram estado (E17, 20/11/2026; no recorte do RM-21, todo POST de cadastro e de estado, C21-14, 29/11/2026). Tabela por condomínio, usuário e chave, com hash do corpo e guarda de 24 h. Repetir a mesma chave com o mesmo corpo devolve a resposta original sem repetir o efeito; corpo diferente com a mesma chave responde `422 CHAVE_DE_IDEMPOTENCIA_REUTILIZADA`. Resposta de erro não é guardada. `PUT` é idempotente por natureza e não usa a chave. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path: {
                /** @description Identificador da unidade. */
                unidade_id: components["schemas"]["Uuid"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "vinculo_unidade_id": "00000029-0000-4000-8000-000000000029",
                 *       "saida_em": "2026-11-30T00:00:00-03:00",
                 *       "motivo": "fim_da_locacao"
                 *     }
                 */
                "application/json": components["schemas"]["MudancaMoradorEntradaAdministradora"];
            };
        };
        responses: {
            /** @description Mudança registrada. */
            201: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "unidade_id": "0000001f-0000-4000-8000-00000000001f",
                     *       "acesso_desativado": true,
                     *       "reservas_futuras_canceladas": 2,
                     *       "visitas_recorrentes_encerradas": 1,
                     *       "unidade_sem_morador_habilitado": true
                     *     }
                     */
                    "application/json": components["schemas"]["MudancaMoradorAdministradora"];
                };
            };
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403AceitesPendentes"];
            404: components["responses"]["Erro404"];
            /** @description Transição de estado não permitida (decisão de 16/11/2026, guia seção 8). */
            409: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            /** @description Regra de negócio violada. */
            422: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    administradoraMarcarUnidadeDesocupada: {
        parameters: {
            query?: never;
            header: {
                /**
                 * @description **Proposta.** Condomínio ativo da requisição. Obrigatório nas operações que o declaram;
                 *     não vale para `/v1/acesso/*` nem para `/v1/eu/*` (guia, seção 3). A API valida que o usuário tem vínculo válido com ele;
                 *     senão responde `403` (guard de contexto). Recurso de outro condomínio responde `404`.
                 *     Corpo idêntico (`VINCULO_INVALIDO`) para condomínio existente e inexistente (E8).
                 */
                "X-Condominio-Id": components["parameters"]["CondominioId"];
                /**
                 * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
                 *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
                 *     falta também (lacuna).
                 */
                "X-App-Version"?: components["parameters"]["AppVersion"];
                /** @description Chave de idempotência por requisição, opcional, nos POST que cobram, reservam ou alteram estado (E17, 20/11/2026; no recorte do RM-21, todo POST de cadastro e de estado, C21-14, 29/11/2026). Tabela por condomínio, usuário e chave, com hash do corpo e guarda de 24 h. Repetir a mesma chave com o mesmo corpo devolve a resposta original sem repetir o efeito; corpo diferente com a mesma chave responde `422 CHAVE_DE_IDEMPOTENCIA_REUTILIZADA`. Resposta de erro não é guardada. `PUT` é idempotente por natureza e não usa a chave. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path: {
                /** @description Identificador da unidade. */
                unidade_id: components["schemas"]["Uuid"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "desde": "2026-12-01T00:00:00-03:00"
                 *     }
                 */
                "application/json": components["schemas"]["DesocuparUnidadeAdministradora"];
            };
        };
        responses: {
            /** @description Unidade desocupada. */
            200: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "0000001f-0000-4000-8000-00000000001f",
                     *       "bloco_id": "0000000b-0000-4000-8000-00000000000b",
                     *       "identificacao": "Apto 101",
                     *       "fracao_ideal": 0.0125,
                     *       "situacao_ocupacao": "desocupada",
                     *       "morador_habilitado": null
                     *     }
                     */
                    "application/json": components["schemas"]["UnidadeAdministradora"];
                };
            };
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403AceitesPendentes"];
            404: components["responses"]["Erro404"];
            /** @description Regra de negócio violada. */
            422: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    administradoraRegistrarRetornoDoProprietario: {
        parameters: {
            query?: never;
            header: {
                /**
                 * @description **Proposta.** Condomínio ativo da requisição. Obrigatório nas operações que o declaram;
                 *     não vale para `/v1/acesso/*` nem para `/v1/eu/*` (guia, seção 3). A API valida que o usuário tem vínculo válido com ele;
                 *     senão responde `403` (guard de contexto). Recurso de outro condomínio responde `404`.
                 *     Corpo idêntico (`VINCULO_INVALIDO`) para condomínio existente e inexistente (E8).
                 */
                "X-Condominio-Id": components["parameters"]["CondominioId"];
                /**
                 * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
                 *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
                 *     falta também (lacuna).
                 */
                "X-App-Version"?: components["parameters"]["AppVersion"];
                /** @description Chave de idempotência por requisição, opcional, nos POST que cobram, reservam ou alteram estado (E17, 20/11/2026; no recorte do RM-21, todo POST de cadastro e de estado, C21-14, 29/11/2026). Tabela por condomínio, usuário e chave, com hash do corpo e guarda de 24 h. Repetir a mesma chave com o mesmo corpo devolve a resposta original sem repetir o efeito; corpo diferente com a mesma chave responde `422 CHAVE_DE_IDEMPOTENCIA_REUTILIZADA`. Resposta de erro não é guardada. `PUT` é idempotente por natureza e não usa a chave. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path: {
                /** @description Identificador da unidade. */
                unidade_id: components["schemas"]["Uuid"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "vinculo_unidade_id": "0000002b-0000-4000-8000-00000000002b",
                 *       "inicio": "2026-12-01T00:00:00-03:00"
                 *     }
                 */
                "application/json": components["schemas"]["RetornoProprietarioAdministradora"];
            };
        };
        responses: {
            /** @description Unidade com o proprietário como morador habilitado. */
            200: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "0000001f-0000-4000-8000-00000000001f",
                     *       "bloco_id": "0000000b-0000-4000-8000-00000000000b",
                     *       "identificacao": "Apto 101",
                     *       "fracao_ideal": 0.0125,
                     *       "situacao_ocupacao": "residida_pelo_proprietario",
                     *       "morador_habilitado": {
                     *         "vinculo_unidade_id": "0000002b-0000-4000-8000-00000000002b",
                     *         "vinculo_condominio_id": "0000002a-0000-4000-8000-00000000002a",
                     *         "nome": "Paulo Ribeiro",
                     *         "tipo": "proprietario_representante",
                     *         "inicio": "2026-12-01T00:00:00-03:00"
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["UnidadeAdministradora"];
                };
            };
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403AceitesPendentes"];
            404: components["responses"]["Erro404"];
            /** @description Regra de negócio violada. */
            422: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    administradoraListarVinculos: {
        parameters: {
            query?: {
                /** @description Itens por página. Padrão 20, máximo 100 (Proposta). */
                limite?: components["parameters"]["Limite"];
                /** @description Cursor opaco devolvido em `paginacao.proximo_cursor`. Não interpretar nem montar. */
                cursor?: components["parameters"]["Cursor"];
                /** @description Texto livre no nome ou e-mail. */
                busca?: string;
                /** @description Filtra pelos vínculos da unidade. */
                unidade_id?: components["schemas"]["Uuid"];
                /** @description Ordenação. Padrão `nome`. */
                ordenar?: "nome" | "-nome";
            };
            header: {
                /**
                 * @description **Proposta.** Condomínio ativo da requisição. Obrigatório nas operações que o declaram;
                 *     não vale para `/v1/acesso/*` nem para `/v1/eu/*` (guia, seção 3). A API valida que o usuário tem vínculo válido com ele;
                 *     senão responde `403` (guard de contexto). Recurso de outro condomínio responde `404`.
                 *     Corpo idêntico (`VINCULO_INVALIDO`) para condomínio existente e inexistente (E8).
                 */
                "X-Condominio-Id": components["parameters"]["CondominioId"];
                /**
                 * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
                 *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
                 *     falta também (lacuna).
                 */
                "X-App-Version"?: components["parameters"]["AppVersion"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Página de resultados. */
            200: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "dados": [
                     *         {
                     *           "id": "0000002a-0000-4000-8000-00000000002a",
                     *           "usuario_id": "0000002c-0000-4000-8000-00000000002c",
                     *           "nome": "Ana Souza",
                     *           "email": "ana.souza@exemplo.com.br",
                     *           "funcoes": [
                     *             "morador"
                     *           ],
                     *           "inicio": "2026-03-01T00:00:00-03:00",
                     *           "fim": null,
                     *           "unidades": [
                     *             {
                     *               "vinculo_unidade_id": "0000002e-0000-4000-8000-00000000002e",
                     *               "unidade_id": "0000001f-0000-4000-8000-00000000001f",
                     *               "identificacao": "101",
                     *               "bloco_nome": "Bloco A",
                     *               "tipo_vinculo": "proprietario_representante"
                     *             }
                     *           ]
                     *         }
                     *       ],
                     *       "paginacao": {
                     *         "proximo_cursor": null,
                     *         "tem_mais": false
                     *       }
                     *     }
                     */
                    "application/json": {
                        dados: components["schemas"]["VinculoAdministradora"][];
                        paginacao: components["schemas"]["Paginacao"];
                    };
                };
            };
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403AceitesPendentes"];
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    administradoraPreCadastrarPessoa: {
        parameters: {
            query?: never;
            header: {
                /**
                 * @description **Proposta.** Condomínio ativo da requisição. Obrigatório nas operações que o declaram;
                 *     não vale para `/v1/acesso/*` nem para `/v1/eu/*` (guia, seção 3). A API valida que o usuário tem vínculo válido com ele;
                 *     senão responde `403` (guard de contexto). Recurso de outro condomínio responde `404`.
                 *     Corpo idêntico (`VINCULO_INVALIDO`) para condomínio existente e inexistente (E8).
                 */
                "X-Condominio-Id": components["parameters"]["CondominioId"];
                /**
                 * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
                 *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
                 *     falta também (lacuna).
                 */
                "X-App-Version"?: components["parameters"]["AppVersion"];
                /** @description Chave de idempotência por requisição, opcional, nos POST que cobram, reservam ou alteram estado (E17, 20/11/2026; no recorte do RM-21, todo POST de cadastro e de estado, C21-14, 29/11/2026). Tabela por condomínio, usuário e chave, com hash do corpo e guarda de 24 h. Repetir a mesma chave com o mesmo corpo devolve a resposta original sem repetir o efeito; corpo diferente com a mesma chave responde `422 CHAVE_DE_IDEMPOTENCIA_REUTILIZADA`. Resposta de erro não é guardada. `PUT` é idempotente por natureza e não usa a chave. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "nome": "Ana Souza",
                 *       "email": "ana.souza@exemplo.com.br",
                 *       "tipo": "morador",
                 *       "unidade_id": "0000001f-0000-4000-8000-00000000001f",
                 *       "tipo_vinculo": "proprietario_representante"
                 *     }
                 */
                "application/json": components["schemas"]["PreCadastroAdministradora"];
            };
        };
        responses: {
            /** @description Pessoa pré-cadastrada. */
            201: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "0000002a-0000-4000-8000-00000000002a",
                     *       "usuario_id": "0000002c-0000-4000-8000-00000000002c",
                     *       "nome": "Ana Souza",
                     *       "email": "ana.souza@exemplo.com.br",
                     *       "funcoes": [
                     *         "morador"
                     *       ],
                     *       "inicio": "2026-03-01T00:00:00-03:00",
                     *       "fim": null,
                     *       "unidades": [
                     *         {
                     *           "vinculo_unidade_id": "0000002e-0000-4000-8000-00000000002e",
                     *           "unidade_id": "0000001f-0000-4000-8000-00000000001f",
                     *           "identificacao": "101",
                     *           "bloco_nome": "Bloco A",
                     *           "tipo_vinculo": "proprietario_representante"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["VinculoAdministradora"];
                };
            };
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403AceitesPendentes"];
            /** @description Conflito de estado ou de dado. */
            409: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            /** @description Regra de negócio violada. */
            422: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    administradoraListarFuncionarios: {
        parameters: {
            query?: {
                /** @description Itens por página. Padrão 20, máximo 100 (Proposta). */
                limite?: components["parameters"]["Limite"];
                /** @description Cursor opaco devolvido em `paginacao.proximo_cursor`. Não interpretar nem montar. */
                cursor?: components["parameters"]["Cursor"];
                /** @description Filtra por setor. */
                setor?: string;
                /** @description Texto livre no nome ou na empresa. */
                busca?: string;
                /** @description Ordenação. Padrão `nome`. */
                ordenar?: "nome" | "-nome" | "admitido_em" | "-admitido_em";
            };
            header: {
                /**
                 * @description **Proposta.** Condomínio ativo da requisição. Obrigatório nas operações que o declaram;
                 *     não vale para `/v1/acesso/*` nem para `/v1/eu/*` (guia, seção 3). A API valida que o usuário tem vínculo válido com ele;
                 *     senão responde `403` (guard de contexto). Recurso de outro condomínio responde `404`.
                 *     Corpo idêntico (`VINCULO_INVALIDO`) para condomínio existente e inexistente (E8).
                 */
                "X-Condominio-Id": components["parameters"]["CondominioId"];
                /**
                 * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
                 *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
                 *     falta também (lacuna).
                 */
                "X-App-Version"?: components["parameters"]["AppVersion"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Página de resultados. */
            200: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "dados": [
                     *         {
                     *           "id": "00000033-0000-4000-8000-000000000033",
                     *           "vinculo_condominio_id": "00000034-0000-4000-8000-000000000034",
                     *           "nome": "Carlos Lima",
                     *           "setor": "portaria",
                     *           "empresa_nome": "Vigilância Exemplo Ltda",
                     *           "admitido_em": "2026-01-05",
                     *           "desligado_em": null
                     *         }
                     *       ],
                     *       "paginacao": {
                     *         "proximo_cursor": null,
                     *         "tem_mais": false
                     *       }
                     *     }
                     */
                    "application/json": {
                        dados: components["schemas"]["FuncionarioAdministradora"][];
                        paginacao: components["schemas"]["Paginacao"];
                    };
                };
            };
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403AceitesPendentes"];
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    administradoraDesligarFuncionario: {
        parameters: {
            query?: never;
            header: {
                /**
                 * @description **Proposta.** Condomínio ativo da requisição. Obrigatório nas operações que o declaram;
                 *     não vale para `/v1/acesso/*` nem para `/v1/eu/*` (guia, seção 3). A API valida que o usuário tem vínculo válido com ele;
                 *     senão responde `403` (guard de contexto). Recurso de outro condomínio responde `404`.
                 *     Corpo idêntico (`VINCULO_INVALIDO`) para condomínio existente e inexistente (E8).
                 */
                "X-Condominio-Id": components["parameters"]["CondominioId"];
                /**
                 * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
                 *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
                 *     falta também (lacuna).
                 */
                "X-App-Version"?: components["parameters"]["AppVersion"];
                /** @description Chave de idempotência por requisição, opcional, nos POST que cobram, reservam ou alteram estado (E17, 20/11/2026; no recorte do RM-21, todo POST de cadastro e de estado, C21-14, 29/11/2026). Tabela por condomínio, usuário e chave, com hash do corpo e guarda de 24 h. Repetir a mesma chave com o mesmo corpo devolve a resposta original sem repetir o efeito; corpo diferente com a mesma chave responde `422 CHAVE_DE_IDEMPOTENCIA_REUTILIZADA`. Resposta de erro não é guardada. `PUT` é idempotente por natureza e não usa a chave. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path: {
                /** @description Identificador do funcionário. */
                funcionario_id: components["schemas"]["Uuid"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "desligado_em": "2026-11-10",
                 *       "motivo": "fim_do_contrato_com_a_empresa"
                 *     }
                 */
                "application/json": components["schemas"]["DesligarFuncionarioEntradaAdministradora"];
            };
        };
        responses: {
            /** @description Funcionário desligado. */
            200: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "funcionario": {
                     *         "id": "00000033-0000-4000-8000-000000000033",
                     *         "vinculo_condominio_id": "00000034-0000-4000-8000-000000000034",
                     *         "nome": "Carlos Lima",
                     *         "setor": "portaria",
                     *         "empresa_nome": "Vigilância Exemplo Ltda",
                     *         "admitido_em": "2026-01-05",
                     *         "desligado_em": "2026-11-10"
                     *       },
                     *       "chamados_devolvidos_a_fila": 1
                     *     }
                     */
                    "application/json": components["schemas"]["DesligamentoFuncionarioAdministradora"];
                };
            };
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403AceitesPendentes"];
            404: components["responses"]["Erro404"];
            /** @description Conflito com o estado atual do recurso. */
            409: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            /** @description Regra de negócio violada. */
            422: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    administradoraListarSolicitacoesDeCadastro: {
        parameters: {
            query?: {
                /** @description Itens por página. Padrão 20, máximo 100 (Proposta). */
                limite?: components["parameters"]["Limite"];
                /** @description Cursor opaco devolvido em `paginacao.proximo_cursor`. Não interpretar nem montar. */
                cursor?: components["parameters"]["Cursor"];
                /**
                 * @description Um ou mais estados, separados por vírgula.
                 * @example [
                 *       "pendente"
                 *     ]
                 */
                estado?: ("pendente" | "concluida" | "recusada")[];
                /** @description Enviadas a partir desta data (aaaa-mm-dd). */
                de?: components["schemas"]["Data"];
                /** @description Enviadas até esta data (aaaa-mm-dd). */
                ate?: components["schemas"]["Data"];
                /** @description Ordenação. Padrão `enviada_em`. */
                ordenar?: "enviada_em" | "-enviada_em";
            };
            header: {
                /**
                 * @description **Proposta.** Condomínio ativo da requisição. Obrigatório nas operações que o declaram;
                 *     não vale para `/v1/acesso/*` nem para `/v1/eu/*` (guia, seção 3). A API valida que o usuário tem vínculo válido com ele;
                 *     senão responde `403` (guard de contexto). Recurso de outro condomínio responde `404`.
                 *     Corpo idêntico (`VINCULO_INVALIDO`) para condomínio existente e inexistente (E8).
                 */
                "X-Condominio-Id": components["parameters"]["CondominioId"];
                /**
                 * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
                 *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
                 *     falta também (lacuna).
                 */
                "X-App-Version"?: components["parameters"]["AppVersion"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Página de resultados. */
            200: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "dados": [
                     *         {
                     *           "id": "00000047-0000-4000-8000-000000000047",
                     *           "tipo": "cadastro",
                     *           "solicitante": {
                     *             "nome": "Marta Rocha",
                     *             "papel": "sindico"
                     *           },
                     *           "unidade_id": "0000001f-0000-4000-8000-00000000001f",
                     *           "descricao": "Cadastrar nova moradora do Apto 101.",
                     *           "estado": "pendente",
                     *           "enviada_em": "2026-11-09T10:15:00-03:00",
                     *           "atendida_em": null,
                     *           "motivo_recusa": null,
                     *           "importacao_inicial": false
                     *         }
                     *       ],
                     *       "paginacao": {
                     *         "proximo_cursor": null,
                     *         "tem_mais": false
                     *       }
                     *     }
                     */
                    "application/json": {
                        dados: components["schemas"]["SolicitacaoCadastroAdministradora"][];
                        paginacao: components["schemas"]["Paginacao"];
                    };
                };
            };
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403FilaDeSolicitacoes"];
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    administradoraAtenderSolicitacaoDeCadastro: {
        parameters: {
            query?: never;
            header: {
                /**
                 * @description **Proposta.** Condomínio ativo da requisição. Obrigatório nas operações que o declaram;
                 *     não vale para `/v1/acesso/*` nem para `/v1/eu/*` (guia, seção 3). A API valida que o usuário tem vínculo válido com ele;
                 *     senão responde `403` (guard de contexto). Recurso de outro condomínio responde `404`.
                 *     Corpo idêntico (`VINCULO_INVALIDO`) para condomínio existente e inexistente (E8).
                 */
                "X-Condominio-Id": components["parameters"]["CondominioId"];
                /**
                 * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
                 *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
                 *     falta também (lacuna).
                 */
                "X-App-Version"?: components["parameters"]["AppVersion"];
                /** @description Chave de idempotência por requisição, opcional, nos POST que cobram, reservam ou alteram estado (E17, 20/11/2026; no recorte do RM-21, todo POST de cadastro e de estado, C21-14, 29/11/2026). Tabela por condomínio, usuário e chave, com hash do corpo e guarda de 24 h. Repetir a mesma chave com o mesmo corpo devolve a resposta original sem repetir o efeito; corpo diferente com a mesma chave responde `422 CHAVE_DE_IDEMPOTENCIA_REUTILIZADA`. Resposta de erro não é guardada. `PUT` é idempotente por natureza e não usa a chave. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path: {
                /** @description Identificador da solicitação. */
                solicitacao_id: components["schemas"]["Uuid"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Solicitação concluída. */
            200: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "00000047-0000-4000-8000-000000000047",
                     *       "tipo": "cadastro",
                     *       "solicitante": {
                     *         "nome": "Marta Rocha",
                     *         "papel": "sindico"
                     *       },
                     *       "unidade_id": "0000001f-0000-4000-8000-00000000001f",
                     *       "descricao": "Cadastrar nova moradora do Apto 101.",
                     *       "estado": "concluida",
                     *       "enviada_em": "2026-11-09T10:15:00-03:00",
                     *       "atendida_em": "2026-11-10T09:00:00-03:00",
                     *       "motivo_recusa": null,
                     *       "importacao_inicial": false
                     *     }
                     */
                    "application/json": components["schemas"]["SolicitacaoCadastroAdministradora"];
                };
            };
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403Solicitacao"];
            404: components["responses"]["Erro404"];
            /** @description Transição de estado não permitida (decisão de 16/11/2026, guia seção 8). */
            409: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    administradoraRecusarSolicitacaoDeCadastro: {
        parameters: {
            query?: never;
            header: {
                /**
                 * @description **Proposta.** Condomínio ativo da requisição. Obrigatório nas operações que o declaram;
                 *     não vale para `/v1/acesso/*` nem para `/v1/eu/*` (guia, seção 3). A API valida que o usuário tem vínculo válido com ele;
                 *     senão responde `403` (guard de contexto). Recurso de outro condomínio responde `404`.
                 *     Corpo idêntico (`VINCULO_INVALIDO`) para condomínio existente e inexistente (E8).
                 */
                "X-Condominio-Id": components["parameters"]["CondominioId"];
                /**
                 * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
                 *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
                 *     falta também (lacuna).
                 */
                "X-App-Version"?: components["parameters"]["AppVersion"];
                /** @description Chave de idempotência por requisição, opcional, nos POST que cobram, reservam ou alteram estado (E17, 20/11/2026; no recorte do RM-21, todo POST de cadastro e de estado, C21-14, 29/11/2026). Tabela por condomínio, usuário e chave, com hash do corpo e guarda de 24 h. Repetir a mesma chave com o mesmo corpo devolve a resposta original sem repetir o efeito; corpo diferente com a mesma chave responde `422 CHAVE_DE_IDEMPOTENCIA_REUTILIZADA`. Resposta de erro não é guardada. `PUT` é idempotente por natureza e não usa a chave. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path: {
                /** @description Identificador da solicitação. */
                solicitacao_id: components["schemas"]["Uuid"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "motivo": "Documento do contrato ilegível."
                 *     }
                 */
                "application/json": components["schemas"]["RecusarSolicitacaoEntradaAdministradora"];
            };
        };
        responses: {
            /** @description Solicitação recusada. */
            200: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "00000047-0000-4000-8000-000000000047",
                     *       "tipo": "cadastro",
                     *       "solicitante": {
                     *         "nome": "Marta Rocha",
                     *         "papel": "sindico"
                     *       },
                     *       "unidade_id": "0000001f-0000-4000-8000-00000000001f",
                     *       "descricao": "Cadastrar nova moradora do Apto 101.",
                     *       "estado": "recusada",
                     *       "enviada_em": "2026-11-09T10:15:00-03:00",
                     *       "atendida_em": "2026-11-10T09:00:00-03:00",
                     *       "motivo_recusa": "Documento do contrato ilegível.",
                     *       "importacao_inicial": false
                     *     }
                     */
                    "application/json": components["schemas"]["SolicitacaoCadastroAdministradora"];
                };
            };
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403Solicitacao"];
            404: components["responses"]["Erro404"];
            /** @description Transição de estado não permitida (decisão de 16/11/2026, guia seção 8). */
            409: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    administradoraListarContratosDeLocacao: {
        parameters: {
            query?: {
                /** @description Itens por página. Padrão 20, máximo 100 (Proposta). */
                limite?: components["parameters"]["Limite"];
                /** @description Cursor opaco devolvido em `paginacao.proximo_cursor`. Não interpretar nem montar. */
                cursor?: components["parameters"]["Cursor"];
                /** @description Filtra por unidade. */
                unidade_id?: components["schemas"]["Uuid"];
                /** @description Ordenação. Padrão `-inicio_contratual`. */
                ordenar?: "inicio_contratual" | "-inicio_contratual";
            };
            header: {
                /**
                 * @description **Proposta.** Condomínio ativo da requisição. Obrigatório nas operações que o declaram;
                 *     não vale para `/v1/acesso/*` nem para `/v1/eu/*` (guia, seção 3). A API valida que o usuário tem vínculo válido com ele;
                 *     senão responde `403` (guard de contexto). Recurso de outro condomínio responde `404`.
                 *     Corpo idêntico (`VINCULO_INVALIDO`) para condomínio existente e inexistente (E8).
                 */
                "X-Condominio-Id": components["parameters"]["CondominioId"];
                /**
                 * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
                 *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
                 *     falta também (lacuna).
                 */
                "X-App-Version"?: components["parameters"]["AppVersion"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Página de resultados. */
            200: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "dados": [
                     *         {
                     *           "id": "00000051-0000-4000-8000-000000000051",
                     *           "unidade_id": "0000001f-0000-4000-8000-00000000001f",
                     *           "inquilino_vinculo_id": "0000002a-0000-4000-8000-00000000002a",
                     *           "inquilino_nome": "João Alves",
                     *           "inicio_contratual": "2026-03-01",
                     *           "fim_contratual": "2027-02-28",
                     *           "versao_numero": 1,
                     *           "encerrado_em": null
                     *         }
                     *       ],
                     *       "paginacao": {
                     *         "proximo_cursor": null,
                     *         "tem_mais": false
                     *       }
                     *     }
                     */
                    "application/json": {
                        dados: components["schemas"]["ContratoLocacaoAdministradora"][];
                        paginacao: components["schemas"]["Paginacao"];
                    };
                };
            };
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403AceitesPendentes"];
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    administradoraCadastrarContratoDeLocacao: {
        parameters: {
            query?: never;
            header: {
                /**
                 * @description **Proposta.** Condomínio ativo da requisição. Obrigatório nas operações que o declaram;
                 *     não vale para `/v1/acesso/*` nem para `/v1/eu/*` (guia, seção 3). A API valida que o usuário tem vínculo válido com ele;
                 *     senão responde `403` (guard de contexto). Recurso de outro condomínio responde `404`.
                 *     Corpo idêntico (`VINCULO_INVALIDO`) para condomínio existente e inexistente (E8).
                 */
                "X-Condominio-Id": components["parameters"]["CondominioId"];
                /**
                 * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
                 *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
                 *     falta também (lacuna).
                 */
                "X-App-Version"?: components["parameters"]["AppVersion"];
                /** @description Chave de idempotência por requisição, opcional, nos POST que cobram, reservam ou alteram estado (E17, 20/11/2026; no recorte do RM-21, todo POST de cadastro e de estado, C21-14, 29/11/2026). Tabela por condomínio, usuário e chave, com hash do corpo e guarda de 24 h. Repetir a mesma chave com o mesmo corpo devolve a resposta original sem repetir o efeito; corpo diferente com a mesma chave responde `422 CHAVE_DE_IDEMPOTENCIA_REUTILIZADA`. Resposta de erro não é guardada. `PUT` é idempotente por natureza e não usa a chave. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path: {
                /** @description Identificador da unidade. */
                unidade_id: components["schemas"]["Uuid"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "inquilino": {
                 *         "nome": "João Alves",
                 *         "email": "joao.alves@exemplo.com.br"
                 *       },
                 *       "inicio_contratual": "2026-03-01",
                 *       "fim_contratual": "2027-02-28",
                 *       "dependentes": [
                 *         {
                 *           "nome": "Lia Alves",
                 *           "email": "lia.alves@exemplo.com.br"
                 *         }
                 *       ]
                 *     }
                 */
                "application/json": components["schemas"]["ContratoLocacaoEntradaAdministradora"];
            };
        };
        responses: {
            /** @description Contrato cadastrado. */
            201: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "00000051-0000-4000-8000-000000000051",
                     *       "unidade_id": "0000001f-0000-4000-8000-00000000001f",
                     *       "inquilino_vinculo_id": "0000002a-0000-4000-8000-00000000002a",
                     *       "inquilino_nome": "João Alves",
                     *       "inicio_contratual": "2026-03-01",
                     *       "fim_contratual": "2027-02-28",
                     *       "versao_numero": 1,
                     *       "encerrado_em": null
                     *     }
                     */
                    "application/json": components["schemas"]["ContratoLocacaoAdministradora"];
                };
            };
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403AceitesPendentes"];
            404: components["responses"]["Erro404"];
            /** @description Conflito com o estado atual do recurso. */
            409: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            /** @description Regra de negócio violada. */
            422: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    administradoraRenovarContratoDeLocacao: {
        parameters: {
            query?: never;
            header: {
                /**
                 * @description **Proposta.** Condomínio ativo da requisição. Obrigatório nas operações que o declaram;
                 *     não vale para `/v1/acesso/*` nem para `/v1/eu/*` (guia, seção 3). A API valida que o usuário tem vínculo válido com ele;
                 *     senão responde `403` (guard de contexto). Recurso de outro condomínio responde `404`.
                 *     Corpo idêntico (`VINCULO_INVALIDO`) para condomínio existente e inexistente (E8).
                 */
                "X-Condominio-Id": components["parameters"]["CondominioId"];
                /**
                 * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
                 *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
                 *     falta também (lacuna).
                 */
                "X-App-Version"?: components["parameters"]["AppVersion"];
                /** @description Chave de idempotência por requisição, opcional, nos POST que cobram, reservam ou alteram estado (E17, 20/11/2026; no recorte do RM-21, todo POST de cadastro e de estado, C21-14, 29/11/2026). Tabela por condomínio, usuário e chave, com hash do corpo e guarda de 24 h. Repetir a mesma chave com o mesmo corpo devolve a resposta original sem repetir o efeito; corpo diferente com a mesma chave responde `422 CHAVE_DE_IDEMPOTENCIA_REUTILIZADA`. Resposta de erro não é guardada. `PUT` é idempotente por natureza e não usa a chave. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path: {
                /** @description Identificador do contrato. */
                contrato_id: components["schemas"]["Uuid"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "fim_contratual": "2028-02-29"
                 *     }
                 */
                "application/json": components["schemas"]["RenovarContratoEntradaAdministradora"];
            };
        };
        responses: {
            /** @description Contrato renovado. */
            200: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "00000051-0000-4000-8000-000000000051",
                     *       "unidade_id": "0000001f-0000-4000-8000-00000000001f",
                     *       "inquilino_vinculo_id": "0000002a-0000-4000-8000-00000000002a",
                     *       "inquilino_nome": "João Alves",
                     *       "inicio_contratual": "2026-03-01",
                     *       "fim_contratual": "2028-02-29",
                     *       "versao_numero": 2,
                     *       "encerrado_em": null
                     *     }
                     */
                    "application/json": components["schemas"]["ContratoLocacaoAdministradora"];
                };
            };
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403AceitesPendentes"];
            404: components["responses"]["Erro404"];
            /** @description Transição de estado não permitida (decisão de 16/11/2026, guia seção 8). */
            409: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            /** @description Regra de negócio violada. */
            422: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    administradoraEncerrarContratoDeLocacao: {
        parameters: {
            query?: never;
            header: {
                /**
                 * @description **Proposta.** Condomínio ativo da requisição. Obrigatório nas operações que o declaram;
                 *     não vale para `/v1/acesso/*` nem para `/v1/eu/*` (guia, seção 3). A API valida que o usuário tem vínculo válido com ele;
                 *     senão responde `403` (guard de contexto). Recurso de outro condomínio responde `404`.
                 *     Corpo idêntico (`VINCULO_INVALIDO`) para condomínio existente e inexistente (E8).
                 */
                "X-Condominio-Id": components["parameters"]["CondominioId"];
                /**
                 * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
                 *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
                 *     falta também (lacuna).
                 */
                "X-App-Version"?: components["parameters"]["AppVersion"];
                /** @description Chave de idempotência por requisição, opcional, nos POST que cobram, reservam ou alteram estado (E17, 20/11/2026; no recorte do RM-21, todo POST de cadastro e de estado, C21-14, 29/11/2026). Tabela por condomínio, usuário e chave, com hash do corpo e guarda de 24 h. Repetir a mesma chave com o mesmo corpo devolve a resposta original sem repetir o efeito; corpo diferente com a mesma chave responde `422 CHAVE_DE_IDEMPOTENCIA_REUTILIZADA`. Resposta de erro não é guardada. `PUT` é idempotente por natureza e não usa a chave. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path: {
                /** @description Identificador do contrato. */
                contrato_id: components["schemas"]["Uuid"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "encerrado_em": "2027-02-28",
                 *       "motivo": "fim_do_prazo"
                 *     }
                 */
                "application/json": components["schemas"]["EncerrarContratoEntradaAdministradora"];
            };
        };
        responses: {
            /** @description Contrato encerrado. */
            200: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "00000051-0000-4000-8000-000000000051",
                     *       "unidade_id": "0000001f-0000-4000-8000-00000000001f",
                     *       "inquilino_vinculo_id": "0000002a-0000-4000-8000-00000000002a",
                     *       "inquilino_nome": "João Alves",
                     *       "inicio_contratual": "2026-03-01",
                     *       "fim_contratual": "2027-02-28",
                     *       "versao_numero": 1,
                     *       "encerrado_em": "2027-02-28"
                     *     }
                     */
                    "application/json": components["schemas"]["ContratoLocacaoAdministradora"];
                };
            };
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403AceitesPendentes"];
            404: components["responses"]["Erro404"];
            /** @description Transição de estado não permitida (decisão de 16/11/2026, guia seção 8). */
            409: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            /** @description Regra de negócio violada. */
            422: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    administradoraListarMandatos: {
        parameters: {
            query?: {
                /** @description Itens por página. Padrão 20, máximo 100 (Proposta). */
                limite?: components["parameters"]["Limite"];
                /** @description Cursor opaco devolvido em `paginacao.proximo_cursor`. Não interpretar nem montar. */
                cursor?: components["parameters"]["Cursor"];
                /** @description Filtra pela função. */
                funcao?: "sindico_morador" | "sindico_profissional" | "subsindico" | "conselho_fiscal";
                /** @description Verdadeiro lista só os vigentes (agora em `[inicio, fim)`); falso não filtra, como ausente. */
                vigentes?: boolean;
            };
            header: {
                /**
                 * @description **Proposta.** Condomínio ativo da requisição. Obrigatório nas operações que o declaram;
                 *     não vale para `/v1/acesso/*` nem para `/v1/eu/*` (guia, seção 3). A API valida que o usuário tem vínculo válido com ele;
                 *     senão responde `403` (guard de contexto). Recurso de outro condomínio responde `404`.
                 *     Corpo idêntico (`VINCULO_INVALIDO`) para condomínio existente e inexistente (E8).
                 */
                "X-Condominio-Id": components["parameters"]["CondominioId"];
                /**
                 * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
                 *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
                 *     falta também (lacuna).
                 */
                "X-App-Version"?: components["parameters"]["AppVersion"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Página de resultados. */
            200: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "dados": [
                     *         {
                     *           "id": "00000079-0000-4000-8000-000000000079",
                     *           "vinculo_condominio_id": "0000007a-0000-4000-8000-00000000007a",
                     *           "nome": "Marta Rocha",
                     *           "funcao": "sindico_morador",
                     *           "unidade_referencia_id": "00000020-0000-4000-8000-000000000020",
                     *           "inicio": "2025-02-01T00:00:00-03:00",
                     *           "fim": null,
                     *           "encerramento_motivo": null
                     *         }
                     *       ],
                     *       "paginacao": {
                     *         "proximo_cursor": null,
                     *         "tem_mais": false
                     *       }
                     *     }
                     */
                    "application/json": {
                        dados: components["schemas"]["MandatoAdministradora"][];
                        paginacao: components["schemas"]["Paginacao"];
                    };
                };
            };
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403AceitesPendentes"];
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    administradoraRegistrarMandato: {
        parameters: {
            query?: never;
            header: {
                /**
                 * @description **Proposta.** Condomínio ativo da requisição. Obrigatório nas operações que o declaram;
                 *     não vale para `/v1/acesso/*` nem para `/v1/eu/*` (guia, seção 3). A API valida que o usuário tem vínculo válido com ele;
                 *     senão responde `403` (guard de contexto). Recurso de outro condomínio responde `404`.
                 *     Corpo idêntico (`VINCULO_INVALIDO`) para condomínio existente e inexistente (E8).
                 */
                "X-Condominio-Id": components["parameters"]["CondominioId"];
                /**
                 * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
                 *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
                 *     falta também (lacuna).
                 */
                "X-App-Version"?: components["parameters"]["AppVersion"];
                /** @description Chave de idempotência por requisição, opcional, nos POST que cobram, reservam ou alteram estado (E17, 20/11/2026; no recorte do RM-21, todo POST de cadastro e de estado, C21-14, 29/11/2026). Tabela por condomínio, usuário e chave, com hash do corpo e guarda de 24 h. Repetir a mesma chave com o mesmo corpo devolve a resposta original sem repetir o efeito; corpo diferente com a mesma chave responde `422 CHAVE_DE_IDEMPOTENCIA_REUTILIZADA`. Resposta de erro não é guardada. `PUT` é idempotente por natureza e não usa a chave. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "vinculo_condominio_id": "0000007a-0000-4000-8000-00000000007a",
                 *       "funcao": "sindico_morador",
                 *       "unidade_referencia_id": "00000020-0000-4000-8000-000000000020",
                 *       "inicio": "2025-02-01T00:00:00-03:00",
                 *       "fim": null
                 *     }
                 */
                "application/json": components["schemas"]["MandatoEntradaAdministradora"];
            };
        };
        responses: {
            /** @description Mandato registrado. */
            201: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "00000079-0000-4000-8000-000000000079",
                     *       "vinculo_condominio_id": "0000007a-0000-4000-8000-00000000007a",
                     *       "nome": "Marta Rocha",
                     *       "funcao": "sindico_morador",
                     *       "unidade_referencia_id": "00000020-0000-4000-8000-000000000020",
                     *       "inicio": "2025-02-01T00:00:00-03:00",
                     *       "fim": null,
                     *       "encerramento_motivo": null
                     *     }
                     */
                    "application/json": components["schemas"]["MandatoAdministradora"];
                };
            };
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403AceitesPendentes"];
            /** @description Conflito de estado ou de dado. */
            409: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            /** @description Regra de negócio violada. */
            422: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    administradoraEncerrarMandato: {
        parameters: {
            query?: never;
            header: {
                /**
                 * @description **Proposta.** Condomínio ativo da requisição. Obrigatório nas operações que o declaram;
                 *     não vale para `/v1/acesso/*` nem para `/v1/eu/*` (guia, seção 3). A API valida que o usuário tem vínculo válido com ele;
                 *     senão responde `403` (guard de contexto). Recurso de outro condomínio responde `404`.
                 *     Corpo idêntico (`VINCULO_INVALIDO`) para condomínio existente e inexistente (E8).
                 */
                "X-Condominio-Id": components["parameters"]["CondominioId"];
                /**
                 * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
                 *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
                 *     falta também (lacuna).
                 */
                "X-App-Version"?: components["parameters"]["AppVersion"];
                /** @description Chave de idempotência por requisição, opcional, nos POST que cobram, reservam ou alteram estado (E17, 20/11/2026; no recorte do RM-21, todo POST de cadastro e de estado, C21-14, 29/11/2026). Tabela por condomínio, usuário e chave, com hash do corpo e guarda de 24 h. Repetir a mesma chave com o mesmo corpo devolve a resposta original sem repetir o efeito; corpo diferente com a mesma chave responde `422 CHAVE_DE_IDEMPOTENCIA_REUTILIZADA`. Resposta de erro não é guardada. `PUT` é idempotente por natureza e não usa a chave. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path: {
                /** @description Identificador do mandato. */
                mandato_id: components["schemas"]["Uuid"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "fim": "2026-11-10T00:00:00-03:00",
                 *       "encerramento_motivo": "renuncia"
                 *     }
                 */
                "application/json": components["schemas"]["EncerrarMandatoEntradaAdministradora"];
            };
        };
        responses: {
            /** @description Mandato encerrado. */
            200: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "mandato": {
                     *         "id": "00000079-0000-4000-8000-000000000079",
                     *         "vinculo_condominio_id": "0000007a-0000-4000-8000-00000000007a",
                     *         "nome": "Marta Rocha",
                     *         "funcao": "sindico_morador",
                     *         "unidade_referencia_id": "00000020-0000-4000-8000-000000000020",
                     *         "inicio": "2025-02-01T00:00:00-03:00",
                     *         "fim": "2026-11-10T00:00:00-03:00",
                     *         "encerramento_motivo": "renuncia"
                     *       },
                     *       "subsindico_assume": true,
                     *       "alerta_sem_subsindico": false
                     *     }
                     */
                    "application/json": components["schemas"]["EncerramentoMandatoAdministradora"];
                };
            };
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403AceitesPendentes"];
            404: components["responses"]["Erro404"];
            /** @description Transição de estado não permitida (decisão de 16/11/2026, guia seção 8). */
            409: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            /** @description Regra de negócio violada. */
            422: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    administradoraObterSubstituicao: {
        parameters: {
            query?: never;
            header: {
                /**
                 * @description **Proposta.** Condomínio ativo da requisição. Obrigatório nas operações que o declaram;
                 *     não vale para `/v1/acesso/*` nem para `/v1/eu/*` (guia, seção 3). A API valida que o usuário tem vínculo válido com ele;
                 *     senão responde `403` (guard de contexto). Recurso de outro condomínio responde `404`.
                 *     Corpo idêntico (`VINCULO_INVALIDO`) para condomínio existente e inexistente (E8).
                 */
                "X-Condominio-Id": components["parameters"]["CondominioId"];
                /**
                 * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
                 *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
                 *     falta também (lacuna).
                 */
                "X-App-Version"?: components["parameters"]["AppVersion"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Situação da substituição. */
            200: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "ativa": true,
                     *       "subsindico_disponivel": true,
                     *       "substituicao": {
                     *         "id": "00000083-0000-4000-8000-000000000083",
                     *         "estado": "vigente",
                     *         "mandato_sindico_id": "00000079-0000-4000-8000-000000000079",
                     *         "mandato_subsindico_id": "0000007b-0000-4000-8000-00000000007b",
                     *         "beneficiario": {
                     *           "vinculo_condominio_id": "0000007c-0000-4000-8000-00000000007c",
                     *           "nome": "Carlos Menezes"
                     *         },
                     *         "inicio": "2026-11-10T08:00:00-03:00",
                     *         "fim_previsto": "2026-11-25T18:00:00-03:00",
                     *         "fim": null,
                     *         "ativado_por": {
                     *           "nome": "Paula Dias"
                     *         },
                     *         "motivo": "ferias"
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["SubstituicaoAdministradora"];
                };
            };
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403AceitesPendentes"];
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    administradoraAtivarSubstituicao: {
        parameters: {
            query?: never;
            header: {
                /**
                 * @description **Proposta.** Condomínio ativo da requisição. Obrigatório nas operações que o declaram;
                 *     não vale para `/v1/acesso/*` nem para `/v1/eu/*` (guia, seção 3). A API valida que o usuário tem vínculo válido com ele;
                 *     senão responde `403` (guard de contexto). Recurso de outro condomínio responde `404`.
                 *     Corpo idêntico (`VINCULO_INVALIDO`) para condomínio existente e inexistente (E8).
                 */
                "X-Condominio-Id": components["parameters"]["CondominioId"];
                /**
                 * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
                 *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
                 *     falta também (lacuna).
                 */
                "X-App-Version"?: components["parameters"]["AppVersion"];
                /** @description Chave de idempotência por requisição, opcional, nos POST que cobram, reservam ou alteram estado (E17, 20/11/2026; no recorte do RM-21, todo POST de cadastro e de estado, C21-14, 29/11/2026). Tabela por condomínio, usuário e chave, com hash do corpo e guarda de 24 h. Repetir a mesma chave com o mesmo corpo devolve a resposta original sem repetir o efeito; corpo diferente com a mesma chave responde `422 CHAVE_DE_IDEMPOTENCIA_REUTILIZADA`. Resposta de erro não é guardada. `PUT` é idempotente por natureza e não usa a chave. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "inicio": "2026-11-10T08:00:00-03:00",
                 *       "fim_previsto": "2026-11-25T18:00:00-03:00",
                 *       "motivo": "ferias"
                 *     }
                 */
                "application/json": components["schemas"]["SubstituicaoEntradaAdministradora"];
            };
        };
        responses: {
            /** @description Substituição registrada (agendada ou vigente). */
            201: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "ativa": true,
                     *       "subsindico_disponivel": true,
                     *       "substituicao": {
                     *         "id": "00000083-0000-4000-8000-000000000083",
                     *         "estado": "vigente",
                     *         "mandato_sindico_id": "00000079-0000-4000-8000-000000000079",
                     *         "mandato_subsindico_id": "0000007b-0000-4000-8000-00000000007b",
                     *         "beneficiario": {
                     *           "vinculo_condominio_id": "0000007c-0000-4000-8000-00000000007c",
                     *           "nome": "Carlos Menezes"
                     *         },
                     *         "inicio": "2026-11-10T08:00:00-03:00",
                     *         "fim_previsto": "2026-11-25T18:00:00-03:00",
                     *         "fim": null,
                     *         "ativado_por": {
                     *           "nome": "Paula Dias"
                     *         },
                     *         "motivo": "ferias"
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["SubstituicaoAdministradora"];
                };
            };
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403AceitesPendentes"];
            /** @description Transição de estado não permitida (decisão de 16/11/2026, guia seção 8). */
            409: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            /** @description Regra de negócio violada. */
            422: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    administradoraDesativarSubstituicao: {
        parameters: {
            query?: never;
            header: {
                /**
                 * @description **Proposta.** Condomínio ativo da requisição. Obrigatório nas operações que o declaram;
                 *     não vale para `/v1/acesso/*` nem para `/v1/eu/*` (guia, seção 3). A API valida que o usuário tem vínculo válido com ele;
                 *     senão responde `403` (guard de contexto). Recurso de outro condomínio responde `404`.
                 *     Corpo idêntico (`VINCULO_INVALIDO`) para condomínio existente e inexistente (E8).
                 */
                "X-Condominio-Id": components["parameters"]["CondominioId"];
                /**
                 * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
                 *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
                 *     falta também (lacuna).
                 */
                "X-App-Version"?: components["parameters"]["AppVersion"];
                /** @description Chave de idempotência por requisição, opcional, nos POST que cobram, reservam ou alteram estado (E17, 20/11/2026; no recorte do RM-21, todo POST de cadastro e de estado, C21-14, 29/11/2026). Tabela por condomínio, usuário e chave, com hash do corpo e guarda de 24 h. Repetir a mesma chave com o mesmo corpo devolve a resposta original sem repetir o efeito; corpo diferente com a mesma chave responde `422 CHAVE_DE_IDEMPOTENCIA_REUTILIZADA`. Resposta de erro não é guardada. `PUT` é idempotente por natureza e não usa a chave. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                /** @example {} */
                "application/json": components["schemas"]["DesativarSubstituicaoEntradaAdministradora"];
            };
        };
        responses: {
            /** @description Substituição desativada. */
            200: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "ativa": false,
                     *       "subsindico_disponivel": true,
                     *       "substituicao": null
                     *     }
                     */
                    "application/json": components["schemas"]["SubstituicaoAdministradora"];
                };
            };
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403AceitesPendentes"];
            /** @description Transição de estado não permitida (decisão de 16/11/2026, guia seção 8). */
            409: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            /** @description Regra de negócio violada. */
            422: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
}
