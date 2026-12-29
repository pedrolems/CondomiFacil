// Papel de quem não precisa de vínculo com o condomínio (RM-22). Vale o estado de agora, sem cache
// (E15). Consultas no contexto do condomínio, sob a RLS do app_user.
import type { FontePapelAdministradora } from '../../acesso/index.js';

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
