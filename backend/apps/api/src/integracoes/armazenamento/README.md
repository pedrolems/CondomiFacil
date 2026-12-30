# apps/api/src/integracoes/armazenamento

S3 compatível e MinIO local conforme proposta, por ArmazenamentoDeObjetos.

Implementado só o adaptador de pasta local (`pasta-local.armazenamento.ts`, RM-22), com `APP_ENV=dev` e dados fictícios: objeto com o UUID do arquivo por nome, pasta `.armazenamento` da API (fora do Git) ou `ARMAZENAMENTO_DIR`. Fora de dev, anexar e baixar respondem 503. O adaptador S3 não existe.
