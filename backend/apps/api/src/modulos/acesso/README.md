# apps/api/src/modulos/acesso

Núcleo do domínio acesso. Outros módulos importam somente sua fachada index.ts.

Implementado (RM-20): aceites de documentos (`AceitesServico`; só documentos globais até o RM-21 trazer os vínculos para o regimento por condomínio) e perfil próprio com tema (`PerfilServico`), pelo `app_user` com escopo só de usuário (`TenantContext.executarComoUsuario`). Papéis do contexto (RM-21) em `aplicacao/contexto.servico.ts`; fora da autogestão, o subsíndico assume quando o último mandato de síndico foi encerrado antes do prazo (D29). Código, sessão e senha são do módulo `autenticacao`.
