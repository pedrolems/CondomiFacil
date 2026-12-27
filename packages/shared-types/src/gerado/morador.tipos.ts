// Gerado por scripts/gerar.mjs a partir dos contratos. Não editar.
export interface paths {
    "/v1/morador/condominio": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Consulta os dados do condomínio ativo
         * @description Devolve nome, blocos e as formas de pagamento aceitas, para montar as telas do morador. Só o condomínio do cabeçalho `X-Condominio-Id` (RN-CD-05). Na fase 2 ainda não existe o módulo de cobrança: `cobranca_ativa` devolve `false` e `meios_cobranca_aceitos` devolve `[]` até a cobrança entrar (RN-FI-01, RN-FI-02; C21-15, 29/11/2026). `blocos` vem vazio em condomínio sem bloco (E2 A).
         */
        get: operations["moradorConsultarCondominio"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/morador/unidade": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Consulta a unidade ativa
         * @description Dados da unidade do cabeçalho `X-Unidade-Id` (obrigatório) e o vínculo do usuário com ela. Para inquilino, traz o fim do contrato, que limita reservas e visitas recorrentes (RN-CD-22). A escolha da unidade ativa é de `/v1/eu/*`. `X-Unidade-Id` de unidade sem vínculo do usuário, de outro condomínio ou inexistente responde `403 VINCULO_INVALIDO` com o mesmo corpo (C21-11).
         */
        get: operations["moradorConsultarUnidadeAtiva"];
        put?: never;
        post?: never;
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
        CondominioMorador: {
            id: components["schemas"]["Uuid"];
            nome: string;
            /** @description Módulo de cobrança ativo (RN-FI-01). */
            cobranca_ativa: boolean;
            /** @description Formas de pagamento aceitas, pelo menos uma quando a cobrança está ativa (RN-FI-02). `boleto` já traz QR Code Pix. */
            meios_cobranca_aceitos: ("boleto" | "pix" | "cartao")[];
            /** @description Vazio em condomínio sem blocos. */
            blocos: {
                id: components["schemas"]["Uuid"];
                nome: string;
            }[];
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
        UnidadeMorador: {
            id: components["schemas"]["Uuid"];
            /** @description Por exemplo, Apto 101. */
            identificacao: string;
            bloco?: string | null;
            /**
             * @description Situação ocupacional da unidade (não é inadimplência), mesmo enum de `UnidadeAdministradora.situacao_ocupacao` (código do proprietário residente é Proposta).
             * @example alugada
             * @enum {string}
             */
            situacao_ocupacao: "residida_pelo_proprietario" | "alugada" | "desocupada";
            /**
             * @description Vínculo do usuário com a unidade ativa (MER `vinculo_unidade.tipo`; enum único em todo o contrato, C21-04).
             * @enum {string}
             */
            meu_vinculo: "proprietario_representante" | "inquilino" | "dependente";
            /** @description O usuário é o morador habilitado da unidade (RN-CD-04). */
            morador_habilitado: boolean;
            contrato_fim?: string | null;
            /** @description Dias de hoje até `contrato_fim`, 0 no último dia; nulo depois de terminado (nunca negativo), em prazo indeterminado ou unidade desocupada (D35). */
            contrato_vence_em_dias?: number | null;
            /** @description Se o usuário é o responsável financeiro de cada tipo de despesa (RN-FI-03). Não revela quem é o responsável quando não é o usuário. Até a cobrança existir, vale o padrão da RN-FI-03 (D36): morador habilitado proprietário, as duas; habilitado inquilino, só as ordinárias; quem não é habilitado, nenhuma. */
            responsavel_financeiro: {
                ordinarias: boolean;
                extraordinarias: boolean;
            };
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
         * @description **Proposta.** Forma **opcional** do cabeçalho de unidade ativa: use onde a unidade não é
         *     indispensável à operação. Onde a operação depende da unidade, use `UnidadeIdObrigatorio`.
         *     Só existe nos perfis com unidade (morador, proprietário não residente e, quando agem como
         *     morador, síndico, subsíndico e conselho fiscal). A API valida o vínculo do usuário com a unidade.
         *     Unidade sem vínculo do usuário, ou de outro condomínio, responde `403 VINCULO_INVALIDO` com o mesmo corpo da unidade inexistente (C21-11, 29/11/2026).
         */
        UnidadeId: components["schemas"]["Uuid"];
        /**
         * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
         *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
         *     falta também (lacuna).
         */
        AppVersion: string;
        /**
         * @description **Proposta.** Forma **obrigatória** do cabeçalho de unidade ativa, para as operações de
         *     perfis com unidade (morador, proprietário não residente) que dependem da unidade, como as de
         *     dono do dado por unidade (SEG-17). A API valida o vínculo do usuário com a unidade.
         *     Unidade sem vínculo do usuário, ou de outro condomínio, responde `403 VINCULO_INVALIDO` com o mesmo corpo da unidade inexistente (C21-11, 29/11/2026).
         */
        UnidadeIdObrigatorio: components["schemas"]["Uuid"];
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
    moradorConsultarCondominio: {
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
                 * @description **Proposta.** Forma **opcional** do cabeçalho de unidade ativa: use onde a unidade não é
                 *     indispensável à operação. Onde a operação depende da unidade, use `UnidadeIdObrigatorio`.
                 *     Só existe nos perfis com unidade (morador, proprietário não residente e, quando agem como
                 *     morador, síndico, subsíndico e conselho fiscal). A API valida o vínculo do usuário com a unidade.
                 *     Unidade sem vínculo do usuário, ou de outro condomínio, responde `403 VINCULO_INVALIDO` com o mesmo corpo da unidade inexistente (C21-11, 29/11/2026).
                 */
                "X-Unidade-Id"?: components["parameters"]["UnidadeId"];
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
            /** @description Dados do condomínio. */
            200: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "7a1d3c55-0e2b-4c8f-b1a4-9d6e5f302b18",
                     *       "nome": "Residencial Jardim das Acácias",
                     *       "cobranca_ativa": true,
                     *       "meios_cobranca_aceitos": [
                     *         "boleto",
                     *         "pix",
                     *         "cartao"
                     *       ],
                     *       "blocos": [
                     *         {
                     *           "id": "3f6c1a52-8b1e-4d3a-9a0e-5c1d2b7e9f10",
                     *           "nome": "Bloco A"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["CondominioMorador"];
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
    moradorConsultarUnidadeAtiva: {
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
                 * @description **Proposta.** Forma **obrigatória** do cabeçalho de unidade ativa, para as operações de
                 *     perfis com unidade (morador, proprietário não residente) que dependem da unidade, como as de
                 *     dono do dado por unidade (SEG-17). A API valida o vínculo do usuário com a unidade.
                 *     Unidade sem vínculo do usuário, ou de outro condomínio, responde `403 VINCULO_INVALIDO` com o mesmo corpo da unidade inexistente (C21-11, 29/11/2026).
                 */
                "X-Unidade-Id": components["parameters"]["UnidadeIdObrigatorio"];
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
            /** @description Unidade ativa. */
            200: {
                headers: {
                    "X-Request-Id": components["headers"]["XRequestId"];
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "c2b8e1a4-5d3f-4a6b-8e7c-1f0a9b2d4c63",
                     *       "identificacao": "Apto 101",
                     *       "bloco": "Bloco A",
                     *       "situacao_ocupacao": "alugada",
                     *       "meu_vinculo": "inquilino",
                     *       "morador_habilitado": true,
                     *       "contrato_fim": "2027-06-30",
                     *       "contrato_vence_em_dias": 232,
                     *       "responsavel_financeiro": {
                     *         "ordinarias": true,
                     *         "extraordinarias": false
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["UnidadeMorador"];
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
}
