# apps/api/db/seeds

Factories determinísticas e cargas sintéticas, só com dados fictícios, só em banco descartável. Nunca vão para piloto ou produção.

- `fixtures.ts`: `uuidV5` (RFC 9562), namespace por cenário (`namespaceDoCenario`), factory `condominio(cenario, chave, dados)` com todas as colunas explícitas e `carregarCenario`, que roda como `fixtures` e recusa host não permitido, banco sem o marcador `infra_local.banco_descartavel` e namespace repetido (exceto o mesmo manifesto em estado inicial, que só informa "já pronto"). Barreira detalhada em `../README.md`.
- Factories do RM-20: `usuario`, `documento`, `documentoVersao`, `aceite`, `parametroCondominio`, `sessao`, `desafioAcesso` e `controleLogin`; o manifesto aceita uma lista opcional de cada uma, carregada na ordem das FKs (documento e versão na mesma transação). `SENHA_HASH_FICTICIA` não é hash de senha nenhuma.
- Factories do RM-21: `moradores(cenario, condominio, { comBlocos })` devolve as listas de um condomínio (unidade 101 residida pelo proprietário, 102 alugada com inquilino e dependente, 103 desocupada, portarias, contrato, episódios e habilitações); `governanca(cenario, condominio, moradores, { profissional, comSubstituicao })` acrescenta mandatos (sem prazo, para não mudarem de estado com o relógio), dois funcionários e, se pedida, uma substituição encerrada; `juntar` reúne as listas de vários num manifesto.
- `manual.ts`: seed manual mínimo com três condomínios fictícios (o Beta não tem blocos e tem síndico profissional), suas unidades, moradores pré-cadastrados, mandatos e funcionários (o Alfa tem uma substituição encerrada), e os documentos globais fictícios (termos de uso, política de privacidade e como funciona) com a versão 1 publicada (`pnpm --filter @condomifacil/api db:seed`).

Um banco já carregado com um manifesto anterior recusa o novo: recrie-o com `db:instalar`, que apaga os dados. As factories crescem com as tabelas de cada pacote.
