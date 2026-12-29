# PRD — CondomiFacil

03/11/2026 · Atualizado em 28/12/2026 (RM-22, decisões de Pedro: RF-AD-16 e 22 a 25); antes, 27/12/2026 (posse marcada, início da substituição e recontratação, decisões de Pedro de 27/12/2026: RF-AD-06, 09 e 13; cancelamento de mandato que ainda não começou, decisão D31: RF-AD-12; motivos em lista fechada, vacância do síndico e data de encerramento de mandato, decisões D28 a D30: RF-AD-05, 06, 12, 13 e 20; convite de primeiro acesso e datas e limite do contrato de locação, decisões de Pedro de 27/12/2026: RF-AD-01 e RF-AD-18; antes, 25/12/2026, contrato encerrado, datas retroativas e pré-cadastro, decisões de Pedro de 25/12/2026: RF-AD-01, RF-AD-05 e RF-AD-20; contrato vencido, renovação, início da carência e dependentes do proprietário, decisões de Pedro de 25/12/2026: RF-AD-05, RF-AD-18, RF-AD-20 e RF-AD-21; carência da locação e desligamento sem data futura, decisões de Pedro de 25/12/2026: RF-AD-05, RF-AD-06 e RF-AD-20; encerramento da locação sem data futura e carência, decisão de Pedro de 25/12/2026: RF-AD-20; data de saída do morador não pode ser futura, decisão de Pedro de 25/12/2026: RF-AD-05; bloco opcional, C21-19, decisão de Pedro de 25/12/2026: RF-AD-17; antes, 24/11/2026, RF-AC-01, RF-AC-03 e SEG-04: teto de 10 códigos errados em 24 h; RF-AC-09: troca de senha com sessão aberta; decisões de Pedro de 24/11/2026; antes, 17/11/2026, RM-08: requisitos do painel da plataforma, decisão de Pedro de 17/11/2026) · @Pedro Lemos

## 1. Visão geral

O CondomiFacil é um app em React Native (celular e web) que centraliza a rotina de condomínios de qualquer porte, do pequeno prédio ao grande complexo: cobrança da taxa condominial, reservas pagas e gratuitas, visitantes, encomendas, chamados de limpeza e manutenção, reclamações, comunicados, votações e um score de conduta.

**Problema.** Muitos condomínios ainda dependem de portaria por telefone, cadernos e grupos de WhatsApp. Isso gera informação perdida, conflitos de reserva, reclamações sem registro e pouca transparência sobre o trabalho do síndico e dos funcionários.

**Solução.** O CondomiFacil, um app multi-condomínio com perfis por função, regras configuráveis por cliente, pagamento de reservas direto na conta do condomínio, score de conduta com recuperação e avaliação dos setores pelos moradores.

**Objetivos**

- Reduzir ligações para a portaria sobre visitantes e encomendas
- Acabar com conflitos e dúvidas sobre disponibilidade de áreas comuns
- Dar ao síndico um painel de chamados, reclamações e comunicados
- Realizar votações de pautas e eleições com um voto por unidade, de forma auditável
- Incentivar boa convivência com o score e a avaliação dos setores

**Métricas de sucesso**

| Métrica | Meta sugerida |
| --- | --- |
| Moradores ativos por mês / moradores cadastrados | ≥ 60% |
| Visitantes registrados pelo app / total de visitantes | ≥ 70% após 3 meses |
| Tempo médio para concluir chamados de limpeza | ≤ 24h |
| Reservas com conflito de horário | 0 |
| Participação em votações (unidades que votaram / unidades habilitadas) | ≥ 40% |
| Condomínios que renovam após 12 meses | ≥ 85% |
| Recursos aceitos / reclamações decididas | Medir no piloto; alto demais indica julgamentos ruins |
| Cobranças pagas pelo app até o vencimento / cobranças emitidas | Medir no piloto e definir a meta |

## 2. Escopo e planos comerciais

O MVP inclui todos os módulos abaixo, exceto acordos de parcelamento; o produto é vendido em dois planos, conforme o condomínio tenha ou não administradora.

| Módulo | Entrega |
| --- | --- |
| Cadastro, acesso e termos | MVP |
| Painel web da administradora e do suporte (React Native Web) | MVP |
| Solicitações de cadastro feitas pelo síndico | MVP |
| Reservas pagas e gratuitas, com regras configuráveis | MVP |
| Pagamento e reembolso de reservas | MVP |
| Vistoria de áreas após o uso | MVP |
| Visitantes avulsos e recorrentes, lista de bloqueio | MVP |
| Encomendas | MVP |
| Chamados de limpeza e manutenção | MVP |
| Reclamações, recursos e score | MVP |
| Comunicados gerais e individuais | MVP |
| Reuniões, pautas, votações e eleições | MVP |
| Pesquisa mensal de funcionários | MVP |
| Notificações push | MVP |
| Painel da plataforma (condomínios, planos, suporte) | MVP |
| Relatórios gerenciais e exportações da administradora (9 tipos) | MVP — decisão de 14/11/2026 |
| Cobrança condominial: boleto, Pix, cartão, vencimentos e inadimplência | MVP |
| Controle de receitas e despesas do condomínio: lançamentos, categorias, evolução mensal, fechamento do mês e exportação | MVP |
| Acordos de parcelamento de débitos | Versão 2 |

**Fora de escopo:** contabilidade formal e prestação de contas oficial do condomínio (balancete assinado, parecer do conselho fiscal, ata), integração com catracas e interfones, entregas de comida por aplicativo.

**Planos**

| Plano | Para quem | Inclui | Preço |
| --- | --- | --- | --- |
| Essencial | Condomínios com administradora ou sem administradora em autogestão | App completo; administradora ou gestão local executa administração conforme RN-PL-08 | R$ 99 até 30 unidades; R$ 179 de 31 a 80; R$ 299 de 81 a 150; R$ 499 de 151 a 300; R$ 799 de 301 a 600; acima de 600, sob consulta |
| Gestão + Suporte | Condomínios sem administradora | App completo + a equipe da plataforma faz o papel de administradora (cadastros, mudanças de moradores, novas áreas, regras) | Essencial + R$ 150/mês. Solicitações incluídas por mês: 10 até 150 unidades, 25 de 151 a 300, 50 de 301 a 600, sob consulta acima de 600; R$ 15 por solicitação extra |

**Essencial com autogestão (13/11/2026; atualizado em 17/11/2026).** O condomínio sem administradora pode escolher somente o Essencial, sem contratar Gestão + Suporte. É uma modalidade de gestão do mesmo plano, com seus preços existentes. A distribuição aprovada (AG-01 A, RN-PL-08) põe o síndico na execução administrativa, o subsíndico na substituição formal e o conselho fiscal na fiscalização. Habilitação inicial na autogestão sem autoridade previamente habilitada pelo Admin da plataforma com verificação restrita (AG-02 A) e registro de mandato por resultado/posse com validação independente nas exceções e conflitos (AG-07 C) têm direções aceitas; procedimentos aprovados em 17/11/2026 seguem RN 3.1, RN-CD-12, RN-VO-13/15, RN-PG-01 e RN-FI-29; operador será nomeado antes do primeiro condomínio oficial, com dados fictícios até lá, conforme registrado em [Autogestão e condução eleitoral](06-autogestao-e-conducao-eleitoral.md). Não há franquia de serviço administrativo da plataforma nessa modalidade.

**Unidade** é cada imóvel privativo do condomínio: apartamento, casa ou sala comercial. Áreas comuns, vagas de garagem e depósitos não contam como unidades.

**Complemento aprovado em 17/11/2026 — implantação e lote 3.** A rodada de 14 decisões foi aceita como **1C, 8B e demais A**. RN 3.1 detalha identidade/representação, provas por evento e validação independente; operador será nomeado antes do primeiro condomínio oficial e o desenvolvimento usa somente dados fictícios, sem Pedro como Admin. Ausência/vacância segue RN-CD-12; proprietário eleitoral tem até 30 dias, prorrogação validada e revogação por RN-VO-13; conselho indica representante/substituto por eleição. Troca de conta exige executor e segundo representante independente, com capacidade específica de aprovação de sub/conselho sem edição financeira; sem segundo, aguarda (RN-PG-01). Baixa, cancelamento e devolução manuais exigem justificativa, evidência, nova autenticação e auditoria (RN-FI-29). Sem julgador imparcial, caso/recurso aguarda elegível sem punição automática (RN-RC-03/14). Transições são assistidas e auditadas; e-mail técnico/comercial do Essencial terá responsável/endereço definidos antes da operação real (RN 11.1). Perfil Manutenção foi retirado do protótipo, preservando empresas e acompanhamento pelo síndico (RN-CH-05).

As propostas adicionais de notificação obrigatória de atraso, ações sem RF/RN, denúncia pela administradora e ampliações financeiras serão decididas antes do módulo dependente, preservando o escopo vigente. Identidade, representação e acesso precisam estar fechados antes de acesso persistido; isso não libera automaticamente lote 4, código, PoC, dados reais ou ADRs.

## 3. Perfis de usuário e permissões

O CondomiFacil tem 11 perfis; síndico e subsíndico são papéis atribuídos por mandato, e cada usuário vê apenas as informações das unidades a que está vinculado.

