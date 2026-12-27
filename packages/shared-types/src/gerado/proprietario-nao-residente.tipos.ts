// Gerado por scripts/gerar.mjs a partir dos contratos. Não editar.
export interface paths {
    "/v1/proprietario-nao-residente/unidade": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Consulta a unidade acompanhada
         * @description Unidade do cabeçalho `X-Unidade-Id` (obrigatório), alugada ou desocupada. Quando o proprietário volta a morar, a administradora muda o vínculo e ele passa a usar as rotas de `morador` (RN-CD-25). `X-Unidade-Id` sem vínculo, de outro condomínio ou inexistente responde `403 VINCULO_INVALIDO` com o mesmo corpo (C21-11). Traz início e fim do contrato (RN-CD-19); a situação aceita só `alugada` e `desocupada`, subconjunto do enum de `UnidadeAdministradora.situacao_ocupacao`.
         */
        get: operations["proprietarioNaoResidenteConsultarUnidade"];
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
        /** @description Unidade do proprietário. Não traz visitantes, chamados, reservas, encomendas nem score do inquilino (RN-CD-19). */
        UnidadeProprietarioNaoResidente: {
            id: components["schemas"]["Uuid"];
            identificacao: string;
            bloco?: string | null;
            /** @enum {string} */
            situacao_ocupacao: "alugada" | "desocupada";
            /** @description Início do contrato de locação vigente (RN-CD-19); nulo em unidade desocupada (C21-24). */
            contrato_inicio?: components["schemas"]["Data"] | null;
            /** @description Último dia do contrato (inclusivo, no fuso do condomínio); nulo em prazo indeterminado ou unidade desocupada. Terminado e ainda na carência, a data em que terminou de fato, a que veio primeiro entre o vencimento e o encerramento (D35). */
            contrato_fim?: components["schemas"]["Data"] | null;
            /** @description Dias de hoje até `contrato_fim`, 0 no último dia; nulo depois de terminado (nunca negativo), em prazo indeterminado ou unidade desocupada (D35). */
            contrato_vence_em_dias?: number | null;
        };
        /**
         * Format: date
         * @description Data em ISO 8601, sem hora (`aaaa-mm-dd`). Nos textos de interface vale dd/mm/aaaa.
         * @example 2026-11-10
         */
        Data: string;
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
         * @description **Proposta.** Forma **obrigatória** do cabeçalho de unidade ativa, para as operações de
         *     perfis com unidade (morador, proprietário não residente) que dependem da unidade, como as de
         *     dono do dado por unidade (SEG-17). A API valida o vínculo do usuário com a unidade.
         *     Unidade sem vínculo do usuário, ou de outro condomínio, responde `403 VINCULO_INVALIDO` com o mesmo corpo da unidade inexistente (C21-11, 29/11/2026).
         */
        UnidadeIdObrigatorio: components["schemas"]["Uuid"];
        /**
         * @description Versão do app que chama. Abaixo do mínimo, a API responde `426` (Proposta). A política de
         *     versão mínima é lacuna: nenhum número está definido, e o comportamento quando o cabeçalho
         *     falta também (lacuna).
         */
        AppVersion: string;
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
    proprietarioNaoResidenteConsultarUnidade: {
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
            /** @description Unidade. */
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
                     *       "contrato_inicio": "2025-07-01",
                     *       "contrato_fim": "2027-06-30",
                     *       "contrato_vence_em_dias": 232
                     *     }
                     */
                    "application/json": components["schemas"]["UnidadeProprietarioNaoResidente"];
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
