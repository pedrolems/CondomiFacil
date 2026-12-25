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

function somarDias(data: string, dias: number): string {
  const d = new Date(`${data}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

export interface FimDaLocacao {
  encerradoEm: Date | null;
  /** `versao_locacao.fim_contratual` vigente: EXCLUSIVO (dia seguinte ao último); nulo = sem prazo. */
  fimContratual: string | null;
}

/** Entra até o fim do dia (último dia da locação + carência), no fuso do condomínio. */
export function dentroDaCarencia(
  agora: Date,
  fuso: string,
  { encerradoEm, fimContratual }: FimDaLocacao,
  diasDeCarencia: number,
): boolean {
  // O encerramento de um dia passado é gravado como o início do dia seguinte: vale o instante anterior.
  const encerramento = encerradoEm && dataLocal(new Date(encerradoEm.getTime() - 1), fuso);
  const vencimento = fimContratual && somarDias(fimContratual, -1);
  // O menor dos dois: encerramento registrado tarde nunca amplia nem reabre o acesso.
  const ultimoDia = [encerramento, vencimento].filter((d) => d !== null).sort()[0];
  return !ultimoDia || dataLocal(agora, fuso) <= somarDias(ultimoDia, diasDeCarencia);
}
