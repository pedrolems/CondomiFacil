# provedores

Provedores montados no layout raiz (`Provedores`): `DadosProvider` (TanStack Query, só em memória, limpo na saída) e `AvisosProvider` (mensagem rápida, DS 10.11). O contexto ativo fica em `modulos/contexto`.

Chave de consulta: `[usuarioId, condominioId, unidadeId ou "condominio", papel, recurso, filtros]`.
