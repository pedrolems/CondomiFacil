# apps/api/db/migracoes

Migrations SQL versionadas do Flyway 13.12.2 OSS (ADR-008, aceito com ressalvas em 20/11/2026), aplicadas só pelo papel `migrador`, por ligação direta. Instalação e comandos em `../README.md`; configuração em `../flyway.conf`.

| Versão | Conteúdo |
| --- | --- |
| `V202611210001__fundacao_condominio.sql` | `USAGE` do `app_user` em `condomifacil`, função `condominio_atual()` e tabela `condominio` (RLS habilitada e forçada; `app_user` só lê o próprio tenant) |
| `V202611210002__catalogo_de_parametros.sql` | Catálogos globais `parametro_definicao` e `parametro_padrao` (E4), RLS forçada e leitura pelo `app_user` |
| `V202611210003__carga_parametros.sql` | CHECK do vocabulário de `tipo`, política `FOR INSERT TO migrador` nos dois catálogos e carga versionada dos 36 parâmetros da RN 13 (35 padrões; `reserva.valor` sem padrão), vigentes desde 21/11/2026 00:00 em America/Sao_Paulo |
| `V202611230001__auditoria_outbox_idempotencia.sql` | RM-24: `auditoria` (tenant) e `auditoria_plataforma` (global) append-only por gatilho; outbox `evento_saida` por condomínio; `requisicao_idempotente` (E17, guarda de 24 h); função `escopo_atual()` (`app.escopo` = `plataforma` para incluir na auditoria de plataforma; `sistema`, sem tenant, para o despachante listar pendentes) |