| Perfil | Quem é |
| --- | --- |
| Morador | Proprietário, inquilino ou dependente vinculado a uma unidade (apartamento, casa ou sala). Cada unidade ocupada tem um único morador habilitado, que responde por ela no dia a dia: o proprietário, se mora nela, ou o inquilino, se ela está alugada. Quem vota pela unidade é o proprietário (RN-VO-01); o inquilino vota pela unidade alugada só nas pautas sem despesa extraordinária, valendo se o proprietário não votar (RF-VO-11, RN-VO-18) O dependente do proprietário só tem acesso de morador enquanto o proprietário residir na unidade (RN-CD-19, RN-CD-24; decisão de Pedro de 25/12/2026). |
| Síndico (morador) | Morador eleito; mantém todas as funções de morador |
| Síndico profissional | Contratado, sem unidade e sem funções de morador; contratação e desligamento registrados pela administradora |
| Subsíndico | Morador eleito, de unidade diferente da do síndico. No dia a dia, tem uma gestão limitada: julga reclamações contra o síndico, acompanha a manutenção, sugere comunicados, registra votos presenciais e vê encomendas com prazo vencido (RN-CD-27). Assume todas as funções de síndico quando a substituição é ativada |
| Funcionário de limpeza | Recebe e conclui chamados de limpeza, e vê as avaliações que recebe sem saber de quem |
| Funcionário de portaria | Controla entradas e saídas, registra encomendas e abre chamados; consulta reservas do dia, marca uso Em andamento e registra na vistoria Cumprida ou Não comparecimento, inclusive em reservas pagas |
| Administradora | Empresa que administra o condomínio; pode atender vários condomínios |
| Suporte da plataforma | Equipe da plataforma; no plano Gestão + Suporte, tem as permissões da administradora naquele condomínio em cadastros, configurações e cobrança. Não julga reclamações nem recursos e não vê reclamações nem scores. Suporte da plataforma atua somente no plano Gestão + Suporte, inclusive na condução eleitoral; não recebe acesso ao Essencial nem a reclamações e scores em qualquer plano. |
| Admin da plataforma | Cadastra condomínios e administradoras, define plano e modalidade, concede acessos de suporte e conduz transições assistidas (RF-AD-22 a RF-AD-24). Tem capacidade restrita de verificação de identidade, representação e documentos na habilitação, recuperação e transição (RF-AD-25, RN 3.1), sem acesso ao conteúdo de gestão, reclamações ou scores e sem usar o perfil Suporte no Essencial |
| Conselho fiscal | Um ou mais membros, cadastrados pela administradora ou pelo suporte; a composição é exigida sem subsíndico (RN-CD-14/RN-VO-09), e sua ausência factual não bloqueia a eleição. Julgam reclamações e recursos contra o síndico quando o condomínio não tem subsíndico nem administradora, e recursos nos casos de RN-RC-14. Acompanham as finanças do condomínio em modo leitura e podem comentar (RF-FI-17, RF-FI-24) |
| Proprietário não residente | Dono da unidade que não mora nela, com a unidade alugada ou desocupada. Vota nas assembleias, vê e paga as cobranças de que é responsável e acompanha a unidade: contrato de locação, multas e reclamações validadas contra ela (RN-CD-19) |

**Unidade alugada.** O inquilino é cadastrado com as datas do contrato e passa a ser o morador habilitado, com todas as funções de morador. O proprietário continua votando, responde pelas despesas extraordinárias e é avisado do que acontece com a unidade, sem ver a rotina do inquilino. No fim do contrato, a administradora renova ou encerra o vínculo; sem renovação, a unidade fica desocupada (RN-CD-20 a RN-CD-24).

**Visão por unidade.** O app exibe reservas, visitantes, reuniões, votações e métricas da unidade ativa. Quem tem mais de uma unidade vê um painel separado para cada uma.

**Substituição do síndico.** A administradora ou o próprio síndico registra a substituição; ausência programada tem início e fim. O subsíndico recebe as funções durante a vigência, que termina automaticamente no fim previsto ou antes, com o retorno registrado pelo titular ou desativação por quem tem esse poder. Emergência e vacância seguem a comprovação e a validação independente de RN-CD-12/RN 3.1, sem autoconcessão do beneficiário.

**Como ler as permissões na autogestão.** Nas tarefas operacionais administrativas, a coluna Administradora e os perfis dos RF-AD/RF-FI incluem o responsável local de RN-PL-08. A distribuição aprovada em 17/11/2026 atribui execução ao síndico e ao subsíndico em substituição; o conselho fiscal mantém fiscalização, comentários e exportação, sem edição financeira. Não há delegação por atividade aprovada. Essa equivalência não vale para acesso global a reclamações, julgamento de parte interessada, gestão da plataforma, autovalidação de mandato ou poderes sensíveis sem as salvaguardas aprovadas no registro 06. A capacidade restrita de primeira habilitação do Admin não concede acesso ao conteúdo de gestão, reclamações ou scores nem usa Suporte no Essencial; a condução eleitoral não concede gestão geral ou validação do próprio mandato.

**O que a administradora faz**

- Pré-cadastra moradores, funcionários, síndico e subsíndico, e atende as solicitações de cadastro do síndico.
- Mantém unidades e define o morador habilitado de cada uma; cadastra inquilinos com as datas do contrato de locação e marca unidades desocupadas.
- Registra mudanças de moradores e desligamentos de funcionários.
- Cadastra áreas comuns, regras de reserva, cancelamento e reembolso.
- Cadastra a conta bancária que recebe os pagamentos de reservas e da taxa condominial. Configura a cobrança (valores, vencimento, formas de pagamento), lança cobranças extras e acompanha a inadimplência.
- Registra mandatos de síndico e subsíndico, e contratação ou desligamento de síndico profissional.
- Controla as receitas e despesas do condomínio: lança despesas e receitas avulsas por categoria, acompanha o resumo e a evolução mensal, fecha o mês, estorna lançamentos de meses fechados e exporta para a contabilidade. As receitas de cobrança e de reservas entram sozinhas.
- Configura as regras de reeleição do condomínio.
- Ativa ou desativa a substituição do síndico pelo subsíndico.
- Consulta todas as reclamações, inclusive contra síndico e subsíndico, com a identidade e o score do reclamante e do alvo, e julga os casos previstos em RN-RC-03 e RN-RC-07. Consulta também o score dos funcionários.
- Publica o regimento interno e os termos do condomínio.
- Mantém a lista de pessoas com entrada bloqueada.

**Matriz de permissões**

| Ação | Morador | Síndico (morador) | Síndico profissional | Subsíndico | Limpeza | Portaria | Administradora |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Reservar e cancelar (pagas e gratuitas) | Sim | Sim | — | Sim | — | — | — |
| Cadastrar visitantes avulsos e recorrentes | Sim | Sim | — | Sim | — | — | — |
| Ver lista de visitantes e registrar entrada e saída (também offline) | — | — | — | — | — | Sim | — |
| Registrar encomendas e retiradas | — | — | — | — | — | Sim | — |
| Avisar, editar e cancelar entregas esperadas da unidade | Sim | Sim | — | Sim | — | — | — |
| Ver as entregas esperadas do dia e vinculá-las à encomenda | — | — | — | — | — | Sim | — |
| Consultar reservas do dia e marcar Em andamento | — | — | — | — | — | Sim | — |
| Registrar vistoria e marcar Cumprida ou Não comparecimento (paga ou gratuita) | — | — | — | — | Sim | Sim | — |
| Abrir chamados de limpeza e manutenção | Sim | Sim | Sim | Sim | — | Sim | — |
| Atender e concluir chamados de limpeza (também offline) | — | — | — | — | Sim | — | — |
| Acompanhar chamados de manutenção | — | Sim | Sim | Sim | — | — | — |
| Indicar empresa, mudar status e concluir chamados de manutenção | — | Sim | Sim | Em substituição | — | — | — |
| Avaliar o atendimento dos chamados que abriu | Sim | Sim | — | Sim | — | — | — |
| Consultar avaliações de atendimento por funcionário e empresa | — | Sim | Sim | Em substituição | — | — | Só o agregado |
| Ver as próprias avaliações de atendimento, sem identificar quem avaliou | — | — | — | — | Sim | — | — |
| Ver encomendas com prazo de guarda vencido | — | Sim | Sim | Sim | — | — | — |
| Registrar reclamação contra funcionário ou unidade | Sim | Sim | — | Sim | — | — | — |
| Julgar reclamações | — | Sim, exceto contra si | Sim, exceto contra si | Contra o síndico; todas em substituição, exceto contra si | — | — | Nos casos de RN-RC-03 e RN-RC-07 |
| Ver score do reclamante e do alvo | — | Sim | Sim | Nas reclamações que julga | — | — | Sim |
| Consultar todas as reclamações | — | Sim, exceto contra si | Sim, exceto contra si | Em substituição, exceto contra si | — | — | Sim |
| Recorrer de decisão que tirou seus pontos | Sim | Sim | Sim | Sim | Sim | Sim | — |
| Ver o próprio score e histórico | Sim | Sim | Sim | Sim | Sim | Sim | — |
| Ver score do síndico e nota dos setores | Sim | Sim | Sim | Sim | Sim | Sim | Sim |
| Avaliar funcionários na pesquisa mensal | Sim | Sim | — | Sim | — | — | — |
| Enviar comunicados gerais e individuais | — | Sim | Sim | Em substituição | — | — | — |
| Sugerir comunicado ao síndico | — | — | — | Sim, fora da substituição | — | — | — |
| Responder comunicado individual | Sim | — | — | Sim | Sim | Sim | — |
| Denunciar conteúdo ofensivo | Sim | Sim | Sim | Sim | Sim | Sim | — |
| Convocar reuniões, criar pautas e encerrar votações | — | Sim | Sim | Em substituição | — | — | — |
| Registrar votos presenciais | — | Sim | Sim | Sim | — | — | — |
| Votar ou indicar procurador (proprietário; o inquilino vota como procurador ou nas pautas sem despesa extraordinária) | Sim | Sim | — | Sim | — | — | — |
| Cancelar reserva pelo condomínio com motivo | — | Sim | Sim | Em substituição | — | — | Sim |
| Abrir e encerrar eleição regular | Proprietário designado, sem os demais | RN-VO-13 | RN-VO-13 | Síndico ausente ou cargo vago | — | — | Sim |
| Ativar substituição do síndico | — | Sim | Sim | — | — | — | Sim |
| Solicitar cadastro, alteração ou remoção | — | Sim | Sim | Em substituição | — | — | — |
| Fazer cadastros e configurações | — | Autogestão: RN-PL-08 | Autogestão: RN-PL-08 | Autogestão, em substituição | — | — | Sim |
| Ver lista de entrada bloqueada | — | Sim | Sim | Sim | — | Sim | Sim |
| Ver score dos funcionários | — | Sem administradora | Sem administradora | Sem administradora | — | — | Sim |
| Configurar cobrança e formas de pagamento | — | Autogestão: RN-PL-08 | Autogestão: RN-PL-08 | Autogestão, em substituição | — | — | Sim |
| Ver e pagar cobranças da própria unidade | Responsável financeiro | Responsável financeiro | — | Responsável financeiro | — | — | — |
| Ver painel de inadimplência | — | Sim | Sim | Em substituição | — | — | Sim |
| Solicitar cobrança extra | — | Sim | Sim | Em substituição | — | — | — |
| Lançar receitas e despesas, fechar o mês e estornar lançamentos | — | Autogestão: RN-FI-29 | Autogestão: RN-FI-29 | Autogestão, em substituição | — | — | Sim |
| Ver as finanças do condomínio (resumo, categorias, evolução e lançamentos) | — | Sim | Sim | Em substituição | — | — | Sim |
| Comentar lançamentos e meses das finanças | — | Sim | Sim | Em substituição | — | — | — |
| Exportar as finanças (CSV e PDF) | — | Sim | Sim | Em substituição | — | — | Sim |
| Consultar os nove relatórios gerenciais e exportar formatos de RN-RL-02 | — | — | — | — | — | — | Sim |

