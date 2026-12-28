// Gerado por scripts/gerar.mjs a partir dos contratos. Não editar.
export interface paths {
    "/v1/plataforma/condominios": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Lista os condomínios
         * @description Condomínios cadastrados, com plano e número de unidades. Só dados da plataforma (arquitetura 4.4). Só o Admin da plataforma; o suporte recebe `403`. Rota da plataforma: não leva `X-Condominio-Id` nem `X-Unidade-Id`; o condomínio, quando houver, vai no caminho.
         */
        get: operations["plataformaListarCondominios"];
        put?: never;
        /**
         * Cadastra um condomínio
         * @description Cadastra o condomínio, com a modalidade de gestão, sua assinatura e, em `com_administradora`, o vínculo com a administradora (RF-AD-22). Plano e modalidade precisam combinar: `gestao_suporte` só com o plano `gestao_suporte`; `com_administradora` e `autogestao_essencial` só com `essencial`. O documento é único (decisão de Pedro de 28/12/2026); a faixa vem do número de unidades cadastradas e sem unidades cadastradas vale a primeira faixa (decisão de Pedro de 28/12/2026) e a mudança de faixa vale a partir do ciclo seguinte (RN-PL-01). Ação auditada na auditoria da plataforma (SEG-08). Só o Admin da plataforma; o suporte recebe `403`. Rota da plataforma: não leva `X-Condominio-Id` nem `X-Unidade-Id`; o condomínio, quando houver, vai no caminho.
         */
        post: operations["plataformaCadastrarCondominio"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/plataforma/condominios/{condominio_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Detalha um condomínio
         * @description Dados da plataforma do condomínio. Só o Admin da plataforma; o suporte recebe `403`. Rota da plataforma: não leva `X-Condominio-Id` nem `X-Unidade-Id`; o condomínio, quando houver, vai no caminho.
         */
        get: operations["plataformaObterCondominio"];
        /**
         * Atualiza um condomínio
         * @description Altera nome, documento e fuso. Documento omitido mantém o atual (decisão de Pedro de 28/12/2026). A modalidade e o plano mudam só pela transição (`/transicao`). Só o Admin da plataforma; o suporte recebe `403`. Rota da plataforma: não leva `X-Condominio-Id` nem `X-Unidade-Id`; o condomínio, quando houver, vai no caminho.
         */
        put: operations["plataformaAtualizarCondominio"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/plataforma/condominios/{condominio_id}/assinatura": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /**
         * Altera o valor e a franquia negociados
         * @description Ajusta só o valor e a franquia negociados (decisão de Pedro de 28/12/2026); o plano muda apenas pela transição (`/transicao`). Vale a partir do ciclo seguinte e não recalcula fatura antiga (RN-PL-01). Ação auditada (SEG-08). Só o Admin da plataforma; o suporte recebe `403`. Rota da plataforma: não leva `X-Condominio-Id` nem `X-Unidade-Id`; o condomínio, quando houver, vai no caminho.
         */
        put: operations["plataformaAlterarAssinatura"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/plataforma/autorizacoes-suporte": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Lista as autorizações de acesso de suporte
         * @description Quem pode abrir contexto em qual condomínio (RN-CD-16). Só o Admin da plataforma; o suporte recebe `403`. Rota da plataforma: não leva `X-Condominio-Id` nem `X-Unidade-Id`; o condomínio, quando houver, vai no caminho.
         */
        get: operations["plataformaListarAutorizacoesDeSuporte"];
        put?: never;
        /**
         * Concede acesso de suporte a um condomínio
         * @description O suporte só acessa condomínios do plano Gestão + Suporte, e a pessoa precisa ter a atribuição global de Suporte vigente (RN-CD-16, MER/DER 4.3). A pessoa é indicada pelo e-mail exato (normalizado); conta inexistente e conta sem atribuição vigente respondem o mesmo `422 USUARIO_SEM_ATRIBUICAO_DE_SUPORTE` (decisão de Pedro de 28/12/2026). Ação auditada (SEG-08). Só o Admin da plataforma; o suporte recebe `403`. Rota da plataforma: não leva `X-Condominio-Id` nem `X-Unidade-Id`; o condomínio, quando houver, vai no caminho.
         */
        post: operations["plataformaConcederAcessoDeSuporte"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/plataforma/autorizacoes-suporte/{autorizacao_id}/encerramento": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Encerra um acesso de suporte
         * @description Define o fim da autorização; o histórico dos acessos é mantido (SEG-13). Ação auditada (SEG-08). Só o Admin da plataforma; o suporte recebe `403`. Rota da plataforma: não leva `X-Condominio-Id` nem `X-Unidade-Id`; o condomínio, quando houver, vai no caminho.
         */
        post: operations["plataformaEncerrarAcessoDeSuporte"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/plataforma/condominios/{condominio_id}/contexto-suporte": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Abre o contexto de suporte em um condomínio
         * @description Verifica na hora de abrir que o condomínio é do plano Gestão + Suporte e que há autorização vigente, e registra o acesso (quem, condomínio, quando, finalidade). O condomínio com autorização vigente já aparece em `/v1/eu/contextos`, mas sem acesso aberto as rotas de `/v1/administradora/*` respondem `403 VINCULO_INVALIDO` (decisão de Pedro de 28/12/2026). Depois de aberto, o suporte opera por `/v1/administradora/*` com `X-Condominio-Id`, sem acesso a reclamações e scores. Perde o acesso na efetivação da transição que tira o condomínio do Gestão + Suporte (RN-PL-06; decisão de Pedro de 28/12/2026). Um acesso aberto por autorização (decisão de Pedro de 28/12/2026). Só o Suporte; o Admin da plataforma não acessa dados de condomínios. Rota da plataforma: não leva `X-Condominio-Id` nem `X-Unidade-Id`; o condomínio, quando houver, vai no caminho.
         */
        post: operations["plataformaAbrirContextoDeSuporte"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/plataforma/acessos-suporte/{acesso_id}/encerramento": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Encerra o contexto de suporte
         * @description Registra o fim do acesso (SEG-13). Só o Suporte. Rota da plataforma: não leva `X-Condominio-Id` nem `X-Unidade-Id`; o condomínio, quando houver, vai no caminho.
         */
        post: operations["plataformaEncerrarContextoDeSuporte"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/plataforma/acessos-suporte": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Consulta o registro de acessos do suporte
         * @description Cada acesso fica registrado (SEG-13, RN-CD-16). Sem conteúdo de reclamação nem de score. Só o Admin da plataforma. Rota da plataforma: não leva `X-Condominio-Id` nem `X-Unidade-Id`; o condomínio, quando houver, vai no caminho.
         */
        get: operations["plataformaListarAcessosDeSuporte"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/plataforma/administradoras": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Lista as administradoras
         * @description Administradoras cadastradas, inclusive as encerradas, por nome. Só o Admin da plataforma; o suporte recebe `403`. Rota da plataforma: não leva `X-Condominio-Id` nem `X-Unidade-Id`.
         */
        get: operations["plataformaListarAdministradoras"];
        put?: never;
        /**
         * Cadastra uma administradora
         * @description Uma administradora pode atender vários condomínios (RN-PL-09). O documento é único: repetir o cadastro responde `409`. Só o Admin da plataforma; o suporte recebe `403`. Rota da plataforma: não leva `X-Condominio-Id` nem `X-Unidade-Id`.
         */
        post: operations["plataformaCadastrarAdministradora"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/plataforma/administradoras/{administradora_id}/encerramento": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Encerra uma administradora
         * @description Sem corpo; vale na hora. Recusada enquanto houver administração vigente de algum condomínio. O encerramento encerra também os membros da equipe (decisão de Pedro de 28/12/2026). Só o Admin da plataforma; o suporte recebe `403`. Rota da plataforma: não leva `X-Condominio-Id` nem `X-Unidade-Id`.
         */
        post: operations["plataformaEncerrarAdministradora"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/plataforma/administradoras/{administradora_id}/equipe": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Lista a equipe de uma administradora
         * @description Só os membros vigentes (decisão de Pedro de 28/12/2026, como D24). Só o Admin da plataforma; o suporte recebe `403`. Rota da plataforma: não leva `X-Condominio-Id` nem `X-Unidade-Id`.
         */
        get: operations["plataformaListarEquipeDaAdministradora"];
        put?: never;
        /**
         * Adiciona uma pessoa à equipe
         * @description A pessoa entra por nome e e-mail exato (normalizado): a conta existente é reaproveitada sem alterar o nome; se não existir, é criada (RN-CD-01). Nenhum e-mail é enviado nesta fase (decisão de Pedro de 28/12/2026): a pessoa nova pede o código de primeiro acesso no app. Só o Admin da plataforma; o suporte recebe `403`. Rota da plataforma: não leva `X-Condominio-Id` nem `X-Unidade-Id`.
         */
        post: operations["plataformaAdicionarPessoaNaEquipe"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/plataforma/administradoras/{administradora_id}/equipe/{membro_id}/encerramento": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Encerra um membro da equipe
         * @description Sem corpo; vale na hora: a requisição seguinte da pessoa é negada nos condomínios da administradora. A conta não é apagada. Só o Admin da plataforma; o suporte recebe `403`. Rota da plataforma: não leva `X-Condominio-Id` nem `X-Unidade-Id`.
         */
        post: operations["plataformaEncerrarPessoaDaEquipe"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/plataforma/condominios/{condominio_id}/transicao": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Faz a transição da forma de gestão
         * @description Única operação que troca a modalidade ou a administradora (decisão de Pedro de 28/12/2026). Só imediata, sem data agendada. Registra quem pediu e a representação verificada, em listas fechadas (sem texto livre na auditoria, como D28), encerra os acessos antigos e abre os novos numa transação. O **acesso** muda na efetivação; o **preço e o plano**, no ciclo seguinte (RN-PL-06, RN 11.1). Para a autogestão, exige fila de solicitações sem pendentes e síndico com mandato vigente ou habilitação aprovada. O suporte perde o acesso na efetivação ao sair do Gestão + Suporte. `administradora_id` é obrigatório só em `com_administradora`. Mantendo `com_administradora` com outra administradora, encerra a administração atual e abre a nova; plano e preço não mudam e `comercial_vigente_desde` é nulo (decisão de Pedro de 28/12/2026). `409 MODALIDADE_JA_VIGENTE` só quando nada muda (mesma modalidade e, em `com_administradora`, mesma administradora). Só o Admin da plataforma; o suporte recebe `403`. Rota da plataforma: não leva `X-Condominio-Id` nem `X-Unidade-Id`.
         */
        post: operations["plataformaTransicionarGestao"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/plataforma/verificacoes": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Lista os pedidos de verificação
         * @description Sem conteúdo de gestão, reclamações nem scores. Do mais antigo para o mais novo. Só o Admin da plataforma; o suporte recebe `403`. Rota da plataforma: não leva `X-Condominio-Id` nem `X-Unidade-Id`.
         */
        get: operations["plataformaListarVerificacoes"];
        put?: never;
        /**
         * Registra um pedido de verificação
         * @description O Admin registra o pedido em nome do interessado; não há rota pública. Nasce `aguardando_comprovantes` e não dá poder algum. Dados exigidos por evento (ausência ou sobra responde `400` no campo): `primeira_habilitacao`, `posse` e `recuperacao` levam `mandato`, mais `unidade` quando a função é `sindico_morador` ou `subsindico` (síndico profissional não tem unidade); `renuncia_ou_destituicao` e `vacancia` levam `encerramento`; `emergencia` leva `substituicao`. `recuperacao` segue as regras de `posse`: com mandato vigente da mesma função, a aprovação responde `409 MANDATO_VIGENTE_JA_EXISTE`. `renuncia_ou_destituicao`, `vacancia` e `emergencia` só valem com o condomínio em `autogestao_essencial` (`422`); os outros três, em qualquer modalidade (decisão de Pedro de 28/12/2026). Só um pedido em andamento por condomínio e evento. Só o Admin da plataforma; o suporte recebe `403`. Rota da plataforma: não leva `X-Condominio-Id` nem `X-Unidade-Id`.
         */
        post: operations["plataformaRegistrarVerificacao"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/plataforma/verificacoes/{verificacao_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Detalha um pedido de verificação
         * @description Traz os metadados dos comprovantes, não o conteúdo. Só o Admin da plataforma; o suporte recebe `403`. Rota da plataforma: não leva `X-Condominio-Id` nem `X-Unidade-Id`.
         */
        get: operations["plataformaObterVerificacao"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/plataforma/verificacoes/{verificacao_id}/comprovantes": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Anexa um comprovante
         * @description O corpo é o próprio arquivo (sem multipart e sem nome de arquivo, que poderia ter dado pessoal; decisão de Pedro de 28/12/2026), guardado localmente e só com dados fictícios. PDF, JPG ou PNG conferidos pelo conteúdo; até 10 MB (10485760 bytes; decisão de Pedro de 28/12/2026). Aceito em `aguardando_comprovantes`, `em_analise` e `em_revisao`. Quando, depois de um envio, estão presentes todos os tipos exigidos, o pedido em `aguardando_comprovantes` passa a `em_analise` (decisão de Pedro de 28/12/2026). Exigidos: `identidade_solicitante`, `identificacao_condominio` e `ata_ou_termo`; com `sindico_profissional`, também `contrato` e `prova_autorizacao`. Só o Admin da plataforma; o suporte recebe `403`. Rota da plataforma: não leva `X-Condominio-Id` nem `X-Unidade-Id`.
         */
        post: operations["plataformaAnexarComprovante"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/plataforma/verificacoes/{verificacao_id}/comprovantes/{comprovante_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Baixa um comprovante
         * @description Só o verificador: Admin que não é o interessado. Cada download é auditado. Só o Admin da plataforma; o suporte recebe `403`. Rota da plataforma: não leva `X-Condominio-Id` nem `X-Unidade-Id`.
         */
        get: operations["plataformaBaixarComprovante"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/plataforma/verificacoes/{verificacao_id}/complemento": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Pede complemento de comprovantes
         * @description De `em_analise` volta para `aguardando_comprovantes`; o próximo envio, com todos os tipos presentes, devolve a `em_analise`. Sem poder provisório. Só o Admin da plataforma; o suporte recebe `403`. Rota da plataforma: não leva `X-Condominio-Id` nem `X-Unidade-Id`.
         */
        post: operations["plataformaPedirComplemento"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/plataforma/verificacoes/{verificacao_id}/aprovacao": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Aprova o pedido e efetiva o evento
         * @description Sem corpo. Só em `em_analise`, por quem não é o interessado. Se o condomínio saiu da autogestão depois do registro, `renuncia_ou_destituicao`, `vacancia` e `emergencia` respondem `422` (decisão de Pedro de 28/12/2026). Efetiva tudo numa transação: registra ou encerra mandato, ou registra a substituição, e, com síndico morador ou subsíndico, cria a unidade se não existir, os vínculos e o mandato. A pessoa entra como `proprietario_representante` e, se a unidade não tiver morador habilitado, como habilitada (decisão de Pedro de 28/12/2026). Vacância aprovada faz o subsíndico assumir na autogestão (RN-CD-12, RN-CD-13). Só o Admin da plataforma; o suporte recebe `403`. Rota da plataforma: não leva `X-Condominio-Id` nem `X-Unidade-Id`.
         */
        post: operations["plataformaAprovarVerificacao"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/plataforma/verificacoes/{verificacao_id}/recusa": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Recusa o pedido
         * @description Motivo obrigatório. Só em `em_analise`, por quem não é o interessado. Só o Admin da plataforma; o suporte recebe `403`. Rota da plataforma: não leva `X-Condominio-Id` nem `X-Unidade-Id`.
         */
        post: operations["plataformaRecusarVerificacao"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/plataforma/verificacoes/{verificacao_id}/contestacao": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Registra a contestação do interessado
         * @description O Admin registra em nome do interessado. De `recusada` passa a `em_revisao`; uma única vez (decisão de Pedro de 28/12/2026). Aceita novos comprovantes. Sem revisor independente, o pedido aguarda, sem prazo. Só o Admin da plataforma; o suporte recebe `403`. Rota da plataforma: não leva `X-Condominio-Id` nem `X-Unidade-Id`.
         */
        post: operations["plataformaContestarVerificacao"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/plataforma/verificacoes/{verificacao_id}/revisao": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Revisa um pedido contestado
         * @description Só em `em_revisao`, por Admin diferente de quem decidiu e do interessado. `aprovada` efetiva como a aprovação, com a mesma exigência de modalidade (`422`); `recusada` é final. `motivo` é obrigatório na recusa (sem ele, `400` no campo). Só o Admin da plataforma; o suporte recebe `403`. Rota da plataforma: não leva `X-Condominio-Id` nem `X-Unidade-Id`.
         */
        post: operations["plataformaRevisarVerificacao"];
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
        /** @description Só dados da plataforma; nenhum dado operacional do condomínio. */
        CondominioPlataforma: {
            id: components["schemas"]["Uuid"];
            /** @example Condomínio Residencial Exemplo */
            nome: string;
            /** @example **.***.***\/0001-** */
            documento_mascarado?: string | null;
            /** @example America/Sao_Paulo */
            fuso_horario?: string | null;
            plano: {
                /** @example essencial */
                codigo: string;
                /** @example Essencial */
                nome: string;
            };
            /**
             * @description Unidades cadastradas, que definem a faixa (RN-PL-01).
             * @example 120
             */
            unidades_apuradas: number;
            administradora_id?: components["schemas"]["Uuid"] | null;
            modalidade_gestao: components["schemas"]["ModalidadeGestao"];
        };
        /**
         * Format: uuid
         * @description Identificador UUID. Todo identificador da API é UUID (Proposta).
         * @example 3f6c1a52-8b1e-4d3a-9a0e-5c1d2b7e9f10
         */
        Uuid: string;
        /**
         * @description Forma de gestão do condomínio (RN-CD-06, RN-PL-08, RN-PL-09; códigos Proposta, C21-16).
         * @enum {string}
         */
        ModalidadeGestao: "com_administradora" | "autogestao_essencial" | "gestao_suporte";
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
        CondominioEntradaPlataforma: {
            /** @example Condomínio Residencial Exemplo */
            nome: string;
            /**
             * @description CNPJ sem pontuação, numérico ou alfanumérico (decisão de Pedro de 28/12/2026).
             * @example 12345678000190
             */
            documento: string;
            /**
             * @description Proposta do ADR-012.
             * @example America/Sao_Paulo
             */
            fuso_horario?: string | null;
            /**
             * @example essencial
             * @enum {string}
             */
            plano_codigo: "essencial" | "gestao_suporte";
            /**
             * @description Dia do ciclo de cobrança da assinatura.
             * @example 10
             */
            ciclo_dia?: number;
            /** @description Só acima de 600 unidades (sob consulta). */
            valor_negociado_centavos?: components["schemas"]["Centavos"] | null;
            franquia_negociada?: number | null;
            modalidade_gestao: components["schemas"]["ModalidadeGestao"];
            /** @description Obrigatório em `com_administradora`; não enviar nas outras modalidades. */
            administradora_id?: components["schemas"]["Uuid"] | null;
        };
        /**
         * Format: int64
         * @description Valor monetário em centavos, inteiro, em reais (BRL). Todo campo de dinheiro usa o sufixo
         *     `_centavos` (Proposta; arquitetura 3.6, RN 12). Exemplo: R$ 150,00 é `15000`.
         * @example 15000
         */
        Centavos: number;
        /** @description Corpo do `PUT /condominios/{condominio_id}`. Sem plano, ciclo nem valor negociado, que mudam só por `/assinatura` (15/11/2026). */
        CondominioAtualizacaoPlataforma: {
            /** @example Condomínio Residencial Exemplo */
            nome: string;
            /**
             * @description CNPJ sem pontuação, numérico ou alfanumérico (decisão de Pedro de 28/12/2026).
             * @example 12345678000190
             */
            documento?: string;
            /**
             * @description Proposta do ADR-012.
             * @example America/Sao_Paulo
             */
            fuso_horario?: string | null;
        };
        AssinaturaEntradaPlataforma: {
            valor_negociado_centavos: components["schemas"]["Centavos"] | null;
            franquia_negociada: number | null;
        };
        AssinaturaPlataforma: {
            condominio_id: components["schemas"]["Uuid"];
            plano: {
                /** @example gestao_suporte */
                codigo: string;
                /** @example Gestão + Suporte */
                nome: string;
            };
            preco_plano_id: components["schemas"]["Uuid"];
            /** @example 10 */
            ciclo_dia?: number;
            /** @description Início do ciclo seguinte (RN-PL-01, RN-PL-06). */
            efetiva_a_partir_de: components["schemas"]["DataHora"];
            valor_negociado_centavos?: components["schemas"]["Centavos"] | null;
            franquia_negociada?: number | null;
        };
        /**
         * Format: date-time
         * @description Data e hora em ISO 8601 com deslocamento de fuso (Proposta).
         * @example 2026-11-10T14:30:00-03:00
         */
        DataHora: string;
        AutorizacaoSuportePlataforma: {
            id: components["schemas"]["Uuid"];
            usuario: {
                id: components["schemas"]["Uuid"];
                /** @example Rita Campos */
                nome: string;
            };
            condominio_id: components["schemas"]["Uuid"];
            inicio: components["schemas"]["DataHora"];
            fim?: components["schemas"]["DataHora"] | null;
            concedido_por: {
                /** @example Admin da Plataforma */
                nome: string;
            };
        };
        AutorizacaoSuporteEntradaPlataforma: {
            /**
             * Format: email
             * @example rita.campos@exemplo.com.br
             */
            email: string;
            condominio_id: components["schemas"]["Uuid"];
            inicio?: components["schemas"]["DataHora"];
        };
        AbrirContextoSuporteEntradaPlataforma: {
            /**
             * @description Motivo do acesso, registrado (SEG-13).
             * @example Atender solicitação de cadastro de moradores.
             */
            finalidade: string;
        };
        /** @description Registro do acesso. Nunca guarda conteúdo de reclamação nem de score (MER/DER 4.3). */
        AcessoSuportePlataforma: {
            id: components["schemas"]["Uuid"];
            autorizacao_id: components["schemas"]["Uuid"];
            /** @description Use este valor em `X-Condominio-Id` nas rotas de `/v1/administradora/*`. */
            condominio_id: components["schemas"]["Uuid"];
            iniciado_em: components["schemas"]["DataHora"];
            encerrado_em?: components["schemas"]["DataHora"] | null;
            /** @example Atender solicitação de cadastro de moradores. */
            finalidade: string;
            /** @description Tela ou recurso acessado, preenchido pelo servidor (arquitetura 4.4). */
            recurso_acessado?: string | null;
        };
        /**
         * Format: date
         * @description Data em ISO 8601, sem hora (`aaaa-mm-dd`). Nos textos de interface vale dd/mm/aaaa.
         * @example 2026-11-10
         */
        Data: string;
        AdministradoraPlataforma: {
            id: components["schemas"]["Uuid"];
            /** @example Administradora Exemplo */
            nome: string;
            /** @example **.***.***\/0001-** */
            documento_mascarado: string;
            encerrada_em: components["schemas"]["DataHora"] | null;
        };
        AdministradoraEntradaPlataforma: {
            /** @example Administradora Exemplo */
            nome: string;
            /**
             * @description CNPJ sem pontuação, numérico ou alfanumérico (decisão de Pedro de 28/12/2026).
             * @example 12345678000190
             */
            documento: string;
        };
        MembroEquipePlataforma: {
            id: components["schemas"]["Uuid"];
            usuario: {
                id: components["schemas"]["Uuid"];
                nome: string;
                /** Format: email */
                email: string;
            };
            inicio: components["schemas"]["DataHora"];
            fim: components["schemas"]["DataHora"] | null;
        };
        MembroEquipeEntradaPlataforma: {
            /** @example Carla Dias */
            nome: string;
            /**
             * Format: email
             * @example carla.dias@exemplo.com.br
             */
            email: string;
        };
        TransicaoEntradaPlataforma: {
            modalidade_gestao: components["schemas"]["ModalidadeGestao"];
            administradora_id?: components["schemas"]["Uuid"] | null;
            /**
             * @description Quem pediu a mudança (lista: decisão de Pedro de 28/12/2026).
             * @enum {string}
             */
            autoridade_solicitante: "administradora" | "sindico" | "subsindico" | "conselho_fiscal" | "assembleia";
            /**
             * @description Como se verificou a representação de quem assume (lista: decisão de Pedro de 28/12/2026).
             * @enum {string}
             */
            representacao_verificada: "mandato_vigente" | "habilitacao_aprovada" | "contrato_administracao" | "contrato_gestao_suporte";
        };
        /** @description `acesso_vigente_desde` é a efetivação; `comercial_vigente_desde`, o início do ciclo seguinte, quando mudam plano e preço (RN-PL-06), ou nulo quando só a administradora muda. */
        TransicaoPlataforma: {
            id: components["schemas"]["Uuid"];
            condominio_id: components["schemas"]["Uuid"];
            modalidade_anterior: components["schemas"]["ModalidadeGestao"];
            modalidade_gestao: components["schemas"]["ModalidadeGestao"];
            administradora_id: components["schemas"]["Uuid"] | null;
            plano: {
                /** @enum {string} */
                codigo: "essencial" | "gestao_suporte";
                nome: string;
            };
            acesso_vigente_desde: components["schemas"]["DataHora"];
            comercial_vigente_desde: components["schemas"]["DataHora"] | null;
        };
        /** @enum {string} */
        EstadoVerificacaoPlataforma: "aguardando_comprovantes" | "em_analise" | "aprovada" | "recusada" | "em_revisao";
        VerificacaoPlataforma: {
            id: components["schemas"]["Uuid"];
            condominio_id: components["schemas"]["Uuid"];
            evento: components["schemas"]["EventoVerificacaoPlataforma"];
            estado: components["schemas"]["EstadoVerificacaoPlataforma"];
            interessado: components["schemas"]["InteressadoVerificacaoPlataforma"];
            mandato: components["schemas"]["MandatoVerificacaoPlataforma"] | null;
            unidade: components["schemas"]["UnidadeVerificacaoPlataforma"] | null;
            encerramento: components["schemas"]["EncerramentoVerificacaoPlataforma"] | null;
            substituicao: components["schemas"]["SubstituicaoVerificacaoPlataforma"] | null;
            comprovantes: components["schemas"]["ComprovantePlataforma"][];
            comprovantes_faltantes: components["schemas"]["TipoComprovantePlataforma"][];
            /** @description Motivo do último complemento pedido ou da recusa. */
            motivo: string | null;
            motivo_contestacao: string | null;
            registrada_em: components["schemas"]["DataHora"];
            registrada_por: {
                nome: string;
            };
            decidida_em: components["schemas"]["DataHora"] | null;
            decidida_por: {
                nome: string;
            } | null;
            revisada_em: components["schemas"]["DataHora"] | null;
            revisada_por: {
                nome: string;
            } | null;
        };
        /** @enum {string} */
        EventoVerificacaoPlataforma: "primeira_habilitacao" | "posse" | "renuncia_ou_destituicao" | "vacancia" | "emergencia" | "recuperacao";
        /** @description Quem pede e receberá o poder. O e-mail exato localiza a conta; a existente não muda de nome. */
        InteressadoVerificacaoPlataforma: {
            /** @example Marta Rocha */
            nome: string;
            /**
             * Format: email
             * @example marta.rocha@exemplo.com.br
             */
            email: string;
        };
        MandatoVerificacaoPlataforma: {
            /** @enum {string} */
            funcao: "sindico_morador" | "sindico_profissional" | "subsindico";
            inicio: components["schemas"]["Data"];
            fim?: components["schemas"]["Data"] | null;
        };
        UnidadeVerificacaoPlataforma: {
            /** @example 302 */
            identificacao: string;
            bloco_nome?: string | null;
        };
        /** @description Encerra o mandato de síndico vigente; data futura é recusada (D30). */
        EncerramentoVerificacaoPlataforma: {
            /**
             * @description Os mesmos motivos do encerramento de mandato (D31).
             * @enum {string}
             */
            motivo: "renuncia" | "destituicao" | "desligamento";
            data: components["schemas"]["Data"];
        };
        SubstituicaoVerificacaoPlataforma: {
            inicio: components["schemas"]["DataHora"];
            fim_previsto: components["schemas"]["DataHora"];
        };
        ComprovantePlataforma: {
            id: components["schemas"]["Uuid"];
            tipo: components["schemas"]["TipoComprovantePlataforma"];
            /** @enum {string} */
            tipo_conteudo: "application/pdf" | "image/jpeg" | "image/png";
            tamanho_bytes: number;
            enviado_em: components["schemas"]["DataHora"];
        };
        /** @enum {string} */
        TipoComprovantePlataforma: "identidade_solicitante" | "identificacao_condominio" | "ata_ou_termo" | "contrato" | "prova_autorizacao";
        VerificacaoEntradaPlataforma: {
            condominio_id: components["schemas"]["Uuid"];
            evento: components["schemas"]["EventoVerificacaoPlataforma"];
            interessado: components["schemas"]["InteressadoVerificacaoPlataforma"];
            mandato?: components["schemas"]["MandatoVerificacaoPlataforma"] | null;
            unidade?: components["schemas"]["UnidadeVerificacaoPlataforma"] | null;
            encerramento?: components["schemas"]["EncerramentoVerificacaoPlataforma"] | null;
            substituicao?: components["schemas"]["SubstituicaoVerificacaoPlataforma"] | null;
        };
        MotivoVerificacaoEntradaPlataforma: {
            /** @example A ata enviada está ilegível. */
            motivo: string;
        };
        RevisaoVerificacaoEntradaPlataforma: {
            /** @enum {string} */
            resultado: "aprovada" | "recusada";
            /** @example A ata enviada está ilegível. */
            motivo?: string;
        };
    };
    responses: {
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
    };
    parameters: {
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
    plataformaListarCondominios: {
        parameters: {
            query?: {
                /** @description Itens por página. Padrão 20, máximo 100 (Proposta). */
                limite?: components["parameters"]["Limite"];
                /** @description Cursor opaco devolvido em `paginacao.proximo_cursor`. Não interpretar nem montar. */
                cursor?: components["parameters"]["Cursor"];
                /** @description Filtra pelo código do plano. */
                plano?: "essencial" | "gestao_suporte";
                /** @description Texto livre no nome. */
                busca?: string;
                /** @description Ordenação. Padrão `nome`. */
                ordenar?: "nome" | "-nome";
            };
            header?: {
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
                     *           "id": "0000019b-0000-4000-8000-00000000019b",
                     *           "nome": "Condomínio Residencial Exemplo",
                     *           "documento_mascarado": "**.***.***\/0001-**",
                     *           "fuso_horario": "America/Sao_Paulo",
                     *           "plano": {
                     *             "codigo": "essencial",
                     *             "nome": "Essencial"
                     *           },
                     *           "unidades_apuradas": 120,
                     *           "administradora_id": "0000019c-0000-4000-8000-00000000019c",
                     *           "modalidade_gestao": "com_administradora"
                     *         }
                     *       ],
                     *       "paginacao": {
                     *         "proximo_cursor": null,
                     *         "tem_mais": false
                     *       }
                     *     }
                     */
                    "application/json": {
                        dados: components["schemas"]["CondominioPlataforma"][];
                        paginacao: components["schemas"]["Paginacao"];
                    };
                };
            };
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            /** @description Sem permissão para o papel efetivo ou sem vínculo com o condomínio (guards de contexto e papel). */
            403: {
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
    plataformaCadastrarCondominio: {
        parameters: {
            query?: never;
            header?: {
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
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "nome": "Condomínio Residencial Exemplo",
                 *       "documento": "12345678000190",
                 *       "fuso_horario": "America/Sao_Paulo",
                 *       "plano_codigo": "essencial",
                 *       "ciclo_dia": 10,
                 *       "modalidade_gestao": "com_administradora",
                 *       "administradora_id": "0000019c-0000-4000-8000-00000000019c"
                 *     }
                 */
                "application/json": components["schemas"]["CondominioEntradaPlataforma"];
            };
        };
        responses: {
            /** @description Condomínio cadastrado. */
            201: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "0000019b-0000-4000-8000-00000000019b",
                     *       "nome": "Condomínio Residencial Exemplo",
                     *       "documento_mascarado": "**.***.***\/0001-**",
                     *       "fuso_horario": "America/Sao_Paulo",
                     *       "plano": {
                     *         "codigo": "essencial",
                     *         "nome": "Essencial"
                     *       },
                     *       "unidades_apuradas": 120,
                     *       "administradora_id": "0000019c-0000-4000-8000-00000000019c",
                     *       "modalidade_gestao": "com_administradora"
                     *     }
                     */
                    "application/json": components["schemas"]["CondominioPlataforma"];
                };
            };
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            /** @description Sem permissão para o papel efetivo ou sem vínculo com o condomínio (guards de contexto e papel). */
            403: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            /** @description Conflito de estado ou repetição barrada por restrição única (guia, seção 8). */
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
    plataformaObterCondominio: {
        parameters: {
            query?: never;
            header?: {
                /**
                 * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
                 *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
                 *     falta também (lacuna).
                 */
                "X-App-Version"?: components["parameters"]["AppVersion"];
            };
            path: {
                /** @description Identificador do condomínio. */
                condominio_id: components["schemas"]["Uuid"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Condomínio. */
            200: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "0000019b-0000-4000-8000-00000000019b",
                     *       "nome": "Condomínio Residencial Exemplo",
                     *       "documento_mascarado": "**.***.***\/0001-**",
                     *       "fuso_horario": "America/Sao_Paulo",
                     *       "plano": {
                     *         "codigo": "essencial",
                     *         "nome": "Essencial"
                     *       },
                     *       "unidades_apuradas": 120,
                     *       "administradora_id": "0000019c-0000-4000-8000-00000000019c",
                     *       "modalidade_gestao": "com_administradora"
                     *     }
                     */
                    "application/json": components["schemas"]["CondominioPlataforma"];
                };
            };
            401: components["responses"]["Erro401"];
            /** @description Sem permissão para o papel efetivo ou sem vínculo com o condomínio (guards de contexto e papel). */
            403: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            404: components["responses"]["Erro404"];
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    plataformaAtualizarCondominio: {
        parameters: {
            query?: never;
            header?: {
                /**
                 * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
                 *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
                 *     falta também (lacuna).
                 */
                "X-App-Version"?: components["parameters"]["AppVersion"];
            };
            path: {
                /** @description Identificador do condomínio. */
                condominio_id: components["schemas"]["Uuid"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "nome": "Condomínio Residencial Exemplo",
                 *       "documento": "12345678000190"
                 *     }
                 */
                "application/json": components["schemas"]["CondominioAtualizacaoPlataforma"];
            };
        };
        responses: {
            /** @description Condomínio atualizado. */
            200: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "0000019b-0000-4000-8000-00000000019b",
                     *       "nome": "Condomínio Residencial Exemplo",
                     *       "documento_mascarado": "**.***.***\/0001-**",
                     *       "fuso_horario": "America/Sao_Paulo",
                     *       "plano": {
                     *         "codigo": "essencial",
                     *         "nome": "Essencial"
                     *       },
                     *       "unidades_apuradas": 120,
                     *       "administradora_id": "0000019c-0000-4000-8000-00000000019c",
                     *       "modalidade_gestao": "com_administradora"
                     *     }
                     */
                    "application/json": components["schemas"]["CondominioPlataforma"];
                };
            };
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            /** @description Sem permissão para o papel efetivo ou sem vínculo com o condomínio (guards de contexto e papel). */
            403: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            404: components["responses"]["Erro404"];
            /** @description Conflito de estado ou repetição barrada por restrição única (guia, seção 8). */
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
    plataformaAlterarAssinatura: {
        parameters: {
            query?: never;
            header?: {
                /**
                 * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
                 *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
                 *     falta também (lacuna).
                 */
                "X-App-Version"?: components["parameters"]["AppVersion"];
            };
            path: {
                /** @description Identificador do condomínio. */
                condominio_id: components["schemas"]["Uuid"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "valor_negociado_centavos": 120000,
                 *       "franquia_negociada": null
                 *     }
                 */
                "application/json": components["schemas"]["AssinaturaEntradaPlataforma"];
            };
        };
        responses: {
            /** @description Assinatura agendada. */
            200: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "condominio_id": "0000019b-0000-4000-8000-00000000019b",
                     *       "plano": {
                     *         "codigo": "essencial",
                     *         "nome": "Essencial"
                     *       },
                     *       "preco_plano_id": "00000193-0000-4000-8000-000000000193",
                     *       "ciclo_dia": 10,
                     *       "efetiva_a_partir_de": "2026-12-10T00:00:00-03:00",
                     *       "valor_negociado_centavos": 120000,
                     *       "franquia_negociada": null
                     *     }
                     */
                    "application/json": components["schemas"]["AssinaturaPlataforma"];
                };
            };
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            /** @description Sem permissão para o papel efetivo ou sem vínculo com o condomínio (guards de contexto e papel). */
            403: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            404: components["responses"]["Erro404"];
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    plataformaListarAutorizacoesDeSuporte: {
        parameters: {
            query?: {
                /** @description Itens por página. Padrão 20, máximo 100 (Proposta). */
                limite?: components["parameters"]["Limite"];
                /** @description Cursor opaco devolvido em `paginacao.proximo_cursor`. Não interpretar nem montar. */
                cursor?: components["parameters"]["Cursor"];
                /** @description Filtra por condomínio. */
                condominio_id?: components["schemas"]["Uuid"];
                /** @description Verdadeiro lista só as vigentes. */
                vigentes?: boolean;
            };
            header?: {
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
                     *           "id": "000001af-0000-4000-8000-0000000001af",
                     *           "usuario": {
                     *             "id": "000001b0-0000-4000-8000-0000000001b0",
                     *             "nome": "Rita Campos"
                     *           },
                     *           "condominio_id": "0000019b-0000-4000-8000-00000000019b",
                     *           "inicio": "2026-11-10T08:00:00-03:00",
                     *           "fim": null,
                     *           "concedido_por": {
                     *             "nome": "Admin da Plataforma"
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
                        dados: components["schemas"]["AutorizacaoSuportePlataforma"][];
                        paginacao: components["schemas"]["Paginacao"];
                    };
                };
            };
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            /** @description Sem permissão para o papel efetivo ou sem vínculo com o condomínio (guards de contexto e papel). */
            403: {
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
    plataformaConcederAcessoDeSuporte: {
        parameters: {
            query?: never;
            header?: {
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
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "email": "rita.campos@exemplo.com.br",
                 *       "condominio_id": "0000019b-0000-4000-8000-00000000019b",
                 *       "inicio": "2026-11-10T08:00:00-03:00"
                 *     }
                 */
                "application/json": components["schemas"]["AutorizacaoSuporteEntradaPlataforma"];
            };
        };
        responses: {
            /** @description Acesso concedido. */
            201: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "000001af-0000-4000-8000-0000000001af",
                     *       "usuario": {
                     *         "id": "000001b0-0000-4000-8000-0000000001b0",
                     *         "nome": "Rita Campos"
                     *       },
                     *       "condominio_id": "0000019b-0000-4000-8000-00000000019b",
                     *       "inicio": "2026-11-10T08:00:00-03:00",
                     *       "fim": null,
                     *       "concedido_por": {
                     *         "nome": "Admin da Plataforma"
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["AutorizacaoSuportePlataforma"];
                };
            };
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            /** @description Sem permissão para o papel efetivo ou sem vínculo com o condomínio (guards de contexto e papel). */
            403: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            /** @description Conflito de estado ou repetição barrada por restrição única (guia, seção 8). */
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
    plataformaEncerrarAcessoDeSuporte: {
        parameters: {
            query?: never;
            header?: {
                /**
                 * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
                 *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
                 *     falta também (lacuna).
                 */
                "X-App-Version"?: components["parameters"]["AppVersion"];
            };
            path: {
                /** @description Identificador da autorização. */
                autorizacao_id: components["schemas"]["Uuid"];
            };
            cookie?: never;
        };
        requestBody?: {
            content: {
                /**
                 * @example {
                 *       "fim": "2026-11-10T18:00:00-03:00"
                 *     }
                 */
                "application/json": {
                    fim?: components["schemas"]["DataHora"];
                };
            };
        };
        responses: {
            /** @description Autorização encerrada. */
            200: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "000001af-0000-4000-8000-0000000001af",
                     *       "usuario": {
                     *         "id": "000001b0-0000-4000-8000-0000000001b0",
                     *         "nome": "Rita Campos"
                     *       },
                     *       "condominio_id": "0000019b-0000-4000-8000-00000000019b",
                     *       "inicio": "2026-11-10T08:00:00-03:00",
                     *       "fim": "2026-11-10T18:00:00-03:00",
                     *       "concedido_por": {
                     *         "nome": "Admin da Plataforma"
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["AutorizacaoSuportePlataforma"];
                };
            };
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            /** @description Sem permissão para o papel efetivo ou sem vínculo com o condomínio (guards de contexto e papel). */
            403: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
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
    plataformaAbrirContextoDeSuporte: {
        parameters: {
            query?: never;
            header?: {
                /**
                 * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
                 *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
                 *     falta também (lacuna).
                 */
                "X-App-Version"?: components["parameters"]["AppVersion"];
            };
            path: {
                /** @description Identificador do condomínio. */
                condominio_id: components["schemas"]["Uuid"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "finalidade": "Atender solicitação de cadastro de moradores."
                 *     }
                 */
                "application/json": components["schemas"]["AbrirContextoSuporteEntradaPlataforma"];
            };
        };
        responses: {
            /** @description Contexto aberto e acesso registrado. */
            201: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "000001b9-0000-4000-8000-0000000001b9",
                     *       "autorizacao_id": "000001af-0000-4000-8000-0000000001af",
                     *       "condominio_id": "0000019b-0000-4000-8000-00000000019b",
                     *       "iniciado_em": "2026-11-10T09:00:00-03:00",
                     *       "encerrado_em": null,
                     *       "finalidade": "Atender solicitação de cadastro de moradores.",
                     *       "recurso_acessado": null
                     *     }
                     */
                    "application/json": components["schemas"]["AcessoSuportePlataforma"];
                };
            };
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            /** @description Sem permissão para o papel efetivo ou sem vínculo com o condomínio (guards de contexto e papel). */
            403: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            404: components["responses"]["Erro404"];
            /** @description Conflito de estado ou repetição barrada por restrição única (guia, seção 8). */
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
    plataformaEncerrarContextoDeSuporte: {
        parameters: {
            query?: never;
            header?: {
                /**
                 * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
                 *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
                 *     falta também (lacuna).
                 */
                "X-App-Version"?: components["parameters"]["AppVersion"];
            };
            path: {
                /** @description Identificador do acesso. */
                acesso_id: components["schemas"]["Uuid"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Acesso encerrado. */
            200: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "000001b9-0000-4000-8000-0000000001b9",
                     *       "autorizacao_id": "000001af-0000-4000-8000-0000000001af",
                     *       "condominio_id": "0000019b-0000-4000-8000-00000000019b",
                     *       "iniciado_em": "2026-11-10T09:00:00-03:00",
                     *       "encerrado_em": "2026-11-10T09:30:00-03:00",
                     *       "finalidade": "Atender solicitação de cadastro de moradores.",
                     *       "recurso_acessado": null
                     *     }
                     */
                    "application/json": components["schemas"]["AcessoSuportePlataforma"];
                };
            };
            401: components["responses"]["Erro401"];
            /** @description Sem permissão para o papel efetivo ou sem vínculo com o condomínio (guards de contexto e papel). */
            403: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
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
    plataformaListarAcessosDeSuporte: {
        parameters: {
            query?: {
                /** @description Itens por página. Padrão 20, máximo 100 (Proposta). */
                limite?: components["parameters"]["Limite"];
                /** @description Cursor opaco devolvido em `paginacao.proximo_cursor`. Não interpretar nem montar. */
                cursor?: components["parameters"]["Cursor"];
                /** @description Filtra por condomínio. */
                condominio_id?: components["schemas"]["Uuid"];
                /** @description Filtra por pessoa do suporte. */
                usuario_id?: components["schemas"]["Uuid"];
                /** @description Iniciados a partir desta data (aaaa-mm-dd). */
                de?: components["schemas"]["Data"];
                /** @description Iniciados até esta data (aaaa-mm-dd). */
                ate?: components["schemas"]["Data"];
                /** @description Ordenação. Padrão `-iniciado_em`. */
                ordenar?: "iniciado_em" | "-iniciado_em";
            };
            header?: {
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
                     *           "id": "000001b9-0000-4000-8000-0000000001b9",
                     *           "autorizacao_id": "000001af-0000-4000-8000-0000000001af",
                     *           "condominio_id": "0000019b-0000-4000-8000-00000000019b",
                     *           "iniciado_em": "2026-11-10T09:00:00-03:00",
                     *           "encerrado_em": null,
                     *           "finalidade": "Atender solicitação de cadastro de moradores.",
                     *           "recurso_acessado": null
                     *         }
                     *       ],
                     *       "paginacao": {
                     *         "proximo_cursor": null,
                     *         "tem_mais": false
                     *       }
                     *     }
                     */
                    "application/json": {
                        dados: components["schemas"]["AcessoSuportePlataforma"][];
                        paginacao: components["schemas"]["Paginacao"];
                    };
                };
            };
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            /** @description Sem permissão para o papel efetivo ou sem vínculo com o condomínio (guards de contexto e papel). */
            403: {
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
    plataformaListarAdministradoras: {
        parameters: {
            query?: {
                /** @description Itens por página. Padrão 20, máximo 100 (Proposta). */
                limite?: components["parameters"]["Limite"];
                /** @description Cursor opaco devolvido em `paginacao.proximo_cursor`. Não interpretar nem montar. */
                cursor?: components["parameters"]["Cursor"];
            };
            header?: {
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
                     *           "id": "0000019c-0000-4000-8000-00000000019c",
                     *           "nome": "Administradora Exemplo",
                     *           "documento_mascarado": "**.***.***\/0001-**",
                     *           "encerrada_em": null
                     *         }
                     *       ],
                     *       "paginacao": {
                     *         "proximo_cursor": null,
                     *         "tem_mais": false
                     *       }
                     *     }
                     */
                    "application/json": {
                        dados: components["schemas"]["AdministradoraPlataforma"][];
                        paginacao: components["schemas"]["Paginacao"];
                    };
                };
            };
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            /** @description Sem permissão. */
            403: {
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
    plataformaCadastrarAdministradora: {
        parameters: {
            query?: never;
            header?: {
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
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "nome": "Administradora Exemplo",
                 *       "documento": "12345678000190"
                 *     }
                 */
                "application/json": components["schemas"]["AdministradoraEntradaPlataforma"];
            };
        };
        responses: {
            /** @description Administradora cadastrada. */
            201: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "0000019c-0000-4000-8000-00000000019c",
                     *       "nome": "Administradora Exemplo",
                     *       "documento_mascarado": "**.***.***\/0001-**",
                     *       "encerrada_em": null
                     *     }
                     */
                    "application/json": components["schemas"]["AdministradoraPlataforma"];
                };
            };
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            /** @description Sem permissão. */
            403: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            /** @description Conflito de estado ou repetição barrada por restrição única (guia, seção 8). */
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
    plataformaEncerrarAdministradora: {
        parameters: {
            query?: never;
            header?: {
                /**
                 * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
                 *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
                 *     falta também (lacuna).
                 */
                "X-App-Version"?: components["parameters"]["AppVersion"];
            };
            path: {
                /** @description Identificador da administradora. */
                administradora_id: components["schemas"]["Uuid"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Administradora encerrada. */
            200: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "0000019c-0000-4000-8000-00000000019c",
                     *       "nome": "Administradora Exemplo",
                     *       "documento_mascarado": "**.***.***\/0001-**",
                     *       "encerrada_em": "2026-11-10T18:00:00-03:00"
                     *     }
                     */
                    "application/json": components["schemas"]["AdministradoraPlataforma"];
                };
            };
            401: components["responses"]["Erro401"];
            /** @description Sem permissão. */
            403: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            404: components["responses"]["Erro404"];
            /** @description Conflito de estado ou repetição barrada por restrição única (guia, seção 8). */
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
    plataformaListarEquipeDaAdministradora: {
        parameters: {
            query?: {
                /** @description Itens por página. Padrão 20, máximo 100 (Proposta). */
                limite?: components["parameters"]["Limite"];
                /** @description Cursor opaco devolvido em `paginacao.proximo_cursor`. Não interpretar nem montar. */
                cursor?: components["parameters"]["Cursor"];
            };
            header?: {
                /**
                 * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
                 *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
                 *     falta também (lacuna).
                 */
                "X-App-Version"?: components["parameters"]["AppVersion"];
            };
            path: {
                /** @description Identificador da administradora. */
                administradora_id: components["schemas"]["Uuid"];
            };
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
                     *           "id": "000001d0-0000-4000-8000-0000000001d0",
                     *           "usuario": {
                     *             "id": "000001d1-0000-4000-8000-0000000001d1",
                     *             "nome": "Carla Dias",
                     *             "email": "carla.dias@exemplo.com.br"
                     *           },
                     *           "inicio": "2026-11-10T09:00:00-03:00",
                     *           "fim": null
                     *         }
                     *       ],
                     *       "paginacao": {
                     *         "proximo_cursor": null,
                     *         "tem_mais": false
                     *       }
                     *     }
                     */
                    "application/json": {
                        dados: components["schemas"]["MembroEquipePlataforma"][];
                        paginacao: components["schemas"]["Paginacao"];
                    };
                };
            };
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            /** @description Sem permissão. */
            403: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            404: components["responses"]["Erro404"];
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    plataformaAdicionarPessoaNaEquipe: {
        parameters: {
            query?: never;
            header?: {
                /**
                 * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
                 *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
                 *     falta também (lacuna).
                 */
                "X-App-Version"?: components["parameters"]["AppVersion"];
            };
            path: {
                /** @description Identificador da administradora. */
                administradora_id: components["schemas"]["Uuid"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "nome": "Carla Dias",
                 *       "email": "carla.dias@exemplo.com.br"
                 *     }
                 */
                "application/json": components["schemas"]["MembroEquipeEntradaPlataforma"];
            };
        };
        responses: {
            /** @description Pessoa adicionada. */
            201: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "000001d0-0000-4000-8000-0000000001d0",
                     *       "usuario": {
                     *         "id": "000001d1-0000-4000-8000-0000000001d1",
                     *         "nome": "Carla Dias",
                     *         "email": "carla.dias@exemplo.com.br"
                     *       },
                     *       "inicio": "2026-11-10T09:00:00-03:00",
                     *       "fim": null
                     *     }
                     */
                    "application/json": components["schemas"]["MembroEquipePlataforma"];
                };
            };
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            /** @description Sem permissão. */
            403: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            404: components["responses"]["Erro404"];
            /** @description Conflito de estado ou repetição barrada por restrição única (guia, seção 8). */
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
    plataformaEncerrarPessoaDaEquipe: {
        parameters: {
            query?: never;
            header?: {
                /**
                 * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
                 *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
                 *     falta também (lacuna).
                 */
                "X-App-Version"?: components["parameters"]["AppVersion"];
            };
            path: {
                /** @description Identificador da administradora. */
                administradora_id: components["schemas"]["Uuid"];
                /** @description Identificador do membro da equipe. */
                membro_id: components["schemas"]["Uuid"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Membro encerrado. */
            200: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "000001d0-0000-4000-8000-0000000001d0",
                     *       "usuario": {
                     *         "id": "000001d1-0000-4000-8000-0000000001d1",
                     *         "nome": "Carla Dias",
                     *         "email": "carla.dias@exemplo.com.br"
                     *       },
                     *       "inicio": "2026-11-10T09:00:00-03:00",
                     *       "fim": "2026-11-10T18:00:00-03:00"
                     *     }
                     */
                    "application/json": components["schemas"]["MembroEquipePlataforma"];
                };
            };
            401: components["responses"]["Erro401"];
            /** @description Sem permissão. */
            403: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            404: components["responses"]["Erro404"];
            /** @description Conflito de estado ou repetição barrada por restrição única (guia, seção 8). */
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
    plataformaTransicionarGestao: {
        parameters: {
            query?: never;
            header?: {
                /**
                 * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
                 *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
                 *     falta também (lacuna).
                 */
                "X-App-Version"?: components["parameters"]["AppVersion"];
            };
            path: {
                /** @description Identificador do condomínio. */
                condominio_id: components["schemas"]["Uuid"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "modalidade_gestao": "autogestao_essencial",
                 *       "autoridade_solicitante": "sindico",
                 *       "representacao_verificada": "mandato_vigente"
                 *     }
                 */
                "application/json": components["schemas"]["TransicaoEntradaPlataforma"];
            };
        };
        responses: {
            /** @description Transição efetivada. */
            201: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "000001e0-0000-4000-8000-0000000001e0",
                     *       "condominio_id": "0000019b-0000-4000-8000-00000000019b",
                     *       "modalidade_anterior": "gestao_suporte",
                     *       "modalidade_gestao": "autogestao_essencial",
                     *       "administradora_id": null,
                     *       "plano": {
                     *         "codigo": "essencial",
                     *         "nome": "Essencial"
                     *       },
                     *       "acesso_vigente_desde": "2026-11-10T09:00:00-03:00",
                     *       "comercial_vigente_desde": "2026-12-10T00:00:00-03:00"
                     *     }
                     */
                    "application/json": components["schemas"]["TransicaoPlataforma"];
                };
            };
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            /** @description Sem permissão. */
            403: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            404: components["responses"]["Erro404"];
            /** @description Conflito de estado ou repetição barrada por restrição única (guia, seção 8). */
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
    plataformaListarVerificacoes: {
        parameters: {
            query?: {
                /** @description Um ou mais estados, separados por vírgula. */
                estado?: components["schemas"]["EstadoVerificacaoPlataforma"][];
                /** @description Filtra por condomínio. */
                condominio_id?: components["schemas"]["Uuid"];
                /** @description Itens por página. Padrão 20, máximo 100 (Proposta). */
                limite?: components["parameters"]["Limite"];
                /** @description Cursor opaco devolvido em `paginacao.proximo_cursor`. Não interpretar nem montar. */
                cursor?: components["parameters"]["Cursor"];
            };
            header?: {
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
                     *           "id": "000001f0-0000-4000-8000-0000000001f0",
                     *           "condominio_id": "0000019b-0000-4000-8000-00000000019b",
                     *           "evento": "primeira_habilitacao",
                     *           "estado": "aguardando_comprovantes",
                     *           "interessado": {
                     *             "nome": "Marta Rocha",
                     *             "email": "marta.rocha@exemplo.com.br"
                     *           },
                     *           "mandato": {
                     *             "funcao": "sindico_morador",
                     *             "inicio": "2026-11-01",
                     *             "fim": "2028-10-31"
                     *           },
                     *           "unidade": {
                     *             "identificacao": "302",
                     *             "bloco_nome": "Bloco B"
                     *           },
                     *           "encerramento": null,
                     *           "substituicao": null,
                     *           "comprovantes": [],
                     *           "comprovantes_faltantes": [
                     *             "identidade_solicitante",
                     *             "identificacao_condominio",
                     *             "ata_ou_termo"
                     *           ],
                     *           "motivo": null,
                     *           "motivo_contestacao": null,
                     *           "registrada_em": "2026-11-10T09:00:00-03:00",
                     *           "registrada_por": {
                     *             "nome": "Admin da Plataforma"
                     *           },
                     *           "decidida_em": null,
                     *           "decidida_por": null,
                     *           "revisada_em": null,
                     *           "revisada_por": null
                     *         }
                     *       ],
                     *       "paginacao": {
                     *         "proximo_cursor": null,
                     *         "tem_mais": false
                     *       }
                     *     }
                     */
                    "application/json": {
                        dados: components["schemas"]["VerificacaoPlataforma"][];
                        paginacao: components["schemas"]["Paginacao"];
                    };
                };
            };
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            /** @description Sem permissão. */
            403: {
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
    plataformaRegistrarVerificacao: {
        parameters: {
            query?: never;
            header?: {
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
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "condominio_id": "0000019b-0000-4000-8000-00000000019b",
                 *       "evento": "primeira_habilitacao",
                 *       "interessado": {
                 *         "nome": "Marta Rocha",
                 *         "email": "marta.rocha@exemplo.com.br"
                 *       },
                 *       "mandato": {
                 *         "funcao": "sindico_morador",
                 *         "inicio": "2026-11-01",
                 *         "fim": "2028-10-31"
                 *       },
                 *       "unidade": {
                 *         "identificacao": "302",
                 *         "bloco_nome": "Bloco B"
                 *       }
                 *     }
                 */
                "application/json": components["schemas"]["VerificacaoEntradaPlataforma"];
            };
        };
        responses: {
            /** @description Pedido registrado. */
            201: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "000001f0-0000-4000-8000-0000000001f0",
                     *       "condominio_id": "0000019b-0000-4000-8000-00000000019b",
                     *       "evento": "primeira_habilitacao",
                     *       "estado": "aguardando_comprovantes",
                     *       "interessado": {
                     *         "nome": "Marta Rocha",
                     *         "email": "marta.rocha@exemplo.com.br"
                     *       },
                     *       "mandato": {
                     *         "funcao": "sindico_morador",
                     *         "inicio": "2026-11-01",
                     *         "fim": "2028-10-31"
                     *       },
                     *       "unidade": {
                     *         "identificacao": "302",
                     *         "bloco_nome": "Bloco B"
                     *       },
                     *       "encerramento": null,
                     *       "substituicao": null,
                     *       "comprovantes": [],
                     *       "comprovantes_faltantes": [
                     *         "identidade_solicitante",
                     *         "identificacao_condominio",
                     *         "ata_ou_termo"
                     *       ],
                     *       "motivo": null,
                     *       "motivo_contestacao": null,
                     *       "registrada_em": "2026-11-10T09:00:00-03:00",
                     *       "registrada_por": {
                     *         "nome": "Admin da Plataforma"
                     *       },
                     *       "decidida_em": null,
                     *       "decidida_por": null,
                     *       "revisada_em": null,
                     *       "revisada_por": null
                     *     }
                     */
                    "application/json": components["schemas"]["VerificacaoPlataforma"];
                };
            };
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            /** @description Sem permissão. */
            403: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            /** @description Conflito de estado ou repetição barrada por restrição única (guia, seção 8). */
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
    plataformaObterVerificacao: {
        parameters: {
            query?: never;
            header?: {
                /**
                 * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
                 *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
                 *     falta também (lacuna).
                 */
                "X-App-Version"?: components["parameters"]["AppVersion"];
            };
            path: {
                /** @description Identificador do pedido de verificação. */
                verificacao_id: components["schemas"]["Uuid"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Pedido. */
            200: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "000001f0-0000-4000-8000-0000000001f0",
                     *       "condominio_id": "0000019b-0000-4000-8000-00000000019b",
                     *       "evento": "primeira_habilitacao",
                     *       "estado": "em_analise",
                     *       "interessado": {
                     *         "nome": "Marta Rocha",
                     *         "email": "marta.rocha@exemplo.com.br"
                     *       },
                     *       "mandato": {
                     *         "funcao": "sindico_morador",
                     *         "inicio": "2026-11-01",
                     *         "fim": "2028-10-31"
                     *       },
                     *       "unidade": {
                     *         "identificacao": "302",
                     *         "bloco_nome": "Bloco B"
                     *       },
                     *       "encerramento": null,
                     *       "substituicao": null,
                     *       "comprovantes": [
                     *         {
                     *           "id": "000001f2-0000-4000-8000-0000000001f2",
                     *           "tipo": "identidade_solicitante",
                     *           "tipo_conteudo": "application/pdf",
                     *           "tamanho_bytes": 48213,
                     *           "enviado_em": "2026-11-10T09:05:00-03:00"
                     *         },
                     *         {
                     *           "id": "000001f3-0000-4000-8000-0000000001f3",
                     *           "tipo": "identificacao_condominio",
                     *           "tipo_conteudo": "application/pdf",
                     *           "tamanho_bytes": 48213,
                     *           "enviado_em": "2026-11-10T09:05:00-03:00"
                     *         },
                     *         {
                     *           "id": "000001f1-0000-4000-8000-0000000001f1",
                     *           "tipo": "ata_ou_termo",
                     *           "tipo_conteudo": "application/pdf",
                     *           "tamanho_bytes": 48213,
                     *           "enviado_em": "2026-11-10T09:05:00-03:00"
                     *         }
                     *       ],
                     *       "comprovantes_faltantes": [],
                     *       "motivo": null,
                     *       "motivo_contestacao": null,
                     *       "registrada_em": "2026-11-10T09:00:00-03:00",
                     *       "registrada_por": {
                     *         "nome": "Admin da Plataforma"
                     *       },
                     *       "decidida_em": null,
                     *       "decidida_por": null,
                     *       "revisada_em": null,
                     *       "revisada_por": null
                     *     }
                     */
                    "application/json": components["schemas"]["VerificacaoPlataforma"];
                };
            };
            401: components["responses"]["Erro401"];
            /** @description Sem permissão. */
            403: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            404: components["responses"]["Erro404"];
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    plataformaAnexarComprovante: {
        parameters: {
            query: {
                /** @description Tipo do comprovante. */
                tipo: components["schemas"]["TipoComprovantePlataforma"];
            };
            header?: {
                /**
                 * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
                 *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
                 *     falta também (lacuna).
                 */
                "X-App-Version"?: components["parameters"]["AppVersion"];
            };
            path: {
                /** @description Identificador do pedido de verificação. */
                verificacao_id: components["schemas"]["Uuid"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/pdf": string;
                "image/jpeg": string;
                "image/png": string;
            };
        };
        responses: {
            /** @description Comprovante guardado; devolve o pedido. */
            201: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "000001f0-0000-4000-8000-0000000001f0",
                     *       "condominio_id": "0000019b-0000-4000-8000-00000000019b",
                     *       "evento": "primeira_habilitacao",
                     *       "estado": "em_analise",
                     *       "interessado": {
                     *         "nome": "Marta Rocha",
                     *         "email": "marta.rocha@exemplo.com.br"
                     *       },
                     *       "mandato": {
                     *         "funcao": "sindico_morador",
                     *         "inicio": "2026-11-01",
                     *         "fim": "2028-10-31"
                     *       },
                     *       "unidade": {
                     *         "identificacao": "302",
                     *         "bloco_nome": "Bloco B"
                     *       },
                     *       "encerramento": null,
                     *       "substituicao": null,
                     *       "comprovantes": [
                     *         {
                     *           "id": "000001f2-0000-4000-8000-0000000001f2",
                     *           "tipo": "identidade_solicitante",
                     *           "tipo_conteudo": "application/pdf",
                     *           "tamanho_bytes": 48213,
                     *           "enviado_em": "2026-11-10T09:05:00-03:00"
                     *         },
                     *         {
                     *           "id": "000001f3-0000-4000-8000-0000000001f3",
                     *           "tipo": "identificacao_condominio",
                     *           "tipo_conteudo": "application/pdf",
                     *           "tamanho_bytes": 48213,
                     *           "enviado_em": "2026-11-10T09:05:00-03:00"
                     *         },
                     *         {
                     *           "id": "000001f1-0000-4000-8000-0000000001f1",
                     *           "tipo": "ata_ou_termo",
                     *           "tipo_conteudo": "application/pdf",
                     *           "tamanho_bytes": 48213,
                     *           "enviado_em": "2026-11-10T09:05:00-03:00"
                     *         }
                     *       ],
                     *       "comprovantes_faltantes": [],
                     *       "motivo": null,
                     *       "motivo_contestacao": null,
                     *       "registrada_em": "2026-11-10T09:00:00-03:00",
                     *       "registrada_por": {
                     *         "nome": "Admin da Plataforma"
                     *       },
                     *       "decidida_em": null,
                     *       "decidida_por": null,
                     *       "revisada_em": null,
                     *       "revisada_por": null
                     *     }
                     */
                    "application/json": components["schemas"]["VerificacaoPlataforma"];
                };
            };
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            /** @description Sem permissão. */
            403: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            404: components["responses"]["Erro404"];
            /** @description Conflito de estado ou repetição barrada por restrição única (guia, seção 8). */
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
    plataformaBaixarComprovante: {
        parameters: {
            query?: never;
            header?: {
                /**
                 * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
                 *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
                 *     falta também (lacuna).
                 */
                "X-App-Version"?: components["parameters"]["AppVersion"];
            };
            path: {
                /** @description Identificador do pedido de verificação. */
                verificacao_id: components["schemas"]["Uuid"];
                /** @description Identificador do comprovante. */
                comprovante_id: components["schemas"]["Uuid"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description O arquivo, como anexado. */
            200: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /** @example (conteúdo binário) */
                    "application/pdf": string;
                    /** @example (conteúdo binário) */
                    "image/jpeg": string;
                    /** @example (conteúdo binário) */
                    "image/png": string;
                };
            };
            401: components["responses"]["Erro401"];
            /** @description Sem permissão. */
            403: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            404: components["responses"]["Erro404"];
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    plataformaPedirComplemento: {
        parameters: {
            query?: never;
            header?: {
                /**
                 * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
                 *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
                 *     falta também (lacuna).
                 */
                "X-App-Version"?: components["parameters"]["AppVersion"];
            };
            path: {
                /** @description Identificador do pedido de verificação. */
                verificacao_id: components["schemas"]["Uuid"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "motivo": "A ata enviada está ilegível."
                 *     }
                 */
                "application/json": components["schemas"]["MotivoVerificacaoEntradaPlataforma"];
            };
        };
        responses: {
            /** @description Aguardando comprovantes. */
            200: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "000001f0-0000-4000-8000-0000000001f0",
                     *       "condominio_id": "0000019b-0000-4000-8000-00000000019b",
                     *       "evento": "primeira_habilitacao",
                     *       "estado": "aguardando_comprovantes",
                     *       "interessado": {
                     *         "nome": "Marta Rocha",
                     *         "email": "marta.rocha@exemplo.com.br"
                     *       },
                     *       "mandato": {
                     *         "funcao": "sindico_morador",
                     *         "inicio": "2026-11-01",
                     *         "fim": "2028-10-31"
                     *       },
                     *       "unidade": {
                     *         "identificacao": "302",
                     *         "bloco_nome": "Bloco B"
                     *       },
                     *       "encerramento": null,
                     *       "substituicao": null,
                     *       "comprovantes": [
                     *         {
                     *           "id": "000001f2-0000-4000-8000-0000000001f2",
                     *           "tipo": "identidade_solicitante",
                     *           "tipo_conteudo": "application/pdf",
                     *           "tamanho_bytes": 48213,
                     *           "enviado_em": "2026-11-10T09:05:00-03:00"
                     *         },
                     *         {
                     *           "id": "000001f3-0000-4000-8000-0000000001f3",
                     *           "tipo": "identificacao_condominio",
                     *           "tipo_conteudo": "application/pdf",
                     *           "tamanho_bytes": 48213,
                     *           "enviado_em": "2026-11-10T09:05:00-03:00"
                     *         },
                     *         {
                     *           "id": "000001f1-0000-4000-8000-0000000001f1",
                     *           "tipo": "ata_ou_termo",
                     *           "tipo_conteudo": "application/pdf",
                     *           "tamanho_bytes": 48213,
                     *           "enviado_em": "2026-11-10T09:05:00-03:00"
                     *         }
                     *       ],
                     *       "comprovantes_faltantes": [],
                     *       "motivo": "A ata enviada está ilegível.",
                     *       "motivo_contestacao": null,
                     *       "registrada_em": "2026-11-10T09:00:00-03:00",
                     *       "registrada_por": {
                     *         "nome": "Admin da Plataforma"
                     *       },
                     *       "decidida_em": null,
                     *       "decidida_por": null,
                     *       "revisada_em": null,
                     *       "revisada_por": null
                     *     }
                     */
                    "application/json": components["schemas"]["VerificacaoPlataforma"];
                };
            };
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            /** @description Sem permissão. */
            403: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            404: components["responses"]["Erro404"];
            /** @description Conflito de estado ou repetição barrada por restrição única (guia, seção 8). */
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
    plataformaAprovarVerificacao: {
        parameters: {
            query?: never;
            header?: {
                /**
                 * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
                 *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
                 *     falta também (lacuna).
                 */
                "X-App-Version"?: components["parameters"]["AppVersion"];
            };
            path: {
                /** @description Identificador do pedido de verificação. */
                verificacao_id: components["schemas"]["Uuid"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Aprovado e efetivado. */
            200: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "000001f0-0000-4000-8000-0000000001f0",
                     *       "condominio_id": "0000019b-0000-4000-8000-00000000019b",
                     *       "evento": "primeira_habilitacao",
                     *       "estado": "aprovada",
                     *       "interessado": {
                     *         "nome": "Marta Rocha",
                     *         "email": "marta.rocha@exemplo.com.br"
                     *       },
                     *       "mandato": {
                     *         "funcao": "sindico_morador",
                     *         "inicio": "2026-11-01",
                     *         "fim": "2028-10-31"
                     *       },
                     *       "unidade": {
                     *         "identificacao": "302",
                     *         "bloco_nome": "Bloco B"
                     *       },
                     *       "encerramento": null,
                     *       "substituicao": null,
                     *       "comprovantes": [
                     *         {
                     *           "id": "000001f2-0000-4000-8000-0000000001f2",
                     *           "tipo": "identidade_solicitante",
                     *           "tipo_conteudo": "application/pdf",
                     *           "tamanho_bytes": 48213,
                     *           "enviado_em": "2026-11-10T09:05:00-03:00"
                     *         },
                     *         {
                     *           "id": "000001f3-0000-4000-8000-0000000001f3",
                     *           "tipo": "identificacao_condominio",
                     *           "tipo_conteudo": "application/pdf",
                     *           "tamanho_bytes": 48213,
                     *           "enviado_em": "2026-11-10T09:05:00-03:00"
                     *         },
                     *         {
                     *           "id": "000001f1-0000-4000-8000-0000000001f1",
                     *           "tipo": "ata_ou_termo",
                     *           "tipo_conteudo": "application/pdf",
                     *           "tamanho_bytes": 48213,
                     *           "enviado_em": "2026-11-10T09:05:00-03:00"
                     *         }
                     *       ],
                     *       "comprovantes_faltantes": [],
                     *       "motivo": null,
                     *       "motivo_contestacao": null,
                     *       "registrada_em": "2026-11-10T09:00:00-03:00",
                     *       "registrada_por": {
                     *         "nome": "Admin da Plataforma"
                     *       },
                     *       "decidida_em": "2026-11-10T11:00:00-03:00",
                     *       "decidida_por": {
                     *         "nome": "Admin Verificador"
                     *       },
                     *       "revisada_em": null,
                     *       "revisada_por": null
                     *     }
                     */
                    "application/json": components["schemas"]["VerificacaoPlataforma"];
                };
            };
            401: components["responses"]["Erro401"];
            /** @description Sem permissão. */
            403: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            404: components["responses"]["Erro404"];
            /** @description Conflito de estado ou repetição barrada por restrição única (guia, seção 8). */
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
    plataformaRecusarVerificacao: {
        parameters: {
            query?: never;
            header?: {
                /**
                 * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
                 *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
                 *     falta também (lacuna).
                 */
                "X-App-Version"?: components["parameters"]["AppVersion"];
            };
            path: {
                /** @description Identificador do pedido de verificação. */
                verificacao_id: components["schemas"]["Uuid"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "motivo": "A ata enviada está ilegível."
                 *     }
                 */
                "application/json": components["schemas"]["MotivoVerificacaoEntradaPlataforma"];
            };
        };
        responses: {
            /** @description Recusado. */
            200: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "000001f0-0000-4000-8000-0000000001f0",
                     *       "condominio_id": "0000019b-0000-4000-8000-00000000019b",
                     *       "evento": "primeira_habilitacao",
                     *       "estado": "recusada",
                     *       "interessado": {
                     *         "nome": "Marta Rocha",
                     *         "email": "marta.rocha@exemplo.com.br"
                     *       },
                     *       "mandato": {
                     *         "funcao": "sindico_morador",
                     *         "inicio": "2026-11-01",
                     *         "fim": "2028-10-31"
                     *       },
                     *       "unidade": {
                     *         "identificacao": "302",
                     *         "bloco_nome": "Bloco B"
                     *       },
                     *       "encerramento": null,
                     *       "substituicao": null,
                     *       "comprovantes": [
                     *         {
                     *           "id": "000001f2-0000-4000-8000-0000000001f2",
                     *           "tipo": "identidade_solicitante",
                     *           "tipo_conteudo": "application/pdf",
                     *           "tamanho_bytes": 48213,
                     *           "enviado_em": "2026-11-10T09:05:00-03:00"
                     *         },
                     *         {
                     *           "id": "000001f3-0000-4000-8000-0000000001f3",
                     *           "tipo": "identificacao_condominio",
                     *           "tipo_conteudo": "application/pdf",
                     *           "tamanho_bytes": 48213,
                     *           "enviado_em": "2026-11-10T09:05:00-03:00"
                     *         },
                     *         {
                     *           "id": "000001f1-0000-4000-8000-0000000001f1",
                     *           "tipo": "ata_ou_termo",
                     *           "tipo_conteudo": "application/pdf",
                     *           "tamanho_bytes": 48213,
                     *           "enviado_em": "2026-11-10T09:05:00-03:00"
                     *         }
                     *       ],
                     *       "comprovantes_faltantes": [],
                     *       "motivo": "A ata enviada está ilegível.",
                     *       "motivo_contestacao": null,
                     *       "registrada_em": "2026-11-10T09:00:00-03:00",
                     *       "registrada_por": {
                     *         "nome": "Admin da Plataforma"
                     *       },
                     *       "decidida_em": "2026-11-10T11:00:00-03:00",
                     *       "decidida_por": {
                     *         "nome": "Admin Verificador"
                     *       },
                     *       "revisada_em": null,
                     *       "revisada_por": null
                     *     }
                     */
                    "application/json": components["schemas"]["VerificacaoPlataforma"];
                };
            };
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            /** @description Sem permissão. */
            403: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            404: components["responses"]["Erro404"];
            /** @description Conflito de estado ou repetição barrada por restrição única (guia, seção 8). */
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
    plataformaContestarVerificacao: {
        parameters: {
            query?: never;
            header?: {
                /**
                 * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
                 *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
                 *     falta também (lacuna).
                 */
                "X-App-Version"?: components["parameters"]["AppVersion"];
            };
            path: {
                /** @description Identificador do pedido de verificação. */
                verificacao_id: components["schemas"]["Uuid"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "motivo": "O interessado apresentou a ata registrada."
                 *     }
                 */
                "application/json": components["schemas"]["MotivoVerificacaoEntradaPlataforma"];
            };
        };
        responses: {
            /** @description Em revisão. */
            200: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "000001f0-0000-4000-8000-0000000001f0",
                     *       "condominio_id": "0000019b-0000-4000-8000-00000000019b",
                     *       "evento": "primeira_habilitacao",
                     *       "estado": "em_revisao",
                     *       "interessado": {
                     *         "nome": "Marta Rocha",
                     *         "email": "marta.rocha@exemplo.com.br"
                     *       },
                     *       "mandato": {
                     *         "funcao": "sindico_morador",
                     *         "inicio": "2026-11-01",
                     *         "fim": "2028-10-31"
                     *       },
                     *       "unidade": {
                     *         "identificacao": "302",
                     *         "bloco_nome": "Bloco B"
                     *       },
                     *       "encerramento": null,
                     *       "substituicao": null,
                     *       "comprovantes": [
                     *         {
                     *           "id": "000001f2-0000-4000-8000-0000000001f2",
                     *           "tipo": "identidade_solicitante",
                     *           "tipo_conteudo": "application/pdf",
                     *           "tamanho_bytes": 48213,
                     *           "enviado_em": "2026-11-10T09:05:00-03:00"
                     *         },
                     *         {
                     *           "id": "000001f3-0000-4000-8000-0000000001f3",
                     *           "tipo": "identificacao_condominio",
                     *           "tipo_conteudo": "application/pdf",
                     *           "tamanho_bytes": 48213,
                     *           "enviado_em": "2026-11-10T09:05:00-03:00"
                     *         },
                     *         {
                     *           "id": "000001f1-0000-4000-8000-0000000001f1",
                     *           "tipo": "ata_ou_termo",
                     *           "tipo_conteudo": "application/pdf",
                     *           "tamanho_bytes": 48213,
                     *           "enviado_em": "2026-11-10T09:05:00-03:00"
                     *         }
                     *       ],
                     *       "comprovantes_faltantes": [],
                     *       "motivo": "A ata enviada está ilegível.",
                     *       "motivo_contestacao": "O interessado apresentou a ata registrada.",
                     *       "registrada_em": "2026-11-10T09:00:00-03:00",
                     *       "registrada_por": {
                     *         "nome": "Admin da Plataforma"
                     *       },
                     *       "decidida_em": "2026-11-10T11:00:00-03:00",
                     *       "decidida_por": {
                     *         "nome": "Admin Verificador"
                     *       },
                     *       "revisada_em": null,
                     *       "revisada_por": null
                     *     }
                     */
                    "application/json": components["schemas"]["VerificacaoPlataforma"];
                };
            };
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            /** @description Sem permissão. */
            403: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            404: components["responses"]["Erro404"];
            /** @description Conflito de estado ou repetição barrada por restrição única (guia, seção 8). */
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
    plataformaRevisarVerificacao: {
        parameters: {
            query?: never;
            header?: {
                /**
                 * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
                 *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
                 *     falta também (lacuna).
                 */
                "X-App-Version"?: components["parameters"]["AppVersion"];
            };
            path: {
                /** @description Identificador do pedido de verificação. */
                verificacao_id: components["schemas"]["Uuid"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "resultado": "aprovada"
                 *     }
                 */
                "application/json": components["schemas"]["RevisaoVerificacaoEntradaPlataforma"];
            };
        };
        responses: {
            /** @description Revisão registrada. */
            200: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "000001f0-0000-4000-8000-0000000001f0",
                     *       "condominio_id": "0000019b-0000-4000-8000-00000000019b",
                     *       "evento": "primeira_habilitacao",
                     *       "estado": "aprovada",
                     *       "interessado": {
                     *         "nome": "Marta Rocha",
                     *         "email": "marta.rocha@exemplo.com.br"
                     *       },
                     *       "mandato": {
                     *         "funcao": "sindico_morador",
                     *         "inicio": "2026-11-01",
                     *         "fim": "2028-10-31"
                     *       },
                     *       "unidade": {
                     *         "identificacao": "302",
                     *         "bloco_nome": "Bloco B"
                     *       },
                     *       "encerramento": null,
                     *       "substituicao": null,
                     *       "comprovantes": [
                     *         {
                     *           "id": "000001f2-0000-4000-8000-0000000001f2",
                     *           "tipo": "identidade_solicitante",
                     *           "tipo_conteudo": "application/pdf",
                     *           "tamanho_bytes": 48213,
                     *           "enviado_em": "2026-11-10T09:05:00-03:00"
                     *         },
                     *         {
                     *           "id": "000001f3-0000-4000-8000-0000000001f3",
                     *           "tipo": "identificacao_condominio",
                     *           "tipo_conteudo": "application/pdf",
                     *           "tamanho_bytes": 48213,
                     *           "enviado_em": "2026-11-10T09:05:00-03:00"
                     *         },
                     *         {
                     *           "id": "000001f1-0000-4000-8000-0000000001f1",
                     *           "tipo": "ata_ou_termo",
                     *           "tipo_conteudo": "application/pdf",
                     *           "tamanho_bytes": 48213,
                     *           "enviado_em": "2026-11-10T09:05:00-03:00"
                     *         }
                     *       ],
                     *       "comprovantes_faltantes": [],
                     *       "motivo": null,
                     *       "motivo_contestacao": "O interessado apresentou a ata registrada.",
                     *       "registrada_em": "2026-11-10T09:00:00-03:00",
                     *       "registrada_por": {
                     *         "nome": "Admin da Plataforma"
                     *       },
                     *       "decidida_em": "2026-11-10T11:00:00-03:00",
                     *       "decidida_por": {
                     *         "nome": "Admin Verificador"
                     *       },
                     *       "revisada_em": "2026-11-11T10:00:00-03:00",
                     *       "revisada_por": {
                     *         "nome": "Admin Revisor"
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["VerificacaoPlataforma"];
                };
            };
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            /** @description Sem permissão. */
            403: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Erro"];
                };
            };
            404: components["responses"]["Erro404"];
            /** @description Conflito de estado ou repetição barrada por restrição única (guia, seção 8). */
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
