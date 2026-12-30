// Recortes do DB gerado (pendência do banco do RM-20): o codegen, que lê o catálogo como
// app_user, traz todas as tabelas do esquema, mas cada papel tem grants próprios. Não gerado: derivado por
// Omit/Pick, então uma tabela nova só aparece aqui por escolha explícita.
import type {
  AtribuicaoPlataforma,
  Condominio,
  DB,
  EventoSaida,
  Funcionario,
  Substituicao,
  Unidade,
  Usuario,
  VinculoUnidade,
} from './gerado/tipos-banco.js';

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

/**
 * O que o app_verificacao enxerga (RM-22): a verificação e as poucas colunas de apoio. As tabelas de
 * gestão só têm linha na transação que aprova o pedido (V202612300001). As projeções
 * apuracao_condominio e vigencia_sindico ficam fora: só gatilhos e políticas as usam.
 * evento_saida, registrado_por_id, ativado_por_id e desativado_por_id são gravadas e não lidas.
 */
export type DbVerificacao = Pick<
  DB,
  | TabelasDeVerificacao
  | 'auditoria_plataforma'
  | 'bloco'
  | 'vinculo_condominio'
  | 'episodio_moradia'
  | 'habilitacao_unidade'
  | 'mandato'
> & {
  condominio: Pick<Condominio, 'id' | 'nome' | 'fuso_horario' | 'modalidade_gestao'>;
  usuario: Pick<Usuario, 'id' | 'nome' | 'email_normalizado' | 'anonimizado_em'>;
  atribuicao_plataforma: Pick<AtribuicaoPlataforma, 'usuario_id' | 'papel' | 'inicio' | 'fim'>;
  unidade: Omit<Unidade, 'fracao_ideal'>;
  vinculo_unidade: Omit<
    VinculoUnidade,
    'contrato_locacao_id' | 'responsavel_vinculo_id' | 'inquilino_vinculo_id'
  >;
  substituicao: Omit<Substituicao, 'motivo'>;
  funcionario: Pick<Funcionario, 'vinculo_condominio_id' | 'desligado_em'>;
  evento_saida: Omit<
    EventoSaida,
    'id' | 'criado_em' | 'publicado_em' | 'tentativas' | 'ultimo_erro_sanitizado'
  >;
};