**Perfis fora da matriz**

- **Suporte da plataforma:** Suporte da plataforma atua somente no plano Gestão + Suporte, inclusive na condução eleitoral; não recebe acesso ao Essencial nem a reclamações e scores em qualquer plano. No plano Gestão + Suporte, as mesmas permissões da coluna Administradora, exceto julgar reclamações, consultar reclamações, ver scores e acessar os novos relatórios/exportações RF-RL-01 a 11.
- **Conselho fiscal:** sem síndico e subsíndico, conduz a eleição conforme RN-VO-13; isso não concede gestão administrativa geral. Julga reclamações e recursos nos casos das tabelas 5.1 e 5.3 das Regras de Negócio e de RN-RC-14; nessas reclamações, vê identidade e score do reclamante e do alvo e conversa com o alvo. Os membros também são moradores e mantêm as permissões de morador. Em Menu > Finanças do condomínio, veem as finanças em modo leitura (sem valor de cada unidade), comentam e exportam, como o síndico (RF-FI-17, RF-FI-22, RF-FI-24).
- **Admin da plataforma:** atua no painel da plataforma (condomínios, administradoras, planos, acessos de suporte e transições, RF-AD-22 a RF-AD-24) e, como capacidade restrita adicional, verifica identidade, representação e documentos nos casos de RN 3.1 e RN 11.1 (RF-AD-25). Essa capacidade não dá acesso ao conteúdo de gestão, reclamações ou scores, não permite validar o próprio poder e não movimenta dinheiro.
- **Proprietário não residente:** "Votar ou indicar procurador" e "Ver e pagar cobranças da própria unidade" (as de que é responsável financeiro). Também lê comunicados gerais, acompanha o contrato de locação e as multas e reclamações validadas contra a unidade e pede o cadastro, a renovação ou o encerramento do inquilino. Não reserva, não abre chamados, não reclama, não avalia funcionários e não vê a rotina do inquilino (RN-CD-19).
- **Julgador de reclamação:** quem julga, seja quem for, pode iniciar a conversa com o alvo (RN-CO-04), mesmo sem permissão para enviar comunicados.

## 4. Requisitos funcionais

São 155 requisitos em 14 módulos (154 do MVP e 1 da versão 2, RF-FI-14), cada um com ID para histórias de usuário, tarefas e testes. RF-AD-22 a RF-AD-25 foram acrescentados em 17/11/2026 (RM-08) para dar ID testável ao painel da plataforma. RF-AC-09 foi acrescentado em 24/11/2026 (troca de senha com sessão aberta).

### 4.1 Acesso e conta

| ID | Requisito | Perfil | Detalhe |
| --- | --- | --- | --- |
| RF-AC-01 | No primeiro acesso, enviar código ao e-mail pré-cadastrado; validado, o usuário cria a senha | Todos | Código de 6 dígitos, válido por 15 min, até 5 tentativas por código; depois de 10 códigos errados em 24 h para o mesmo e-mail, pedido e uso de código pausados por 24 h (SEG-04); reenvio após 60 s; mesma mensagem para e-mail cadastrado ou não; senha com no mínimo 8 caracteres |
| RF-AC-02 | Aceitar termos de uso, política de privacidade e regimento do condomínio | Todos | Versão e data do aceite guardadas; novo aceite quando mudarem |
| RF-AC-03 | Recuperar senha por e-mail | Todos | Mesmo fluxo do código de primeiro acesso, inclusive o limite de tentativas e a pausa de 24 h (RF-AC-01, SEG-04) |
| RF-AC-04 | Escolher a unidade ativa; painéis e métricas separados por unidade | Quem tem mais de uma unidade | Seletor no topo da tela inicial |
| RF-AC-05 | Alternar tema claro e escuro | Todos | Opções "Igual ao aparelho" (padrão), "Claro" e "Escuro"; a escolha fica salva |
| RF-AC-06 | Acessar o app pelo navegador (versão web) | Administradora, Suporte, Síndico | Mesmo código do app, via React Native Web |
| RF-AC-07 | Exibir a página "Como funciona" com as regras de score, reclamações e recursos, aceita junto com o regimento | Todos | Texto revisado pelo parecer jurídico (SEG-16); sempre acessível no menu |
| RF-AC-08 | Onboarding guiado no primeiro acesso, por perfil | Todos | 3 a 5 telas mostrando as tarefas principais do perfil; pode ser pulado e revisto depois |
| RF-AC-09 | Trocar a senha com a sessão aberta | Todos | Informa a senha atual e a nova (mínimo de 8 caracteres); encerra as outras sessões e mantém a atual; senha atual errada conta para a pausa de 15 min após 5 erros seguidos (SEG-04); app e web |

### 4.2 Administração do condomínio

