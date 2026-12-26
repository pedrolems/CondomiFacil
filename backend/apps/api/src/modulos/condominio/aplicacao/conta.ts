// Conta da pessoa no pré-cadastro (D21): achar pelo e-mail exato ou criar, sem tocar a existente.
// Receita da migration V202612260001; a 2b (lote e contrato) usa a mesma.
import { sql, type Transacao } from '../../../compartilhado/tenant/index.js';
import { normalizarEmail } from '../../autenticacao/index.js';
import { invalido, texto, type Ator } from './estrutura.servico.js';

/** Nome e e-mail como serão gravados; `prefixo` é o caminho do campo no corpo. */
export function pessoaDoCorpo(p: { nome: string; email: string }, prefixo = '') {
  const nome = texto(`${prefixo}nome`, p.nome);
  const email = normalizarEmail(p.email);
  if (email.length > 254 || email.includes('\0')) throw invalido(`${prefixo}email`);
  return { nome, email };
}

/** Reaproveita o vínculo vigente da pessoa com o condomínio; senão, cria. */
export async function vinculoVigente(
  tx: Transacao,
  ator: Ator,
  usuarioId: string,
  inicio: Date,
): Promise<string> {
  const novo = await tx
    .insertInto('vinculo_condominio')
    .values({ condominio_id: ator.condominioId, usuario_id: usuarioId, inicio })
    .onConflict((oc) =>
      oc.columns(['condominio_id', 'usuario_id']).where('fim', 'is', null).doNothing(),
    )
    .returning('id')
    .executeTakeFirst();
  if (novo) return novo.id;
  const vigente = await tx
    .selectFrom('vinculo_condominio')
    .where('condominio_id', '=', ator.condominioId)
    .where('usuario_id', '=', usuarioId)
    .where('fim', 'is', null)
    .select('id')
    .executeTakeFirstOrThrow();
  return vigente.id;
}

const emailDoPreCadastro = (tx: Transacao, email: string) =>
  sql`select set_config('app.email_pre_cadastro', ${email}, true)`.execute(tx);

/**
 * `email` já normalizado. Incluir e reler são instruções separadas: numa corrida, a releitura tem
 * snapshot novo. `criada` é só para a auditoria: nunca vai à resposta (revelaria quem tem conta).
 */
export async function acharOuCriarConta(
  tx: Transacao,
  nome: string,
  email: string,
): Promise<{ id: string; criada: boolean }> {
  await emailDoPreCadastro(tx, email);
  const nova = await tx
    .insertInto('usuario')
    .values({ nome, email_normalizado: email })
    .onConflict((oc) =>
      oc.column('email_normalizado').where('anonimizado_em', 'is', null).doNothing(),
    )
    .returning('id')
    .executeTakeFirst();
  const { id } =
    nova ??
    (await tx
      .selectFrom('usuario')
      .where('email_normalizado', '=', email)
      .where('anonimizado_em', 'is', null)
      .select('id')
      .executeTakeFirstOrThrow());
  await emailDoPreCadastro(tx, '');
  return { id, criada: nova !== undefined };
}