| `V202611240001__usuario_e_autenticacao.sql` | RM-20: `usuario` (RLS forçada; titular lê a própria linha sem `senha_hash` e muda só o tema; `app_autenticacao` lê e grava só as colunas de credencial), `usuario_atual()`, `sessao` (retry B+E do ADR-007 numa linha; refresh no formato `<sessao_id>.<segredo>`, com a sessão buscada pela PK), `desafio_acesso` (um ativo por destino e finalidade) e `controle_login`, sem RLS e só para o `app_autenticacao`; FKs para `usuario` em `parametro_padrao.registrado_por_id`, `auditoria.ator_usuario_id`, `auditoria_plataforma.ator_usuario_id` e `requisicao_idempotente.usuario_id` |
| `V202611240002__documentos_e_aceites.sql` | RM-20: `documento` (constraint trigger diferida: só existe com versão na mesma transação), `documento_versao` e `aceite`; global legível com titular, de condomínio só no contexto dele; versão e aceite herdam; publicação só por fixture; índices únicos `documento_tipo_global` (`tipo`) e `documento_tipo_condominio` (`condominio_id`, `tipo`) |
| `V202611240003__parametro_condominio.sql` | RM-20: `parametro_condominio` (tenant), histórico imutável; `app_user` lê e inclui no próprio tenant com o titular como autor |
| `V202612250001__estrutura_do_condominio.sql` | RM-21: `condominio.modalidade_gestao` (nula nas linhas existentes; `app_user` só lê), `bloco`, `unidade` (bloco opcional, identificação única com bloco nulo tratado como valor, `versao` para concorrência otimista), `portaria` e `portaria_bloco` (única com DELETE do `app_user`); constraint trigger diferida `portaria_blocos_coerentes` |
| `V202612250002__vinculos_e_locacao.sql` | RM-21: `vinculo_condominio` (o titular lê os próprios sem condomínio aberto, E7), `contrato_locacao`, `versao_locacao` (imutável; fim contratual exclusivo), `vinculo_unidade` (inquilino igual ao do contrato e responsável da mesma unidade por FK composta) e `episodio_moradia` (sem sobreposição por pessoa e unidade) |
| `V202612250003__habilitacao_da_unidade.sql` | RM-21: `habilitacao_unidade` e a constraint trigger diferida `unidade_habilitado_coerente` (RN-CD-04, 18 e 24) |
| `V202612250004__mandato.sql` | RM-21: `mandato` (fim pode ser futuro), com constraints `EXCLUDE` para um síndico, um subsíndico, unidades diferentes entre síndico morador e subsíndico (RN-CD-10, RN-VO-04) e conselheiro sem sobreposição; o `app_user` só antecipa o fim, com motivo; tipo `chave_uuid` |
| `V202612250005__substituicao.sql` | RM-21: `substituicao` (só ausência programada, C21-07), sem sobreposição do período efetivo; beneficiário não ativa nem desativa (RN-CD-12 e 28); o `app_user` só registra o retorno; estado derivado na leitura |
| `V202612250006__funcionario.sql` | RM-21: `funcionario` (um por vínculo; `empresa_nome` preenchido = terceirizado); desligado é imutável |
| `V202612260001__usuario_no_condominio.sql` | RM-21 (D20 e D21): com condomínio aberto, o `app_user` lê em `usuario` quem tem ou teve vínculo com ele e a conta do e-mail exato em `app.email_pre_cadastro` (função `email_pre_cadastro()`), e inclui só conta `pre_cadastrado` com esse e-mail; nenhum UPDATE ou DELETE novo |
| `V202612270001__funcionario_recontratacao.sql` | RM-21: `funcionario` passa a ter um só registro ativo por vínculo (índice único parcial `funcionario_ativo`, no lugar da restrição que contava os desligados); quem foi desligado pode ser cadastrado de novo, com o registro antigo preservado |
| `V202612280001__cadastro_do_condominio_pela_plataforma.sql` | RM-22: escopo `plataforma` cria, lê e altera só o cadastro de `condominio`; CNPJ e modalidade obrigatórios (`NOT VALID`: a linha antiga fica legível e só se altera completa) e CNPJ único; projeções por gatilho `apuracao_condominio` e `vigencia_sindico` |
| `V202612280002__planos_e_precos.sql` | RM-22: `plano` e `preco_plano` com a carga da RN 11 (12 faixas; acima de 600 unidades, sob consulta); só leitura para o `app_user` |
| `V202612280003__administradoras.sql` | RM-22: `administradora`, `usuario_administradora` e `administracao_condominio` (uma vigente por condomínio); a equipe descobre os próprios condomínios sem condomínio aberto; encerrar a administradora encerra a equipe |
| `V202612280004__suporte_da_plataforma.sql` | RM-22: `atribuicao_plataforma` (só leitura), `autorizacao_suporte` (só Gestão + Suporte, sem autoconcessão) e `acesso_suporte`; leitura e pré-cadastro de `usuario` pela plataforma |
| `V202612280005__solicitacao.sql` | RM-22: `solicitacao`, com decisão única por quem não pediu; autogestão não tem fila |
| `V202612280006__assinatura_e_transicao_de_gestao.sql` | RM-22: `assinatura_condominio` (uma por período, agendável) e `transicao_gestao` (imutável); coerência verificada no commit |
| `V202612280007__verificacao_e_comprovantes.sql` | RM-22: `arquivo`, `pedido_verificacao`, `comprovante_verificacao` e `decisao_verificacao`, só para o `app_verificacao` com titular Admin vigente |
| `V202612290001__usuario_que_ativou_substituicao.sql` | RM-22: com condomínio aberto, o `app_user` lê em `usuario` também quem ativou uma substituição daquele condomínio, mesmo sem vínculo (administradora e suporte); quem só desativou não aparece |
| `V202612290002__retirar_gestao_suporte.sql` | RM-22: retira o plano Gestão + Suporte e o perfil Suporte (decisão de Pedro de 29/12/2026): `autorizacao_suporte`, `acesso_suporte`, franquia, custo extra, data comercial da transição, importação inicial e os valores `gestao_suporte`, `suporte` e `contrato_gestao_suporte`. Falha, sem mudar nada, se houver dado do que sai |
| `V202612300001__janela_da_aprovacao_de_verificacao.sql` | RM-22 (etapa 5, opção A): função `aprovacao_em_curso()`, verdadeira só na transação que gravou a decisão `aprovada` do titular, e políticas e grants por coluna do `app_verificacao` que dependem dela, limitados ao condomínio, à unidade e às pessoas do pedido; inclui fechar o vínculo do síndico que sai sem unidade nem função e registrar na outbox só o convite do interessado; fora da aprovação, zero linhas e nenhuma gravação |

