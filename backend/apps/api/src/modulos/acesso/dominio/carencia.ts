// Carência do inquilino (RN-CD-21): calculada na consulta, sem gravar nada.

/** Data civil (aaaa-mm-dd) do instante no fuso dado. */
export function dataLocal(instante: Date, fuso: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: fuso,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(instante);
}

export function somarDias(data: string, dias: number): string {
  const d = new Date(`${data}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

export interface FimDaLocacao {
  encerradoEm: Date | null;
  /** `versao_locacao.fim_contratual` vigente: EXCLUSIVO (dia seguinte ao último); nulo = sem prazo. */
  fimContratual: string | null;
}

/**
 * Último dia (aaaa-mm-dd) da locação, sem a carência: o que veio primeiro entre o vencimento e o
 * encerramento (D35); null sem fim à vista.
 */
export function fimDaLocacao(
  fuso: string,
  { encerradoEm, fimContratual }: FimDaLocacao,
): string | null {
  // O encerramento de um dia passado é gravado como o início do dia seguinte: vale o instante anterior.
  const encerramento = encerradoEm && dataLocal(new Date(encerradoEm.getTime() - 1), fuso);
  const vencimento = fimContratual && somarDias(fimContratual, -1);
  // O menor dos dois: encerramento registrado tarde nunca amplia nem reabre o acesso.
  return [encerramento, vencimento].filter((d) => d !== null).sort()[0] ?? null;
}

/** Último dia (aaaa-mm-dd) em que ainda entra, no fuso do condomínio; null sem fim à vista. */
export function ultimoDiaDeAcesso(
  fuso: string,
  fim: FimDaLocacao,
  diasDeCarencia: number,
): string | null {
  const ultimoDia = fimDaLocacao(fuso, fim);
  return ultimoDia ? somarDias(ultimoDia, diasDeCarencia) : null;
}

/** Entra até o fim do dia (último dia da locação + carência), no fuso do condomínio. */
export function dentroDaCarencia(
  agora: Date,
  fuso: string,
  fim: FimDaLocacao,
  diasDeCarencia: number,
): boolean {
  const ultimoDia = ultimoDiaDeAcesso(fuso, fim, diasDeCarencia);
  return !ultimoDia || dataLocal(agora, fuso) <= ultimoDia;
}
