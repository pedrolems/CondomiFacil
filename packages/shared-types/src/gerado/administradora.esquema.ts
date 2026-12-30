// Gerado por scripts/gerar.mjs a partir dos contratos. Não editar.
export const esquemaAdministradora = {
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "urn:condomifacil:contratos:administradora",
  "$defs": {
    "Uuid": {
      "type": "string",
      "format": "uuid",
      "description": "Identificador UUID. Todo identificador da API é UUID (Proposta).",
      "examples": [
        "3f6c1a52-8b1e-4d3a-9a0e-5c1d2b7e9f10"
      ]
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
    "DataHora": {
      "type": "string",
      "format": "date-time",
      "description": "Data e hora em ISO 8601 com deslocamento de fuso (Proposta).",
      "examples": [
        "2026-11-10T14:30:00-03:00"
      ]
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
    "SolicitacaoCadastroAdministradora": {
      "type": "object",
      "required": [
        "id",
        "tipo",
        "solicitante",
        "descricao",
        "estado",
        "enviada_em"
      ],
      "properties": {
        "id": {
          "$ref": "#/$defs/Uuid"
        },
        "tipo": {
          "$ref": "#/$defs/TipoSolicitacao",
          "description": "Tipo do pedido (códigos Proposta; RF-AD-02 e RN-CD-23).",
          "examples": [
            "cadastro"
          ]
        },
        "solicitante": {
          "type": "object",
          "required": [
            "nome",
            "papel"
          ],
          "properties": {
            "nome": {
              "type": "string",
              "examples": [
                "Marta Rocha"
              ]
            },
            "papel": {
              "type": "string",
              "examples": [
                "sindico"
              ]
            }
          }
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
          "examples": [
            "Cadastrar nova moradora do Apto 101."
          ]
        },
        "estado": {
          "type": "string",
          "enum": [
            "pendente",
            "concluida",
            "recusada"
          ],
          "description": "Estado da fila (RF-AD-02).",
          "examples": [
            "pendente"
          ]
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
    "RecusarSolicitacaoEntradaAdministradora": {
      "type": "object",
      "required": [
        "motivo"
      ],
      "properties": {
        "motivo": {
          "type": "string",
          "minLength": 1,
          "maxLength": 500,
          "description": "Motivo obrigatório, visível ao síndico na lista (RF-AD-03; limite decidido por Pedro em 28/12/2026).",
          "examples": [
            "Documento do contrato ilegível."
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
    "MandatoAdministradora": {
      "type": "object",
      "required": [
        "id",
        "vinculo_condominio_id",
        "nome",
        "funcao",
        "inicio"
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
            "Marta Rocha"
          ]
        },
        "funcao": {
          "type": "string",
          "enum": [
            "sindico_morador",
            "sindico_profissional",
            "subsindico",
            "conselho_fiscal"
          ],
          "examples": [
            "sindico_morador"
          ]
        },
        "unidade_referencia_id": {
          "oneOf": [
            {
              "$ref": "#/$defs/Uuid"
            },
            {
              "type": "null"
            }
          ]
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
        "encerramento_motivo": {
          "type": [
            "string",
            "null"
          ]
        }
      }
    },
    "MandatoEntradaAdministradora": {
      "type": "object",
      "required": [
        "vinculo_condominio_id",
        "funcao",
        "inicio"
      ],
      "properties": {
        "vinculo_condominio_id": {
          "$ref": "#/$defs/Uuid"
        },
        "funcao": {
          "type": "string",
          "enum": [
            "sindico_morador",
            "sindico_profissional",
            "subsindico",
            "conselho_fiscal"
          ],
          "examples": [
            "sindico_morador"
          ]
        },
        "unidade_referencia_id": {
          "allOf": [
            {
              "oneOf": [
                {
                  "$ref": "#/$defs/Uuid"
                },
                {
                  "type": "null"
                }
              ]
            }
          ],
          "description": "Unidade do mandato: obrigatória para `sindico_morador` e `subsindico`, opcional para `conselho_fiscal`, com vínculo em aberto da pessoa; fora disso, `400` (C21-27). Nula para o profissional; se enviada, `422 MANDATO_PROFISSIONAL_SEM_UNIDADE` (RN-SC-02, RN-VO-06)."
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
    "EncerrarMandatoEntradaAdministradora": {
      "type": "object",
      "required": [
        "fim",
        "encerramento_motivo"
      ],
      "properties": {
        "fim": {
          "$ref": "#/$defs/DataHora"
        },
        "encerramento_motivo": {
          "type": "string",
          "enum": [
            "renuncia",
            "destituicao",
            "desligamento_profissional"
          ],
          "description": "Motivo do encerramento antes do prazo (códigos Proposta; RF-AD-11, RF-AD-12).",
          "examples": [
            "renuncia"
          ]
        }
      }
    },
    "EncerramentoMandatoAdministradora": {
      "type": "object",
      "required": [
        "mandato",
        "subsindico_assume",
        "alerta_sem_subsindico"
      ],
      "properties": {
        "mandato": {
          "$ref": "#/$defs/MandatoAdministradora"
        },
        "subsindico_assume": {
          "type": "boolean",
          "description": "O encerrado é de síndico, já tinha começado e há subsíndico vigente, que assume até a nova eleição (RN-CD-13); com administradora, na hora (D29).",
          "examples": [
            true
          ]
        },
        "alerta_sem_subsindico": {
          "type": "boolean",
          "description": "O encerrado é de síndico, já tinha começado e não há subsíndico vigente. Sem subsíndico, a condução eleitoral segue conselho fiscal e, sem este, proprietário designado; administradora também pode conduzir (RN-CD-13, RN-VO-13).",
          "examples": [
            false
          ]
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
    "res_administradoraListarBlocos_200": {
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
    "res_administradoraListarBlocos_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarBlocos_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarBlocos_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarBlocos_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarBlocos_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarBlocos_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_administradoraCriarBloco": {
      "$ref": "#/$defs/BlocoEntradaAdministradora"
    },
    "res_administradoraCriarBloco_201": {
      "$ref": "#/$defs/BlocoAdministradora"
    },
    "res_administradoraCriarBloco_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraCriarBloco_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraCriarBloco_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraCriarBloco_409": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraCriarBloco_422": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraCriarBloco_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraCriarBloco_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraCriarBloco_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraCriarBloco_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_administradoraAtualizarBloco": {
      "$ref": "#/$defs/BlocoEntradaAdministradora"
    },
    "res_administradoraAtualizarBloco_200": {
      "$ref": "#/$defs/BlocoAdministradora"
    },
    "res_administradoraAtualizarBloco_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraAtualizarBloco_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraAtualizarBloco_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraAtualizarBloco_404": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraAtualizarBloco_409": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraAtualizarBloco_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraAtualizarBloco_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraAtualizarBloco_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraAtualizarBloco_503": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarPortarias_200": {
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
    "res_administradoraListarPortarias_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarPortarias_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarPortarias_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarPortarias_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarPortarias_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarPortarias_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_administradoraCriarPortaria": {
      "$ref": "#/$defs/PortariaEntradaAdministradora"
    },
    "res_administradoraCriarPortaria_201": {
      "$ref": "#/$defs/PortariaAdministradora"
    },
    "res_administradoraCriarPortaria_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraCriarPortaria_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraCriarPortaria_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraCriarPortaria_422": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraCriarPortaria_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraCriarPortaria_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraCriarPortaria_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraCriarPortaria_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_administradoraAtualizarPortaria": {
      "$ref": "#/$defs/PortariaEntradaAdministradora"
    },
    "res_administradoraAtualizarPortaria_200": {
      "$ref": "#/$defs/PortariaAdministradora"
    },
    "res_administradoraAtualizarPortaria_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraAtualizarPortaria_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraAtualizarPortaria_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraAtualizarPortaria_404": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraAtualizarPortaria_422": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraAtualizarPortaria_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraAtualizarPortaria_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraAtualizarPortaria_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraAtualizarPortaria_503": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarUnidades_200": {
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
    "res_administradoraListarUnidades_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarUnidades_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarUnidades_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarUnidades_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarUnidades_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarUnidades_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarUnidades_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_administradoraCriarUnidade": {
      "$ref": "#/$defs/UnidadeEntradaAdministradora"
    },
    "res_administradoraCriarUnidade_201": {
      "$ref": "#/$defs/UnidadeAdministradora"
    },
    "res_administradoraCriarUnidade_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraCriarUnidade_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraCriarUnidade_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraCriarUnidade_409": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraCriarUnidade_422": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraCriarUnidade_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraCriarUnidade_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraCriarUnidade_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraCriarUnidade_503": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraObterUnidade_200": {
      "$ref": "#/$defs/UnidadeAdministradora"
    },
    "res_administradoraObterUnidade_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraObterUnidade_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraObterUnidade_404": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraObterUnidade_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraObterUnidade_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraObterUnidade_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraObterUnidade_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_administradoraAtualizarUnidade": {
      "$ref": "#/$defs/UnidadeEntradaAdministradora"
    },
    "res_administradoraAtualizarUnidade_200": {
      "$ref": "#/$defs/UnidadeAdministradora"
    },
    "res_administradoraAtualizarUnidade_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraAtualizarUnidade_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraAtualizarUnidade_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraAtualizarUnidade_404": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraAtualizarUnidade_409": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraAtualizarUnidade_422": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraAtualizarUnidade_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraAtualizarUnidade_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraAtualizarUnidade_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraAtualizarUnidade_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_administradoraDefinirMoradorHabilitado": {
      "$ref": "#/$defs/DefinirMoradorHabilitadoAdministradora"
    },
    "res_administradoraDefinirMoradorHabilitado_200": {
      "$ref": "#/$defs/UnidadeAdministradora"
    },
    "res_administradoraDefinirMoradorHabilitado_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraDefinirMoradorHabilitado_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraDefinirMoradorHabilitado_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraDefinirMoradorHabilitado_404": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraDefinirMoradorHabilitado_409": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraDefinirMoradorHabilitado_422": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraDefinirMoradorHabilitado_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraDefinirMoradorHabilitado_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraDefinirMoradorHabilitado_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraDefinirMoradorHabilitado_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_administradoraRegistrarMudancaDeMorador": {
      "$ref": "#/$defs/MudancaMoradorEntradaAdministradora"
    },
    "res_administradoraRegistrarMudancaDeMorador_201": {
      "$ref": "#/$defs/MudancaMoradorAdministradora"
    },
    "res_administradoraRegistrarMudancaDeMorador_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraRegistrarMudancaDeMorador_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraRegistrarMudancaDeMorador_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraRegistrarMudancaDeMorador_404": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraRegistrarMudancaDeMorador_409": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraRegistrarMudancaDeMorador_422": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraRegistrarMudancaDeMorador_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraRegistrarMudancaDeMorador_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraRegistrarMudancaDeMorador_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraRegistrarMudancaDeMorador_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_administradoraMarcarUnidadeDesocupada": {
      "$ref": "#/$defs/DesocuparUnidadeAdministradora"
    },
    "res_administradoraMarcarUnidadeDesocupada_200": {
      "$ref": "#/$defs/UnidadeAdministradora"
    },
    "res_administradoraMarcarUnidadeDesocupada_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraMarcarUnidadeDesocupada_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraMarcarUnidadeDesocupada_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraMarcarUnidadeDesocupada_404": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraMarcarUnidadeDesocupada_422": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraMarcarUnidadeDesocupada_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraMarcarUnidadeDesocupada_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraMarcarUnidadeDesocupada_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraMarcarUnidadeDesocupada_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_administradoraRegistrarRetornoDoProprietario": {
      "$ref": "#/$defs/RetornoProprietarioAdministradora"
    },
    "res_administradoraRegistrarRetornoDoProprietario_200": {
      "$ref": "#/$defs/UnidadeAdministradora"
    },
    "res_administradoraRegistrarRetornoDoProprietario_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraRegistrarRetornoDoProprietario_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraRegistrarRetornoDoProprietario_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraRegistrarRetornoDoProprietario_404": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraRegistrarRetornoDoProprietario_422": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraRegistrarRetornoDoProprietario_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraRegistrarRetornoDoProprietario_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraRegistrarRetornoDoProprietario_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraRegistrarRetornoDoProprietario_503": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarVinculos_200": {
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
    "res_administradoraListarVinculos_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarVinculos_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarVinculos_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarVinculos_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarVinculos_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarVinculos_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarVinculos_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_administradoraPreCadastrarPessoa": {
      "$ref": "#/$defs/PreCadastroAdministradora"
    },
    "res_administradoraPreCadastrarPessoa_201": {
      "$ref": "#/$defs/VinculoAdministradora"
    },
    "res_administradoraPreCadastrarPessoa_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraPreCadastrarPessoa_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraPreCadastrarPessoa_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraPreCadastrarPessoa_409": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraPreCadastrarPessoa_422": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraPreCadastrarPessoa_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraPreCadastrarPessoa_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraPreCadastrarPessoa_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraPreCadastrarPessoa_503": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarFuncionarios_200": {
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
    "res_administradoraListarFuncionarios_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarFuncionarios_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarFuncionarios_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarFuncionarios_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarFuncionarios_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarFuncionarios_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarFuncionarios_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_administradoraDesligarFuncionario": {
      "$ref": "#/$defs/DesligarFuncionarioEntradaAdministradora"
    },
    "res_administradoraDesligarFuncionario_200": {
      "$ref": "#/$defs/DesligamentoFuncionarioAdministradora"
    },
    "res_administradoraDesligarFuncionario_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraDesligarFuncionario_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraDesligarFuncionario_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraDesligarFuncionario_404": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraDesligarFuncionario_409": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraDesligarFuncionario_422": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraDesligarFuncionario_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraDesligarFuncionario_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraDesligarFuncionario_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraDesligarFuncionario_503": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarSolicitacoesDeCadastro_200": {
      "type": "object",
      "required": [
        "dados",
        "paginacao"
      ],
      "properties": {
        "dados": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/SolicitacaoCadastroAdministradora"
          }
        },
        "paginacao": {
          "$ref": "#/$defs/Paginacao"
        }
      }
    },
    "res_administradoraListarSolicitacoesDeCadastro_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarSolicitacoesDeCadastro_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarSolicitacoesDeCadastro_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarSolicitacoesDeCadastro_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarSolicitacoesDeCadastro_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarSolicitacoesDeCadastro_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarSolicitacoesDeCadastro_503": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraAtenderSolicitacaoDeCadastro_200": {
      "$ref": "#/$defs/SolicitacaoCadastroAdministradora"
    },
    "res_administradoraAtenderSolicitacaoDeCadastro_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraAtenderSolicitacaoDeCadastro_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraAtenderSolicitacaoDeCadastro_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraAtenderSolicitacaoDeCadastro_404": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraAtenderSolicitacaoDeCadastro_409": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraAtenderSolicitacaoDeCadastro_422": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraAtenderSolicitacaoDeCadastro_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraAtenderSolicitacaoDeCadastro_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraAtenderSolicitacaoDeCadastro_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraAtenderSolicitacaoDeCadastro_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_administradoraRecusarSolicitacaoDeCadastro": {
      "$ref": "#/$defs/RecusarSolicitacaoEntradaAdministradora"
    },
    "res_administradoraRecusarSolicitacaoDeCadastro_200": {
      "$ref": "#/$defs/SolicitacaoCadastroAdministradora"
    },
    "res_administradoraRecusarSolicitacaoDeCadastro_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraRecusarSolicitacaoDeCadastro_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraRecusarSolicitacaoDeCadastro_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraRecusarSolicitacaoDeCadastro_404": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraRecusarSolicitacaoDeCadastro_409": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraRecusarSolicitacaoDeCadastro_422": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraRecusarSolicitacaoDeCadastro_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraRecusarSolicitacaoDeCadastro_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraRecusarSolicitacaoDeCadastro_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraRecusarSolicitacaoDeCadastro_503": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarContratosDeLocacao_200": {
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
    "res_administradoraListarContratosDeLocacao_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarContratosDeLocacao_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarContratosDeLocacao_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarContratosDeLocacao_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarContratosDeLocacao_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarContratosDeLocacao_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarContratosDeLocacao_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_administradoraCadastrarContratoDeLocacao": {
      "$ref": "#/$defs/ContratoLocacaoEntradaAdministradora"
    },
    "res_administradoraCadastrarContratoDeLocacao_201": {
      "$ref": "#/$defs/ContratoLocacaoAdministradora"
    },
    "res_administradoraCadastrarContratoDeLocacao_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraCadastrarContratoDeLocacao_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraCadastrarContratoDeLocacao_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraCadastrarContratoDeLocacao_404": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraCadastrarContratoDeLocacao_409": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraCadastrarContratoDeLocacao_422": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraCadastrarContratoDeLocacao_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraCadastrarContratoDeLocacao_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraCadastrarContratoDeLocacao_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraCadastrarContratoDeLocacao_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_administradoraRenovarContratoDeLocacao": {
      "$ref": "#/$defs/RenovarContratoEntradaAdministradora"
    },
    "res_administradoraRenovarContratoDeLocacao_200": {
      "$ref": "#/$defs/ContratoLocacaoAdministradora"
    },
    "res_administradoraRenovarContratoDeLocacao_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraRenovarContratoDeLocacao_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraRenovarContratoDeLocacao_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraRenovarContratoDeLocacao_404": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraRenovarContratoDeLocacao_409": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraRenovarContratoDeLocacao_422": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraRenovarContratoDeLocacao_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraRenovarContratoDeLocacao_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraRenovarContratoDeLocacao_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraRenovarContratoDeLocacao_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_administradoraEncerrarContratoDeLocacao": {
      "$ref": "#/$defs/EncerrarContratoEntradaAdministradora"
    },
    "res_administradoraEncerrarContratoDeLocacao_200": {
      "$ref": "#/$defs/ContratoLocacaoAdministradora"
    },
    "res_administradoraEncerrarContratoDeLocacao_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraEncerrarContratoDeLocacao_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraEncerrarContratoDeLocacao_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraEncerrarContratoDeLocacao_404": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraEncerrarContratoDeLocacao_409": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraEncerrarContratoDeLocacao_422": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraEncerrarContratoDeLocacao_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraEncerrarContratoDeLocacao_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraEncerrarContratoDeLocacao_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraEncerrarContratoDeLocacao_503": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarMandatos_200": {
      "type": "object",
      "required": [
        "dados",
        "paginacao"
      ],
      "properties": {
        "dados": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/MandatoAdministradora"
          }
        },
        "paginacao": {
          "$ref": "#/$defs/Paginacao"
        }
      }
    },
    "res_administradoraListarMandatos_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarMandatos_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarMandatos_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarMandatos_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarMandatos_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarMandatos_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraListarMandatos_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_administradoraRegistrarMandato": {
      "$ref": "#/$defs/MandatoEntradaAdministradora"
    },
    "res_administradoraRegistrarMandato_201": {
      "$ref": "#/$defs/MandatoAdministradora"
    },
    "res_administradoraRegistrarMandato_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraRegistrarMandato_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraRegistrarMandato_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraRegistrarMandato_409": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraRegistrarMandato_422": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraRegistrarMandato_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraRegistrarMandato_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraRegistrarMandato_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraRegistrarMandato_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_administradoraEncerrarMandato": {
      "$ref": "#/$defs/EncerrarMandatoEntradaAdministradora"
    },
    "res_administradoraEncerrarMandato_200": {
      "$ref": "#/$defs/EncerramentoMandatoAdministradora"
    },
    "res_administradoraEncerrarMandato_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraEncerrarMandato_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraEncerrarMandato_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraEncerrarMandato_404": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraEncerrarMandato_409": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraEncerrarMandato_422": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraEncerrarMandato_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraEncerrarMandato_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraEncerrarMandato_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraEncerrarMandato_503": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraObterSubstituicao_200": {
      "$ref": "#/$defs/SubstituicaoAdministradora"
    },
    "res_administradoraObterSubstituicao_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraObterSubstituicao_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraObterSubstituicao_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraObterSubstituicao_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraObterSubstituicao_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraObterSubstituicao_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_administradoraAtivarSubstituicao": {
      "$ref": "#/$defs/SubstituicaoEntradaAdministradora"
    },
    "res_administradoraAtivarSubstituicao_201": {
      "$ref": "#/$defs/SubstituicaoAdministradora"
    },
    "res_administradoraAtivarSubstituicao_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraAtivarSubstituicao_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraAtivarSubstituicao_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraAtivarSubstituicao_409": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraAtivarSubstituicao_422": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraAtivarSubstituicao_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraAtivarSubstituicao_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraAtivarSubstituicao_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraAtivarSubstituicao_503": {
      "$ref": "#/$defs/Erro"
    },
    "req_administradoraDesativarSubstituicao": {
      "$ref": "#/$defs/DesativarSubstituicaoEntradaAdministradora"
    },
    "res_administradoraDesativarSubstituicao_200": {
      "$ref": "#/$defs/SubstituicaoAdministradora"
    },
    "res_administradoraDesativarSubstituicao_400": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraDesativarSubstituicao_401": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraDesativarSubstituicao_403": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraDesativarSubstituicao_409": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraDesativarSubstituicao_422": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraDesativarSubstituicao_426": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraDesativarSubstituicao_429": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraDesativarSubstituicao_500": {
      "$ref": "#/$defs/Erro"
    },
    "res_administradoraDesativarSubstituicao_503": {
      "$ref": "#/$defs/Erro"
    }
  }
};
