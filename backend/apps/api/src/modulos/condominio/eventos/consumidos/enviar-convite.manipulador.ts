// Envia o convite de primeiro acesso (US-AD-01) só a quem ainda não ativou a conta.
import type { Selectable } from 'kysely';
import type { ManipuladorDeEvento } from '../../../../compartilhado/outbox/index.js';
import type { Mailer } from '../../../../compartilhado/portas/index.js';
import type { DB, TenantContext } from '../../../../compartilhado/tenant/index.js';
import { CONVITE_DE_ACESSO } from '../publicados/convite-de-acesso.js';

export class EnviarConviteDeAcesso implements ManipuladorDeEvento {
  readonly tipo = CONVITE_DE_ACESSO;

  constructor(
    private readonly tenant: TenantContext,
    private readonly mailer: Mailer,
  ) {}

  async tratar(evento: Selectable<DB['evento_saida']>): Promise<void> {
    const condominioId = evento.condominio_id;
    const { vinculo_condominio_id: vinculoId } = evento.carga_minima_restrita as {
      vinculo_condominio_id: string;
    };
    // O estado é o de agora, não o do cadastro.
    const d = await this.tenant.executar({ condominioId }, (tx) =>
      tx
        .selectFrom('vinculo_condominio as vc')
        .innerJoin('usuario as u', 'u.id', 'vc.usuario_id')
        .innerJoin('condominio as c', 'c.id', 'vc.condominio_id')
        .where('vc.condominio_id', '=', condominioId)
        .where('vc.id', '=', vinculoId)
        .where('vc.fim', 'is', null)
        .where('u.estado', '=', 'pre_cadastrado')
        .where('u.anonimizado_em', 'is', null)
        .select(['u.email_normalizado as email', 'c.nome as condominio'])
        .executeTakeFirst(),
    );
    if (!d?.email) return;
    // Texto aprovado por Pedro em 27/12/2026: sem link, nome da pessoa, unidade nem código.
    await this.mailer.enviar({
      para: d.email,
      assunto: 'Seu acesso ao CondomiFacil',
      texto: `Olá! O condomínio ${d.condominio} cadastrou você no CondomiFacil. Para ativar seu acesso, abra o app, informe este e-mail e peça o código de 6 dígitos. Se você não reconhece este cadastro, ignore esta mensagem.`,
    });
  }
}
