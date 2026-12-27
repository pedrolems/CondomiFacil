# administracao

Painel web mínimo (RM-21, E12; DS 11.9), em `/condominios`: unidades (lista, detalhe, cadastro, edição, morador habilitado, mudança, desocupação, retorno do proprietário e contratos), pessoas (vínculos e pré-cadastro), funcionários (lista e desligamento) e, só para a administradora, mandatos e substituição. Administradora usa `/v1/administradora`; síndico ou subsíndico em substituição na autogestão usa `/v1/sindico/gestao`, nas mesmas telas. `TelaDoPainel` confere o condomínio da URL contra os contextos do usuário.

Ações: `acoes.tsx` concentra envio com `Idempotency-Key`, erros e confirmação. Datas sempre no fuso do condomínio (`compartilhado/utilitarios/datas.ts`). A substituição fica em `modulos/substituicao`, usada também pela tela `/sindico/substituicao` (síndico ativa em qualquer modalidade; subsíndico só consulta).
