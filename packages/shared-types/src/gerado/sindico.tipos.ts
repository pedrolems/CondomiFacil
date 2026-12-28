// Gerado por scripts/gerar.mjs a partir dos contratos. Não editar.
export interface paths {
    "/v1/sindico/solicitacoes/franquia": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Consulta o contador da franquia de solicitações
         * @description O síndico vê o contador antes de enviar; a franquia depende da faixa de unidades e não acumula (RN-PL-04, RN-PL-05). **Subsíndico:** só em substituição. Fora da substituição a resposta é `403` (RN-CD-27, RN-CD-28). `usadas_no_mes` conta só as atendidas, e só elas geram custo; as pendentes contam para o aviso e para exigir `confirmou_excedente`; `restantes` é incluídas menos usadas menos pendentes, no mínimo 0 (decisão de Pedro de 28/12/2026). Fora do Gestão + Suporte, inclusive na autogestão, `aplica_franquia` é `false` e os demais campos são nulos (decisão de Pedro de 28/12/2026).
         */
        get: operations["sindicoObterFranquiaSolicitacoes"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/sindico/solicitacoes": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Lista as solicitações de cadastro, alteração ou remoção
         * @description Fila com estado pendente, concluída ou recusada; o síndico acompanha o estado e o motivo nesta lista, sem notificação nesta fase (RF-AD-02, RF-AD-03). **Subsíndico:** só em substituição. Fora da substituição a resposta é `403` (RN-CD-27, RN-CD-28). Na autogestão responde `403 MODALIDADE_NAO_PERMITE_ACAO` (RN-CD-06, RN-PL-08).
         */
        get: operations["sindicoListarSolicitacoes"];
        put?: never;
        /**
         * Envia uma solicitação de cadastro, alteração ou remoção
         * @description O síndico nunca cadastra direto: a administradora ou o suporte atende ou recusa com motivo; só as atendidas contam na franquia (RN-CD-06, RN-PL-03). No Gestão + Suporte, quando atendidas e pendentes já somam a franquia, exige `confirmou_excedente` (RN-PL-05); o custo só incide sobre atendidas; nenhuma fatura é gerada nesta fase. Nesta fase só aceita `cadastro`, `alteracao` e `remocao`: `cobranca_extra` e os tipos de inquilino respondem `400`. `unidade_id` de fora do condomínio responde `400` no campo (decisão de Pedro de 28/12/2026). Repetir a `Idempotency-Key` não cria outra solicitação e devolve o estado atual (decisão de Pedro de 28/12/2026: a descrição não é guardada pela idempotência). **Subsíndico:** só em substituição. Fora da substituição a resposta é `403` (RN-CD-27, RN-CD-28). Na autogestão responde `403 MODALIDADE_NAO_PERMITE_ACAO` (RN-CD-06, RN-PL-08).
         */
        post: operations["sindicoCriarSolicitacao"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/sindico/substituicao": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Consulta o estado da substituição do síndico
         * @description Mostra a substituição agendada ou vigente, ou `substituicao` nulo; o subsíndico vê esse estado também fora da substituição (RN-CD-12, RN-CD-27). Mesma forma de `administradoraObterSubstituicao`.
         */
        get: operations["sindicoObterSubstituicao"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/sindico/substituicao/ativacao": {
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
         * @description Mesma forma de `administradoraAtivarSubstituicao` (C21-07, 29/11/2026): registra a ausência programada com `inicio` e `fim_previsto`, o estado é derivado de `[inicio, fim_previsto)` na leitura, sem rotina agendada, e o retorno é a desativação. O titular registra a própria ausência em qualquer modalidade, inclusive com administradora, como exceção à RN-CD-06 apoiada em RN-CD-12 e RF-AD-13. O subsíndico nunca ativa nem desativa, nem em substituição: `403 SEM_PERMISSAO` (RN-CD-12, RN-CD-28). Emergência e vacância (comprovação e dois representantes independentes) não estão aqui: ficam em `x-lacunas` para o RM-22. O caminho fica em `/v1/sindico/substituicao`, fora de `/v1/sindico/gestao`, porque vale em todas as modalidades.
         */
        post: operations["sindicoAtivarSubstituicao"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/sindico/substituicao/desativacao": {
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
         * @description Registra o retorno: o síndico desativa a qualquer momento, encerrando a vigente na hora (`fim` recebe o instante do retorno) ou cancelando a agendada; tudo fica registrado (RN-CD-12). **Subsíndico: nunca**, nem em substituição; a resposta é `403 SEM_PERMISSAO` (RN-CD-12, RN-CD-28). Mesma forma de `administradoraDesativarSubstituicao`.
         */
        post: operations["sindicoDesativarSubstituicao"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/sindico/gestao/blocos": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Lista os blocos do condomínio
         * @description Proposta de interface de 13/11/2026 para RN-PL-08 e RN-FI-29. Exige Essencial em autogestão, síndico vigente ou subsíndico em substituição válida, tenant e finalidade da ação. Recusar conselho, proprietário eleitoral e suporte; não atribuir papel Administradora ao executor. Mantém validações, campos e projeções da operação administradoraListarBlocos; nenhuma fonte financeira individual fora de finalidade autorizada. Distribuição de produto aprovada em 17/11/2026; DTOs e controles sujeitos à revisão técnica do recorte. Sem concessão inicial ou alteração da própria autoridade. Em condomínio com administradora ou Gestão + Suporte responde `403 MODALIDADE_NAO_PERMITE_ACAO` (RN-CD-06; C21-09). Aceites pendentes respondem `403 ACEITES_PENDENTES` antes do contexto (C21-10).
         */
        get: operations["sindicoAutogestaoListarBlocos"];
        put?: never;
        /**
         * Cadastra um bloco
         * @description Proposta de interface de 13/11/2026 para RN-PL-08 e RN-FI-29. Exige Essencial em autogestão, síndico vigente ou subsíndico em substituição válida, tenant e finalidade da ação. Recusar conselho, proprietário eleitoral e suporte; não atribuir papel Administradora ao executor. Mantém validações, campos e projeções da operação administradoraCriarBloco; nenhuma fonte financeira individual fora de finalidade autorizada. Distribuição de produto aprovada em 17/11/2026; DTOs e controles sujeitos à revisão técnica do recorte. Sem concessão inicial ou alteração da própria autoridade. Em condomínio com administradora ou Gestão + Suporte responde `403 MODALIDADE_NAO_PERMITE_ACAO` (RN-CD-06; C21-09). Aceites pendentes respondem `403 ACEITES_PENDENTES` antes do contexto (C21-10).
         */
        post: operations["sindicoAutogestaoCriarBloco"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/sindico/gestao/blocos/{bloco_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /**
         * Atualiza um bloco
         * @description Proposta de interface de 13/11/2026 para RN-PL-08 e RN-FI-29. Exige Essencial em autogestão, síndico vigente ou subsíndico em substituição válida, tenant e finalidade da ação. Recusar conselho, proprietário eleitoral e suporte; não atribuir papel Administradora ao executor. Mantém validações, campos e projeções da operação administradoraAtualizarBloco; nenhuma fonte financeira individual fora de finalidade autorizada. Distribuição de produto aprovada em 17/11/2026; DTOs e controles sujeitos à revisão técnica do recorte. Sem concessão inicial ou alteração da própria autoridade. Em condomínio com administradora ou Gestão + Suporte responde `403 MODALIDADE_NAO_PERMITE_ACAO` (RN-CD-06; C21-09). Aceites pendentes respondem `403 ACEITES_PENDENTES` antes do contexto (C21-10).
         */
        put: operations["sindicoAutogestaoAtualizarBloco"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/sindico/gestao/portarias": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Lista as portarias
         * @description Proposta de interface de 13/11/2026 para RN-PL-08 e RN-FI-29. Exige Essencial em autogestão, síndico vigente ou subsíndico em substituição válida, tenant e finalidade da ação. Recusar conselho, proprietário eleitoral e suporte; não atribuir papel Administradora ao executor. Mantém validações, campos e projeções da operação administradoraListarPortarias; nenhuma fonte financeira individual fora de finalidade autorizada. Distribuição de produto aprovada em 17/11/2026; DTOs e controles sujeitos à revisão técnica do recorte. Sem concessão inicial ou alteração da própria autoridade. Em condomínio com administradora ou Gestão + Suporte responde `403 MODALIDADE_NAO_PERMITE_ACAO` (RN-CD-06; C21-09). Aceites pendentes respondem `403 ACEITES_PENDENTES` antes do contexto (C21-10).
         */
        get: operations["sindicoAutogestaoListarPortarias"];
        put?: never;
        /**
         * Cadastra uma portaria
         * @description Proposta de interface de 13/11/2026 para RN-PL-08 e RN-FI-29. Exige Essencial em autogestão, síndico vigente ou subsíndico em substituição válida, tenant e finalidade da ação. Recusar conselho, proprietário eleitoral e suporte; não atribuir papel Administradora ao executor. Mantém validações, campos e projeções da operação administradoraCriarPortaria; nenhuma fonte financeira individual fora de finalidade autorizada. Distribuição de produto aprovada em 17/11/2026; DTOs e controles sujeitos à revisão técnica do recorte. Sem concessão inicial ou alteração da própria autoridade. Em condomínio com administradora ou Gestão + Suporte responde `403 MODALIDADE_NAO_PERMITE_ACAO` (RN-CD-06; C21-09). Aceites pendentes respondem `403 ACEITES_PENDENTES` antes do contexto (C21-10).
         */
        post: operations["sindicoAutogestaoCriarPortaria"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/sindico/gestao/portarias/{portaria_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /**
         * Atualiza uma portaria
         * @description Proposta de interface de 13/11/2026 para RN-PL-08 e RN-FI-29. Exige Essencial em autogestão, síndico vigente ou subsíndico em substituição válida, tenant e finalidade da ação. Recusar conselho, proprietário eleitoral e suporte; não atribuir papel Administradora ao executor. Mantém validações, campos e projeções da operação administradoraAtualizarPortaria; nenhuma fonte financeira individual fora de finalidade autorizada. Distribuição de produto aprovada em 17/11/2026; DTOs e controles sujeitos à revisão técnica do recorte. Sem concessão inicial ou alteração da própria autoridade. Em condomínio com administradora ou Gestão + Suporte responde `403 MODALIDADE_NAO_PERMITE_ACAO` (RN-CD-06; C21-09). Aceites pendentes respondem `403 ACEITES_PENDENTES` antes do contexto (C21-10).
         */
        put: operations["sindicoAutogestaoAtualizarPortaria"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/sindico/gestao/unidades": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Lista as unidades
         * @description Proposta de interface de 13/11/2026 para RN-PL-08 e RN-FI-29. Exige Essencial em autogestão, síndico vigente ou subsíndico em substituição válida, tenant e finalidade da ação. Recusar conselho, proprietário eleitoral e suporte; não atribuir papel Administradora ao executor. Mantém validações, campos e projeções da operação administradoraListarUnidades; nenhuma fonte financeira individual fora de finalidade autorizada. Distribuição de produto aprovada em 17/11/2026; DTOs e controles sujeitos à revisão técnica do recorte. Sem concessão inicial ou alteração da própria autoridade. Em condomínio com administradora ou Gestão + Suporte responde `403 MODALIDADE_NAO_PERMITE_ACAO` (RN-CD-06; C21-09). Aceites pendentes respondem `403 ACEITES_PENDENTES` antes do contexto (C21-10).
         */
        get: operations["sindicoAutogestaoListarUnidades"];
        put?: never;
        /**
         * Cadastra uma unidade
         * @description Proposta de interface de 13/11/2026 para RN-PL-08 e RN-FI-29. Exige Essencial em autogestão, síndico vigente ou subsíndico em substituição válida, tenant e finalidade da ação. Recusar conselho, proprietário eleitoral e suporte; não atribuir papel Administradora ao executor. Mantém validações, campos e projeções da operação administradoraCriarUnidade; nenhuma fonte financeira individual fora de finalidade autorizada. Distribuição de produto aprovada em 17/11/2026; DTOs e controles sujeitos à revisão técnica do recorte. Sem concessão inicial ou alteração da própria autoridade. Em condomínio com administradora ou Gestão + Suporte responde `403 MODALIDADE_NAO_PERMITE_ACAO` (RN-CD-06; C21-09). Aceites pendentes respondem `403 ACEITES_PENDENTES` antes do contexto (C21-10).
         */
        post: operations["sindicoAutogestaoCriarUnidade"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/sindico/gestao/unidades/{unidade_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Detalha uma unidade
         * @description Proposta de interface de 13/11/2026 para RN-PL-08 e RN-FI-29. Exige Essencial em autogestão, síndico vigente ou subsíndico em substituição válida, tenant e finalidade da ação. Recusar conselho, proprietário eleitoral e suporte; não atribuir papel Administradora ao executor. Mantém validações, campos e projeções da operação administradoraObterUnidade; nenhuma fonte financeira individual fora de finalidade autorizada. Distribuição de produto aprovada em 17/11/2026; DTOs e controles sujeitos à revisão técnica do recorte. Sem concessão inicial ou alteração da própria autoridade. Em condomínio com administradora ou Gestão + Suporte responde `403 MODALIDADE_NAO_PERMITE_ACAO` (RN-CD-06; C21-09). Aceites pendentes respondem `403 ACEITES_PENDENTES` antes do contexto (C21-10).
         */
        get: operations["sindicoAutogestaoObterUnidade"];
        /**
         * Atualiza uma unidade
         * @description Proposta de interface de 13/11/2026 para RN-PL-08 e RN-FI-29. Exige Essencial em autogestão, síndico vigente ou subsíndico em substituição válida, tenant e finalidade da ação. Recusar conselho, proprietário eleitoral e suporte; não atribuir papel Administradora ao executor. Mantém validações, campos e projeções da operação administradoraAtualizarUnidade; nenhuma fonte financeira individual fora de finalidade autorizada. Distribuição de produto aprovada em 17/11/2026; DTOs e controles sujeitos à revisão técnica do recorte. Sem concessão inicial ou alteração da própria autoridade. Em condomínio com administradora ou Gestão + Suporte responde `403 MODALIDADE_NAO_PERMITE_ACAO` (RN-CD-06; C21-09). Aceites pendentes respondem `403 ACEITES_PENDENTES` antes do contexto (C21-10).
         */
        put: operations["sindicoAutogestaoAtualizarUnidade"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/sindico/gestao/unidades/{unidade_id}/morador-habilitado": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /**
         * Define o morador habilitado da unidade
         * @description Proposta de interface de 13/11/2026 para RN-PL-08 e RN-FI-29. Exige Essencial em autogestão, síndico vigente ou subsíndico em substituição válida, tenant e finalidade da ação. Recusar conselho, proprietário eleitoral e suporte; não atribuir papel Administradora ao executor. Mantém validações, campos e projeções da operação administradoraDefinirMoradorHabilitado; nenhuma fonte financeira individual fora de finalidade autorizada. Distribuição de produto aprovada em 17/11/2026; DTOs e controles sujeitos à revisão técnica do recorte. Sem concessão inicial ou alteração da própria autoridade. Em condomínio com administradora ou Gestão + Suporte responde `403 MODALIDADE_NAO_PERMITE_ACAO` (RN-CD-06; C21-09). Aceites pendentes respondem `403 ACEITES_PENDENTES` antes do contexto (C21-10).
         */
        put: operations["sindicoAutogestaoDefinirMoradorHabilitado"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/sindico/gestao/unidades/{unidade_id}/mudancas-de-morador": {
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
         * @description Proposta de interface de 13/11/2026 para RN-PL-08 e RN-FI-29. Exige Essencial em autogestão, síndico vigente ou subsíndico em substituição válida, tenant e finalidade da ação. Recusar conselho, proprietário eleitoral e suporte; não atribuir papel Administradora ao executor. Mantém validações, campos e projeções da operação administradoraRegistrarMudancaDeMorador; nenhuma fonte financeira individual fora de finalidade autorizada. Distribuição de produto aprovada em 17/11/2026; DTOs e controles sujeitos à revisão técnica do recorte. Sem concessão inicial ou alteração da própria autoridade. Em condomínio com administradora ou Gestão + Suporte responde `403 MODALIDADE_NAO_PERMITE_ACAO` (RN-CD-06; C21-09). Aceites pendentes respondem `403 ACEITES_PENDENTES` antes do contexto (C21-10).
         */
        post: operations["sindicoAutogestaoRegistrarMudancaDeMorador"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/sindico/gestao/unidades/{unidade_id}/desocupacao": {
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
         * @description Proposta de interface de 13/11/2026 para RN-PL-08 e RN-FI-29. Exige Essencial em autogestão, síndico vigente ou subsíndico em substituição válida, tenant e finalidade da ação. Recusar conselho, proprietário eleitoral e suporte; não atribuir papel Administradora ao executor. Mantém validações, campos e projeções da operação administradoraMarcarUnidadeDesocupada; nenhuma fonte financeira individual fora de finalidade autorizada. Distribuição de produto aprovada em 17/11/2026; DTOs e controles sujeitos à revisão técnica do recorte. Sem concessão inicial ou alteração da própria autoridade. Em condomínio com administradora ou Gestão + Suporte responde `403 MODALIDADE_NAO_PERMITE_ACAO` (RN-CD-06; C21-09). Aceites pendentes respondem `403 ACEITES_PENDENTES` antes do contexto (C21-10).
         */
        post: operations["sindicoAutogestaoMarcarUnidadeDesocupada"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/sindico/gestao/unidades/{unidade_id}/retorno-do-proprietario": {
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
         * @description Proposta de interface de 13/11/2026 para RN-PL-08 e RN-FI-29. Exige Essencial em autogestão, síndico vigente ou subsíndico em substituição válida, tenant e finalidade da ação. Recusar conselho, proprietário eleitoral e suporte; não atribuir papel Administradora ao executor. Mantém validações, campos e projeções da operação administradoraRegistrarRetornoDoProprietario; nenhuma fonte financeira individual fora de finalidade autorizada. Distribuição de produto aprovada em 17/11/2026; DTOs e controles sujeitos à revisão técnica do recorte. Sem concessão inicial ou alteração da própria autoridade. Em condomínio com administradora ou Gestão + Suporte responde `403 MODALIDADE_NAO_PERMITE_ACAO` (RN-CD-06; C21-09). Aceites pendentes respondem `403 ACEITES_PENDENTES` antes do contexto (C21-10).
         */
        post: operations["sindicoAutogestaoRegistrarRetornoDoProprietario"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/sindico/gestao/vinculos": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Lista as pessoas com vínculo no condomínio
         * @description Proposta de interface de 13/11/2026 para RN-PL-08 e RN-FI-29. Exige Essencial em autogestão, síndico vigente ou subsíndico em substituição válida, tenant e finalidade da ação. Recusar conselho, proprietário eleitoral e suporte; não atribuir papel Administradora ao executor. Mantém validações, campos e projeções da operação administradoraListarVinculos; nenhuma fonte financeira individual fora de finalidade autorizada. Distribuição de produto aprovada em 17/11/2026; DTOs e controles sujeitos à revisão técnica do recorte. Sem concessão inicial ou alteração da própria autoridade. Em condomínio com administradora ou Gestão + Suporte responde `403 MODALIDADE_NAO_PERMITE_ACAO` (RN-CD-06; C21-09). Aceites pendentes respondem `403 ACEITES_PENDENTES` antes do contexto (C21-10). Devolve só vínculos vigentes; quem saiu não aparece, e o histórico fica no banco (decisão de Pedro em 26/12/2026).
         */
        get: operations["sindicoAutogestaoListarVinculos"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/sindico/gestao/pre-cadastros": {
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
         * @description Proposta de interface de 13/11/2026 para RN-PL-08 e RN-FI-29. Exige Essencial em autogestão, síndico vigente ou subsíndico em substituição válida, tenant e finalidade da ação. Recusar conselho, proprietário eleitoral e suporte; não atribuir papel Administradora ao executor. Mantém validações, campos e projeções da operação administradoraPreCadastrarPessoa; nenhuma fonte financeira individual fora de finalidade autorizada. Distribuição de produto aprovada em 17/11/2026; DTOs e controles sujeitos à revisão técnica do recorte. Sem concessão inicial ou alteração da própria autoridade. Em condomínio com administradora ou Gestão + Suporte responde `403 MODALIDADE_NAO_PERMITE_ACAO` (RN-CD-06; C21-09). Aceites pendentes respondem `403 ACEITES_PENDENTES` antes do contexto (C21-10).
         */
        post: operations["sindicoAutogestaoPreCadastrarPessoa"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/sindico/gestao/funcionarios": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Lista os funcionários
         * @description Proposta de interface de 13/11/2026 para RN-PL-08 e RN-FI-29. Exige Essencial em autogestão, síndico vigente ou subsíndico em substituição válida, tenant e finalidade da ação. Recusar conselho, proprietário eleitoral e suporte; não atribuir papel Administradora ao executor. Mantém validações, campos e projeções da operação administradoraListarFuncionarios; nenhuma fonte financeira individual fora de finalidade autorizada. Distribuição de produto aprovada em 17/11/2026; DTOs e controles sujeitos à revisão técnica do recorte. Sem concessão inicial ou alteração da própria autoridade. Em condomínio com administradora ou Gestão + Suporte responde `403 MODALIDADE_NAO_PERMITE_ACAO` (RN-CD-06; C21-09). Aceites pendentes respondem `403 ACEITES_PENDENTES` antes do contexto (C21-10).
         */
        get: operations["sindicoAutogestaoListarFuncionarios"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/sindico/gestao/funcionarios/{funcionario_id}/desligamento": {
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
         * @description Proposta de interface de 13/11/2026 para RN-PL-08 e RN-FI-29. Exige Essencial em autogestão, síndico vigente ou subsíndico em substituição válida, tenant e finalidade da ação. Recusar conselho, proprietário eleitoral e suporte; não atribuir papel Administradora ao executor. Mantém validações, campos e projeções da operação administradoraDesligarFuncionario; nenhuma fonte financeira individual fora de finalidade autorizada. Distribuição de produto aprovada em 17/11/2026; DTOs e controles sujeitos à revisão técnica do recorte. Sem concessão inicial ou alteração da própria autoridade. Em condomínio com administradora ou Gestão + Suporte responde `403 MODALIDADE_NAO_PERMITE_ACAO` (RN-CD-06; C21-09). Aceites pendentes respondem `403 ACEITES_PENDENTES` antes do contexto (C21-10).
         */
        post: operations["sindicoAutogestaoDesligarFuncionario"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/sindico/gestao/contratos-de-locacao": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Lista os contratos de locação
         * @description Proposta de interface de 13/11/2026 para RN-PL-08 e RN-FI-29. Exige Essencial em autogestão, síndico vigente ou subsíndico em substituição válida, tenant e finalidade da ação. Recusar conselho, proprietário eleitoral e suporte; não atribuir papel Administradora ao executor. Mantém validações, campos e projeções da operação administradoraListarContratosDeLocacao; nenhuma fonte financeira individual fora de finalidade autorizada. Distribuição de produto aprovada em 17/11/2026; DTOs e controles sujeitos à revisão técnica do recorte. Sem concessão inicial ou alteração da própria autoridade. Em condomínio com administradora ou Gestão + Suporte responde `403 MODALIDADE_NAO_PERMITE_ACAO` (RN-CD-06; C21-09). Aceites pendentes respondem `403 ACEITES_PENDENTES` antes do contexto (C21-10).
         */
        get: operations["sindicoAutogestaoListarContratosDeLocacao"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/sindico/gestao/unidades/{unidade_id}/contratos-de-locacao": {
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
         * @description Proposta de interface de 13/11/2026 para RN-PL-08 e RN-FI-29. Exige Essencial em autogestão, síndico vigente ou subsíndico em substituição válida, tenant e finalidade da ação. Recusar conselho, proprietário eleitoral e suporte; não atribuir papel Administradora ao executor. Mantém validações, campos e projeções da operação administradoraCadastrarContratoDeLocacao; nenhuma fonte financeira individual fora de finalidade autorizada. Distribuição de produto aprovada em 17/11/2026; DTOs e controles sujeitos à revisão técnica do recorte. Sem concessão inicial ou alteração da própria autoridade. Em condomínio com administradora ou Gestão + Suporte responde `403 MODALIDADE_NAO_PERMITE_ACAO` (RN-CD-06; C21-09). Aceites pendentes respondem `403 ACEITES_PENDENTES` antes do contexto (C21-10).
         */
        post: operations["sindicoAutogestaoCadastrarContratoDeLocacao"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/sindico/gestao/contratos-de-locacao/{contrato_id}/renovacao": {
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
         * @description Proposta de interface de 13/11/2026 para RN-PL-08 e RN-FI-29. Exige Essencial em autogestão, síndico vigente ou subsíndico em substituição válida, tenant e finalidade da ação. Recusar conselho, proprietário eleitoral e suporte; não atribuir papel Administradora ao executor. Mantém validações, campos e projeções da operação administradoraRenovarContratoDeLocacao; nenhuma fonte financeira individual fora de finalidade autorizada. Distribuição de produto aprovada em 17/11/2026; DTOs e controles sujeitos à revisão técnica do recorte. Sem concessão inicial ou alteração da própria autoridade. Em condomínio com administradora ou Gestão + Suporte responde `403 MODALIDADE_NAO_PERMITE_ACAO` (RN-CD-06; C21-09). Aceites pendentes respondem `403 ACEITES_PENDENTES` antes do contexto (C21-10).
         */
        post: operations["sindicoAutogestaoRenovarContratoDeLocacao"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/sindico/gestao/contratos-de-locacao/{contrato_id}/encerramento": {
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
         * @description Proposta de interface de 13/11/2026 para RN-PL-08 e RN-FI-29. Exige Essencial em autogestão, síndico vigente ou subsíndico em substituição válida, tenant e finalidade da ação. Recusar conselho, proprietário eleitoral e suporte; não atribuir papel Administradora ao executor. Mantém validações, campos e projeções da operação administradoraEncerrarContratoDeLocacao; nenhuma fonte financeira individual fora de finalidade autorizada. Distribuição de produto aprovada em 17/11/2026; DTOs e controles sujeitos à revisão técnica do recorte. Sem concessão inicial ou alteração da própria autoridade. Em condomínio com administradora ou Gestão + Suporte responde `403 MODALIDADE_NAO_PERMITE_ACAO` (RN-CD-06; C21-09). Aceites pendentes respondem `403 ACEITES_PENDENTES` antes do contexto (C21-10).
         */
        post: operations["sindicoAutogestaoEncerrarContratoDeLocacao"];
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
        FranquiaSolicitacoesSindico: {
            /** @description Só no plano Gestão + Suporte (RN-PL-03). */
            aplica_franquia: boolean;
            incluidas_no_mes: number | null;
            /** @description Só as atendidas no mês; recusadas não contam. */
            usadas_no_mes: number | null;
            /** @description Enviadas e ainda não decididas. */
            pendentes: number | null;
            /** @description Incluídas menos usadas menos pendentes, no mínimo 0. */
            restantes: number | null;
            /** @description R$ 15 por solicitação além da franquia (RN-PL-05), em centavos. */
            valor_excedente_centavos: number | null;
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
        SolicitacaoSindico: {
            id: components["schemas"]["Uuid"];
            /** @description `cadastro`, `alteracao` ou `remocao` (UF 4.2) ou `cobranca_extra` (nome Proposto). */
            tipo: components["schemas"]["TipoSolicitacao"];
            unidade_id: components["schemas"]["Uuid"] | null;
            descricao: string;
            /**
             * @description Fila de solicitações (RF-AD-02): pendente, concluída ou recusada.
             * @enum {string}
             */
            estado: "pendente" | "concluida" | "recusada";
            enviada_em: components["schemas"]["DataHora"];
            atendida_em: components["schemas"]["DataHora"] | null;
            motivo_recusa: string | null;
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
        /**
         * Format: date-time
         * @description Data e hora em ISO 8601 com deslocamento de fuso (Proposta).
         * @example 2026-11-10T14:30:00-03:00
         */
        DataHora: string;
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
        CriarSolicitacaoSindico: {
            /**
             * @description Recorte desta fase (decisão de Pedro de 28/12/2026); `cobranca_extra` e os tipos de inquilino não são aceitos aqui.
             * @enum {string}
             */
            tipo: "cadastro" | "alteracao" | "remocao";
            unidade_id?: components["schemas"]["Uuid"] | null;
            /** @description Texto livre; não vai para auditoria nem log (limite decidido por Pedro em 28/12/2026). */
            descricao: string;
            /**
             * @description Confirma que a solicitação além da franquia pode custar R$ 15 na fatura seguinte (RN-PL-05).
             * @default false
             */
            confirmou_excedente: boolean;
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
        BlocoAdministradora: {
            id: components["schemas"]["Uuid"];
            /** @example Torre A */
            nome: string;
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
    };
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
        /** @description Subsíndico fora da substituição (RN-CD-27, RN-CD-28). Outros `403` seguem o componente comum. */
        Erro403ForaDaSubstituicao: {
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
        /** @description 403 das solicitações do síndico: autogestão, subsíndico fora da substituição, aceite pendente ou sem vínculo. */
        Erro403Solicitacoes: {
            headers: {
                "X-Request-Id": components["headers"]["XRequestId"];
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["Erro"];
            };
        };
        /** @description Solicitação fora da regra. */
        Erro422Solicitacao: {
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
        /** @description Subsíndico, mesmo em substituição, ao ativar ou desativar a substituição (RN-CD-12, RN-CD-28: `SEM_PERMISSAO`); também `ACEITES_PENDENTES` (RN-CD-03) e `VINCULO_INVALIDO` (E8). */
        Erro403SoSindico: {
            headers: {
                "X-Request-Id": components["headers"]["XRequestId"];
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["Erro"];
            };
        };
        /** @description Substituição já está no estado pedido. */
        Erro409Substituicao: {
            headers: {
                "X-Request-Id": components["headers"]["XRequestId"];
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["Erro"];
            };
        };
        /** @description Substituição indisponível, período inválido ou chave de idempotência reutilizada. */
        Erro422Substituicao: {
            headers: {
                "X-Request-Id": components["headers"]["XRequestId"];
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["Erro"];
            };
        };
        /** @description 403 das rotas `/v1/sindico/gestao/*` (decisão de Pedro em 29/11/2026, C21-09): modalidade que não é o Essencial em autogestão (`MODALIDADE_NAO_PERMITE_ACAO`, RN-CD-06, RN-PL-08), aceite pendente (`ACEITES_PENDENTES`, RN-CD-03), sem vínculo (`VINCULO_INVALIDO`, E8) ou papel sem permissão: conselho, subsíndico fora da substituição, suporte (`SEM_PERMISSAO`). */
        Erro403Gestao: {
            headers: {
                "X-Request-Id": components["headers"]["XRequestId"];
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["Erro"];
            };
        };
        /** @description Bloco atualizado. */
        "responses-200": {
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
        /** @description Página de resultados. */
        "get-responses-200": {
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
        /** @description Portaria criada. */
        "responses-201": {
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
        /** @description Regra de negócio violada. */
        "responses-422": {
            headers: {
                "X-Request-Id": components["headers"]["XRequestId"];
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["Erro"];
            };
        };
        /** @description Portaria atualizada. */
        "put-responses-200": {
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
        /** @description Regra de negócio violada. */
        "put-responses-422": {
            headers: {
                "X-Request-Id": components["headers"]["XRequestId"];
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["Erro"];
            };
        };
        /** @description Página de resultados. */
        "_v1_administradora_unidades-get-responses-200": {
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
        /** @description Unidade criada. */
        "post-responses-201": {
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
        /** @description Conflito de estado ou de dado. */
        "responses-409": {
            headers: {
                "X-Request-Id": components["headers"]["XRequestId"];
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["Erro"];
            };
        };
        /** @description Regra de negócio violada. */
        "post-responses-422": {
            headers: {
                "X-Request-Id": components["headers"]["XRequestId"];
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["Erro"];
            };
        };
        /** @description Unidade. */
        "_v1_administradora_unidades_{unidade_id}-get-responses-200": {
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
        /** @description Unidade atualizada. */
        "_v1_administradora_unidades_{unidade_id}-put-responses-200": {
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
        /** @description Conflito de estado ou de dado. */
        "put-responses-409": {
            headers: {
                "X-Request-Id": components["headers"]["XRequestId"];
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["Erro"];
            };
        };
        /** @description Regra de negócio violada. */
        "_v1_administradora_unidades_{unidade_id}-put-responses-422": {
            headers: {
                "X-Request-Id": components["headers"]["XRequestId"];
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["Erro"];
            };
        };
        /** @description Unidade com o novo morador habilitado. */
        "_v1_administradora_unidades_{unidade_id}_morador-habilitado-put-responses-200": {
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
        /** @description Conflito de estado ou de dado. */
        "_v1_administradora_unidades_{unidade_id}_morador-habilitado-put-responses-409": {
            headers: {
                "X-Request-Id": components["headers"]["XRequestId"];
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["Erro"];
            };
        };
        /** @description Regra de negócio violada. */
        "_v1_administradora_unidades_{unidade_id}_morador-habilitado-put-responses-422": {
            headers: {
                "X-Request-Id": components["headers"]["XRequestId"];
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["Erro"];
            };
        };
        /** @description Mudança registrada. */
        "_v1_administradora_unidades_{unidade_id}_mudancas-de-morador-post-responses-201": {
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
        /** @description Transição de estado não permitida (decisão de 16/11/2026, guia seção 8). */
        "post-responses-409": {
            headers: {
                "X-Request-Id": components["headers"]["XRequestId"];
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["Erro"];
            };
        };
        /** @description Regra de negócio violada. */
        "_v1_administradora_unidades_{unidade_id}_mudancas-de-morador-post-responses-422": {
            headers: {
                "X-Request-Id": components["headers"]["XRequestId"];
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["Erro"];
            };
        };
        /** @description Unidade desocupada. */
        "post-responses-200": {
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
        /** @description Regra de negócio violada. */
        "_v1_administradora_unidades_{unidade_id}_desocupacao-post-responses-422": {
            headers: {
                "X-Request-Id": components["headers"]["XRequestId"];
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["Erro"];
            };
        };
        /** @description Unidade com o proprietário como morador habilitado. */
        "_v1_administradora_unidades_{unidade_id}_retorno-do-proprietario-post-responses-200": {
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
        /** @description Regra de negócio violada. */
        "_v1_administradora_unidades_{unidade_id}_retorno-do-proprietario-post-responses-422": {
            headers: {
                "X-Request-Id": components["headers"]["XRequestId"];
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["Erro"];
            };
        };
        /** @description Página de resultados. */
        "_v1_administradora_vinculos-get-responses-200": {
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
        /** @description Pessoa pré-cadastrada. */
        "_v1_administradora_pre-cadastros-post-responses-201": {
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
        /** @description Conflito de estado ou de dado. */
        "_v1_administradora_pre-cadastros-post-responses-409": {
            headers: {
                "X-Request-Id": components["headers"]["XRequestId"];
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["Erro"];
            };
        };
        /** @description Regra de negócio violada. */
        "_v1_administradora_pre-cadastros-post-responses-422": {
            headers: {
                "X-Request-Id": components["headers"]["XRequestId"];
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["Erro"];
            };
        };
        /** @description Página de resultados. */
        "_v1_administradora_funcionarios-get-responses-200": {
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
        /** @description Funcionário desligado. */
        "_v1_administradora_funcionarios_{funcionario_id}_desligamento-post-responses-200": {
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
        /** @description Conflito com o estado atual do recurso. */
        "_v1_administradora_funcionarios_{funcionario_id}_desligamento-post-responses-409": {
            headers: {
                "X-Request-Id": components["headers"]["XRequestId"];
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["Erro"];
            };
        };
        /** @description Regra de negócio violada. */
        "_v1_administradora_funcionarios_{funcionario_id}_desligamento-post-responses-422": {
            headers: {
                "X-Request-Id": components["headers"]["XRequestId"];
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["Erro"];
            };
        };
        /** @description Página de resultados. */
        "_v1_administradora_contratos-de-locacao-get-responses-200": {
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
        /** @description Contrato cadastrado. */
        "_v1_administradora_unidades_{unidade_id}_contratos-de-locacao-post-responses-201": {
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
        /** @description Conflito com o estado atual do recurso. */
        "_v1_administradora_unidades_{unidade_id}_contratos-de-locacao-post-responses-409": {
            headers: {
                "X-Request-Id": components["headers"]["XRequestId"];
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["Erro"];
            };
        };
        /** @description Regra de negócio violada. */
        "_v1_administradora_unidades_{unidade_id}_contratos-de-locacao-post-responses-422": {
            headers: {
                "X-Request-Id": components["headers"]["XRequestId"];
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["Erro"];
            };
        };
        /** @description Contrato renovado. */
        "_v1_administradora_contratos-de-locacao_{contrato_id}_renovacao-post-responses-200": {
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
        /** @description Transição de estado não permitida (decisão de 16/11/2026, guia seção 8). */
        "_v1_administradora_contratos-de-locacao_{contrato_id}_renovacao-post-responses-409": {
            headers: {
                "X-Request-Id": components["headers"]["XRequestId"];
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["Erro"];
            };
        };
        /** @description Regra de negócio violada. */
        "_v1_administradora_contratos-de-locacao_{contrato_id}_renovacao-post-responses-422": {
            headers: {
                "X-Request-Id": components["headers"]["XRequestId"];
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["Erro"];
            };
        };
        /** @description Contrato encerrado. */
        "_v1_administradora_contratos-de-locacao_{contrato_id}_encerramento-post-responses-200": {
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
        /** @description Transição de estado não permitida (decisão de 16/11/2026, guia seção 8). */
        "_v1_administradora_contratos-de-locacao_{contrato_id}_encerramento-post-responses-409": {
            headers: {
                "X-Request-Id": components["headers"]["XRequestId"];
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["Erro"];
            };
        };
        /** @description Regra de negócio violada. */
        "_v1_administradora_contratos-de-locacao_{contrato_id}_encerramento-post-responses-422": {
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
        /** @description Identificador do bloco. */
        2: components["schemas"]["Uuid"];
        /** @description Filtra por bloco. Não combina com `sem_bloco` (`400`). */
        4: components["schemas"]["Uuid"];
        /**
         * @description Um ou mais valores, separados por vírgula.
         * @example [
         *       "alugada"
         *     ]
         */
        5: ("residida_pelo_proprietario" | "alugada" | "desocupada")[];
        /** @description Texto livre na identificação da unidade. */
        6: string;
        /** @description Ordenação. Padrão `identificacao`. */
        7: "identificacao" | "-identificacao";
        /** @description Quando verdadeiro, traz só as unidades sem bloco. Junto com `bloco_id`, `400`. */
        8: boolean;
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
        /** @description Um ou mais estados, separados por vírgula. */
        EstadoSolicitacaoFiltro: ("pendente" | "concluida" | "recusada")[];
        /** @description Chave de idempotência por requisição, opcional, nos POST que cobram, reservam ou alteram estado (E17, 20/11/2026; no recorte do RM-21, todo POST de cadastro e de estado, C21-14, 29/11/2026). Tabela por condomínio, usuário e chave, com hash do corpo e guarda de 24 h. Repetir a mesma chave com o mesmo corpo devolve a resposta original sem repetir o efeito; corpo diferente com a mesma chave responde `422 CHAVE_DE_IDEMPOTENCIA_REUTILIZADA`. Resposta de erro não é guardada. `PUT` é idempotente por natureza e não usa a chave. */
        IdempotencyKey: string;
        /** @description Identificador da portaria. */
        "parameters-2": components["schemas"]["Uuid"];
        /** @description Identificador da unidade. */
        "get-parameters-2": components["schemas"]["Uuid"];
        /** @description Identificador da unidade. */
        "put-parameters-2": components["schemas"]["Uuid"];
        /** @description Identificador da unidade. */
        "post-parameters-2": components["schemas"]["Uuid"];
        /** @description Texto livre no nome ou e-mail. */
        "parameters-4": string;
        /** @description Filtra pelos vínculos da unidade. */
        "parameters-5": components["schemas"]["Uuid"];
        /** @description Ordenação. Padrão `nome`. */
        "parameters-6": "nome" | "-nome";
        /** @description Filtra por setor. */
        "get-parameters-4": string;
        /** @description Texto livre no nome ou na empresa. */
        "get-parameters-5": string;
        /** @description Ordenação. Padrão `nome`. */
        "get-parameters-6": "nome" | "-nome" | "admitido_em" | "-admitido_em";
        /** @description Identificador do funcionário. */
        "_v1_administradora_funcionarios_{funcionario_id}_desligamento-post-parameters-2": components["schemas"]["Uuid"];
        /** @description Filtra por unidade. */
        "_v1_administradora_contratos-de-locacao-get-parameters-4": components["schemas"]["Uuid"];
        /** @description Ordenação. Padrão `-inicio_contratual`. */
        "_v1_administradora_contratos-de-locacao-get-parameters-5": "inicio_contratual" | "-inicio_contratual";
        /** @description Identificador do contrato. */
        "_v1_administradora_contratos-de-locacao_{contrato_id}_renovacao-post-parameters-2": components["schemas"]["Uuid"];
        /** @description Identificador do contrato. */
        "_v1_administradora_contratos-de-locacao_{contrato_id}_encerramento-post-parameters-2": components["schemas"]["Uuid"];
    };
    requestBodies: {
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
        "post-requestBody": {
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
        "put-requestBody": {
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
        "_v1_administradora_unidades-post-requestBody": {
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
        "_v1_administradora_unidades_{unidade_id}-put-requestBody": {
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
        "_v1_administradora_unidades_{unidade_id}_morador-habilitado-put-requestBody": {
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
        "_v1_administradora_unidades_{unidade_id}_mudancas-de-morador-post-requestBody": {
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
        "_v1_administradora_unidades_{unidade_id}_desocupacao-post-requestBody": {
            content: {
                /**
                 * @example {
                 *       "desde": "2026-12-01T00:00:00-03:00"
                 *     }
                 */
                "application/json": components["schemas"]["DesocuparUnidadeAdministradora"];
            };
        };
        "_v1_administradora_unidades_{unidade_id}_retorno-do-proprietario-post-requestBody": {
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
        "_v1_administradora_pre-cadastros-post-requestBody": {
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
        "_v1_administradora_funcionarios_{funcionario_id}_desligamento-post-requestBody": {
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
        "_v1_administradora_unidades_{unidade_id}_contratos-de-locacao-post-requestBody": {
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
        "_v1_administradora_contratos-de-locacao_{contrato_id}_renovacao-post-requestBody": {
            content: {
                /**
                 * @example {
                 *       "fim_contratual": "2028-02-29"
                 *     }
                 */
                "application/json": components["schemas"]["RenovarContratoEntradaAdministradora"];
            };
        };
        "_v1_administradora_contratos-de-locacao_{contrato_id}_encerramento-post-requestBody": {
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
    };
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
    sindicoObterFranquiaSolicitacoes: {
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
            /** @description Franquia do mês. */
            200: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "aplica_franquia": true,
                     *       "incluidas_no_mes": 10,
                     *       "usadas_no_mes": 8,
                     *       "pendentes": 2,
                     *       "restantes": 0,
                     *       "valor_excedente_centavos": 1500
                     *     }
                     */
                    "application/json": components["schemas"]["FranquiaSolicitacoesSindico"];
                };
            };
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403ForaDaSubstituicao"];
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    sindicoListarSolicitacoes: {
        parameters: {
            query?: {
                /** @description Itens por página. Padrão 20, máximo 100 (Proposta). */
                limite?: components["parameters"]["Limite"];
                /** @description Cursor opaco devolvido em `paginacao.proximo_cursor`. Não interpretar nem montar. */
                cursor?: components["parameters"]["Cursor"];
                /** @description Um ou mais estados, separados por vírgula. */
                estado?: components["parameters"]["EstadoSolicitacaoFiltro"];
                /** @description Ordenação. Padrão `-enviada_em`. */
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
            /** @description Página de solicitações. */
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
                     *           "id": "0000038f-1111-4222-8333-00000000038f",
                     *           "tipo": "cadastro",
                     *           "unidade_id": "00000384-1111-4222-8333-000000000384",
                     *           "descricao": "Incluir morador na unidade 302",
                     *           "estado": "pendente",
                     *           "enviada_em": "2026-11-09T10:00:00-03:00",
                     *           "atendida_em": null,
                     *           "motivo_recusa": null
                     *         }
                     *       ],
                     *       "paginacao": {
                     *         "proximo_cursor": null,
                     *         "tem_mais": false
                     *       }
                     *     }
                     */
                    "application/json": {
                        dados: components["schemas"]["SolicitacaoSindico"][];
                        paginacao: components["schemas"]["Paginacao"];
                    };
                };
            };
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403Solicitacoes"];
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    sindicoCriarSolicitacao: {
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
                 *       "tipo": "cadastro",
                 *       "unidade_id": "00000384-1111-4222-8333-000000000384",
                 *       "descricao": "Incluir morador na unidade 302",
                 *       "confirmou_excedente": false
                 *     }
                 */
                "application/json": components["schemas"]["CriarSolicitacaoSindico"];
            };
        };
        responses: {
            /** @description Solicitação pendente. */
            201: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "0000038f-1111-4222-8333-00000000038f",
                     *       "tipo": "cadastro",
                     *       "unidade_id": "00000384-1111-4222-8333-000000000384",
                     *       "descricao": "Incluir morador na unidade 302",
                     *       "estado": "pendente",
                     *       "enviada_em": "2026-11-09T10:00:00-03:00",
                     *       "atendida_em": null,
                     *       "motivo_recusa": null
                     *     }
                     */
                    "application/json": components["schemas"]["SolicitacaoSindico"];
                };
            };
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403Solicitacoes"];
            422: components["responses"]["Erro422Solicitacao"];
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    sindicoObterSubstituicao: {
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
            /** @description Estado da substituição. */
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
                     *           "nome": "Carlos Menezes"
                     *         },
                     *         "motivo": "viagem"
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
    sindicoAtivarSubstituicao: {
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
                 *       "motivo": "viagem"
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
                     *           "nome": "Carlos Menezes"
                     *         },
                     *         "motivo": "viagem"
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["SubstituicaoAdministradora"];
                };
            };
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403SoSindico"];
            409: components["responses"]["Erro409Substituicao"];
            422: components["responses"]["Erro422Substituicao"];
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    sindicoDesativarSubstituicao: {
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
            403: components["responses"]["Erro403SoSindico"];
            409: components["responses"]["Erro409Substituicao"];
            422: components["responses"]["Erro422Substituicao"];
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    sindicoAutogestaoListarBlocos: {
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
            200: components["responses"]["200"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403Gestao"];
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    sindicoAutogestaoCriarBloco: {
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
        requestBody: components["requestBodies"]["requestBody"];
        responses: {
            201: components["responses"]["201"];
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403Gestao"];
            409: components["responses"]["409"];
            422: components["responses"]["422"];
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    sindicoAutogestaoAtualizarBloco: {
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
                bloco_id: components["parameters"]["2"];
            };
            cookie?: never;
        };
        requestBody: components["requestBodies"]["requestBody"];
        responses: {
            200: components["responses"]["responses-200"];
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403Gestao"];
            404: components["responses"]["Erro404"];
            409: components["responses"]["409"];
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    sindicoAutogestaoListarPortarias: {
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
            200: components["responses"]["get-responses-200"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403Gestao"];
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    sindicoAutogestaoCriarPortaria: {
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
        requestBody: components["requestBodies"]["post-requestBody"];
        responses: {
            201: components["responses"]["responses-201"];
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403Gestao"];
            422: components["responses"]["responses-422"];
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    sindicoAutogestaoAtualizarPortaria: {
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
                portaria_id: components["parameters"]["parameters-2"];
            };
            cookie?: never;
        };
        requestBody: components["requestBodies"]["put-requestBody"];
        responses: {
            200: components["responses"]["put-responses-200"];
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403Gestao"];
            404: components["responses"]["Erro404"];
            422: components["responses"]["put-responses-422"];
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    sindicoAutogestaoListarUnidades: {
        parameters: {
            query?: {
                /** @description Itens por página. Padrão 20, máximo 100 (Proposta). */
                limite?: components["parameters"]["Limite"];
                /** @description Cursor opaco devolvido em `paginacao.proximo_cursor`. Não interpretar nem montar. */
                cursor?: components["parameters"]["Cursor"];
                /** @description Filtra por bloco. Não combina com `sem_bloco` (`400`). */
                bloco_id?: components["parameters"]["4"];
                /**
                 * @description Um ou mais valores, separados por vírgula.
                 * @example [
                 *       "alugada"
                 *     ]
                 */
                situacao_ocupacao?: components["parameters"]["5"];
                /** @description Texto livre na identificação da unidade. */
                busca?: components["parameters"]["6"];
                /** @description Ordenação. Padrão `identificacao`. */
                ordenar?: components["parameters"]["7"];
                /** @description Quando verdadeiro, traz só as unidades sem bloco. Junto com `bloco_id`, `400`. */
                sem_bloco?: components["parameters"]["8"];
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
            200: components["responses"]["_v1_administradora_unidades-get-responses-200"];
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403Gestao"];
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    sindicoAutogestaoCriarUnidade: {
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
        requestBody: components["requestBodies"]["_v1_administradora_unidades-post-requestBody"];
        responses: {
            201: components["responses"]["post-responses-201"];
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403Gestao"];
            409: components["responses"]["responses-409"];
            422: components["responses"]["post-responses-422"];
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    sindicoAutogestaoObterUnidade: {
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
                unidade_id: components["parameters"]["get-parameters-2"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: components["responses"]["_v1_administradora_unidades_{unidade_id}-get-responses-200"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403Gestao"];
            404: components["responses"]["Erro404"];
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    sindicoAutogestaoAtualizarUnidade: {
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
                unidade_id: components["parameters"]["put-parameters-2"];
            };
            cookie?: never;
        };
        requestBody: components["requestBodies"]["_v1_administradora_unidades_{unidade_id}-put-requestBody"];
        responses: {
            200: components["responses"]["_v1_administradora_unidades_{unidade_id}-put-responses-200"];
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403Gestao"];
            404: components["responses"]["Erro404"];
            409: components["responses"]["put-responses-409"];
            422: components["responses"]["_v1_administradora_unidades_{unidade_id}-put-responses-422"];
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    sindicoAutogestaoDefinirMoradorHabilitado: {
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
                unidade_id: components["parameters"]["put-parameters-2"];
            };
            cookie?: never;
        };
        requestBody: components["requestBodies"]["_v1_administradora_unidades_{unidade_id}_morador-habilitado-put-requestBody"];
        responses: {
            200: components["responses"]["_v1_administradora_unidades_{unidade_id}_morador-habilitado-put-responses-200"];
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403Gestao"];
            404: components["responses"]["Erro404"];
            409: components["responses"]["_v1_administradora_unidades_{unidade_id}_morador-habilitado-put-responses-409"];
            422: components["responses"]["_v1_administradora_unidades_{unidade_id}_morador-habilitado-put-responses-422"];
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    sindicoAutogestaoRegistrarMudancaDeMorador: {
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
                unidade_id: components["parameters"]["post-parameters-2"];
            };
            cookie?: never;
        };
        requestBody: components["requestBodies"]["_v1_administradora_unidades_{unidade_id}_mudancas-de-morador-post-requestBody"];
        responses: {
            201: components["responses"]["_v1_administradora_unidades_{unidade_id}_mudancas-de-morador-post-responses-201"];
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403Gestao"];
            404: components["responses"]["Erro404"];
            409: components["responses"]["post-responses-409"];
            422: components["responses"]["_v1_administradora_unidades_{unidade_id}_mudancas-de-morador-post-responses-422"];
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    sindicoAutogestaoMarcarUnidadeDesocupada: {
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
                unidade_id: components["parameters"]["post-parameters-2"];
            };
            cookie?: never;
        };
        requestBody: components["requestBodies"]["_v1_administradora_unidades_{unidade_id}_desocupacao-post-requestBody"];
        responses: {
            200: components["responses"]["post-responses-200"];
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403Gestao"];
            404: components["responses"]["Erro404"];
            422: components["responses"]["_v1_administradora_unidades_{unidade_id}_desocupacao-post-responses-422"];
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    sindicoAutogestaoRegistrarRetornoDoProprietario: {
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
                unidade_id: components["parameters"]["post-parameters-2"];
            };
            cookie?: never;
        };
        requestBody: components["requestBodies"]["_v1_administradora_unidades_{unidade_id}_retorno-do-proprietario-post-requestBody"];
        responses: {
            200: components["responses"]["_v1_administradora_unidades_{unidade_id}_retorno-do-proprietario-post-responses-200"];
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403Gestao"];
            404: components["responses"]["Erro404"];
            422: components["responses"]["_v1_administradora_unidades_{unidade_id}_retorno-do-proprietario-post-responses-422"];
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    sindicoAutogestaoListarVinculos: {
        parameters: {
            query?: {
                /** @description Itens por página. Padrão 20, máximo 100 (Proposta). */
                limite?: components["parameters"]["Limite"];
                /** @description Cursor opaco devolvido em `paginacao.proximo_cursor`. Não interpretar nem montar. */
                cursor?: components["parameters"]["Cursor"];
                /** @description Texto livre no nome ou e-mail. */
                busca?: components["parameters"]["parameters-4"];
                /** @description Filtra pelos vínculos da unidade. */
                unidade_id?: components["parameters"]["parameters-5"];
                /** @description Ordenação. Padrão `nome`. */
                ordenar?: components["parameters"]["parameters-6"];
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
            200: components["responses"]["_v1_administradora_vinculos-get-responses-200"];
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403Gestao"];
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    sindicoAutogestaoPreCadastrarPessoa: {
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
        requestBody: components["requestBodies"]["_v1_administradora_pre-cadastros-post-requestBody"];
        responses: {
            201: components["responses"]["_v1_administradora_pre-cadastros-post-responses-201"];
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403Gestao"];
            409: components["responses"]["_v1_administradora_pre-cadastros-post-responses-409"];
            422: components["responses"]["_v1_administradora_pre-cadastros-post-responses-422"];
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    sindicoAutogestaoListarFuncionarios: {
        parameters: {
            query?: {
                /** @description Itens por página. Padrão 20, máximo 100 (Proposta). */
                limite?: components["parameters"]["Limite"];
                /** @description Cursor opaco devolvido em `paginacao.proximo_cursor`. Não interpretar nem montar. */
                cursor?: components["parameters"]["Cursor"];
                /** @description Filtra por setor. */
                setor?: components["parameters"]["get-parameters-4"];
                /** @description Texto livre no nome ou na empresa. */
                busca?: components["parameters"]["get-parameters-5"];
                /** @description Ordenação. Padrão `nome`. */
                ordenar?: components["parameters"]["get-parameters-6"];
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
            200: components["responses"]["_v1_administradora_funcionarios-get-responses-200"];
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403Gestao"];
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    sindicoAutogestaoDesligarFuncionario: {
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
                funcionario_id: components["parameters"]["_v1_administradora_funcionarios_{funcionario_id}_desligamento-post-parameters-2"];
            };
            cookie?: never;
        };
        requestBody: components["requestBodies"]["_v1_administradora_funcionarios_{funcionario_id}_desligamento-post-requestBody"];
        responses: {
            200: components["responses"]["_v1_administradora_funcionarios_{funcionario_id}_desligamento-post-responses-200"];
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403Gestao"];
            404: components["responses"]["Erro404"];
            409: components["responses"]["_v1_administradora_funcionarios_{funcionario_id}_desligamento-post-responses-409"];
            422: components["responses"]["_v1_administradora_funcionarios_{funcionario_id}_desligamento-post-responses-422"];
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    sindicoAutogestaoListarContratosDeLocacao: {
        parameters: {
            query?: {
                /** @description Itens por página. Padrão 20, máximo 100 (Proposta). */
                limite?: components["parameters"]["Limite"];
                /** @description Cursor opaco devolvido em `paginacao.proximo_cursor`. Não interpretar nem montar. */
                cursor?: components["parameters"]["Cursor"];
                /** @description Filtra por unidade. */
                unidade_id?: components["parameters"]["_v1_administradora_contratos-de-locacao-get-parameters-4"];
                /** @description Ordenação. Padrão `-inicio_contratual`. */
                ordenar?: components["parameters"]["_v1_administradora_contratos-de-locacao-get-parameters-5"];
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
            200: components["responses"]["_v1_administradora_contratos-de-locacao-get-responses-200"];
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403Gestao"];
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    sindicoAutogestaoCadastrarContratoDeLocacao: {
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
                unidade_id: components["parameters"]["post-parameters-2"];
            };
            cookie?: never;
        };
        requestBody: components["requestBodies"]["_v1_administradora_unidades_{unidade_id}_contratos-de-locacao-post-requestBody"];
        responses: {
            201: components["responses"]["_v1_administradora_unidades_{unidade_id}_contratos-de-locacao-post-responses-201"];
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403Gestao"];
            404: components["responses"]["Erro404"];
            409: components["responses"]["_v1_administradora_unidades_{unidade_id}_contratos-de-locacao-post-responses-409"];
            422: components["responses"]["_v1_administradora_unidades_{unidade_id}_contratos-de-locacao-post-responses-422"];
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    sindicoAutogestaoRenovarContratoDeLocacao: {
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
                contrato_id: components["parameters"]["_v1_administradora_contratos-de-locacao_{contrato_id}_renovacao-post-parameters-2"];
            };
            cookie?: never;
        };
        requestBody: components["requestBodies"]["_v1_administradora_contratos-de-locacao_{contrato_id}_renovacao-post-requestBody"];
        responses: {
            200: components["responses"]["_v1_administradora_contratos-de-locacao_{contrato_id}_renovacao-post-responses-200"];
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403Gestao"];
            404: components["responses"]["Erro404"];
            409: components["responses"]["_v1_administradora_contratos-de-locacao_{contrato_id}_renovacao-post-responses-409"];
            422: components["responses"]["_v1_administradora_contratos-de-locacao_{contrato_id}_renovacao-post-responses-422"];
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
    sindicoAutogestaoEncerrarContratoDeLocacao: {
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
                contrato_id: components["parameters"]["_v1_administradora_contratos-de-locacao_{contrato_id}_encerramento-post-parameters-2"];
            };
            cookie?: never;
        };
        requestBody: components["requestBodies"]["_v1_administradora_contratos-de-locacao_{contrato_id}_encerramento-post-requestBody"];
        responses: {
            200: components["responses"]["_v1_administradora_contratos-de-locacao_{contrato_id}_encerramento-post-responses-200"];
            400: components["responses"]["Erro400"];
            401: components["responses"]["Erro401"];
            403: components["responses"]["Erro403Gestao"];
            404: components["responses"]["Erro404"];
            409: components["responses"]["_v1_administradora_contratos-de-locacao_{contrato_id}_encerramento-post-responses-409"];
            422: components["responses"]["_v1_administradora_contratos-de-locacao_{contrato_id}_encerramento-post-responses-422"];
            426: components["responses"]["Erro426"];
            429: components["responses"]["Erro429"];
            500: components["responses"]["Erro500"];
            503: components["responses"]["Erro503"];
        };
    };
}
