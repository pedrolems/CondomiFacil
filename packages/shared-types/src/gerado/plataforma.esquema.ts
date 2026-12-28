// Gerado por scripts/gerar.mjs a partir dos contratos. Não editar.
export const esquemaPlataforma = {
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "urn:condomifacil:contratos:plataforma",
  "$defs": {
    "CondominioPlataforma": {
      "type": "object",
      "description": "Só dados da plataforma; nenhum dado operacional do condomínio.",
      "required": [
        "id",
        "nome",
        "plano",
        "unidades_apuradas",
        "modalidade_gestao"
      ],
      "properties": {
        "id": {
          "$ref": "#/$defs/Uuid"
        },
        "nome": {
          "type": "string",
          "examples": [
            "Condomínio Residencial Exemplo"
          ]
        },
        "documento_mascarado": {
          "type": [
            "string",
            "null"
          ],
          "examples": [
            "**.***.***/0001-**"
          ]
        },
        "fuso_horario": {
          "type": [
            "string",
            "null"
          ],
          "examples": [
            "America/Sao_Paulo"
          ]
        },
        "plano": {
          "type": "object",
          "required": [
            "codigo",
            "nome"
          ],
          "properties": {
            "codigo": {
              "type": "string",
              "examples": [
                "essencial"
              ]
            },
            "nome": {
              "type": "string",
              "examples": [
                "Essencial"
              ]
            }
          }
        },
        "unidades_apuradas": {
          "type": "integer",
          "description": "Unidades cadastradas, que definem a faixa (RN-PL-01).",
          "examples": [
            120
          ]
        },
        "administradora_id": {
          "oneOf": [
            {
              "$ref": "#/$defs/Uuid"
            },
            {
              "type": "null"
            }
          ]
        },
        "modalidade_gestao": {
          "$ref": "#/$defs/ModalidadeGestao"
        }
      }
    },
    "Uuid": {
      "type": "string",
      "format": "uuid",
      "description": "Identificador UUID. Todo identificador da API é UUID (Proposta).",
      "examples": [
        "3f6c1a52-8b1e-4d3a-9a0e-5c1d2b7e9f10"
      ]
    },
    "ModalidadeGestao": {
      "type": "string",
      "description": "Forma de gestão do condomínio (RN-CD-06, RN-PL-08, RN-PL-09; códigos Proposta, C21-16).",
      "enum": [
        "com_administradora",
        "autogestao_essencial",
        "gestao_suporte"
      ]
    },
    "Paginacao": {
      "type": "object",
      "description": "Bloco de paginação por cursor opaco devolvido em toda lista (Proposta).",
      "required": [
        "proximo_cursor",
        "tem_mais"
      ],
      "properties": {
        "proximo_cursor": {
          "type": [
            "string",
            "null"
          ],
          "description": "Cursor opaco para pedir a próxima página em `?cursor=`. Nulo quando `tem_mais` é falso.",
          "examples": [
            "eyJpZCI6IjNmNmMxYTUyIn0"
          ]
        },
        "tem_mais": {
          "type": "boolean",
          "description": "Indica se há mais itens depois desta página."
        }
      },
      "examples": [
        {
          "proximo_cursor": "eyJpZCI6IjNmNmMxYTUyIn0",
          "tem_mais": true
        }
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
    "CondominioEntradaPlataforma": {
      "type": "object",
      "required": [
        "nome",
        "documento",
        "plano_codigo",
        "modalidade_gestao"
      ],
      "properties": {
        "nome": {
          "type": "string",
          "minLength": 1,
          "maxLength": 120,
          "examples": [
            "Condomínio Residencial Exemplo"
          ]
        },
        "documento": {
          "type": "string",
          "pattern": "^[0-9A-Z]{12}[0-9]{2}$",
          "description": "CNPJ sem pontuação, numérico ou alfanumérico (decisão de Pedro de 28/12/2026).",
          "examples": [
            "12345678000190"
          ]
        },
        "fuso_horario": {
          "type": [
            "string",
            "null"
          ],
          "description": "Proposta do ADR-012.",
          "examples": [
            "America/Sao_Paulo"
          ]
        },
        "plano_codigo": {
          "type": "string",
          "enum": [
            "essencial",
            "gestao_suporte"
          ],
          "examples": [
            "essencial"
          ]
        },
        "ciclo_dia": {
          "type": "integer",
          "minimum": 1,
          "maximum": 28,
          "description": "Dia do ciclo de cobrança da assinatura.",
          "examples": [
            10
          ]
        },
        "valor_negociado_centavos": {
          "oneOf": [
            {
              "$ref": "#/$defs/Centavos"
            },
            {
              "type": "null"
            }
          ],
          "description": "Só acima de 600 unidades (sob consulta)."
        },
        "franquia_negociada": {
          "type": [
            "integer",
            "null"
          ]
        },
        "modalidade_gestao": {
          "$ref": "#/$defs/ModalidadeGestao"
        },
        "administradora_id": {
          "oneOf": [
            {
              "$ref": "#/$defs/Uuid"
            },
            {
              "type": "null"
            }
          ],
          "description": "Obrigatório em `com_administradora`; não enviar nas outras modalidades."
        }
      }
    },
    "Centavos": {
      "type": "integer",
      "format": "int64",
      "description": "Valor monetário em centavos, inteiro, em reais (BRL). Todo campo de dinheiro usa o sufixo\n`_centavos` (Proposta; arquitetura 3.6, RN 12). Exemplo: R$ 150,00 é `15000`.\n",
      "examples": [
        15000
      ]
    },
    "CondominioAtualizacaoPlataforma": {
      "type": "object",
      "description": "Corpo do `PUT /condominios/{condominio_id}`. Sem plano, ciclo nem valor negociado, que mudam só por `/assinatura` (15/11/2026).",
      "required": [
        "nome"
      ],
      "properties": {
        "nome": {
          "type": "string",
          "minLength": 1,
          "maxLength": 120,
          "examples": [
            "Condomínio Residencial Exemplo"
          ]
        },
        "documento": {
          "type": "string",
          "pattern": "^[0-9A-Z]{12}[0-9]{2}$",
          "description": "CNPJ sem pontuação, numérico ou alfanumérico (decisão de Pedro de 28/12/2026).",
          "examples": [
            "12345678000190"
          ]
        },
        "fuso_horario": {
          "type": [
            "string",
            "null"
          ],
          "description": "Proposta do ADR-012.",
          "examples": [
            "America/Sao_Paulo"
          ]
        }
      }
    },
    "AssinaturaEntradaPlataforma": {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "valor_negociado_centavos",
        "franquia_negociada"
      ],
      "properties": {
        "valor_negociado_centavos": {
          "oneOf": [
            {
              "$ref": "#/$defs/Centavos"
            },
            {
              "type": "null"
            }
          ]
        },
        "franquia_negociada": {
          "type": [
            "integer",
            "null"
          ]
        }
      }
    },
    "AssinaturaPlataforma": {
      "type": "object",
      "required": [
        "condominio_id",
        "plano",
        "preco_plano_id",
        "efetiva_a_partir_de"
      ],
      "properties": {
        "condominio_id": {
          "$ref": "#/$defs/Uuid"
        },
        "plano": {
          "type": "object",
          "required": [
            "codigo",
            "nome"
          ],
          "properties": {
            "codigo": {
              "type": "string",
              "examples": [
                "gestao_suporte"
              ]
            },
            "nome": {
              "type": "string",
              "examples": [
                "Gestão + Suporte"
              ]
            }
          }
        },
        "preco_plano_id": {
          "$ref": "#/$defs/Uuid"
        },
        "ciclo_dia": {
          "type": "integer",
          "examples": [
            10
          ]
        },
        "efetiva_a_partir_de": {
          "allOf": [
            {
              "$ref": "#/$defs/DataHora"
            }
          ],
          "description": "Início do ciclo seguinte (RN-PL-01, RN-PL-06)."
        },
        "valor_negociado_centavos": {
          "oneOf": [
            {
              "$ref": "#/$defs/Centavos"
            },
            {
              "type": "null"
            }
          ]
        },
        "franquia_negociada": {
          "type": [
            "integer",
            "null"
          ]
        }
      }
    },
    "DataHora": {
      "type": "string",
      "format": "date-time",
      "description": "Data e hora em ISO 8601 com deslocamento de fuso (Proposta).",
      "examples": [
        "2026-11-10T14:30:00-03:00"
      ]
    },
    "AutorizacaoSuportePlataforma": {
      "type": "object",
      "required": [
        "id",
        "usuario",
        "condominio_id",
        "inicio",
        "concedido_por"
      ],
      "properties": {
        "id": {
          "$ref": "#/$defs/Uuid"
        },
        "usuario": {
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
              "type": "string",
              "examples": [
                "Rita Campos"
              ]
            }
          }
        },
        "condominio_id": {
          "$ref": "#/$defs/Uuid"
        },
        "inicio": {
          "$ref": "#/$defs/DataHora"
        },
        "fim": {
          "oneOf": [
            {
              "$ref": "#/$defs/DataHora"
            },
            {
              "type": "null"
            }
          ]
        },
        "concedido_por": {
          "type": "object",
          "required": [
            "nome"
          ],
          "properties": {
            "nome": {
              "type": "string",
              "examples": [
                "Admin da Plataforma"
              ]
            }
          }
        }
      }
    },
    "AutorizacaoSuporteEntradaPlataforma": {
      "type": "object",
      "required": [
        "email",
        "condominio_id"
      ],
      "properties": {
        "email": {
          "type": "string",
          "format": "email",
          "maxLength": 254,
          "examples": [
            "rita.campos@exemplo.com.br"
          ]
        },
        "condominio_id": {
          "$ref": "#/$defs/Uuid"
        },
        "inicio": {
          "$ref": "#/$defs/DataHora"
        }
      },
      "additionalProperties": false
    },
    "AbrirContextoSuporteEntradaPlataforma": {
      "type": "object",
      "required": [
        "finalidade"
      ],
      "properties": {
        "finalidade": {
          "type": "string",
          "description": "Motivo do acesso, registrado (SEG-13).",
          "examples": [
            "Atender solicitação de cadastro de moradores."
          ],
          "minLength": 1,
          "maxLength": 500
        }
      }
    },
    "AcessoSuportePlataforma": {
      "type": "object",
      "description": "Registro do acesso. Nunca guarda conteúdo de reclamação nem de score (MER/DER 4.3).",
      "required": [
        "id",
        "autorizacao_id",
        "condominio_id",
        "iniciado_em",
        "finalidade"
      ],
      "properties": {
        "id": {
          "$ref": "#/$defs/Uuid"
        },
        "autorizacao_id": {
          "$ref": "#/$defs/Uuid"
        },
        "condominio_id": {
          "allOf": [
            {
              "$ref": "#/$defs/Uuid"
            }
          ],
          "description": "Use este valor em `X-Condominio-Id` nas rotas de `/v1/administradora/*`."
        },
        "iniciado_em": {
          "$ref": "#/$defs/DataHora"
        },
        "encerrado_em": {
          "oneOf": [
            {
              "$ref": "#/$defs/DataHora"
            },
            {
              "type": "null"
            }
          ]
        },
        "finalidade": {
          "type": "string",
          "examples": [
            "Atender solicitação de cadastro de moradores."
          ]
        },
        "recurso_acessado": {
          "type": [
            "string",
            "null"
          ],
          "description": "Tela ou recurso acessado, preenchido pelo servidor (arquitetura 4.4)."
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
    "AdministradoraPlataforma": {
      "type": "object",
      "required": [
        "id",
        "nome",
        "documento_mascarado",
        "encerrada_em"
      ],
      "properties": {
        "id": {
          "$ref": "#/$defs/Uuid"
        },
        "nome": {
          "type": "string",
          "examples": [
            "Administradora Exemplo"
          ]
        },
        "documento_mascarado": {
          "type": "string",
          "examples": [
            "**.***.***/0001-**"
          ]
        },
        "encerrada_em": {
          "oneOf": [
            {
              "$ref": "#/$defs/DataHora"
            },
            {
              "type": "null"
            }
          ]
        }
      }
    },
    "AdministradoraEntradaPlataforma": {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "nome",
        "documento"
      ],
      "properties": {
        "nome": {
          "type": "string",
          "minLength": 1,
          "maxLength": 120,
          "examples": [
            "Administradora Exemplo"
          ]
        },
        "documento": {
          "type": "string",
          "pattern": "^[0-9A-Z]{12}[0-9]{2}$",
          "description": "CNPJ sem pontuação, numérico ou alfanumérico (decisão de Pedro de 28/12/2026).",
          "examples": [
            "12345678000190"
          ]
        }
      }
    },
    "MembroEquipePlataforma": {
      "type": "object",
      "required": [
        "id",
        "usuario",
        "inicio",
        "fim"
      ],
      "properties": {
        "id": {
          "$ref": "#/$defs/Uuid"
        },
        "usuario": {
          "type": "object",
          "required": [
            "id",
            "nome",
            "email"
          ],
          "properties": {
            "id": {
              "$ref": "#/$defs/Uuid"
            },
            "nome": {
              "type": "string"
            },
            "email": {
              "type": "string",
              "format": "email"
            }
          }
        },
        "inicio": {
          "$ref": "#/$defs/DataHora"
        },
        "fim": {
          "oneOf": [
            {
              "$ref": "#/$defs/DataHora"
            },
            {
              "type": "null"
            }
          ]
        }
      }
    },
    "MembroEquipeEntradaPlataforma": {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "nome",
        "email"
      ],
      "properties": {
        "nome": {
          "type": "string",
          "minLength": 1,
          "maxLength": 120,
          "examples": [
            "Carla Dias"
          ]
        },
        "email": {
          "type": "string",
          "format": "email",
          "maxLength": 254,
          "examples": [
            "carla.dias@exemplo.com.br"
          ]
        }
      }
    },
    "TransicaoEntradaPlataforma": {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "modalidade_gestao",
        "autoridade_solicitante",
        "representacao_verificada"
      ],
      "properties": {
        "modalidade_gestao": {
          "$ref": "#/$defs/ModalidadeGestao"
        },
        "administradora_id": {
          "oneOf": [
            {
              "$ref": "#/$defs/Uuid"
            },
            {
              "type": "null"
            }
          ]
        },
        "autoridade_solicitante": {
          "type": "string",
          "enum": [
            "administradora",
            "sindico",
            "subsindico",
            "conselho_fiscal",
            "assembleia"
          ],
          "description": "Quem pediu a mudança (lista: decisão de Pedro de 28/12/2026)."
        },
        "representacao_verificada": {
          "type": "string",
          "enum": [
            "mandato_vigente",
            "habilitacao_aprovada",
            "contrato_administracao",
            "contrato_gestao_suporte"
          ],
          "description": "Como se verificou a representação de quem assume (lista: decisão de Pedro de 28/12/2026)."
        }
      }
    },
    "TransicaoPlataforma": {
      "type": "object",
      "description": "`acesso_vigente_desde` é a efetivação; `comercial_vigente_desde`, o início do ciclo seguinte, quando mudam plano e preço (RN-PL-06), ou nulo quando só a administradora muda.",
      "required": [
        "id",
        "condominio_id",
        "modalidade_anterior",
        "modalidade_gestao",
        "administradora_id",
        "plano",
        "acesso_vigente_desde",
        "comercial_vigente_desde"
      ],
      "properties": {
        "id": {
          "$ref": "#/$defs/Uuid"
        },
        "condominio_id": {
          "$ref": "#/$defs/Uuid"
        },
        "modalidade_anterior": {
          "$ref": "#/$defs/ModalidadeGestao"
        },
        "modalidade_gestao": {
          "$ref": "#/$defs/ModalidadeGestao"
        },
        "administradora_id": {
          "oneOf": [
            {
              "$ref": "#/$defs/Uuid"
            },
            {
              "type": "null"
            }
          ]
        },
        "plano": {
          "type": "object",
          "required": [
            "codigo",
            "nome"
          ],
          "properties": {
            "codigo": {
              "type": "string",
              "enum": [
                "essencial",
                "gestao_suporte"
              ]
            },
            "nome": {
              "type": "string"
            }
          }
        },
        "acesso_vigente_desde": {
          "$ref": "#/$defs/DataHora"
        },
        "comercial_vigente_desde": {
          "oneOf": [
            {
              "$ref": "#/$defs/DataHora"
            },
            {
              "type": "null"
            }
          ]
        }
      }
    },
    "EstadoVerificacaoPlataforma": {
      "type": "string",
      "enum": [
        "aguardando_comprovantes",
        "em_analise",
        "aprovada",
        "recusada",
        "em_revisao"
      ]
    },
    "VerificacaoPlataforma": {
      "type": "object",
      "required": [
        "id",
        "condominio_id",
        "evento",
        "estado",
        "interessado",
        "mandato",
        "unidade",
        "encerramento",
        "substituicao",
        "comprovantes",
        "comprovantes_faltantes",
        "motivo",
        "motivo_contestacao",
        "registrada_em",
        "registrada_por",
        "decidida_em",
        "decidida_por",
        "revisada_em",
        "revisada_por"
      ],
      "properties": {
        "id": {
          "$ref": "#/$defs/Uuid"
        },
        "condominio_id": {
          "$ref": "#/$defs/Uuid"
        },
        "evento": {
          "$ref": "#/$defs/EventoVerificacaoPlataforma"
        },
        "estado": {
          "$ref": "#/$defs/EstadoVerificacaoPlataforma"
        },
        "interessado": {
          "$ref": "#/$defs/InteressadoVerificacaoPlataforma"
        },
        "mandato": {
          "oneOf": [
            {
              "$ref": "#/$defs/MandatoVerificacaoPlataforma"
            },
            {
              "type": "null"
            }
          ]
        },
        "unidade": {
          "oneOf": [
            {
              "$ref": "#/$defs/UnidadeVerificacaoPlataforma"
            },
            {
              "type": "null"
            }
          ]
        },
        "encerramento": {
          "oneOf": [
            {
              "$ref": "#/$defs/EncerramentoVerificacaoPlataforma"
            },
            {
              "type": "null"
            }
          ]
        },
        "substituicao": {
          "oneOf": [
            {
              "$ref": "#/$defs/SubstituicaoVerificacaoPlataforma"
            },
            {
              "type": "null"
            }
          ]
        },
        "comprovantes": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/ComprovantePlataforma"
          }
        },
        "comprovantes_faltantes": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/TipoComprovantePlataforma"
          }
        },
        "motivo": {
          "type": [
            "string",
            "null"
          ],
          "description": "Motivo do último complemento pedido ou da recusa."
        },
        "motivo_contestacao": {
          "type": [
            "string",
            "null"
          ]
        },
        "registrada_em": {
          "$ref": "#/$defs/DataHora"
        },
        "registrada_por": {
          "type": "object",
          "required": [
            "nome"
          ],
          "properties": {
            "nome": {
              "type": "string"
            }
          }
        },
        "decidida_em": {
          "oneOf": [
            {
              "$ref": "#/$defs/DataHora"
            },
            {
              "type": "null"
            }
          ]
        },
        "decidida_por": {
          "oneOf": [
            {
              "type": "object",
              "required": [
                "nome"
              ],
              "properties": {
                "nome": {
                  "type": "string"
                }
              }
            },
            {
              "type": "null"
            }
          ]
        },
        "revisada_em": {
          "oneOf": [
            {
              "$ref": "#/$defs/DataHora"
            },
            {
              "type": "null"
            }
          ]
        },
        "revisada_por": {
          "oneOf": [
            {
              "type": "object",
              "required": [
                "nome"
              ],
              "properties": {
                "nome": {
                  "type": "string"
                }
              }
            },
            {
              "type": "null"
            }
          ]
        }
      }
    },
    "EventoVerificacaoPlataforma": {
      "type": "string",
      "enum": [
        "primeira_habilitacao",
        "posse",
        "renuncia_ou_destituicao",
        "vacancia",
        "emergencia",
        "recuperacao"
      ]
    },
    "InteressadoVerificacaoPlataforma": {
      "type": "object",
      "additionalProperties": false,
      "description": "Quem pede e receberá o poder. O e-mail exato localiza a conta; a existente não muda de nome.",
      "required": [
        "nome",
        "email"
      ],
      "properties": {
        "nome": {
          "type": "string",
          "minLength": 1,
          "maxLength": 120,
          "examples": [
            "Marta Rocha"
          ]
        },
        "email": {
          "type": "string",
          "format": "email",
          "maxLength": 254,
          "examples": [
            "marta.rocha@exemplo.com.br"
          ]
        }
      }
    },
    "MandatoVerificacaoPlataforma": {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "funcao",
        "inicio"
      ],
      "properties": {
        "funcao": {
          "type": "string",
          "enum": [
            "sindico_morador",
            "sindico_profissional",
            "subsindico"
          ]
        },
        "inicio": {
          "$ref": "#/$defs/Data"
        },
        "fim": {
          "oneOf": [
            {
              "$ref": "#/$defs/Data"
            },
            {
              "type": "null"
            }
          ]
        }
      }
    },
    "UnidadeVerificacaoPlataforma": {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "identificacao"
      ],
      "properties": {
        "identificacao": {
          "type": "string",
          "minLength": 1,
          "maxLength": 20,
          "examples": [
            "302"
          ]
        },
        "bloco_nome": {
          "type": [
            "string",
            "null"
          ],
          "minLength": 1,
          "maxLength": 60
        }
      }
    },
    "EncerramentoVerificacaoPlataforma": {
      "type": "object",
      "additionalProperties": false,
      "description": "Encerra o mandato de síndico vigente; data futura é recusada (D30).",
      "required": [
        "motivo",
        "data"
      ],
      "properties": {
        "motivo": {
          "type": "string",
          "enum": [
            "renuncia",
            "destituicao",
            "desligamento"
          ],
          "description": "Os mesmos motivos do encerramento de mandato (D31)."
        },
        "data": {
          "$ref": "#/$defs/Data"
        }
      }
    },
    "SubstituicaoVerificacaoPlataforma": {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "inicio",
        "fim_previsto"
      ],
      "properties": {
        "inicio": {
          "$ref": "#/$defs/DataHora"
        },
        "fim_previsto": {
          "$ref": "#/$defs/DataHora"
        }
      }
    },
    "ComprovantePlataforma": {
      "type": "object",
      "required": [
        "id",
        "tipo",
        "tipo_conteudo",
        "tamanho_bytes",
        "enviado_em"
      ],
      "properties": {
        "id": {
          "$ref": "#/$defs/Uuid"
        },
        "tipo": {
          "$ref": "#/$defs/TipoComprovantePlataforma"
        },
        "tipo_conteudo": {
          "type": "string",
          "enum": [
            "application/pdf",
            "image/jpeg",
            "image/png"
          ]
        },
        "tamanho_bytes": {
          "type": "integer",
          "minimum": 1,
          "maximum": 10485760
        },
        "enviado_em": {
          "$ref": "#/$defs/DataHora"
        }
      }
    },
    "TipoComprovantePlataforma": {
      "type": "string",
      "enum": [
        "identidade_solicitante",
        "identificacao_condominio",
        "ata_ou_termo",
        "contrato",
        "prova_autorizacao"
      ]
    },
    "VerificacaoEntradaPlataforma": {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "condominio_id",
        "evento",
        "interessado"
      ],
      "properties": {
        "condominio_id": {
          "$ref": "#/$defs/Uuid"
        },
        "evento": {
          "$ref": "#/$defs/EventoVerificacaoPlataforma"
        },
        "interessado": {
          "$ref": "#/$defs/InteressadoVerificacaoPlataforma"
        },
        "mandato": {
          "oneOf": [
            {
              "$ref": "#/$defs/MandatoVerificacaoPlataforma"
            },
            {
              "type": "null"
            }
          ]
        },
        "unidade": {
          "oneOf": [
            {
              "$ref": "#/$defs/UnidadeVerificacaoPlataforma"
            },
            {
              "type": "null"
            }
          ]
        },
        "encerramento": {
          "oneOf": [
            {
              "$ref": "#/$defs/EncerramentoVerificacaoPlataforma"
            },
            {
              "type": "null"
            }
          ]
        },
        "substituicao": {
          "oneOf": [
            {
              "$ref": "#/$defs/SubstituicaoVerificacaoPlataforma"
            },
            {
              "type": "null"
            }
          ]
        }
      }
    },
    "MotivoVerificacaoEntradaPlataforma": {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "motivo"
      ],
      "properties": {
        "motivo": {
          "type": "string",
          "minLength": 1,
          "maxLength": 500,
          "examples": [
            "A ata enviada está ilegível."
          ]
        }
      }
    },
    "RevisaoVerificacaoEntradaPlataforma": {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "resultado"
      ],
      "properties": {
        "resultado": {
          "type": "string",
          "enum": [
            "aprovada",
            "recusada"
          ]
        },
        "motivo": {
          "type": "string",
          "minLength": 1,
          "maxLength": 500,
          "examples": [
            "A ata enviada está ilegível."
          ]
        }
      }
    },
    "res_plataformaListarCondominios_200": {
      "type": "object",
      "required": [
        "dados",
        "paginacao"
      ],
      "properties": {
        "dados": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/CondominioPlataforma"
          }
        },
        "paginacao": {
          "$ref": "#/$defs/Paginacao"
        }
      }
    },
    "res_plataformaListarCondominios_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaListarCondominios_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaListarCondominios_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaListarCondominios_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaListarCondominios_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaListarCondominios_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaListarCondominios_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_plataformaCadastrarCondominio": {
      "$ref": "#/$defs/CondominioEntradaPlataforma"
    },
    "res_plataformaCadastrarCondominio_201": {
      "$ref": "#/$defs/CondominioPlataforma"
    },
    "res_plataformaCadastrarCondominio_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaCadastrarCondominio_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaCadastrarCondominio_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaCadastrarCondominio_409": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaCadastrarCondominio_422": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaCadastrarCondominio_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaCadastrarCondominio_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaCadastrarCondominio_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaCadastrarCondominio_503": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaObterCondominio_200": {
      "$ref": "#/$defs/CondominioPlataforma"
    },
    "res_plataformaObterCondominio_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaObterCondominio_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaObterCondominio_404": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaObterCondominio_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaObterCondominio_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaObterCondominio_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaObterCondominio_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_plataformaAtualizarCondominio": {
      "$ref": "#/$defs/CondominioAtualizacaoPlataforma"
    },
    "res_plataformaAtualizarCondominio_200": {
      "$ref": "#/$defs/CondominioPlataforma"
    },
    "res_plataformaAtualizarCondominio_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaAtualizarCondominio_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaAtualizarCondominio_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaAtualizarCondominio_404": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaAtualizarCondominio_409": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaAtualizarCondominio_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaAtualizarCondominio_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaAtualizarCondominio_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaAtualizarCondominio_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_plataformaAlterarAssinatura": {
      "$ref": "#/$defs/AssinaturaEntradaPlataforma"
    },
    "res_plataformaAlterarAssinatura_200": {
      "$ref": "#/$defs/AssinaturaPlataforma"
    },
    "res_plataformaAlterarAssinatura_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaAlterarAssinatura_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaAlterarAssinatura_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaAlterarAssinatura_404": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaAlterarAssinatura_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaAlterarAssinatura_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaAlterarAssinatura_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaAlterarAssinatura_503": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaListarAutorizacoesDeSuporte_200": {
      "type": "object",
      "required": [
        "dados",
        "paginacao"
      ],
      "properties": {
        "dados": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/AutorizacaoSuportePlataforma"
          }
        },
        "paginacao": {
          "$ref": "#/$defs/Paginacao"
        }
      }
    },
    "res_plataformaListarAutorizacoesDeSuporte_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaListarAutorizacoesDeSuporte_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaListarAutorizacoesDeSuporte_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaListarAutorizacoesDeSuporte_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaListarAutorizacoesDeSuporte_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaListarAutorizacoesDeSuporte_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaListarAutorizacoesDeSuporte_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_plataformaConcederAcessoDeSuporte": {
      "$ref": "#/$defs/AutorizacaoSuporteEntradaPlataforma"
    },
    "res_plataformaConcederAcessoDeSuporte_201": {
      "$ref": "#/$defs/AutorizacaoSuportePlataforma"
    },
    "res_plataformaConcederAcessoDeSuporte_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaConcederAcessoDeSuporte_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaConcederAcessoDeSuporte_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaConcederAcessoDeSuporte_409": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaConcederAcessoDeSuporte_422": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaConcederAcessoDeSuporte_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaConcederAcessoDeSuporte_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaConcederAcessoDeSuporte_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaConcederAcessoDeSuporte_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_plataformaEncerrarAcessoDeSuporte": {
      "type": "object",
      "properties": {
        "fim": {
          "$ref": "#/$defs/DataHora"
        }
      }
    },
    "res_plataformaEncerrarAcessoDeSuporte_200": {
      "$ref": "#/$defs/AutorizacaoSuportePlataforma"
    },
    "res_plataformaEncerrarAcessoDeSuporte_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaEncerrarAcessoDeSuporte_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaEncerrarAcessoDeSuporte_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaEncerrarAcessoDeSuporte_404": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaEncerrarAcessoDeSuporte_409": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaEncerrarAcessoDeSuporte_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaEncerrarAcessoDeSuporte_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaEncerrarAcessoDeSuporte_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaEncerrarAcessoDeSuporte_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_plataformaAbrirContextoDeSuporte": {
      "$ref": "#/$defs/AbrirContextoSuporteEntradaPlataforma"
    },
    "res_plataformaAbrirContextoDeSuporte_201": {
      "$ref": "#/$defs/AcessoSuportePlataforma"
    },
    "res_plataformaAbrirContextoDeSuporte_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaAbrirContextoDeSuporte_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaAbrirContextoDeSuporte_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaAbrirContextoDeSuporte_404": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaAbrirContextoDeSuporte_409": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaAbrirContextoDeSuporte_422": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaAbrirContextoDeSuporte_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaAbrirContextoDeSuporte_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaAbrirContextoDeSuporte_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaAbrirContextoDeSuporte_503": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaEncerrarContextoDeSuporte_200": {
      "$ref": "#/$defs/AcessoSuportePlataforma"
    },
    "res_plataformaEncerrarContextoDeSuporte_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaEncerrarContextoDeSuporte_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaEncerrarContextoDeSuporte_404": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaEncerrarContextoDeSuporte_409": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaEncerrarContextoDeSuporte_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaEncerrarContextoDeSuporte_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaEncerrarContextoDeSuporte_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaEncerrarContextoDeSuporte_503": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaListarAcessosDeSuporte_200": {
      "type": "object",
      "required": [
        "dados",
        "paginacao"
      ],
      "properties": {
        "dados": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/AcessoSuportePlataforma"
          }
        },
        "paginacao": {
          "$ref": "#/$defs/Paginacao"
        }
      }
    },
    "res_plataformaListarAcessosDeSuporte_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaListarAcessosDeSuporte_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaListarAcessosDeSuporte_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaListarAcessosDeSuporte_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaListarAcessosDeSuporte_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaListarAcessosDeSuporte_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaListarAcessosDeSuporte_503": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaListarAdministradoras_200": {
      "type": "object",
      "required": [
        "dados",
        "paginacao"
      ],
      "properties": {
        "dados": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/AdministradoraPlataforma"
          }
        },
        "paginacao": {
          "$ref": "#/$defs/Paginacao"
        }
      }
    },
    "res_plataformaListarAdministradoras_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaListarAdministradoras_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaListarAdministradoras_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaListarAdministradoras_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaListarAdministradoras_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaListarAdministradoras_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaListarAdministradoras_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_plataformaCadastrarAdministradora": {
      "$ref": "#/$defs/AdministradoraEntradaPlataforma"
    },
    "res_plataformaCadastrarAdministradora_201": {
      "$ref": "#/$defs/AdministradoraPlataforma"
    },
    "res_plataformaCadastrarAdministradora_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaCadastrarAdministradora_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaCadastrarAdministradora_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaCadastrarAdministradora_409": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaCadastrarAdministradora_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaCadastrarAdministradora_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaCadastrarAdministradora_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaCadastrarAdministradora_503": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaEncerrarAdministradora_200": {
      "$ref": "#/$defs/AdministradoraPlataforma"
    },
    "res_plataformaEncerrarAdministradora_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaEncerrarAdministradora_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaEncerrarAdministradora_404": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaEncerrarAdministradora_409": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaEncerrarAdministradora_422": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaEncerrarAdministradora_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaEncerrarAdministradora_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaEncerrarAdministradora_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaEncerrarAdministradora_503": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaListarEquipeDaAdministradora_200": {
      "type": "object",
      "required": [
        "dados",
        "paginacao"
      ],
      "properties": {
        "dados": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/MembroEquipePlataforma"
          }
        },
        "paginacao": {
          "$ref": "#/$defs/Paginacao"
        }
      }
    },
    "res_plataformaListarEquipeDaAdministradora_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaListarEquipeDaAdministradora_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaListarEquipeDaAdministradora_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaListarEquipeDaAdministradora_404": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaListarEquipeDaAdministradora_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaListarEquipeDaAdministradora_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaListarEquipeDaAdministradora_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaListarEquipeDaAdministradora_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_plataformaAdicionarPessoaNaEquipe": {
      "$ref": "#/$defs/MembroEquipeEntradaPlataforma"
    },
    "res_plataformaAdicionarPessoaNaEquipe_201": {
      "$ref": "#/$defs/MembroEquipePlataforma"
    },
    "res_plataformaAdicionarPessoaNaEquipe_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaAdicionarPessoaNaEquipe_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaAdicionarPessoaNaEquipe_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaAdicionarPessoaNaEquipe_404": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaAdicionarPessoaNaEquipe_409": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaAdicionarPessoaNaEquipe_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaAdicionarPessoaNaEquipe_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaAdicionarPessoaNaEquipe_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaAdicionarPessoaNaEquipe_503": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaEncerrarPessoaDaEquipe_200": {
      "$ref": "#/$defs/MembroEquipePlataforma"
    },
    "res_plataformaEncerrarPessoaDaEquipe_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaEncerrarPessoaDaEquipe_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaEncerrarPessoaDaEquipe_404": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaEncerrarPessoaDaEquipe_409": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaEncerrarPessoaDaEquipe_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaEncerrarPessoaDaEquipe_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaEncerrarPessoaDaEquipe_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaEncerrarPessoaDaEquipe_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_plataformaTransicionarGestao": {
      "$ref": "#/$defs/TransicaoEntradaPlataforma"
    },
    "res_plataformaTransicionarGestao_201": {
      "$ref": "#/$defs/TransicaoPlataforma"
    },
    "res_plataformaTransicionarGestao_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaTransicionarGestao_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaTransicionarGestao_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaTransicionarGestao_404": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaTransicionarGestao_409": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaTransicionarGestao_422": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaTransicionarGestao_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaTransicionarGestao_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaTransicionarGestao_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaTransicionarGestao_503": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaListarVerificacoes_200": {
      "type": "object",
      "required": [
        "dados",
        "paginacao"
      ],
      "properties": {
        "dados": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/VerificacaoPlataforma"
          }
        },
        "paginacao": {
          "$ref": "#/$defs/Paginacao"
        }
      }
    },
    "res_plataformaListarVerificacoes_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaListarVerificacoes_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaListarVerificacoes_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaListarVerificacoes_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaListarVerificacoes_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaListarVerificacoes_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaListarVerificacoes_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_plataformaRegistrarVerificacao": {
      "$ref": "#/$defs/VerificacaoEntradaPlataforma"
    },
    "res_plataformaRegistrarVerificacao_201": {
      "$ref": "#/$defs/VerificacaoPlataforma"
    },
    "res_plataformaRegistrarVerificacao_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaRegistrarVerificacao_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaRegistrarVerificacao_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaRegistrarVerificacao_409": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaRegistrarVerificacao_422": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaRegistrarVerificacao_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaRegistrarVerificacao_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaRegistrarVerificacao_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaRegistrarVerificacao_503": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaObterVerificacao_200": {
      "$ref": "#/$defs/VerificacaoPlataforma"
    },
    "res_plataformaObterVerificacao_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaObterVerificacao_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaObterVerificacao_404": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaObterVerificacao_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaObterVerificacao_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaObterVerificacao_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaObterVerificacao_503": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaAnexarComprovante_201": {
      "$ref": "#/$defs/VerificacaoPlataforma"
    },
    "res_plataformaAnexarComprovante_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaAnexarComprovante_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaAnexarComprovante_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaAnexarComprovante_404": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaAnexarComprovante_409": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaAnexarComprovante_422": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaAnexarComprovante_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaAnexarComprovante_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaAnexarComprovante_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaAnexarComprovante_503": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaBaixarComprovante_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaBaixarComprovante_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaBaixarComprovante_404": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaBaixarComprovante_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaBaixarComprovante_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaBaixarComprovante_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaBaixarComprovante_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_plataformaPedirComplemento": {
      "$ref": "#/$defs/MotivoVerificacaoEntradaPlataforma"
    },
    "res_plataformaPedirComplemento_200": {
      "$ref": "#/$defs/VerificacaoPlataforma"
    },
    "res_plataformaPedirComplemento_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaPedirComplemento_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaPedirComplemento_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaPedirComplemento_404": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaPedirComplemento_409": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaPedirComplemento_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaPedirComplemento_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaPedirComplemento_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaPedirComplemento_503": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaAprovarVerificacao_200": {
      "$ref": "#/$defs/VerificacaoPlataforma"
    },
    "res_plataformaAprovarVerificacao_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaAprovarVerificacao_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaAprovarVerificacao_404": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaAprovarVerificacao_409": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaAprovarVerificacao_422": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaAprovarVerificacao_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaAprovarVerificacao_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaAprovarVerificacao_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaAprovarVerificacao_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_plataformaRecusarVerificacao": {
      "$ref": "#/$defs/MotivoVerificacaoEntradaPlataforma"
    },
    "res_plataformaRecusarVerificacao_200": {
      "$ref": "#/$defs/VerificacaoPlataforma"
    },
    "res_plataformaRecusarVerificacao_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaRecusarVerificacao_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaRecusarVerificacao_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaRecusarVerificacao_404": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaRecusarVerificacao_409": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaRecusarVerificacao_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaRecusarVerificacao_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaRecusarVerificacao_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaRecusarVerificacao_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_plataformaContestarVerificacao": {
      "$ref": "#/$defs/MotivoVerificacaoEntradaPlataforma"
    },
    "res_plataformaContestarVerificacao_200": {
      "$ref": "#/$defs/VerificacaoPlataforma"
    },
    "res_plataformaContestarVerificacao_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaContestarVerificacao_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaContestarVerificacao_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaContestarVerificacao_404": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaContestarVerificacao_409": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaContestarVerificacao_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaContestarVerificacao_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaContestarVerificacao_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaContestarVerificacao_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_plataformaRevisarVerificacao": {
      "$ref": "#/$defs/RevisaoVerificacaoEntradaPlataforma"
    },
    "res_plataformaRevisarVerificacao_200": {
      "$ref": "#/$defs/VerificacaoPlataforma"
    },
    "res_plataformaRevisarVerificacao_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaRevisarVerificacao_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaRevisarVerificacao_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaRevisarVerificacao_404": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaRevisarVerificacao_409": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaRevisarVerificacao_422": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaRevisarVerificacao_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaRevisarVerificacao_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaRevisarVerificacao_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_plataformaRevisarVerificacao_503": {
      "$ref": "#/$defs/Erro"
    }
  }
};
