import type { Vinculo } from './consultas';

export const TIPO_DE_VINCULO = {
  proprietario_representante: 'Proprietário',
  inquilino: 'Inquilino',
  dependente: 'Dependente',
} as const;

const FUNCAO: Record<string, string> = {
  morador: 'Morador',
  proprietario_nao_residente: 'Proprietário não residente',
  funcionario: 'Funcionário',
  sindico: 'Síndico',
  subsindico: 'Subsíndico',
  conselho_fiscal: 'Conselho fiscal',
};

export const funcoesDe = (v: Vinculo) =>
  (v.funcoes ?? []).map((f) => FUNCAO[f] ?? f).join(' · ') || 'Sem função';

export const unidadesDe = (v: Vinculo) =>
  v.unidades
    .map((u) => {
      const nome = u.bloco_nome ? `${u.bloco_nome} · ${u.identificacao}` : u.identificacao;
      return `${nome} (${TIPO_DE_VINCULO[u.tipo_vinculo]})`;
    })
    .join(', ') || 'Sem unidade';
