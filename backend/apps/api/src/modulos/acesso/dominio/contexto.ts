// Papel efetivo por condomínio (guia da API, seção 3; PRD, perfis). Nunca vem do token nem do cliente.
import type { ComponentesComum } from '@condomifacil/shared-types';

type Esq = ComponentesComum['schemas'];
export type Papel = Esq['PapelEfetivoComum']['papel'];
export type PapelEfetivo = Esq['PapelEfetivoComum'];
export type PapelDeUnidade = Extract<Papel, 'morador' | 'proprietario_nao_residente'>;
export type Modalidade = Esq['ContextoComum']['modalidade_gestao'];

export const INTERFACE_DO_PAPEL = {
  morador: 'morador',
  proprietario_nao_residente: 'proprietario-nao-residente',
  sindico: 'sindico',
  subsindico: 'sindico',
  conselho_fiscal: 'conselho-fiscal',
  portaria: 'portaria',
  limpeza: 'limpeza',
  administradora: 'administradora',
  admin_plataforma: 'plataforma',
} as const satisfies Record<Papel, PapelEfetivo['interface']>;

export type UnidadeDoContexto = Required<Esq['UnidadeContextoComum']>;

export interface ContextoDoCondominio {
  condominioId: string;
  condominioNome: string;
  fusoHorario: string;
  /** Nulo: administradora sem vínculo próprio. */
  vinculoCondominioId: string | null;
  modalidadeGestao: Modalidade | null;
  papeis: PapelEfetivo[];
  unidades: UnidadeDoContexto[];
}

export interface RegraDeAcesso {
  /** Basta um. `sindico` inclui o subsíndico em substituição (RN-CD-28). */
  papeis: readonly Papel[];
  /** Só o titular: ativar e desativar a substituição (RN-CD-28). */
  semSubstituto?: boolean;
  modalidades?: readonly Modalidade[];
  /** Sem declarar, `X-Unidade-Id` é ignorado. */
  unidade?: 'obrigatoria' | 'opcional';
  /** Ao subsíndico recusado, diz que o acesso vem com a substituição. */
  avisaSubsindico?: boolean;
}

/** Papel com que o titular passa na rota, ou undefined (recusado). */
export function papelAceito(regra: RegraDeAcesso, papeis: PapelEfetivo[]): Papel | undefined {
  const direto = regra.papeis.find((p) => papeis.some((e) => e.papel === p));
  if (direto || regra.semSubstituto || !regra.papeis.includes('sindico')) return direto;
  return papeis.some((e) => e.papel === 'subsindico' && e.em_substituicao)
    ? 'subsindico'
    : undefined;
}

/**
 * A unidade tem de dar o papel que a rota aceita: quem mora numa unidade não usa a rota de morador
 * com outra de que só é proprietário não residente (veria a rotina do inquilino, RN-CD-19).
 */
export function unidadeAceita(
  regra: RegraDeAcesso,
  unidades: UnidadeDoContexto[],
  unidadeId: string,
): UnidadeDoContexto | undefined {
  const deUnidade = regra.papeis.filter(
    (p) => p === 'morador' || p === 'proprietario_nao_residente',
  );
  return unidades.find(
    (u) => u.unidade_id === unidadeId && (!deUnidade.length || deUnidade.includes(u.papel)),
  );
}
