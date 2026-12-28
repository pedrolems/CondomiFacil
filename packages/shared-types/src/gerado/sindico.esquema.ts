// Gerado por scripts/gerar.mjs a partir dos contratos. Não editar.
export const esquemaSindico = {
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "urn:condomifacil:contratos:sindico",
  "$defs": {
    "Uuid": {
      "type": "string",
      "format": "uuid",
      "description": "Identificador UUID. Todo identificador da API é UUID (Proposta).",
      "examples": [
        "3f6c1a52-8b1e-4d3a-9a0e-5c1d2b7e9f10"
      ]
    },
    "FranquiaSolicitacoesSindico": {
      "type": "object",
      "required": [
        "aplica_franquia",
        "incluidas_no_mes",
        "usadas_no_mes",
        "pendentes",
        "restantes",
        "valor_excedente_centavos"
      ],
      "properties": {
        "aplica_franquia": {
          "type": "boolean",
          "description": "Só no plano Gestão + Suporte (RN-PL-03)."
        },
        "incluidas_no_mes": {
          "type": [
            "integer",
            "null"
          ]
        },
        "usadas_no_mes": {
          "type": [
            "integer",
            "null"
          ],
          "description": "Só as atendidas no mês; recusadas não contam."
        },
        "pendentes": {
          "type": [
            "integer",
            "null"
          ],
          "description": "Enviadas e ainda não decididas."
        },
        "restantes": {
          "type": [
            "integer",
            "null"
          ],
          "description": "Incluídas menos usadas menos pendentes, no mínimo 0."
        },
        "valor_excedente_centavos": {
          "type": [
            "integer",
            "null"
          ],
          "description": "R$ 15 por solicitação além da franquia (RN-PL-05), em centavos."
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
    "SolicitacaoSindico": {
      "type": "object",
      "required": [
        "id",
        "tipo",
        "unidade_id",
        "descricao",
        "estado",
        "enviada_em",
        "atendida_em",
        "motivo_recusa"
      ],
      "properties": {
        "id": {
          "$ref": "#/$defs/Uuid"
        },
        "tipo": {
          "type": "string",
          "$ref": "#/$defs/TipoSolicitacao",
          "description": "`cadastro`, `alteracao` ou `remocao` (UF 4.2) ou `cobranca_extra` (nome Proposto)."
        },
        "unidade_id": {
          "oneOf": [
            {
              "$ref": "#/$defs/Uuid"
            },
            {
              "type": "null"
            }
          ]
        },
        "descricao": {
          "type": "string"
        },
        "estado": {
          "type": "string",
          "enum": [
            "pendente",
            "concluida",
            "recusada"
          ],
          "description": "Fila de solicitações (RF-AD-02): pendente, concluída ou recusada."
        },
        "enviada_em": {
          "$ref": "#/$defs/DataHora"
        },
        "atendida_em": {
          "oneOf": [
            {
              "$ref": "#/$defs/DataHora"
            },
            {
              "type": "null"
            }
          ]
        },
        "motivo_recusa": {
          "type": [
            "string",
            "null"
          ]
        }
      }
    },
    "TipoSolicitacao": {
      "type": "string",
      "description": "Tipo de solicitação da fila atendida pela administradora (RF-AD-02; RN-CD-23). Enum único\n(15/11/2026), união dos valores antes espalhados por perfil, com sinônimos unificados.\nO síndico envia `cadastro`, `alteracao`, `remocao` (e `cobranca_extra`, nome Proposto); o\nproprietário não residente envia só `cadastro_inquilino`, `renovacao_inquilino` e\n`encerramento_inquilino`; outro valor para o perfil responde `422`.\n",
      "enum": [
        "cadastro",
        "alteracao",
        "remocao",
        "cadastro_inquilino",
        "renovacao_inquilino",
        "encerramento_inquilino",
        "cobranca_extra"
      ],
      "examples": [
        "cadastro"
      ]
    },
    "DataHora": {
      "type": "string",
      "format": "date-time",
      "description": "Data e hora em ISO 8601 com deslocamento de fuso (Proposta).",
      "examples": [
        "2026-11-10T14:30:00-03:00"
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
    "CriarSolicitacaoSindico": {
      "type": "object",
      "required": [
        "tipo",
        "descricao"
      ],
      "properties": {
        "tipo": {
          "type": "string",
          "enum": [
            "cadastro",
            "alteracao",
            "remocao"
          ],
          "description": "Recorte desta fase (decisão de Pedro de 28/12/2026); `cobranca_extra` e os tipos de inquilino não são aceitos aqui."
        },
        "unidade_id": {
          "oneOf": [
            {
              "$ref": "#/$defs/Uuid"
            },
            {
              "type": "null"
            }
          ]
        },
        "descricao": {
          "type": "string",
          "minLength": 1,
          "maxLength": 1000,
          "description": "Texto livre; não vai para auditoria nem log (limite decidido por Pedro em 28/12/2026)."
        },
        "confirmou_excedente": {
          "type": "boolean",
          "description": "Confirma que a solicitação além da franquia pode custar R$ 15 na fatura seguinte (RN-PL-05).",
          "default": false
        }
      }
    },
    "SubstituicaoAdministradora": {
      "type": "object",
      "required": [
        "ativa",
        "subsindico_disponivel",
        "substituicao"
      ],
      "properties": {
        "ativa": {
          "type": "boolean",
          "description": "Verdadeiro só quando há substituição `vigente` agora.",
          "examples": [
            true
          ]
        },
        "subsindico_disponivel": {
          "type": "boolean",
          "description": "Sem subsíndico com mandato vigente a substituição é indisponível (UF 4.4).",
          "examples": [
            true
          ]
        },
        "substituicao": {
          "oneOf": [
            {
              "type": "object",
              "required": [
                "id",
                "estado",
                "mandato_sindico_id",
                "mandato_subsindico_id",
                "beneficiario",
                "inicio",
                "fim_previsto",
                "ativado_por"
              ],
              "properties": {
                "id": {
                  "$ref": "#/$defs/Uuid"
                },
                "estado": {
                  "type": "string",
                  "enum": [
                    "agendada",
                    "vigente",
                    "encerrada"
                  ],
                  "description": "Derivado de `[inicio, fim_previsto)` e do retorno registrado, na leitura, sem rotina agendada (RN-CD-12; códigos Proposta).",
                  "examples": [
                    "vigente"
                  ]
                },
                "mandato_sindico_id": {
                  "$ref": "#/$defs/Uuid"
                },
                "mandato_subsindico_id": {
                  "$ref": "#/$defs/Uuid"
                },
                "beneficiario": {
                  "type": "object",
                  "description": "Subsíndico que passa a ter as funções de síndico (RN-CD-28).",
                  "required": [
                    "vinculo_condominio_id",
                    "nome"
                  ],
                  "properties": {
                    "vinculo_condominio_id": {
                      "$ref": "#/$defs/Uuid"
                    },
                    "nome": {
                      "type": "string",
                      "examples": [
                        "Carlos Menezes"
                      ]
                    }
                  }
                },
                "inicio": {
                  "$ref": "#/$defs/DataHora"
                },
                "fim_previsto": {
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
                  ],
                  "description": "Instante do retorno registrado pela desativação; nulo enquanto não houve retorno."
                },
                "ativado_por": {
                  "type": "object",
                  "required": [
                    "nome"
                  ],
                  "properties": {
                    "nome": {
                      "type": "string",
                      "examples": [
                        "Paula Dias"
                      ]
                    }
                  }
                },
                "motivo": {
                  "type": [
                    "string",
                    "null"
                  ],
                  "enum": [
                    "ferias",
                    "viagem",
                    "afastamento_temporario",
                    "outro",
                    null
                  ],
                  "description": "Lista fechada, opcional (a auditoria não se apaga, por isso não há texto livre): `ferias` (Férias), `viagem` (Viagem), `afastamento_temporario` (Afastamento temporário), `outro` (Outro).",
                  "examples": [
                    "ferias"
                  ]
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
    "SubstituicaoEntradaAdministradora": {
      "type": "object",
      "required": [
        "fim_previsto"
      ],
      "description": "Ausência programada do síndico (RN-CD-12); emergência e vacância ficam para o RM-22.",
      "properties": {
        "inicio": {
          "allOf": [
            {
              "$ref": "#/$defs/DataHora"
            }
          ],
          "description": "Início da substituição; omitido, vale o instante do pedido. Aceita qualquer horário de hoje, no fuso do condomínio, ou data futura; dia anterior responde `400` neste campo (D33)."
        },
        "fim_previsto": {
          "allOf": [
            {
              "$ref": "#/$defs/DataHora"
            }
          ],
          "description": "Fim previsto da ausência, posterior ao início (`422 SUBSTITUICAO_PERIODO_INVALIDO`)."
        },
        "motivo": {
          "type": [
            "string",
            "null"
          ],
          "enum": [
            "ferias",
            "viagem",
            "afastamento_temporario",
            "outro",
            null
          ],
          "description": "Lista fechada, opcional (a auditoria não se apaga, por isso não há texto livre): `ferias` (Férias), `viagem` (Viagem), `afastamento_temporario` (Afastamento temporário), `outro` (Outro).",
          "examples": [
            "ferias"
          ]
        }
      }
    },
    "DesativarSubstituicaoEntradaAdministradora": {
      "type": "object",
      "description": "Retorno do síndico (RN-CD-12)."
    },
    "BlocoAdministradora": {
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
            "Torre A"
          ]
        }
      }
    },
    "BlocoEntradaAdministradora": {
      "type": "object",
      "required": [
        "nome"
      ],
      "properties": {
        "nome": {
          "type": "string",
          "description": "Nome do bloco (torre ou quadra).",
          "examples": [
            "Torre A"
          ]
        }
      }
    },
    "PortariaAdministradora": {
      "type": "object",
      "required": [
        "id",
        "nome",
        "atende_todos_blocos",
        "blocos_ids"
      ],
      "properties": {
        "id": {
          "$ref": "#/$defs/Uuid"
        },
        "nome": {
          "type": "string",
          "examples": [
            "Portaria Principal"
          ]
        },
        "atende_todos_blocos": {
          "type": "boolean",
          "description": "Quando verdadeiro, a portaria atende todos os blocos.",
          "examples": [
            true
          ]
        },
        "blocos_ids": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/Uuid"
          },
          "description": "Blocos que a portaria atende; vazio quando atende todos."
        }
      }
    },
    "PortariaEntradaAdministradora": {
      "type": "object",
      "required": [
        "nome",
        "atende_todos_blocos"
      ],
      "properties": {
        "nome": {
          "type": "string",
          "examples": [
            "Portaria Torre B"
          ]
        },
        "atende_todos_blocos": {
          "type": "boolean",
          "examples": [
            false
          ]
        },
        "blocos_ids": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/Uuid"
          },
          "description": "Obrigatório (ao menos um) quando `atende_todos_blocos` é falso."
        }
      }
    },
    "UnidadeAdministradora": {
      "type": "object",
      "required": [
        "id",
        "identificacao",
        "situacao_ocupacao"
      ],
      "properties": {
        "id": {
          "$ref": "#/$defs/Uuid"
        },
        "bloco_id": {
          "oneOf": [
            {
              "$ref": "#/$defs/Uuid"
            },
            {
              "type": "null"
            }
          ]
        },
        "identificacao": {
          "type": "string",
          "examples": [
            "Apto 101"
          ]
        },
        "fracao_ideal": {
          "type": [
            "number",
            "null"
          ],
          "description": "Fração ideal, positiva quando usada na cobrança.",
          "examples": [
            0.0125
          ]
        },
        "situacao_ocupacao": {
          "type": "string",
          "enum": [
            "residida_pelo_proprietario",
            "alugada",
            "desocupada"
          ],
          "description": "Situação de ocupação. Os nomes oficiais são \"alugada\" e \"desocupada\" (RN-CD-20, RN-CD-24); o código do proprietário residente é Proposta.",
          "examples": [
            "alugada"
          ]
        },
        "regularizacao_pendente": {
          "type": "boolean",
          "description": "Unidade ocupada que ficou sem morador habilitado (mudança de morador ou exclusão de conta, RN-CD-07, RN-CD-18) e aguarda a administradora definir o substituto; diferente de `desocupada` (RN-CD-24). Ausente é falso (MER `unidade.regularizacao_pendente`; decisão de 29/11/2026, C21-02).",
          "examples": [
            false
          ]
        },
        "morador_habilitado": {
          "oneOf": [
            {
              "$ref": "#/$defs/MoradorHabilitadoAdministradora"
            },
            {
              "type": "null"
            }
          ]
        },
        "versao": {
          "type": "integer",
          "description": "Versão da unidade para o controle de concorrência do `PUT` (C21-12).",
          "examples": [
            3
          ]
        }
      }
    },
    "MoradorHabilitadoAdministradora": {
      "type": "object",
      "required": [
        "vinculo_unidade_id",
        "nome",
        "tipo",
        "inicio"
      ],
      "properties": {
        "vinculo_unidade_id": {
          "$ref": "#/$defs/Uuid"
        },
        "vinculo_condominio_id": {
          "$ref": "#/$defs/Uuid"
        },
        "nome": {
          "type": "string",
          "examples": [
            "Ana Souza"
          ]
        },
        "tipo": {
          "type": "string",
          "enum": [
            "proprietario_representante",
            "inquilino"
          ],
          "description": "Tipo do vínculo na unidade (MER `vinculo_unidade.tipo`; enum único `proprietario_representante|inquilino|dependente` em todo o contrato, C21-04). O habilitado nunca é dependente.",
          "examples": [
            "proprietario_representante"
          ]
        },
        "inicio": {
          "$ref": "#/$defs/DataHora"
        }
      }
    },
    "UnidadeEntradaAdministradora": {
      "type": "object",
      "required": [
        "identificacao"
      ],
      "properties": {
        "bloco_id": {
          "oneOf": [
            {
              "$ref": "#/$defs/Uuid"
            },
            {
              "type": "null"
            }
          ]
        },
        "identificacao": {
          "type": "string",
          "examples": [
            "Apto 102"
          ]
        },
        "fracao_ideal": {
          "type": [
            "number",
            "null"
          ],
          "examples": [
            0.0125
          ]
        },
        "versao": {
          "type": "integer",
          "description": "Versão lida da unidade; no `PUT`, se enviada e diferente da atual, `409 CONFLITO_DADO_ALTERADO` (C21-12).",
          "examples": [
            3
          ]
        }
      },
      "description": "Dados da unidade. A unidade nasce `desocupada` (C21-01). `bloco_id` nulo é válido (E2 A)."
    },
    "DefinirMoradorHabilitadoAdministradora": {
      "type": "object",
      "required": [
        "vinculo_unidade_id"
      ],
      "properties": {
        "vinculo_unidade_id": {
          "allOf": [
            {
              "$ref": "#/$defs/Uuid"
            }
          ],
          "description": "Vínculo de proprietário residente ou de inquilino da mesma unidade."
        },
        "inicio": {
          "$ref": "#/$defs/DataHora"
        }
      }
    },
    "MudancaMoradorEntradaAdministradora": {
      "type": "object",
      "required": [
        "vinculo_unidade_id",
        "saida_em"
      ],
      "properties": {
        "vinculo_unidade_id": {
          "allOf": [
            {
              "$ref": "#/$defs/Uuid"
            }
          ],
          "description": "Vínculo do morador que sai."
        },
        "saida_em": {
          "allOf": [
            {
              "$ref": "#/$defs/DataHora"
            }
          ],
          "description": "Momento da saída já ocorrida. Data futura é recusada (`422 DATA_FUTURA_NAO_PERMITIDA`); não há agendamento (RN-CD-07)."
        },
        "motivo": {
          "type": [
            "string",
            "null"
          ],
          "enum": [
            "venda_do_imovel",
            "mudanca_de_endereco",
            "fim_da_locacao",
            "cadastro_errado",
            "outro",
            null
          ],
          "description": "Lista fechada, opcional (a auditoria não se apaga, por isso não há texto livre): `venda_do_imovel` (Venda do imóvel), `mudanca_de_endereco` (Mudança de endereço), `fim_da_locacao` (Fim da locação), `cadastro_errado` (Cadastro errado), `outro` (Outro).",
          "examples": [
            "venda_do_imovel"
          ]
        }
      }
    },
    "MudancaMoradorAdministradora": {
      "type": "object",
      "required": [
        "unidade_id",
        "acesso_desativado",
        "reservas_futuras_canceladas",
        "visitas_recorrentes_encerradas",
        "unidade_sem_morador_habilitado"
      ],
      "properties": {
        "unidade_id": {
          "$ref": "#/$defs/Uuid"
        },
        "acesso_desativado": {
          "type": "boolean",
          "examples": [
            true
          ],
          "description": "Verdadeiro quando o vínculo com a unidade foi desativado (e o vínculo com o condomínio, se não restou outro vínculo ou função). Não desativa a conta (RN-CD-05; C21-05)."
        },
        "reservas_futuras_canceladas": {
          "type": "integer",
          "description": "Canceladas com reembolso integral (RN-CD-07); `0` na fase 2, sem módulo de reservas (C21-06).",
          "examples": [
            2
          ]
        },
        "visitas_recorrentes_encerradas": {
          "type": "integer",
          "examples": [
            1
          ],
          "description": "`0` na fase 2, sem módulo de visitantes (C21-06)."
        },
        "unidade_sem_morador_habilitado": {
          "type": "boolean",
          "description": "Verdadeiro sempre que a unidade fica sem morador habilitado, inclusive desocupada (Proposta, 26/12/2026). Até a administradora definir o novo habilitado, a unidade ocupada fica com `regularizacao_pendente` (RN-CD-04, RN-CD-18).",
          "examples": [
            true
          ]
        }
      }
    },
    "DesocuparUnidadeAdministradora": {
      "type": "object",
      "required": [
        "desde"
      ],
      "properties": {
        "desde": {
          "$ref": "#/$defs/DataHora"
        }
      }
    },
    "RetornoProprietarioAdministradora": {
      "type": "object",
      "required": [
        "vinculo_unidade_id"
      ],
      "properties": {
        "vinculo_unidade_id": {
          "allOf": [
            {
              "$ref": "#/$defs/Uuid"
            }
          ],
          "description": "Vínculo de propriedade que passa a morador."
        },
        "inicio": {
          "$ref": "#/$defs/DataHora"
        }
      }
    },
    "VinculoAdministradora": {
      "type": "object",
      "required": [
        "id",
        "nome",
        "email",
        "inicio",
        "unidades"
      ],
      "properties": {
        "id": {
          "allOf": [
            {
              "$ref": "#/$defs/Uuid"
            }
          ],
          "description": "Identificador do vínculo com o condomínio (`vinculo_condominio`)."
        },
        "usuario_id": {
          "$ref": "#/$defs/Uuid"
        },
        "nome": {
          "type": "string",
          "examples": [
            "Ana Souza"
          ]
        },
        "email": {
          "type": "string",
          "format": "email",
          "examples": [
            "ana.souza@exemplo.com.br"
          ]
        },
        "funcoes": {
          "type": "array",
          "items": {
            "type": "string",
            "examples": [
              "morador"
            ]
          },
          "description": "Funções vigentes; valores usados: `morador`, `proprietario_nao_residente`, `funcionario`, `sindico`, `subsindico`, `conselho_fiscal` (Proposta, 26/12/2026)."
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
        "unidades": {
          "type": "array",
          "description": "Vínculos da pessoa com unidades que ainda não foram encerrados (vazio para quem não tem unidade). Não equivale a acesso vigente; inquilino e dependentes além da carência do contrato não aparecem.",
          "items": {
            "$ref": "#/$defs/VinculoDeUnidadeAdministradora"
          }
        }
      }
    },
    "VinculoDeUnidadeAdministradora": {
      "type": "object",
      "required": [
        "vinculo_unidade_id",
        "unidade_id",
        "identificacao",
        "bloco_nome",
        "tipo_vinculo"
      ],
      "properties": {
        "vinculo_unidade_id": {
          "allOf": [
            {
              "$ref": "#/$defs/Uuid"
            }
          ],
          "description": "Identificador do vínculo da pessoa com a unidade (`vinculo_unidade`)."
        },
        "unidade_id": {
          "$ref": "#/$defs/Uuid"
        },
        "identificacao": {
          "type": "string",
          "examples": [
            "101"
          ]
        },
        "bloco_nome": {
          "oneOf": [
            {
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "examples": [
            "Bloco A"
          ]
        },
        "tipo_vinculo": {
          "type": "string",
          "enum": [
            "proprietario_representante",
            "inquilino",
            "dependente"
          ]
        }
      }
    },
    "PreCadastroAdministradora": {
      "type": "object",
      "required": [
        "nome",
        "email",
        "tipo"
      ],
      "properties": {
        "nome": {
          "type": "string",
          "examples": [
            "Ana Souza"
          ]
        },
        "email": {
          "type": "string",
          "format": "email",
          "examples": [
            "ana.souza@exemplo.com.br"
          ]
        },
        "tipo": {
          "type": "string",
          "enum": [
            "morador",
            "proprietario_nao_residente",
            "funcionario",
            "sindico",
            "subsindico",
            "conselho_fiscal"
          ],
          "description": "Tipo de pessoa pré-cadastrada, conforme RF-AD-01 e US-AD-09 (códigos Proposta). Síndico e subsíndico recebem o mandato em `/mandatos`.",
          "examples": [
            "morador"
          ]
        },
        "unidade_id": {
          "oneOf": [
            {
              "$ref": "#/$defs/Uuid"
            },
            {
              "type": "null"
            }
          ]
        },
        "tipo_vinculo": {
          "type": [
            "string",
            "null"
          ],
          "enum": [
            "proprietario_representante",
            "dependente",
            null
          ],
          "description": "Obrigatório quando `tipo` é `morador` (C21-04): `proprietario_representante` (só o representante, RN-CD-26) ou `dependente`. Inquilino entra só pelo contrato de locação (RN-CD-20).",
          "examples": [
            "proprietario_representante"
          ]
        },
        "responsavel_vinculo_unidade_id": {
          "oneOf": [
            {
              "$ref": "#/$defs/Uuid"
            },
            {
              "type": "null"
            }
          ],
          "description": "Para `dependente`: vínculo da unidade do morador responsável (proprietário representante ou inquilino); os dependentes do inquilino saem junto com ele (RN-CD-20)."
        },
        "setor": {
          "type": [
            "string",
            "null"
          ],
          "description": "Obrigatório quando `tipo` é `funcionario` (`400` sem ele); gravado em minúsculas (Proposta, 26/12/2026).",
          "examples": [
            "limpeza"
          ]
        },
        "empresa_nome": {
          "type": [
            "string",
            "null"
          ],
          "description": "Só para funcionário terceirizado: preenchido marca o terceirizado (RN-CD-09); com `tipo` diferente de `funcionario`, `400`."
        }
      }
    },
    "FuncionarioAdministradora": {
      "type": "object",
      "required": [
        "id",
        "nome",
        "setor",
        "admitido_em"
      ],
      "properties": {
        "id": {
          "$ref": "#/$defs/Uuid"
        },
        "vinculo_condominio_id": {
          "$ref": "#/$defs/Uuid"
        },
        "nome": {
          "type": "string",
          "examples": [
            "Carlos Lima"
          ]
        },
        "setor": {
          "type": "string",
          "examples": [
            "portaria"
          ]
        },
        "empresa_nome": {
          "type": [
            "string",
            "null"
          ],
          "examples": [
            "Vigilância Exemplo Ltda"
          ]
        },
        "admitido_em": {
          "$ref": "#/$defs/Data"
        },
        "desligado_em": {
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
    "Data": {
      "type": "string",
      "format": "date",
      "description": "Data em ISO 8601, sem hora (`aaaa-mm-dd`). Nos textos de interface vale dd/mm/aaaa.",
      "examples": [
        "2026-11-10"
      ]
    },
    "DesligarFuncionarioEntradaAdministradora": {
      "type": "object",
      "required": [
        "desligado_em"
      ],
      "properties": {
        "desligado_em": {
          "allOf": [
            {
              "$ref": "#/$defs/Data"
            }
          ],
          "description": "Data no fuso do condomínio (C21-13), hoje ou passada; futura é recusada (`422 DATA_FUTURA_NAO_PERMITIDA`, RN-CD-08)."
        },
        "motivo": {
          "type": [
            "string",
            "null"
          ],
          "enum": [
            "pedido_do_funcionario",
            "dispensa",
            "fim_do_contrato_com_a_empresa",
            "cadastro_errado",
            "outro",
            null
          ],
          "description": "Lista fechada, opcional (a auditoria não se apaga, por isso não há texto livre): `pedido_do_funcionario` (Pedido do funcionário), `dispensa` (Dispensa), `fim_do_contrato_com_a_empresa` (Fim do contrato com a empresa), `cadastro_errado` (Cadastro errado), `outro` (Outro).",
          "examples": [
            "pedido_do_funcionario"
          ]
        }
      }
    },
    "DesligamentoFuncionarioAdministradora": {
      "type": "object",
      "required": [
        "funcionario",
        "chamados_devolvidos_a_fila"
      ],
      "properties": {
        "funcionario": {
          "$ref": "#/$defs/FuncionarioAdministradora"
        },
        "chamados_devolvidos_a_fila": {
          "type": "integer",
          "description": "Chamados abertos que voltam à fila do setor (RN-CD-08); `0` na fase 2, sem módulo de chamados (C21-06).",
          "examples": [
            1
          ]
        }
      }
    },
    "ContratoLocacaoAdministradora": {
      "type": "object",
      "required": [
        "id",
        "unidade_id",
        "inquilino_nome",
        "inicio_contratual",
        "versao_numero"
      ],
      "properties": {
        "id": {
          "$ref": "#/$defs/Uuid"
        },
        "unidade_id": {
          "$ref": "#/$defs/Uuid"
        },
        "inquilino_vinculo_id": {
          "$ref": "#/$defs/Uuid"
        },
        "inquilino_nome": {
          "type": "string",
          "examples": [
            "João Alves"
          ]
        },
        "inicio_contratual": {
          "$ref": "#/$defs/Data"
        },
        "fim_contratual": {
          "oneOf": [
            {
              "$ref": "#/$defs/Data"
            },
            {
              "type": "null"
            }
          ],
          "description": "Nulo significa prazo indeterminado (RN-CD-20). Data inclusiva no fuso do condomínio (C21-13)."
        },
        "versao_numero": {
          "type": "integer",
          "description": "Número da última versão (`versao_locacao`).",
          "examples": [
            1
          ]
        },
        "encerrado_em": {
          "oneOf": [
            {
              "$ref": "#/$defs/Data"
            },
            {
              "type": "null"
            }
          ],
          "description": "Data no fuso do condomínio, inclusiva, hoje ou passada (RN-CD-21). Grava-se o menor entre o início do dia seguinte e o instante atual, porque o banco recusa instante futuro; na leitura, a data é a do instante imediatamente anterior."
        }
      }
    },
    "ContratoLocacaoEntradaAdministradora": {
      "type": "object",
      "required": [
        "inquilino",
        "inicio_contratual"
      ],
      "properties": {
        "inquilino": {
          "type": "object",
          "required": [
            "nome",
            "email"
          ],
          "properties": {
            "nome": {
              "type": "string",
              "examples": [
                "João Alves"
              ]
            },
            "email": {
              "type": "string",
              "format": "email",
              "examples": [
                "joao.alves@exemplo.com.br"
              ]
            }
          }
        },
        "inicio_contratual": {
          "allOf": [
            {
              "$ref": "#/$defs/Data"
            }
          ],
          "description": "Data no fuso do condomínio (C21-13). Hoje ou passada; futura responde `422 DATA_FUTURA_NAO_PERMITIDA` (RN-CD-20; decisão de Pedro em 27/12/2026)."
        },
        "fim_contratual": {
          "oneOf": [
            {
              "$ref": "#/$defs/Data"
            },
            {
              "type": "null"
            }
          ],
          "description": "Data no fuso do condomínio, inclusiva na API e guardada como fim exclusivo (`[inicio, fim)`, E3); nula é prazo indeterminado (RN-CD-20). Não pode ser anterior a `inicio_contratual` nem, no cadastro, a hoje (`422 CONTRATO_DATAS_INVALIDAS`; decisão de Pedro em 27/12/2026)."
        },
        "dependentes": {
          "type": "array",
          "maxItems": 19,
          "items": {
            "type": "object",
            "required": [
              "nome",
              "email"
            ],
            "properties": {
              "nome": {
                "type": "string",
                "examples": [
                  "João Alves"
                ]
              },
              "email": {
                "type": "string",
                "format": "email",
                "examples": [
                  "joao.alves@exemplo.com.br"
                ]
              }
            }
          },
          "description": "Dependentes do inquilino; saem junto com ele (RN-CD-20). No máximo 19, 20 pessoas com o inquilino; acima disso responde `400` (decisão de Pedro em 27/12/2026)."
        }
      }
    },
    "RenovarContratoEntradaAdministradora": {
      "type": "object",
      "required": [
        "fim_contratual"
      ],
      "properties": {
        "fim_contratual": {
          "oneOf": [
            {
              "$ref": "#/$defs/Data"
            },
            {
              "type": "null"
            }
          ],
          "description": "Nova data de fim; nulo para prazo indeterminado."
        }
      }
    },
    "EncerrarContratoEntradaAdministradora": {
      "type": "object",
      "required": [
        "encerrado_em"
      ],
      "properties": {
        "encerrado_em": {
          "allOf": [
            {
              "$ref": "#/$defs/Data"
            }
          ],
          "description": "Data no fuso do condomínio, inclusiva, hoje ou passada (RN-CD-21). Grava-se o menor entre o início do dia seguinte e o instante atual, porque o banco recusa instante futuro; na leitura, a data é a do instante imediatamente anterior."
        },
        "motivo": {
          "type": [
            "string",
            "null"
          ],
          "enum": [
            "fim_do_prazo",
            "saida_antecipada",
            "acordo_entre_as_partes",
            "outro",
            null
          ],
          "description": "Lista fechada, opcional (a auditoria não se apaga, por isso não há texto livre): `fim_do_prazo` (Fim do prazo), `saida_antecipada` (Saída antecipada), `acordo_entre_as_partes` (Acordo entre as partes), `outro` (Outro).",
          "examples": [
            "fim_do_prazo"
          ]
        }
      }
    },
    "res_sindicoObterFranquiaSolicitacoes_200": {
      "$ref": "#/$defs/FranquiaSolicitacoesSindico"
    },
    "res_sindicoObterFranquiaSolicitacoes_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoObterFranquiaSolicitacoes_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoObterFranquiaSolicitacoes_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoObterFranquiaSolicitacoes_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoObterFranquiaSolicitacoes_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoObterFranquiaSolicitacoes_503": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoListarSolicitacoes_200": {
      "type": "object",
      "required": [
        "dados",
        "paginacao"
      ],
      "properties": {
        "dados": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/SolicitacaoSindico"
          }
        },
        "paginacao": {
          "$ref": "#/$defs/Paginacao"
        }
      }
    },
    "res_sindicoListarSolicitacoes_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoListarSolicitacoes_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoListarSolicitacoes_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoListarSolicitacoes_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoListarSolicitacoes_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoListarSolicitacoes_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoListarSolicitacoes_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_sindicoCriarSolicitacao": {
      "$ref": "#/$defs/CriarSolicitacaoSindico"
    },
    "res_sindicoCriarSolicitacao_201": {
      "$ref": "#/$defs/SolicitacaoSindico"
    },
    "res_sindicoCriarSolicitacao_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoCriarSolicitacao_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoCriarSolicitacao_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoCriarSolicitacao_422": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoCriarSolicitacao_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoCriarSolicitacao_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoCriarSolicitacao_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoCriarSolicitacao_503": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoObterSubstituicao_200": {
      "$ref": "#/$defs/SubstituicaoAdministradora"
    },
    "res_sindicoObterSubstituicao_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoObterSubstituicao_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoObterSubstituicao_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoObterSubstituicao_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoObterSubstituicao_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoObterSubstituicao_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_sindicoAtivarSubstituicao": {
      "$ref": "#/$defs/SubstituicaoEntradaAdministradora"
    },
    "res_sindicoAtivarSubstituicao_201": {
      "$ref": "#/$defs/SubstituicaoAdministradora"
    },
    "res_sindicoAtivarSubstituicao_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAtivarSubstituicao_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAtivarSubstituicao_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAtivarSubstituicao_409": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAtivarSubstituicao_422": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAtivarSubstituicao_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAtivarSubstituicao_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAtivarSubstituicao_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAtivarSubstituicao_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_sindicoDesativarSubstituicao": {
      "$ref": "#/$defs/DesativarSubstituicaoEntradaAdministradora"
    },
    "res_sindicoDesativarSubstituicao_200": {
      "$ref": "#/$defs/SubstituicaoAdministradora"
    },
    "res_sindicoDesativarSubstituicao_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoDesativarSubstituicao_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoDesativarSubstituicao_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoDesativarSubstituicao_409": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoDesativarSubstituicao_422": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoDesativarSubstituicao_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoDesativarSubstituicao_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoDesativarSubstituicao_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoDesativarSubstituicao_503": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoListarBlocos_200": {
      "type": "object",
      "required": [
        "dados",
        "paginacao"
      ],
      "properties": {
        "dados": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/BlocoAdministradora"
          }
        },
        "paginacao": {
          "$ref": "#/$defs/Paginacao"
        }
      }
    },
    "res_sindicoAutogestaoListarBlocos_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoListarBlocos_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoListarBlocos_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoListarBlocos_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoListarBlocos_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoListarBlocos_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_sindicoAutogestaoCriarBloco": {
      "$ref": "#/$defs/BlocoEntradaAdministradora"
    },
    "res_sindicoAutogestaoCriarBloco_201": {
      "$ref": "#/$defs/BlocoAdministradora"
    },
    "res_sindicoAutogestaoCriarBloco_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoCriarBloco_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoCriarBloco_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoCriarBloco_409": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoCriarBloco_422": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoCriarBloco_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoCriarBloco_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoCriarBloco_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoCriarBloco_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_sindicoAutogestaoAtualizarBloco": {
      "$ref": "#/$defs/BlocoEntradaAdministradora"
    },
    "res_sindicoAutogestaoAtualizarBloco_200": {
      "$ref": "#/$defs/BlocoAdministradora"
    },
    "res_sindicoAutogestaoAtualizarBloco_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoAtualizarBloco_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoAtualizarBloco_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoAtualizarBloco_404": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoAtualizarBloco_409": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoAtualizarBloco_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoAtualizarBloco_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoAtualizarBloco_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoAtualizarBloco_503": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoListarPortarias_200": {
      "type": "object",
      "required": [
        "dados",
        "paginacao"
      ],
      "properties": {
        "dados": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/PortariaAdministradora"
          }
        },
        "paginacao": {
          "$ref": "#/$defs/Paginacao"
        }
      }
    },
    "res_sindicoAutogestaoListarPortarias_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoListarPortarias_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoListarPortarias_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoListarPortarias_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoListarPortarias_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoListarPortarias_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_sindicoAutogestaoCriarPortaria": {
      "$ref": "#/$defs/PortariaEntradaAdministradora"
    },
    "res_sindicoAutogestaoCriarPortaria_201": {
      "$ref": "#/$defs/PortariaAdministradora"
    },
    "res_sindicoAutogestaoCriarPortaria_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoCriarPortaria_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoCriarPortaria_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoCriarPortaria_422": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoCriarPortaria_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoCriarPortaria_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoCriarPortaria_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoCriarPortaria_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_sindicoAutogestaoAtualizarPortaria": {
      "$ref": "#/$defs/PortariaEntradaAdministradora"
    },
    "res_sindicoAutogestaoAtualizarPortaria_200": {
      "$ref": "#/$defs/PortariaAdministradora"
    },
    "res_sindicoAutogestaoAtualizarPortaria_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoAtualizarPortaria_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoAtualizarPortaria_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoAtualizarPortaria_404": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoAtualizarPortaria_422": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoAtualizarPortaria_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoAtualizarPortaria_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoAtualizarPortaria_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoAtualizarPortaria_503": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoListarUnidades_200": {
      "type": "object",
      "required": [
        "dados",
        "paginacao"
      ],
      "properties": {
        "dados": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/UnidadeAdministradora"
          }
        },
        "paginacao": {
          "$ref": "#/$defs/Paginacao"
        }
      }
    },
    "res_sindicoAutogestaoListarUnidades_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoListarUnidades_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoListarUnidades_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoListarUnidades_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoListarUnidades_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoListarUnidades_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoListarUnidades_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_sindicoAutogestaoCriarUnidade": {
      "$ref": "#/$defs/UnidadeEntradaAdministradora"
    },
    "res_sindicoAutogestaoCriarUnidade_201": {
      "$ref": "#/$defs/UnidadeAdministradora"
    },
    "res_sindicoAutogestaoCriarUnidade_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoCriarUnidade_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoCriarUnidade_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoCriarUnidade_409": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoCriarUnidade_422": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoCriarUnidade_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoCriarUnidade_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoCriarUnidade_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoCriarUnidade_503": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoObterUnidade_200": {
      "$ref": "#/$defs/UnidadeAdministradora"
    },
    "res_sindicoAutogestaoObterUnidade_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoObterUnidade_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoObterUnidade_404": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoObterUnidade_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoObterUnidade_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoObterUnidade_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoObterUnidade_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_sindicoAutogestaoAtualizarUnidade": {
      "$ref": "#/$defs/UnidadeEntradaAdministradora"
    },
    "res_sindicoAutogestaoAtualizarUnidade_200": {
      "$ref": "#/$defs/UnidadeAdministradora"
    },
    "res_sindicoAutogestaoAtualizarUnidade_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoAtualizarUnidade_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoAtualizarUnidade_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoAtualizarUnidade_404": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoAtualizarUnidade_409": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoAtualizarUnidade_422": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoAtualizarUnidade_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoAtualizarUnidade_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoAtualizarUnidade_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoAtualizarUnidade_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_sindicoAutogestaoDefinirMoradorHabilitado": {
      "$ref": "#/$defs/DefinirMoradorHabilitadoAdministradora"
    },
    "res_sindicoAutogestaoDefinirMoradorHabilitado_200": {
      "$ref": "#/$defs/UnidadeAdministradora"
    },
    "res_sindicoAutogestaoDefinirMoradorHabilitado_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoDefinirMoradorHabilitado_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoDefinirMoradorHabilitado_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoDefinirMoradorHabilitado_404": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoDefinirMoradorHabilitado_409": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoDefinirMoradorHabilitado_422": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoDefinirMoradorHabilitado_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoDefinirMoradorHabilitado_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoDefinirMoradorHabilitado_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoDefinirMoradorHabilitado_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_sindicoAutogestaoRegistrarMudancaDeMorador": {
      "$ref": "#/$defs/MudancaMoradorEntradaAdministradora"
    },
    "res_sindicoAutogestaoRegistrarMudancaDeMorador_201": {
      "$ref": "#/$defs/MudancaMoradorAdministradora"
    },
    "res_sindicoAutogestaoRegistrarMudancaDeMorador_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoRegistrarMudancaDeMorador_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoRegistrarMudancaDeMorador_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoRegistrarMudancaDeMorador_404": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoRegistrarMudancaDeMorador_409": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoRegistrarMudancaDeMorador_422": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoRegistrarMudancaDeMorador_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoRegistrarMudancaDeMorador_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoRegistrarMudancaDeMorador_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoRegistrarMudancaDeMorador_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_sindicoAutogestaoMarcarUnidadeDesocupada": {
      "$ref": "#/$defs/DesocuparUnidadeAdministradora"
    },
    "res_sindicoAutogestaoMarcarUnidadeDesocupada_200": {
      "$ref": "#/$defs/UnidadeAdministradora"
    },
    "res_sindicoAutogestaoMarcarUnidadeDesocupada_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoMarcarUnidadeDesocupada_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoMarcarUnidadeDesocupada_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoMarcarUnidadeDesocupada_404": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoMarcarUnidadeDesocupada_422": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoMarcarUnidadeDesocupada_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoMarcarUnidadeDesocupada_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoMarcarUnidadeDesocupada_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoMarcarUnidadeDesocupada_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_sindicoAutogestaoRegistrarRetornoDoProprietario": {
      "$ref": "#/$defs/RetornoProprietarioAdministradora"
    },
    "res_sindicoAutogestaoRegistrarRetornoDoProprietario_200": {
      "$ref": "#/$defs/UnidadeAdministradora"
    },
    "res_sindicoAutogestaoRegistrarRetornoDoProprietario_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoRegistrarRetornoDoProprietario_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoRegistrarRetornoDoProprietario_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoRegistrarRetornoDoProprietario_404": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoRegistrarRetornoDoProprietario_422": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoRegistrarRetornoDoProprietario_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoRegistrarRetornoDoProprietario_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoRegistrarRetornoDoProprietario_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoRegistrarRetornoDoProprietario_503": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoListarVinculos_200": {
      "type": "object",
      "required": [
        "dados",
        "paginacao"
      ],
      "properties": {
        "dados": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/VinculoAdministradora"
          }
        },
        "paginacao": {
          "$ref": "#/$defs/Paginacao"
        }
      }
    },
    "res_sindicoAutogestaoListarVinculos_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoListarVinculos_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoListarVinculos_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoListarVinculos_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoListarVinculos_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoListarVinculos_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoListarVinculos_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_sindicoAutogestaoPreCadastrarPessoa": {
      "$ref": "#/$defs/PreCadastroAdministradora"
    },
    "res_sindicoAutogestaoPreCadastrarPessoa_201": {
      "$ref": "#/$defs/VinculoAdministradora"
    },
    "res_sindicoAutogestaoPreCadastrarPessoa_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoPreCadastrarPessoa_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoPreCadastrarPessoa_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoPreCadastrarPessoa_409": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoPreCadastrarPessoa_422": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoPreCadastrarPessoa_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoPreCadastrarPessoa_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoPreCadastrarPessoa_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoPreCadastrarPessoa_503": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoListarFuncionarios_200": {
      "type": "object",
      "required": [
        "dados",
        "paginacao"
      ],
      "properties": {
        "dados": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/FuncionarioAdministradora"
          }
        },
        "paginacao": {
          "$ref": "#/$defs/Paginacao"
        }
      }
    },
    "res_sindicoAutogestaoListarFuncionarios_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoListarFuncionarios_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoListarFuncionarios_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoListarFuncionarios_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoListarFuncionarios_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoListarFuncionarios_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoListarFuncionarios_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_sindicoAutogestaoDesligarFuncionario": {
      "$ref": "#/$defs/DesligarFuncionarioEntradaAdministradora"
    },
    "res_sindicoAutogestaoDesligarFuncionario_200": {
      "$ref": "#/$defs/DesligamentoFuncionarioAdministradora"
    },
    "res_sindicoAutogestaoDesligarFuncionario_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoDesligarFuncionario_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoDesligarFuncionario_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoDesligarFuncionario_404": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoDesligarFuncionario_409": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoDesligarFuncionario_422": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoDesligarFuncionario_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoDesligarFuncionario_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoDesligarFuncionario_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoDesligarFuncionario_503": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoListarContratosDeLocacao_200": {
      "type": "object",
      "required": [
        "dados",
        "paginacao"
      ],
      "properties": {
        "dados": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/ContratoLocacaoAdministradora"
          }
        },
        "paginacao": {
          "$ref": "#/$defs/Paginacao"
        }
      }
    },
    "res_sindicoAutogestaoListarContratosDeLocacao_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoListarContratosDeLocacao_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoListarContratosDeLocacao_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoListarContratosDeLocacao_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoListarContratosDeLocacao_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoListarContratosDeLocacao_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoListarContratosDeLocacao_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_sindicoAutogestaoCadastrarContratoDeLocacao": {
      "$ref": "#/$defs/ContratoLocacaoEntradaAdministradora"
    },
    "res_sindicoAutogestaoCadastrarContratoDeLocacao_201": {
      "$ref": "#/$defs/ContratoLocacaoAdministradora"
    },
    "res_sindicoAutogestaoCadastrarContratoDeLocacao_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoCadastrarContratoDeLocacao_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoCadastrarContratoDeLocacao_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoCadastrarContratoDeLocacao_404": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoCadastrarContratoDeLocacao_409": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoCadastrarContratoDeLocacao_422": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoCadastrarContratoDeLocacao_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoCadastrarContratoDeLocacao_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoCadastrarContratoDeLocacao_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoCadastrarContratoDeLocacao_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_sindicoAutogestaoRenovarContratoDeLocacao": {
      "$ref": "#/$defs/RenovarContratoEntradaAdministradora"
    },
    "res_sindicoAutogestaoRenovarContratoDeLocacao_200": {
      "$ref": "#/$defs/ContratoLocacaoAdministradora"
    },
    "res_sindicoAutogestaoRenovarContratoDeLocacao_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoRenovarContratoDeLocacao_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoRenovarContratoDeLocacao_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoRenovarContratoDeLocacao_404": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoRenovarContratoDeLocacao_409": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoRenovarContratoDeLocacao_422": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoRenovarContratoDeLocacao_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoRenovarContratoDeLocacao_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoRenovarContratoDeLocacao_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoRenovarContratoDeLocacao_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_sindicoAutogestaoEncerrarContratoDeLocacao": {
      "$ref": "#/$defs/EncerrarContratoEntradaAdministradora"
    },
    "res_sindicoAutogestaoEncerrarContratoDeLocacao_200": {
      "$ref": "#/$defs/ContratoLocacaoAdministradora"
    },
    "res_sindicoAutogestaoEncerrarContratoDeLocacao_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoEncerrarContratoDeLocacao_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoEncerrarContratoDeLocacao_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoEncerrarContratoDeLocacao_404": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoEncerrarContratoDeLocacao_409": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoEncerrarContratoDeLocacao_422": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoEncerrarContratoDeLocacao_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoEncerrarContratoDeLocacao_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoEncerrarContratoDeLocacao_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_sindicoAutogestaoEncerrarContratoDeLocacao_503": {
      "$ref": "#/$defs/Erro"
    }
  }
};
