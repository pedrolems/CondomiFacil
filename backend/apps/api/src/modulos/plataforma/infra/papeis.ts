// Papéis de quem não precisa de vínculo com o condomínio (RM-22). Vale o estado de agora, sem cache
// (E15). Consultas no contexto do condomínio, sob a RLS do app_user.
import type { FontePapelAdministradora, FontePapelSuporte } from '../../acesso/index.js';

export const fontePapelAdministradora: FontePapelAdministradora = {
  async ehDaAdministradora(tx, usuarioId, condominioId, agora) {
    const linha = await tx
      .selectFrom('administracao_condominio as a')
      .innerJoin('condominio as c', 'c.id', 'a.condominio_id')
      .innerJoin('usuario_administradora as u', 'u.administradora_id', 'a.administradora_id')
      .where('a.condominio_id', '=', condominioId)
      .where('c.modalidade_gestao', '=', 'com_administradora')
      .where('a.inicio', '<=', agora)
      .where('a.fim', 'is', null)
      .where('u.usuario_id', '=', usuarioId)
      .where('u.inicio', '<=', agora)
      .where('u.fim', 'is', null)
      .select('a.id')
      .executeTakeFirst();
    return linha !== undefined;
  },
};

export const fontePapelSuporte: FontePapelSuporte = {
  async situacaoDoSuporte(tx, usuarioId, condominioId, agora) {
    const linha = await tx
      .selectFrom('autorizacao_suporte as a')
      .innerJoin('condominio as c', 'c.id', 'a.condominio_id')
      .innerJoin('atribuicao_plataforma as t', 't.id', 'a.atribuicao_plataforma_id')
      .leftJoin('acesso_suporte as s', (j) =>
        j
          .onRef('s.condominio_id', '=', 'a.condominio_id')
          .onRef('s.autorizacao_id', '=', 'a.id')
          .on('s.encerrado_em', 'is', null),
      )
      .where('a.condominio_id', '=', condominioId)
      .where('a.usuario_id', '=', usuarioId)
      .where('c.modalidade_gestao', '=', 'gestao_suporte')
      .where('a.inicio', '<=', agora)
      .where('a.fim', 'is', null)
      .where('t.papel', '=', 'suporte')
      .where('t.inicio', '<=', agora)
      .where('t.fim', 'is', null)
      .select('s.id as acesso_id')
      .executeTakeFirst();
    if (!linha) return null;
    return linha.acesso_id ? 'com_acesso' : 'autorizado';
  },
};
