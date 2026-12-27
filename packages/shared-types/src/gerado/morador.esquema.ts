// Gerado por scripts/gerar.mjs a partir dos contratos. Não editar.
export const esquemaMorador = {
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "urn:condomifacil:contratos:morador",
  "$defs": {
    "Uuid": {
      "type": "string",
      "format": "uuid",
      "description": "Identificador UUID. Todo identificador da API é UUID (Proposta).",
      "examples": [
        "3f6c1a52-8b1e-4d3a-9a0e-5c1d2b7e9f10"
      ]
    },
    "CondominioMorador": {
      "type": "object",
      "required": [
        "id",
        "nome",
        "cobranca_ativa",
        "meios_cobranca_aceitos",
        "blocos"
      ],
      "properties": {
        "id": {
          "$ref": "#/$defs/Uuid"
        },
        "nome": {
          "type": "string"
        },
        "cobranca_ativa": {
          "type": "boolean",
          "description": "Módulo de cobrança ativo (RN-FI-01)."
        },
        "meios_cobranca_aceitos": {
          "type": "array",
          "items": {
            "type": "string",
            "enum": [
              "boleto",
              "pix",
              "cartao"
            ]
          },
          "description": "Formas de pagamento aceitas, pelo menos uma quando a cobrança está ativa (RN-FI-02). `boleto` já traz QR Code Pix."
        },
        "blocos": {
          "type": "array",
          "items": {
            "type": "object",
            "required": [
              "id",
              "nome"
            ],
            "properties": {
              "id": {
                "$ref": "#/$defs/Uuid"
              },
              "nome": {
                "type": "string"
              }
            }
          },
          "description": "Vazio em condomínio sem blocos."
        }
      }
    },
    "Erro": {
      "type": "object",
      "description": "Formato único de erro (Proposta; `01-backend.md` 4.5). O texto de `mensagem` é o que o\ncliente pode mostrar ao usuário; os valores de `codigo` estão no guia, seção 8. O erro nunca\ndevolve corpo de reclamação, avaliação ou voto (ADR-010).\n",
      "required": [
        "codigo",
        "mensagem",
        "request_id"
      ],
      "properties": {
        "codigo": {
          "type": "string",
          "pattern": "^[A-Z][A-Z0-9_]*$",
          "description": "Código estável em `SNAKE_MAIUSCULO`, definido em `shared-types`. O cliente decide por ele, não pela mensagem.",
          "examples": [
            "SESSAO_EXPIRADA"
          ]
        },
        "mensagem": {
          "type": "string",
          "description": "Texto em português do Brasil, pronto para exibição."
        },
        "detalhes": {
          "type": "array",
          "description": "Detalhes por campo ou por regra, quando houver (entrada inválida, faixa de parâmetro).",
          "items": {
            "type": "object",
            "required": [
              "mensagem"
            ],
            "properties": {
              "campo": {
                "type": "string",
                "description": "Nome do campo do corpo ou do parâmetro, em `snake_case`."
              },
              "mensagem": {
                "type": "string"
              },
              "codigo": {
                "type": "string",
                "pattern": "^[A-Z][A-Z0-9_]*$"
              }
            }
          }
        },
        "request_id": {
          "type": "string",
          "description": "Mesmo valor do cabeçalho `X-Request-Id` da resposta. Serve para suporte e para o Sentry.",
          "examples": [
            "req_01JD9ZQ3K8M2T7V5W0X4Y6A1BC"
          ]
        }
      }
    },
    "UnidadeMorador": {
      "type": "object",
      "required": [
        "id",
        "identificacao",
        "situacao_ocupacao",
        "meu_vinculo",
        "morador_habilitado",
        "responsavel_financeiro"
      ],
      "properties": {
        "id": {
          "$ref": "#/$defs/Uuid"
        },
        "identificacao": {
          "type": "string",
          "description": "Por exemplo, Apto 101."
        },
        "bloco": {
          "oneOf": [
            {
              "type": "string"
            },
            {
              "type": "null"
            }
          ]
        },
        "situacao_ocupacao": {
          "type": "string",
          "enum": [
            "residida_pelo_proprietario",
            "alugada",
            "desocupada"
          ],
          "description": "Situação ocupacional da unidade (não é inadimplência), mesmo enum de `UnidadeAdministradora.situacao_ocupacao` (código do proprietário residente é Proposta).",
          "examples": [
            "alugada"
          ]
        },
        "meu_vinculo": {
          "type": "string",
          "enum": [
            "proprietario_representante",
            "inquilino",
            "dependente"
          ],
          "description": "Vínculo do usuário com a unidade ativa (MER `vinculo_unidade.tipo`; enum único em todo o contrato, C21-04)."
        },
        "morador_habilitado": {
          "type": "boolean",
          "description": "O usuário é o morador habilitado da unidade (RN-CD-04)."
        },
        "contrato_fim": {
          "oneOf": [
            {
              "type": "string",
              "description": "Só para inquilino e dependente do inquilino: último dia do contrato de locação (inclusivo, no fuso do condomínio); nulo em prazo indeterminado (RN-CD-20, RN-CD-22). Terminado e ainda na carência: a data em que terminou de fato, a que veio primeiro entre o vencimento e o encerramento (D35).",
              "format": "date"
            },
            {
              "type": "null"
            }
          ]
        },
        "contrato_vence_em_dias": {
          "oneOf": [
            {
              "type": "integer"
            },
            {
              "type": "null"
            }
          ],
          "description": "Dias de hoje até `contrato_fim`, 0 no último dia; nulo depois de terminado (nunca negativo), em prazo indeterminado ou unidade desocupada (D35)."
        },
        "responsavel_financeiro": {
          "type": "object",
          "description": "Se o usuário é o responsável financeiro de cada tipo de despesa (RN-FI-03). Não revela quem é o responsável quando não é o usuário. Até a cobrança existir, vale o padrão da RN-FI-03 (D36): morador habilitado proprietário, as duas; habilitado inquilino, só as ordinárias; quem não é habilitado, nenhuma.",
          "required": [
            "ordinarias",
            "extraordinarias"
          ],
          "properties": {
            "ordinarias": {
              "type": "boolean"
            },
            "extraordinarias": {
              "type": "boolean"
            }
          }
        }
      }
    },
    "res_moradorConsultarCondominio_200": {
      "$ref": "#/$defs/CondominioMorador"
    },
    "res_moradorConsultarCondominio_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_moradorConsultarCondominio_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_moradorConsultarCondominio_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_moradorConsultarCondominio_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_moradorConsultarCondominio_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_moradorConsultarCondominio_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_moradorConsultarCondominio_503": {
      "$ref": "#/$defs/Erro"
    },
    "res_moradorConsultarUnidadeAtiva_200": {
      "$ref": "#/$defs/UnidadeMorador"
    },
    "res_moradorConsultarUnidadeAtiva_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_moradorConsultarUnidadeAtiva_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_moradorConsultarUnidadeAtiva_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_moradorConsultarUnidadeAtiva_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_moradorConsultarUnidadeAtiva_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_moradorConsultarUnidadeAtiva_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_moradorConsultarUnidadeAtiva_503": {
      "$ref": "#/$defs/Erro"
    }
  }
};