Exceções sem RLS (ADR-007): só `sessao`, `desafio_acesso` e `controle_login`, listadas em `test/isolamento/apoio.ts`; o `app_user` não tem privilégio nelas.

RM-21, decisões de modelagem:

- Vigências são `[inicio, fim)` e vigente é `fim is null` (em `contrato_locacao`, `encerrado_em is null`). Fim futuro é recusado (`fim_nao_futuro`), porque deixaria dois vigentes sem violar os índices únicos parciais; use o `now()` do banco. O `app_user` só encerra: linha encerrada não é alterada nem reaberta.
- Concorrência sem `btree_gist`: escrever habilitação, associação de portaria ou episódio regrava a linha da unidade ou da portaria sem alterá-la, o que serializa as transações. A segunda recebe 23505, 23514 ou 23P01 no `READ COMMITTED` e 40001 no `REPEATABLE READ`. Para evitar impasse (40P01), o serviço deve alterar ou bloquear a unidade antes das demais tabelas.
- `mandato` e `substituicao` não seguem a regra de vigência acima: `mandato.fim` e `fim_previsto` podem ser futuros, e vigente é agora em `[inicio, fim)`. A sobreposição é recusada por `EXCLUDE` (23P01) em qualquer nível de isolamento. Sem `btree_gist`, a igualdade de uuid é feita com o tipo de intervalo `chave_uuid` (`[x, x]`). Duas inclusões exatamente simultâneas podem terminar em 40P01 para uma delas, que pode ser repetida.
- `mandato.usuario_id` não está no MER: é cópia do usuário do vínculo, preenchida só por gatilho, para as regras por pessoa.
- `estado` de `condominio`, `bloco`, `portaria`, `vinculo_condominio` e `contrato_locacao` ficou fora: os valores não estão enumerados na documentação.

RM-22, decisões de modelagem (as linhas de `V202612280002`, `0004`, `0005` e `0006` acima descrevem o que cada uma criou; o estado atual é o de depois de `V202612290002`, com um plano, duas modalidades e só o papel `admin` na plataforma):

- A plataforma não lê gestão. O que ela precisa (quantas unidades e solicitações pendentes, e se há síndico) vem de `apuracao_condominio` e `vigencia_sindico`, mantidas por gatilho e recusadas em escrita direta (`projecao_so_por_gatilho`). Uma view com direitos do dono equivaleria a `SECURITY DEFINER` (E7).
- Modalidade e administradora só mudam com uma `transicao_gestao` na mesma transação: incluir a transição primeiro (trava o condomínio) e depois os efeitos. Ela só muda o acesso: não troca faixa, ciclo nem valor da assinatura, e exige uma aberta no commit (o condomínio antigo sem assinatura ganha a primeira ali).
- A transição para a autogestão trava, nesta ordem, `condominio`, `apuracao_condominio` e `vigencia_sindico`. Espera a solicitação, a unidade ou o encerramento de mandato em curso e relê o resultado.
- `assinatura_condominio.fim` pode ser futuro. Trocar a agendada = cancelar (`fim = inicio`) e incluir outra no mesmo ciclo.
- Inserir a decisão muda o estado do pedido; o último comprovante exigido leva a `em_analise`. Comprovante e decisão são imutáveis.

## Regras

- Nome `VAAAAMMDDNNNN__descricao_sem_acentos.sql`, UTF-8 e LF; forward-only; migration aplicada em ambiente compartilhado nunca é editada (o `validate` estrito recusa alterada, removida e fora de ordem).
- Cabeçalho com objetivo, referência, pré-condições, compatibilidade, risco de lock e recuperação; `set local lock_timeout` e `set local statement_timeout` finitos; nada de `SET` de sessão.
- Entidade, grants e políticas na mesma migration transacional; toda tabela de `condomifacil` com `ENABLE` e `FORCE ROW LEVEL SECURITY` e política para cada privilégio do `app_user`; sem `SECURITY DEFINER` (E7).
- `CREATE INDEX CONCURRENTLY` sempre reexecutável (`drop index concurrently if exists` + `create`) e com `<arquivo>.sql.conf` contendo `executeInTransaction=false`.
- O teste de catálogo (`test/isolamento/catalogo.test.ts`) falha para tabela nova sem RLS, sem política ou com dono diferente de `migrador`.