| ID | Requisito | Perfil | Detalhe |
| --- | --- | --- | --- |
| RF-AD-01 | Pré-cadastrar moradores, funcionários, síndico e subsíndico | Administradora, Suporte | Individual ou por planilha; durante a carência da locação não se pré-cadastra outro morador responsável na unidade; não se pré-cadastra dependente de proprietário que não reside na unidade (RN-CD-19, RN-CD-21); convite de primeiro acesso só a quem ainda não ativou a conta (RN-CD-01) |
| RF-AD-02 | Solicitar cadastro, alteração ou remoção de moradores e funcionários | Síndico | Fila com status: pendente, concluída, recusada |
| RF-AD-03 | Atender ou recusar solicitação, com motivo | Administradora, Suporte | Síndico notificado do resultado |
| RF-AD-04 | Definir o morador habilitado de cada unidade | Administradora | Um por unidade; trocas registradas com data |
| RF-AD-05 | Registrar mudança de morador | Administradora | Acesso desativado, histórico mantido, reservas futuras e visitas recorrentes canceladas; data de saída futura é recusada, sem agendamento; a mudança de inquilino corta o acesso dele e dos dependentes na hora, sem carência; a mudança de inquilino também encerra o contrato, na data da saída, ou na do vencimento se ele veio antes; saída anterior ao início do contrato é recusada; motivo opcional em lista fechada (RN-CD-07) |
| RF-AD-06 | Cadastrar e desligar funcionários, próprios ou terceirizados | Administradora | Campo "empresa" para terceirizados; chamados abertos voltam à fila do setor; desligamento com data futura é recusado; motivo do desligamento opcional em lista fechada; desligado pode ser recadastrado, com o registro antigo no histórico (RN-CD-08) |
| RF-AD-07 | Cadastrar áreas comuns como pagas ou gratuitas, com regras | Administradora | Herança de regras: padrão da plataforma → condomínio → área |
| RF-AD-08 | Cadastrar a conta bancária que recebe pagamentos de reservas e da taxa condominial | Administradora | CNPJ do condomínio recomendado; conta de pessoa física exige aceite de termos específicos; troca na autogestão exige dupla aprovação independente conforme RN-PG-01, sem segundo representante aguarda |
| RF-AD-09 | Registrar mandatos de síndico e subsíndico | Administradora | Bloqueia síndico e subsíndico da mesma unidade; validação de representação, mandato e exceções conforme RN 3.1/RN-VO-15; posse marcada do próximo síndico só se o mandato atual terminar até a posse (RN-VO-15) |
| RF-AD-10 | Configurar regras de reeleição do síndico morador | Administradora | Padrão: reeleição permitida, como na lei |
| RF-AD-11 | Registrar contratação, recontratação ou desligamento de síndico profissional | Administradora | Sem regra de reeleição |
| RF-AD-12 | Encerrar mandato antes do prazo (renúncia ou destituição) | Administradora | O subsíndico assume até a nova eleição, com administradora na hora e até começar um novo mandato, inclusive no desligamento do síndico profissional; data de encerramento futura é recusada; encerrar um mandato que ainda não começou o cancela, sem o subsíndico assumir (RN-CD-13, RN-VO-15) |
| RF-AD-13 | Ativar e desativar a substituição do síndico pelo subsíndico | Administradora, Síndico; exceções verificadas conforme RN-CD-12/RN 3.1 | Ausência programada com início/fim; ativação na vigência e término automático no fim previsto ou antecipado por retorno registrado/desativação autorizada; emergência e vacância documentadas e validadas sem autoconcessão; histórico auditado; motivo da substituição opcional em lista fechada; início de hoje em diante, sem dia anterior (RN-CD-12) |
| RF-AD-14 | Cadastrar empresas de manutenção | Administradora, Síndico | Nome, serviço e telefone; sem login |
| RF-AD-15 | Manter lista de pessoas com entrada bloqueada | Administradora | Nome, documento e motivo |
| RF-AD-16 | Contar solicitações de suporte por mês | Sistema | Plano Gestão + Suporte: franquia mensal de 10 (até 150 unidades), 25 (151 a 300) ou 50 (301 a 600), sob consulta acima de 600; excedente cobrado a R$ 15 por solicitação. Pendentes contam para o aviso e a confirmação de excedente; consumo e custo, só as atendidas |
| RF-AD-17 | Cadastrar blocos (torres ou quadras) e portarias | Administradora, Suporte | Cada portaria atende todos os blocos ou só os escolhidos; quando há blocos, cada unidade é vinculada a um bloco; sem blocos (por exemplo, torre única), a unidade fica sem bloco |
| RF-AD-18 | Cadastrar o inquilino com as datas de início e fim do contrato de locação | Administradora, Suporte | O inquilino vira morador habilitado e o proprietário passa a não residente; sem data de fim, prazo indeterminado; dependentes vinculados ao inquilino (RN-CD-20); contrato anterior vencido e não encerrado não bloqueia o cadastro: é encerrado com a data em que venceu (RN-CD-21); início futuro e fim já passado são recusados; até 20 pessoas por contrato (RN-CD-20); convite de primeiro acesso ao inquilino e aos dependentes sem conta ativada (RN-CD-01) |
| RF-AD-19 | Pedir o cadastro, a renovação ou o encerramento do inquilino | Proprietário não residente | Mesma fila de RF-AD-02; conta como solicitação no Gestão + Suporte (RN-CD-23) |
| RF-AD-20 | Avisar o fim do contrato e desativar o inquilino sem renovação | Sistema | Aviso 30 dias antes; desativação 7 dias após o fim; a unidade fica desocupada; o encerramento não aceita data futura, e o inquilino e os dependentes entram até o fim do 7º dia após o encerramento ou o fim do contrato, o que vier primeiro, no fuso do condomínio; a carência termina antes se houver desocupação, novo contrato ou retorno do proprietário; renovação só até o fim da carência, depois cadastra-se contrato novo; contrato encerrado não se renova, nem na carência; nova data de fim no passado é recusada (RN-CD-21); motivo do encerramento opcional em lista fechada |
| RF-AD-21 | Marcar a unidade como desocupada | Administradora, Suporte | Sem morador habilitado; o proprietário vota e paga tudo; sem reservas, visitantes nem chamados (RN-CD-24); contrato vencido não precisa ser encerrado antes (RN-CD-21) |
| RF-AD-22 | Cadastrar condomínios e administradoras, com plano e modalidade de gestão | Admin da plataforma | Modalidade: com administradora, autogestão no Essencial ou Gestão + Suporte; uma administradora pode atender vários condomínios; faixa pela quantidade de unidades (RN-PL-01); franquia segue RF-AD-16; sem acesso ao conteúdo de gestão do condomínio (RN-PL-09). CNPJ obrigatório e único para condomínio e administradora |
| RF-AD-23 | Registrar a mudança de plano ou de modalidade com transição assistida | Admin da plataforma | Verifica a autoridade solicitante e a representação de quem assume; registra vigência e transferência de filas, arquivos e histórico; revoga acessos antigos na efetivação; é imediata e também troca a administradora sem mudar a modalidade; registra quem pediu e a representação verificada em listas fechadas; a gestão competente valida a entrega das pendências (sem operação no RM-22); vigência de acesso separada da comercial; sem autoridade habilitada, recuperar antes por RF-AD-25 (RN-PL-06, RN 11.1) |
| RF-AD-24 | Conceder e revogar acesso de suporte a um condomínio | Admin da plataforma | Só no Gestão + Suporte; cada acesso registrado; concessão pelo e-mail exato; o suporte só opera com acesso aberto e perde o acesso na efetivação da transição que o tira do Gestão + Suporte (RN-CD-16, RN-PL-02, RN-PL-06) |
| RF-AD-25 | Verificar identidade, representação e documentos em capacidade restrita | Admin da plataforma | Primeira habilitação na autogestão sem autoridade habilitada, exceções de mandato sem representante elegível, emergência ou vacância sem representantes suficientes, recuperação e transição; documentos por evento; insuficiência pede complementação, sem poder provisório; recusa motivada e contestação com revisão independente; verificador envolvido passa a outro ou o pedido aguarda; sem acesso a gestão, reclamações ou scores nem Suporte no Essencial; dados fictícios até nomear o operador (RN-CD-01, RN-CD-12, RN-VO-15, RN 3.1). Nesta fase: contestação só de pedido recusado, uma vez; renúncia ou destituição, vacância e emergência só na autogestão; recuperação recusada com mandato vigente da mesma função |

### 4.3 Reservas

| ID | Requisito | Perfil | Detalhe |
| --- | --- | --- | --- |
| RF-RE-01 | Ver disponibilidade das áreas em calendário | Morador | Horário reservado aparece como "ocupado", sem nome ou unidade; cada estado identificado por texto, não só por cor |
| RF-RE-02 | Fazer reserva gratuita | Morador | Confirmação imediata se as regras forem cumpridas; na confirmação, sugere montar a lista de visitantes quando a reserva é futura e ainda não tem lista, inclusive na paga depois da aprovação do pagamento (RN-RE-12) |
| RF-RE-03 | Fazer reserva paga | Morador | Horário bloqueado até o fim do prazo de pagamento |
| RF-RE-04 | Cancelar com reembolso com antecedência ≥12h, inclusive igualdade | Morador | Prazo configurável; condomínio cancela conforme RN-CA-05, inclusive Aguardando pagamento, com motivo e auditoria |
| RF-RE-05 | Cancelar sem reembolso depois do prazo | Morador | Libera a área para outros moradores |
| RF-RE-06 | Bloquear reservas gratuitas para a pessoa com score baixo naquela unidade | Sistema | Áreas gratuitas aparecem indisponíveis para ela pela unidade ativa; outras pessoas e outros vínculos de unidade não são bloqueados (RN-SC-09, RN-SC-10) |
| RF-RE-07 | Configurar prazos, antecedência, limites e valores | Administradora | Por condomínio e por área |
| RF-RE-08 | Consultar reservas do dia e acompanhar o uso; registrar vistoria e conclusão | Portaria; Limpeza na vistoria | Portaria vê área, horário, unidade e estado, sem dados financeiros; marca Em andamento ao constatar uso a partir do início. Ao fim do uso, portaria ou limpeza registra checklist/fotos e Cumprida; dano vira reclamação contra unidade. Não exige marcação prévia Em andamento nem libera antes o intervalo reservado; ações exigem internet (RN-RE-09, RN-RE-13) |
| RF-RE-09 | Registrar Não comparecimento em reserva paga ou gratuita na vistoria | Limpeza, Portaria | Após o término do horário; só faltas gratuitas entram na contagem e penalidade de RN-RE-10. Paga não usada não gera penalidade nem reembolso automático |
| RF-RE-10 | Enviar lembrete de reserva por push, com atalho para ver e cancelar | Sistema | Só reserva confirmada, 24h antes do início (parâmetro de 1 a 72h por condomínio); se esse horário cair entre 00:00 e 08:59 no fuso do condomínio, o push é antecipado para as 21:00 da noite anterior, nunca adiado; reserva confirmada depois do horário de envio não recebe lembrete; o morador pode desligar nas preferências de notificação; o cancelamento segue as regras de RN-CA-01 a RN-CA-03, sem perda de pontos (RN-RE-14) |

### 4.4 Pagamentos

| ID | Requisito | Perfil | Detalhe |
| --- | --- | --- | --- |
| RF-PG-01 | Pagar reserva por Pix ou cartão no app | Morador | Pix como opção principal |
| RF-PG-02 | Repassar o valor à conta bancária do condomínio | Sistema | Subconta ou split do gateway |
| RF-PG-03 | Reembolsar automaticamente cancelamentos dentro do prazo | Sistema | Pix em até 2 dias úteis; cartão estornado pela operadora |
| RF-PG-04 | Emitir comprovante de pagamento e de reembolso | Sistema | Por e-mail e no histórico |

### 4.5 Visitantes

