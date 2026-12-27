// Gerado por scripts/gerar.mjs a partir dos contratos. Não editar.
export const esquemaProprietarioNaoResidente = {
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "urn:condomifacil:contratos:proprietario-nao-residente",
  "$defs": {
    "Uuid": {
      "type": "string",
      "format": "uuid",
      "description": "Identificador UUID. Todo identificador da API é UUID (Proposta).",
      "examples": [
        "3f6c1a52-8b1e-4d3a-9a0e-5c1d2b7e9f10"
      ]
    },
    "UnidadeProprietarioNaoResidente": {
      "type": "object",
      "description": "Unidade do proprietário. Não traz visitantes, chamados, reservas, encomendas nem score do inquilino (RN-CD-19).",
      "required": [
        "id",
        "identificacao",
        "situacao_ocupacao"
      ],
      "properties": {
        "id": {
          "$ref": "#/$defs/Uuid"
        },
        "identificacao": {
          "type": "string"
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
            "alugada",
            "desocupada"
          ]
        },
        "contrato_inicio": {
          "oneOf": [
            {
              "$ref": "#/$defs/Data"
            },
            {
              "type": "null"
            }
          ],
          "description": "Início do contrato de locação vigente (RN-CD-19); nulo em unidade desocupada (C21-24)."
        },
        "contrato_fim": {
          "oneOf": [
            {
              "$ref": "#/$defs/Data"
            },
            {
              "type": "null"
            }
          ],
          "description": "Último dia do contrato (inclusivo, no fuso do condomínio); nulo em prazo indeterminado ou unidade desocupada. Terminado e ainda na carência, a data em que terminou de fato, a que veio primeiro entre o vencimento e o encerramento (D35)."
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
        }
      }
    },
    "Data": {
      "type": "string",
      "format": "date",
      "description": "Data em ISO 8601, sem hora (`aaaa-mm-dd`). Nos textos de interface vale dd/mm/aaaa.",
      "examples": [
        "2026-11-10"
      ]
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
    "res_proprietarioNaoResidenteConsultarUnidade_200": {
      "$ref": "#/$defs/UnidadeProprietarioNaoResidente"
    },
    "res_proprietarioNaoResidenteConsultarUnidade_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_proprietarioNaoResidenteConsultarUnidade_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_proprietarioNaoResidenteConsultarUnidade_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_proprietarioNaoResidenteConsultarUnidade_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_proprietarioNaoResidenteConsultarUnidade_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_proprietarioNaoResidenteConsultarUnidade_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_proprietarioNaoResidenteConsultarUnidade_503": {
      "$ref": "#/$defs/Erro"
    }
  }
};
