# apps/api/src/interfaces/http/proprietario-nao-residente

Borda HTTP do perfil: valida entrada, chama caso de uso pela fachada e monta DTO de resposta. Não conter regras de negócio; autorização contextual independente da pasta.

Implementado (RM-21): `GET unidade` (`consultas.controller.ts`), só com as datas do contrato e nada da rotina do inquilino (RN-CD-19). Fonte: docs/05-backend/01-backend.md, seção 3 e atualizações.