| ID | Requisito | Perfil | Detalhe |
| --- | --- | --- | --- |
| RF-VI-01 | Cadastrar visitante avulso a qualquer momento antes da chegada | Morador | Nome obrigatório, documento opcional, data da visita (padrão: hoje); aparece na portaria em tempo real; sem entrada até o fim do dia, fica "não compareceu" |
| RF-VI-02 | Cadastrar visitante recorrente com dias da semana | Morador | Faixa de horário e data de término opcionais |
| RF-VI-03 | Editar ou cancelar visitantes | Morador | Atualiza a portaria na hora |
| RF-VI-04 | Ver a lista de visitantes em tempo real | Portaria | Busca por nome, unidade e bloco; filtro "esperados hoje"; cada portaria vê os blocos que atende |
| RF-VI-05 | Consultar a lista do dia sem internet, com a hora da última sincronização | Portaria | Cópia salva no aparelho |
| RF-VI-06 | Registrar entrada e saída, também sem internet | Portaria | Registros offline sincronizam ao voltar a conexão |
| RF-VI-07 | Registrar entrada de visitante não cadastrado, autorizado pelo morador por interfone | Portaria | Status "autorizado por interfone" |
| RF-VI-08 | Encerrar a visita com status "saída não registrada" 24h após a entrada | Sistema | Sem horário de saída |
| RF-VI-09 | Alertar a portaria quando o visitante estiver na lista de bloqueio | Sistema | Alerta na busca e no registro de entrada |
| RF-VI-10 | Notificar o morador da entrada do visitante | Sistema | Push |
| RF-VI-11 | Avisar o porteiro de divergência ao sincronizar e exigir confirmação por interfone com o morador que cadastrou o visitante | Sistema, Portaria | Ex.: entrada registrada offline de visitante cancelado pelo morador; o aviso só fecha após a confirmação |
| RF-VI-12 | Modo de treinamento da portaria, com visitantes e encomendas fictícios | Portaria | Não afeta dados reais; usado no treinamento da implantação e de novos porteiros |
| RF-VI-13 | Cadastrar hóspede de temporada em unidade desocupada | Proprietário não residente | Só se o condomínio permitir (desligado por padrão); data de entrada e de saída; marcado na portaria como "hóspede de temporada" (RN-VI-10) |
| RF-VI-14 | Montar lista de visitantes | Morador | Pessoas adicionadas e removidas na mesma tela, com data, horário e local preenchidos uma vez; colar vários nomes; recentes e frequentes com um toque; salvar a lista para reutilizar; limite de pessoas por lista e aviso de capacidade da área; origem opcional (ex.: reserva, com data e local pré-preenchidos); cada pessoa vira visitante avulso (RN-VI-11 a RN-VI-16) |
| RF-VI-15 | Ver as pessoas de uma lista agrupadas e dar entrada individual | Portaria | Nome da lista, unidade e contador "N pessoas, M chegaram"; entrada e saída por pessoa; o morador recebe o aviso agrupado (RN-VI-17) |

### 4.6 Encomendas

| ID | Requisito | Perfil | Detalhe |
| --- | --- | --- | --- |
| RF-EN-01 | Registrar encomenda recebida | Portaria | Unidade, remetente e foto opcional da etiqueta |
| RF-EN-02 | Notificar o morador | Sistema | Push imediato |
| RF-EN-03 | Registrar retirada e quem retirou | Portaria | — |
| RF-EN-04 | Lembrar o morador de retirar | Sistema | Lembretes em 3 e 7 dias; prazo final de guarda de 30 dias (configurável) |
| RF-EN-05 | Listar encomendas com prazo de guarda vencido e marcar a devolução | Síndico, Subsíndico | O subsíndico só vê, exceto na substituição (RN-EN-04) |
| RF-EN-06 | Avisar uma entrega esperada | Morador, Síndico morador, Subsíndico | Data esperada obrigatória; descrição, faixa de horário e origem opcionais; limite por unidade; iFood/entregador é só aviso à portaria, sem registro de encomenda (RN-EN-07, RN-EN-08, RN-EN-12) |
| RF-EN-07 | Ver as entregas esperadas do dia e vinculá-las ao registrar a encomenda | Portaria | "Esperadas hoje" por faixa de horário; sugestão automática do vínculo por unidade e origem; o morador recebe o push normal da encomenda; a entrega esperada não autoriza nem é exigida (RN-EN-10, RN-EN-11) |
| RF-EN-08 | Editar, cancelar e reagendar entregas esperadas; marcar "Não chegou" | Morador, Síndico morador, Subsíndico, Sistema | Rotina diária à meia-noite; reagendar volta a "Esperada" (RN-EN-09, RN-EN-13) |

### 4.7 Chamados

| ID | Requisito | Perfil | Detalhe |
| --- | --- | --- | --- |
| RF-CH-01 | Abrir chamado de limpeza ou manutenção, com foto | Morador, Síndico, Portaria | Categorias por tipo (ex.: piscina, jardim, ar-condicionado) |
| RF-CH-02 | Ver e concluir chamados de limpeza | Limpeza | Fotos opcionais do serviço feito, até 5 (RN-CH-14) |
| RF-CH-03 | Consultar e concluir chamados de limpeza sem internet | Limpeza | Conclusões sincronizam ao voltar a conexão; no mesmo ciclo, vale o menor horário registrado pelo celular, mesmo se enviado depois, com histórico e aviso da correção (RN-CH-04) |
| RF-CH-04 | Acompanhar chamados de manutenção, indicar a empresa e concluir | Síndico; Subsíndico só acompanha, exceto na substituição | Status: aberto, orçamento, agendado, concluído; fotos opcionais do serviço na conclusão (RN-CH-14); Reaberto exige triagem para Orçamento ou Agendado |
| RF-CH-05 | Acompanhar o status, ver as fotos do serviço concluído e reabrir em até 48h | Quem abriu | Notificação na conclusão, que convida a avaliar o atendimento (RF-CH-08) |
| RF-CH-06 | Classificar a urgência ao abrir o chamado (alta, média ou leve), ver a urgência em cores nas listas e no detalhe, e ver as listas em ordem de urgência (abertos antes dos concluídos; empate, o mais antigo primeiro) | Quem abre; todos os que veem o chamado | Obrigatória; textos de ajuda com exemplos no formulário; alta em vermelho, média em amarelo e leve em verde, sempre com texto; ordem na exibição (RN-CH-13) |
| RF-CH-07 | Ajustar a urgência de um chamado já aberto | Síndico; Subsíndico só na substituição | Fica registrado (quem, quando, de/para) e quem abriu é avisado |
| RF-CH-08 | Avaliar o atendimento de um chamado concluído, com 1 a 5 estrelas e comentário opcional, informando se viu as fotos ou conferiu pessoalmente | Quem abriu (morador, síndico morador, subsíndico) | Até 7 dias após a conclusão, uma avaliação por conclusão, sem edição; lembrete único às 09:00 locais do dia seguinte ao fim das 24h após a conclusão. Correção tardia offline preserva avaliação superada somente no histórico e permite avaliar a conclusão efetiva, sem transferir nota entre funcionários (RN-CH-15 a RN-CH-17) |
| RF-CH-09 | Oferecer reabrir o chamado após avaliação baixa (1 ou 2 estrelas) e avisar o síndico | Sistema | Não reabre sozinho; reabrir segue as 48h de RN-CH-07; o aviso nunca vai ao funcionário (RN-CH-18) |
| RF-CH-10 | Consultar as avaliações do atendimento, agregadas por funcionário de limpeza e por empresa de manutenção | Síndico (Subsíndico na substituição); Administradora só o agregado | Média, quantidade e distribuição por estrelas; comentário só no detalhe do chamado, para o síndico (RN-CH-19) |
| RF-CH-11 | Ver as próprias avaliações recebidas, com média, distribuição e comentários anônimos | Funcionário | Só com 3 ou mais avaliações; sem unidade, morador, chamado nem local; sem efeito no score (RN-CH-20, RN-CH-21) |

### 4.8 Reclamações e score

| ID | Requisito | Perfil | Detalhe |
| --- | --- | --- | --- |
| RF-RS-01 | Registrar reclamação identificada contra um funcionário, uma unidade, o síndico ou o subsíndico | Morador | Um alvo por reclamação, do mesmo condomínio; categoria, descrição, data e foto opcional |
| RF-RS-02 | Classificar por categoria com gravidade padrão | Sistema | Categorias e gravidade nas Regras de Negócio, 5.4 |
| RF-RS-03 | Painel de reclamações com o score do reclamante e do alvo | Julgador (síndico, subsíndico, administradora ou conselho fiscal) | Ordenar por data e por score |
| RF-RS-04 | Encaminhar reclamações contra o síndico ao subsíndico, e contra o subsíndico ao síndico | Sistema | Automático |
| RF-RS-05 | Conversar com o alvo antes da decisão | Julgador | Comunicado individual vinculado à reclamação; decisão liberada com a resposta do alvo ou após 5 dias sem resposta (RN-RC-04) |
| RF-RS-06 | Validar ou negar; ao negar, informar o motivo | Julgador | Lista de motivos + texto livre |
| RF-RS-07 | Notificar o alvo sem revelar quem reclamou | Sistema | Na abertura e na decisão |
| RF-RS-08 | Aplicar pontos ao alvo ou ao reclamante conforme a decisão | Sistema | Ver Regras de Negócio, 4.1 |
| RF-RS-09 | Recorrer uma vez, em até 7 dias, de decisão que tirou pontos | Quem perdeu pontos | Ver RN-RC-07 |
| RF-RS-10 | Recuperar +5 pontos a cada 2 meses de regularidade, até 100 | Sistema | Rotina diária; reclamação validada ou penalidade por reclamação falsa reinicia o período |
| RF-RS-11 | Ver o próprio score e o histórico de ganhos e perdas | Quem tem score | Morador: saldo, histórico e recuperação do vínculo da unidade ativa, com identificação da unidade; cada novo vínculo começa em 100. Funcionário e síndico profissional sem unidade: score individual por condomínio (RN-SC-13, RN-SC-14) |
| RF-RS-12 | Ver o score do síndico e a nota de cada setor | Todos | Tela "Transparência"; síndico morador mostra o score da unidade vinculada ao mandato, sem juntar os outros imóveis; profissional sem unidade mostra o funcional do condomínio (RN-SC-02) |
| RF-RS-13 | Consultar todas as reclamações, com identidade e score do reclamante e do alvo | Administradora | Inclusive contra síndico e subsíndico |
| RF-RS-14 | Filtrar palavras ofensivas e denunciar conteúdo | Todos | Destinatário de RN-RC-13 revisa projeção protegida e encerra sem ação ou oculta com motivo/histórico, sem score automático |
| RF-RS-15 | Avisar o proprietário não residente de reclamação validada contra a unidade | Sistema | Categoria, data, decisão e multa; sem a conversa e sem quem reclamou (RN-RC-16) |
| RF-RS-16 | Mostrar o semáforo do prazo de decisão nas reclamações aguardando decisão | Quem reclamou; julgador | Verde (no prazo), amarelo (últimos 25% do prazo) e vermelho (esgotado), sempre com texto; na lista e no detalhe; sem semáforo em reclamação pendente ou já decidida (RN-RC-17 a RN-RC-19) |

