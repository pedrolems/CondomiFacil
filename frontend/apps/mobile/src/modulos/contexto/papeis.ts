import type { ComponentesComum } from '@condomifacil/shared-types';

type Esq = ComponentesComum['schemas'];
export type Contexto = Esq['ContextoComum'];
export type PapelEfetivo = Esq['PapelEfetivoComum'];
export type Papel = PapelEfetivo['papel'];
export type UnidadeDoContexto = Esq['UnidadeContextoComum'];

export const NOME_DO_PAPEL: Record<Papel, string> = {
  morador: 'Morador',
  proprietario_nao_residente: 'Proprietário não residente',
  sindico: 'Síndico',
  subsindico: 'Subsíndico',
  conselho_fiscal: 'Conselho fiscal',
  portaria: 'Portaria',
  limpeza: 'Limpeza',
  administradora: 'Administradora',
  suporte: 'Suporte',
  admin_plataforma: 'Administrador da plataforma',
};

export const nomeDoPapel = (p: PapelEfetivo) =>
  p.papel === 'subsindico' && p.em_substituicao
    ? 'Subsíndico · em substituição'
    : NOME_DO_PAPEL[p.papel];

export const textoDosPapeis = (papeis: PapelEfetivo[]) =>
  [...new Set(papeis.map(nomeDoPapel))].join(' · ');

export type AcessoAoPainel = {
  papel: 'administradora' | 'sindico' | 'subsindico';
  /** Mesmas rotas e formas nas duas interfaces (RN-PL-08). */
  prefixo: '/v1/administradora' | '/v1/sindico/gestao';
};

/** Quem opera o painel: administradora, ou síndico (ou sub em substituição) na autogestão. */
export function acessoAoPainel(c: Contexto): AcessoAoPainel | null {
  const tem = (papel: Papel) => c.papeis.some((p) => p.papel === papel);
  if (tem('administradora')) return { papel: 'administradora', prefixo: '/v1/administradora' };
  if (c.modalidade_gestao !== 'autogestao_essencial') return null;
  const prefixo = '/v1/sindico/gestao';
  if (tem('sindico')) return { papel: 'sindico', prefixo };
  if (c.papeis.some((p) => p.papel === 'subsindico' && p.em_substituicao)) {
    return { papel: 'subsindico', prefixo };
  }
  return null;
}

/** Uma opção do seletor: cada unidade, ou o condomínio de quem não tem unidade. */
export type Opcao = { chave: string; contexto: Contexto; unidade: UnidadeDoContexto | null };

export const nomeDaUnidade = (u: { identificacao: string; bloco_nome?: string | null }) =>
  u.bloco_nome ? `${u.bloco_nome} · ${u.identificacao}` : u.identificacao;

export const nomeDaOpcao = (o: Opcao) =>
  o.unidade ? nomeDaUnidade(o.unidade) : o.contexto.condominio_nome;

export function opcoesDosContextos(contextos: Contexto[]): Opcao[] {
  return contextos.flatMap<Opcao>((contexto) =>
    contexto.unidades.length
      ? contexto.unidades.map((unidade) => ({
          chave: `${contexto.condominio_id}/${unidade.unidade_id}`,
          contexto,
          unidade,
        }))
      : [{ chave: `${contexto.condominio_id}/condominio`, contexto, unidade: null }],
  );
}
