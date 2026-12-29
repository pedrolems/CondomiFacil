// Recortes do DB gerado (pendência do banco do RM-20): o codegen, que lê o catálogo como
// app_user, traz todas as tabelas do esquema, mas cada papel tem grants próprios. Não gerado: derivado por
// Omit/Pick, então uma tabela nova só aparece aqui por escolha explícita.
import type { AtribuicaoPlataforma, Condominio, DB, Usuario } from './gerado/tipos-banco.js';

type TabelasDeVerificacao =
  'arquivo' | 'pedido_verificacao' | 'comprovante_verificacao' | 'decisao_verificacao';

/**
 * O que o app_user (TenantContext) enxerga: sem o plano de autenticação, sem a verificação e sem
 * usuario.senha_hash.
 */
export type DbApp = Omit<
  DB,
  'sessao' | 'desafio_acesso' | 'controle_login' | 'usuario' | TabelasDeVerificacao
> & {
  usuario: Omit<Usuario, 'senha_hash'>;
};

/** O que o app_autenticacao enxerga: só o plano de autenticação e as colunas de credencial. */
export type DbAutenticacao = Pick<DB, 'sessao' | 'desafio_acesso' | 'controle_login'> & {
  usuario: Pick<Usuario, 'id' | 'email_normalizado' | 'senha_hash' | 'estado' | 'anonimizado_em'>;
};

/** O que o app_verificacao enxerga (RM-22): a verificação e as poucas colunas de apoio. */
export type DbVerificacao = Pick<DB, TabelasDeVerificacao | 'auditoria_plataforma'> & {
  condominio: Pick<Condominio, 'id' | 'nome' | 'fuso_horario' | 'modalidade_gestao'>;
  usuario: Pick<Usuario, 'id' | 'nome' | 'email_normalizado'>;
  atribuicao_plataforma: Pick<AtribuicaoPlataforma, 'usuario_id' | 'papel' | 'inicio' | 'fim'>;
};