### 4.9 Comunicação

| ID | Requisito | Perfil | Detalhe |
| --- | --- | --- | --- |
| RF-CO-01 | Enviar comunicado geral por público (moradores, funcionários, todos) | Síndico | Confirmação de leitura |
| RF-CO-02 | Enviar comunicado individual com resposta | Síndico | Conversa registrada no histórico |
| RF-CO-03 | Responder comunicado individual | Destinatário | Síndico notificado da resposta |
| RF-CO-04 | Sugerir comunicado ao síndico | Subsíndico | O síndico revisa, edita e envia, ou descarta; o subsíndico é avisado (RN-CO-05) |

### 4.10 Reuniões, votações e eleições

| ID | Requisito | Perfil | Detalhe |
| --- | --- | --- | --- |
| RF-VO-01 | Convocar reunião com data, local e pautas | Síndico | Cada pauta é informativa ou com votação; opções e quórum definidos pelo síndico |
| RF-VO-02 | Votar em cada pauta, um voto por unidade | Proprietário | O voto vale pela unidade inteira; votação aberta da convocação até o encerramento da reunião (RN-VO-01) |
| RF-VO-03 | Indicar procurador para uma votação | Proprietário | Antes de a unidade votar; procurador é usuário do mesmo condomínio (pode ser o inquilino) e representa no máximo 1 unidade além das suas |
| RF-VO-04 | Registrar votos presenciais por unidade | Síndico, Subsíndico | Junto com a ata; o subsíndico registra nas reuniões convocadas pelo síndico |
| RF-VO-05 | Abrir eleição de síndico e subsíndico com candidaturas | Síndico; na ausência/vacância, subsíndico; sem ambos, conselho; sem todos, proprietário designado; administradora vinculada também; suporte autorizado também, somente no Gestão + Suporte | RN-VO-13, em qualquer plano; proprietário designado até 30 dias com prorrogação validada e revogação; conselho representa-se por eleição; auditoria, voto secreto e resultado só após encerramento |
| RF-VO-06 | Bloquear candidaturas inelegíveis | Sistema | Mesma unidade do outro cargo; reeleição conforme a configuração do condomínio |
| RF-VO-07 | Exibir resultado só após o encerramento | Todos | Voto secreto; contagem por opção |
| RF-VO-08 | Abrir segundo turno em caso de empate | Sistema | Entre os empatados em até 7 dias; segundo empate/sem elegível é inconclusivo, sem vencedor automático |
| RF-VO-09 | Anexar ata e lista de presença | Síndico | PDF anexado à reunião |
| RF-VO-10 | Marcar cada pauta com votação como "envolve despesa extraordinária" ou não | Síndico | Padrão: envolve (RN-VO-18) |
| RF-VO-11 | Votar pela unidade alugada nas pautas sem despesa extraordinária | Inquilino (morador habilitado) | Vale se o proprietário não votar até o encerramento; o voto do proprietário substitui o do inquilino, que é avisado (RN-VO-18) |

### 4.11 Pesquisa mensal

| ID | Requisito | Perfil | Detalhe |
| --- | --- | --- | --- |
| RF-PE-01 | Avaliar cada funcionário ativo no mês com 1 a 5 estrelas | Morador | Opcional; pode pular quem não conhece; comentário opcional |
| RF-PE-02 | Ajustar o score do funcionário pela média mensal | Sistema | Ver RN-PE-05 |
| RF-PE-03 | Calcular a nota do setor como média das notas dos funcionários | Sistema | Fechamento no último dia do mês |
| RF-PE-04 | Exibir a nota do setor a todos quando ele tiver 2 ou mais funcionários avaliados | Sistema | Notas individuais visíveis só ao próprio funcionário |

### 4.12 Notificações e LGPD

| ID | Requisito | Perfil | Detalhe |
| --- | --- | --- | --- |
| RF-NO-01 | Push para visitante, encomenda, reserva, chamado, comunicado, votação e reclamação | Todos | O usuário escolhe quais receber, exceto as obrigatórias |
| RF-LG-01 | Pedir cópia dos próprios dados | Todos | Envio por e-mail em até 15 dias |
| RF-LG-02 | Pedir exclusão da conta | Todos | Procedimento definido automatizado e exceções assistidas por operador ainda a definir; retenção por finalidade; votos/reclamações sem identificação |

### 4.13 Cobrança condominial e finanças do condomínio

| ID | Requisito | Perfil | Detalhe |
| --- | --- | --- | --- |
| RF-FI-01 | Ativar ou desativar o módulo de cobrança no condomínio | Administradora, Suporte | Opcional: quem usa o sistema da própria administradora pode deixar desligado |
| RF-FI-02 | Escolher as formas de pagamento aceitas: boleto (com QR Code Pix), Pix e cartão de crédito | Administradora, Suporte | Ao menos uma forma ativa |
| RF-FI-03 | Definir o valor da taxa de cada unidade e o dia de vencimento | Administradora, Suporte | Valor fixo ou por fração ideal; vencimento padrão no dia 10 |
| RF-FI-04 | Definir o responsável financeiro de cada unidade, um para as despesas ordinárias e outro para as extraordinárias | Administradora, Suporte | Padrão: morador habilitado nas duas; na unidade alugada, inquilino nas ordinárias e proprietário nas extraordinárias; na desocupada, proprietário nas duas (RN-FI-03) |
| RF-FI-05 | Gerar as cobranças mensais automaticamente | Sistema | 15 dias antes do vencimento |
| RF-FI-06 | Lançar cobranças extras (rateio, fundo de reserva, multa por infração) | Administradora, Suporte | Para uma, várias ou todas as unidades; o síndico solicita |
| RF-FI-07 | Emitir boleto registrado com QR Code Pix, Pix e pagamento por cartão | Sistema | Pelo gateway; segunda via sempre com valor atualizado |
| RF-FI-08 | Ver as cobranças da unidade, pagar no app e baixar comprovantes | Responsável financeiro | Histórico completo da unidade |
| RF-FI-09 | Dar baixa automática quando o pagamento é confirmado | Sistema | Confirmação por webhook do gateway. Após vencimento é Paga com atraso pelo instante efetivo, mesmo antes da rotina; Cancelada recebe registro/pendência sem reativação (RN-FI-13). |
| RF-FI-10 | Registrar pagamento feito fora do app | Administradora, Suporte | Com comprovante anexado e motivo |
| RF-FI-11 | Lembrar o responsável antes e depois do vencimento | Sistema | 5 dias antes, no dia, 1 e 7 dias depois |
| RF-FI-12 | Calcular multa e juros por atraso | Sistema | Padrão: multa de 2% e juros de 1% ao mês, proporcionais aos dias |
| RF-FI-13 | Painel de inadimplência | Administradora, Síndico | Unidades em atraso, valor e dias de atraso |
| RF-FI-14 | Negociar débitos em parcelas (acordo) | Administradora, Suporte | Entrega na versão 2 |
| RF-FI-15 | Exportar cobranças e pagamentos | Administradora | CSV para a contabilidade |
| RF-FI-16 | Classificar cada cobrança como ordinária ou extraordinária | Administradora, Suporte, Sistema | Taxa mensal é ordinária; fundo de reserva e obras vêm como extraordinárias; multa por infração vai a quem paga as ordinárias, com aviso ao proprietário (RN-FI-20) |
| RF-FI-17 | Painel financeiro do condomínio: resumo do mês (receitas, despesas, saldo e comparação com o mês anterior), despesas por categoria e evolução de 6 ou 12 meses | Administradora, Suporte, Síndico, Conselho fiscal | Conselho fiscal sempre em leitura; síndico e sub em substituição só leem com administradora/Gestão + Suporte e executam na autogestão RN-PL-08, conforme AG-01 A aprovada em 17/11/2026; gráficos sempre com tabela equivalente (RN-FI-21, RN-FI-29) |
| RF-FI-18 | Lançar como receita, sozinho, o que o condomínio recebe pelo app: cobranças pagas (taxa, fundo de reserva, extras, multas e juros) e reservas pagas | Sistema | Pela data do pagamento confirmado; nunca digitado de novo; taxas do gateway entram como despesa (RN-FI-22, RN-FI-23) |
| RF-FI-19 | Registrar despesa ou receita avulsa com data, categoria, valor, fornecedor ou origem, descrição e comprovante opcional | Administradora, Suporte | Categorias de despesa fixas; receita avulsa só como "Outras receitas" (com o módulo de cobrança desligado, também "Taxa condominial" e "Fundo de reserva"); valor maior que zero; data até hoje e em mês aberto (RN-FI-24, RN-FI-25) |
| RF-FI-20 | Repetir todo mês um lançamento marcado como recorrente | Sistema | Valor fixo (honorários, seguro, aluguel de antena); contas variáveis são digitadas todo mês (RN-FI-26) |
| RF-FI-21 | Filtrar os lançamentos por período, categoria, tipo e texto | Administradora, Suporte, Síndico, Conselho fiscal | Período: um mês, 3, 6 ou 12 meses; os totais acompanham o filtro |
| RF-FI-22 | Exportar o resumo e os lançamentos filtrados em CSV e PDF | Administradora, Suporte, Síndico, Conselho fiscal | Processamento assíncrono, acompanhamento e arquivo privado; CSV para a contabilidade; PDF com resumo, categorias e lançamentos; sem dados de unidade (RN-FI-30) |
| RF-FI-23 | Fechar o mês e estornar lançamentos de mês fechado | Administradora, Suporte, Sistema | Fechamento no dia configurado do mês seguinte ou antes, pela administradora; mês fechado não edita, só estorna, com motivo e registro (RN-FI-27, RN-FI-28) |
| RF-FI-24 | Comentar um lançamento ou o mês, inclusive depois do fechamento | Síndico, Subsíndico em substituição, Conselho fiscal | A administradora é avisada; o comentário não altera valores nem aprova o mês (RN-FI-31) |

### 4.14 Relatórios gerenciais e exportações — MVP

Decisão do Pedro em 14/11/2026: antecipar relatórios para o MVP e alinhar produto, design, protótipo e contratos. O catálogo abaixo é exclusivo da administradora vinculada ao condomínio. Não amplia acesso de suporte, síndico, subsíndico, conselho ou autogestão; permanecem suas consultas e exportações anteriores.

| ID | Requisito | Perfil | Critério |
| --- | --- | --- | --- |
| RF-RL-01 | Consultar financeiro do condomínio | Administradora | Resumo, receitas/despesas, categorias, evolução e lançamentos; sem unidade, responsável financeiro ou dados pessoais além do fornecedor; filtros em RN-RL-02 |
| RF-RL-02 | Consultar cobranças e pagamentos | Administradora | Unidade, competência, natureza, vencimento, estado, valor e pagamento confirmado; sem CPF, e-mail ou telefone; filtros em RN-RL-02 |
| RF-RL-03 | Consultar inadimplência | Administradora | Unidade, total devido, vencimento e dias de atraso; gráficos somente agregados; filtros em RN-RL-02 |
| RF-RL-04 | Consultar unidades, ocupação e locação | Administradora | Bloco/unidade, ocupação, tipo e vigência do contrato; sem moradores, documentos ou anexos; filtros em RN-RL-02 |
| RF-RL-05 | Consultar funcionários e empresas | Administradora | Nome, setor/serviço, vínculo, empresa e situação; sem salário, documentos, score ou notas de pesquisa; filtros em RN-RL-02 |
| RF-RL-06 | Consultar solicitações administrativas | Administradora | Identificador, tipo, datas, estado e tempo de tramitação; sem texto ou anexos privados; filtros em RN-RL-02 |
| RF-RL-07 | Consultar avaliações de atendimento | Administradora | Média, quantidade e distribuição por funcionário/empresa conforme RN-CH-19; sem comentário, avaliador, unidade, chamado ou local; filtros em RN-RL-02 |
| RF-RL-08 | Consultar reclamações gerenciais | Administradora | Quantidades por categoria, estado e prazo; sem pessoa, unidade, score, relato, conversa ou foto; filtros em RN-RL-02 |
| RF-RL-09 | Consultar reservas gerenciais | Administradora | Quantidades por área, estado e uso; valores agregados; sem pessoa, unidade ou rotina individual; filtros em RN-RL-02 |
| RF-RL-10 | Exportar os relatórios no formato permitido | Administradora | PDF/CSV/XLSX para tabelas; PNG/SVG só para gráficos agregados habilitados no catálogo; mesmos filtros e proteção da tela (RN-RL-04/05) |
| RF-RL-11 | Acompanhar exportações e baixar arquivo privado | Administradora solicitante | Processamento assíncrono, estado por solicitação, download com acesso revalidado; revogação bloqueia acesso (RN-RL-06/07) |

## 5. Regras de negócio

As regras completas, com IDs, valores padrão e parâmetros configuráveis, estão nas Regras de Negócio — CondomiFacil, que são a fonte oficial; os critérios de aceite estão nas Histórias de Usuário e Critérios de Aceite — CondomiFacil. Este resumo mostra as principais.

| Tema | Regras principais | Seção nas Regras de Negócio |
| --- | --- | --- |
| Score | Morador: pessoal por vínculo de unidade, começando em 100 a cada novo vínculo, com saldo e regularidade independentes; funcionário e síndico profissional sem unidade: pessoal por condomínio. Reclamações aplicam os pontos apenas ao score do contexto; +5 a cada 2 meses de regularidade; score menor ou igual a 60 bloqueia reservas gratuitas só daquela pessoa/unidade | 4 |
| Reclamações | Identificadas, mas o alvo não vê quem reclamou; um alvo do mesmo condomínio; julgador definido pelo alvo; conversa obrigatória antes de decidir; um recurso em até 7 dias | 5 |
| Pesquisa mensal | 1 a 5 estrelas por funcionário; média abaixo de 3 tira 5 pontos, 4,5 ou mais dá 5; nota do setor publicada com 2 ou mais funcionários avaliados | 6 |
| Reservas e pagamentos | Pagas ou gratuitas; confirmação automática; pagamento em até 24h; cancelamento com reembolso com 12h ou mais de antecedência (igualdade incluída) e sem reembolso com menos de 12h; dinheiro direto na conta do condomínio | 7 |
| Visitantes e portaria | Cadastro a qualquer momento antes da chegada; lista de visitantes para festas e eventos; visitas recorrentes; autorização por interfone continua valendo; consulta e registro offline; "saída não registrada" após 24h | 8 |
| Encomendas e chamados | Lembretes em 3 e 7 dias e guarda de 30 dias; limpeza em 24h; manutenção com primeira atualização em 48h | 9 |
| Votações e mandatos | Um voto por unidade, do proprietário; o inquilino vota como procurador ou nas pautas sem despesa extraordinária; voto secreto; reeleição configurável, permitida por padrão; composição conselho/sub em revisão; ausência factual não bloqueia RN-VO-13 | 10 |
| Planos | Preço por faixa de unidades; franquia de 10, 25 ou 50 solicitações no Gestão + Suporte; R$ 15 por solicitação extra | 11 |
| Cobrança condominial | Módulo opcional; formas de pagamento escolhidas pela administradora; vencimento padrão dia 10; multa de até 2% e juros de 1% ao mês; inadimplência visível só a quem administra; unidade em atraso não vota; na unidade alugada, o inquilino paga as despesas ordinárias e o proprietário as extraordinárias | 12 |
| Relatórios gerenciais | Nove tipos da administradora no MVP; projeções mínimas; PDF/CSV/XLSX e PNG/SVG agregados; geração privada e acesso revalidado | 15 |
| Finanças do condomínio | Receitas de cobrança e de reservas entram sozinhas, pela data do pagamento; despesas por categoria lançadas pela administradora; mês fechado só aceita estorno, com motivo e registro; síndico, subsíndico em substituição e conselho fiscal veem e comentam; moradores não veem | 12.3 |

## 6. Fluxo da reclamação

O fluxo completo, com diagramas e caminhos de erro, está no User Flows — CondomiFacil (`docs/02-design/02-user-flows.md`, seções 9.1 a 9.3). Em resumo, são três decisões:

1. **Quem julga.** Definido na abertura pela tabela 5.1 das Regras de Negócio: em regra o síndico; o subsíndico quando o alvo é o síndico; administradora ou conselho fiscal quando não há julgador sem conflito.
2. **Validar ou negar.** O julgador só decide depois de ouvir o alvo, ou após 5 dias sem resposta. A negativa por motivo punitivo (desproporcional ou falsa) é o único caminho em que o reclamante perde pontos.
3. **Recurso.** Quem perdeu pontos recorre uma vez, em até 7 dias, a um julgador que não seja parte da reclamação (RN-RC-14).

## 7. Requisitos não funcionais

O app funciona online, com duas exceções offline: a portaria (consulta e registro de visitantes) e a equipe de limpeza (chamados).

| ID | Requisito | Meta |
| --- | --- | --- |
| RNF-01 | Tempo de resposta da API | 95% das requisições em menos de 500 ms |
| RNF-02 | Abertura do app em celular de entrada | Tela utilizável em até 3 s no 4G, em aparelho com 3 GB de RAM |
| RNF-03 | Plataformas | Android 9+, iOS nas duas últimas versões principais e navegadores Chrome, Safari e Edge atuais |
| RNF-04 | Tamanho do app | Download abaixo de 30 MB |
| RNF-05 | Tempo real | Novo visitante aparece na portaria em até 5 s |
| RNF-06 | Offline da portaria | Lista do dia salva no aparelho; entradas e saídas registradas offline; hora da última sincronização sempre visível |
| RNF-07 | Offline da limpeza | Chamados abertos do setor salvos no aparelho; conclusões registradas offline |
| RNF-08 | Sincronização | Itens offline enviados automaticamente ao voltar a conexão, com indicação de pendências |
| RNF-09 | Disponibilidade | 99,5% ao mês |
| RNF-10 | Escalabilidade | 100 condomínios e 15.000 usuários no lançamento, sem mudança de arquitetura; um único condomínio com até 5.000 unidades e 10 portarias sem perda de desempenho |
| RNF-11 | Isolamento | Dados de um condomínio nunca visíveis a outro |
| RNF-12 | Acessibilidade | WCAG 2.2 AA nos dois temas: contraste de 4,5:1 para texto e 3:1 para ícones e componentes; área de toque mínima de 48 × 48 dp (56 dp nos botões da portaria); fonte ampliada até 200%; uso completo com TalkBack e VoiceOver (detalhes no Design System — CondomiFacil) |
| RNF-13 | Backup | Diário, retenção de 7 dias, teste de restauração mensal |
| RNF-14 | Idioma | Português do Brasil |
| RNF-15 | Simplicidade | Tarefas comuns (reservar, cadastrar visitante, abrir chamado, registrar entrada) em até 3 toques a partir da tela inicial; contagem conforme o Design System — CondomiFacil, seção 2 |
| RNF-16 | Testes do modo offline | Testes automatizados de queda de conexão, fila de sincronização e divergências, executados a cada versão |
| RNF-17 | Teste de carga | Antes do lançamento e a cada versão principal: condomínio simulado com 5.000 unidades e 10 portarias simultâneas, mantendo RNF-01 e RNF-05 |
| RNF-18 | Controle de custos | Limite de gasto e alertas em 80% e 100% do orçamento em todos os serviços pagos de infraestrutura |

## 8. Segurança, privacidade e LGPD

O app trata dados pessoais de moradores, funcionários e visitantes, além de votos, reclamações e scores; o condomínio é o controlador dos dados e a plataforma é a operadora.

| ID | Requisito | Implementação |
| --- | --- | --- |
| SEG-01 | Proteger os dados dos usuários | HTTPS em toda comunicação; dados sensíveis criptografados no banco |
| SEG-02 | Esconder chaves de API | Segredos só no servidor, em variáveis de ambiente; nunca dentro do app |
| SEG-03 | Aceite de termos e política de privacidade | Versionado, com data e versão por usuário |
| SEG-04 | Senhas e códigos | Hash Argon2 ou bcrypt; código de e-mail com validade de 15 min, até 5 tentativas por código e pausa de 24 h do pedido e do uso de código depois de 10 códigos errados em 24 h para o mesmo e-mail (mesma resposta para e-mail cadastrado ou não); login pausado por 15 min após 5 senhas erradas seguidas; mensagens de erro que não revelam se o e-mail está cadastrado |
| SEG-05 | Isolamento entre condomínios | Row Level Security no PostgreSQL |
| SEG-06 | Sigilo do voto | Registro de que a unidade votou separado do conteúdo do voto |
| SEG-07 | Sigilo do score e do reclamante | A API devolve o score só ao dono, exceto nos casos de RN-SC-02; a identidade do reclamante nunca é enviada ao alvo |
| SEG-08 | Auditoria | Registro de julgamentos, recursos, alterações de score, regras, mandatos, substituições, conta bancária, lançamentos financeiros (criação, edição, exclusão, estorno) e fechamentos de mês |
| SEG-09 | Dados offline no aparelho | Cópia criptografada, apagada ao fim do dia e ao sair da conta |
| SEG-10 | Retenção de dados de visitantes | Anonimização após 6 meses |
| SEG-11 | Direitos do titular | Pedidos de acesso e exclusão pelo app (RF-LG-01 e RF-LG-02) |
| SEG-12 | Pagamentos | Gateway certificado; o app nunca guarda dados de cartão |
| SEG-13 | Acesso do suporte da plataforma | Só em condomínios do plano Gestão + Suporte, com registro de cada acesso |
| SEG-14 | Contrato com o condomínio | Contrato padrão definindo condomínio como controlador e plataforma como operadora |
| SEG-15 | Termos para conta bancária de pessoa física | Termo de responsabilidade pelo valor recebido, com texto revisado por advogado, aceito pelo titular no cadastro da conta |
| SEG-16 | Parecer jurídico antes do lançamento | Advogado avalia score, reclamações, penalidades, eleições e termos; o lançamento só acontece com o parecer aprovado |
| SEG-17 | Dados financeiros e inadimplência | Situação financeira de uma unidade visível só ao responsável financeiro, à administradora e ao síndico; nunca exposta a outros moradores. Webhooks do gateway validados por token no cabeçalho `asaas-access-token` (Asaas, o gateway escolhido; sem assinatura do corpo; ver ADR-002) e conciliação diária entre cobranças e pagamentos (rotina 22 das Regras de Negócio) |
| SEG-18 | Finanças do condomínio | Receitas e despesas visíveis só à administradora, ao síndico (ou subsíndico em substituição) e ao conselho fiscal; receitas de cobrança sempre agregadas, sem unidade nem responsável; folha de pagamento só pelo total; mês fechado imutável, com estornos e comentários auditados |

## 9. Design e identidade visual

Interface moderna nas cores da marca: azul (#0E359D), branco (#FFFFFF) e coral (#FF606A), em tema claro e escuro; os demais tons (fundo escuro, textos) derivam do azul. Os padrões completos (tokens, tipografia, ícones, componentes, escrita e acessibilidade) estão no Design System — CondomiFacil, que é a fonte oficial de design; esta seção é um resumo.

| Uso | Tema claro | Tema escuro |
| --- | --- | --- |
| Fundo | #FFFFFF | #081B52 |
| Superfície (cards) | #F3F6FC | #0E2766 |
| Barra superior e áreas de marca | #0E359D | #0E359D |
| Botão primário | Fundo #0E359D, texto #FFFFFF | Fundo #FF606A, texto #081B52 |
| Destaques em preenchimento (selos, gráficos, botão flutuante) | #FF606A, com conteúdo #081B52 | #FF606A, com conteúdo #081B52 |
| Texto e ícones de destaque em coral | #C8323F | #FF606A |
| Links | #0E359D | #8FA8F0 |
| Texto principal | #0B1A44 | #FFFFFF |
| Texto secundário | #5A6785 | #B8C4E6 |
| Sucesso / alerta / erro | #2E7D32 / #8F5600 / #C62828 | #66BB6A / #FFB74D / #FF8A8A |

**Contraste (RNF-12).** Todos os pares de texto da tabela passam no WCAG 2.2 AA (4,5:1). Coral sobre branco tem 2,9:1 e não passa nem para texto (4,5:1) nem para ícones e componentes (3:1): no tema claro, o #FF606A só aparece como preenchimento com conteúdo azul-escuro, e texto ou ícone coral usa #C8323F (5,3:1). No tema escuro, coral sobre #081B52 tem 5,5:1 e pode ser usado em texto. O vermelho de erro é diferente do coral e sempre vem com ícone e texto. Nenhuma informação é dada só por cor.

| Tela | Diretriz |
| --- | --- |
| Portaria | Botões de 56 dp, texto de 18 dp, busca por nome, unidade e bloco, no máximo 2 toques para registrar entrada (com "desfazer" em vez de confirmação); faixa de "sem internet" com a hora da última sincronização |
| Limpeza | Chamados em cartões, com botão "concluir" visível sem abrir o chamado |
| Reservas | Calendário com quatro estados (livre, ocupado, indisponível e bloqueado pelo score), cada um com cor e texto |
| Score | Número grande, barra com o limite das reservas gratuitas, histórico de ganhos e perdas e data da próxima recuperação |
| Transparência | Score do síndico e nota de cada setor em cartões |
| Seletor de unidade | Topo da tela inicial, para quem tem mais de uma unidade |
| Versão web (administradora) | Navegação lateral e layout de tabela para telas grandes |

Imagens comprimidas e poucas animações, para rodar bem em celulares fracos. Os fluxos de cada tela, com os caminhos de erro e as mensagens propostas, estão no User Flows — CondomiFacil (`docs/02-design/02-user-flows.md`).

## 10. Stack técnica

App em React Native com TypeScript, publicado para Android, iOS e web (React Native Web) a partir do mesmo código; backend em Node.js com PostgreSQL.

| Camada | Tecnologia |
| --- | --- |
| App (Android e iOS) | React Native + TypeScript, com Expo |
| Versão web (painel da administradora, suporte e síndico) | React Native Web, pelo mesmo projeto Expo |
| Backend / API | Node.js + TypeScript (NestJS) |
| Banco de dados | PostgreSQL, com Row Level Security |
| Tempo real (lista da portaria) | WebSockets |
| Armazenamento offline | Banco local no aparelho (SQLite ou WatermelonDB) com fila de sincronização |
| Autenticação | E-mail + código + senha, com tokens JWT no armazenamento seguro do aparelho |
| Pagamentos | Gateway brasileiro com subconta ou split: **Asaas** (decisão de Pedro em 10/11/2026, ADR-002, aceito com ressalvas): boleto registrado com QR Code Pix, Pix e cartão, com confirmação por webhook |
| Notificações | Expo Push / Firebase Cloud Messaging |
| Rotinas agendadas | Jobs no backend: recuperação de score, saída não registrada, prazos de pagamento, fechamento da pesquisa, lembretes de encomenda, entregas esperadas que não chegaram, lançamentos recorrentes e fechamento do mês financeiro |
| Arquivos (fotos, atas) | Armazenamento de objetos (S3 ou equivalente), com fotos comprimidas no aparelho |
| E-mail transacional | **Resend** (decisão de Pedro em 10/11/2026, ADR-005, aceito com ressalvas) |
| Monitoramento | Sentry + logs |


## Decisões de complementação de 12/11/2026

As [19 escolhas aprovadas](05-decisoes-de-complementacao.md) detalham requisitos existentes. Score e casos permanecem no episódio original; reatribuição do julgador segue função vigente; recurso restitui perda efetiva. Recebimento real tardio é registrado sem recuperar reserva/cobrança cancelada. Finanças usam fontes restritas e projeções diárias por categoria. Assinatura da plataforma é assistida/manual, separada do dinheiro condominial. Fila offline pendente não é cache apagável; retenção/logout depende de desenho/revisão; a tolerância de refresh foi definida em 20/11/2026 (30 s, ADR-007). Suporte não acessa reclamações/scores; operador LGPD não foi definido. PoC, parecer e sigilo de votação permanecem condições de implementação, não validações realizadas.
