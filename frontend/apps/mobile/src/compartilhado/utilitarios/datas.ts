// Datas no fuso do condomínio (`ContextoComum.fuso_horario`), nunca no do aparelho. Campo `Data` do
// contrato é `aaaa-mm-dd` puro; campo `DataHora` é instante. Exibição em dd/mm/aaaa (DS 13.2).

const formatadores = new Map<string, Intl.DateTimeFormat>();

/** Relógio de parede do fuso. `format` e os dígitos, sem `formatToParts`, que o Hermes já não teve. */
function parede(instante: Date, fuso: string) {
  let f = formatadores.get(fuso);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', {
      timeZone: fuso,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
    formatadores.set(fuso, f);
  }
  const [mes, dia, ano, hora, minuto, segundo] = f.format(instante).match(/\d+/g)!.map(Number);
  // `hour12: false` pode escrever meia-noite como 24.
  return Date.UTC(ano!, mes! - 1, dia!, hora! % 24, minuto!, segundo!);
}

export const diaNoFuso = (instante: Date, fuso: string) =>
  new Date(parede(instante, fuso)).toISOString().slice(0, 10);

export const horaNoFuso = (instante: Date, fuso: string) =>
  new Date(parede(instante, fuso)).toISOString().slice(11, 16);

export const hojeNoFuso = (fuso: string) => diaNoFuso(new Date(), fuso);

export function somarDias(dia: string, n: number): string {
  const d = new Date(`${dia}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** O instante em que o relógio do fuso marca `dia` e `hora`. */
export function instanteNoFuso(dia: string, fuso: string, hora = '00:00'): Date {
  const alvo = Date.parse(`${dia}T${hora}:00Z`);
  const desvio = (t: number) => parede(new Date(t), fuso) - t;
  // A segunda volta acerta a virada de horário de verão.
  return new Date(alvo - desvio(alvo - desvio(alvo)));
}

/** Último milissegundo do dia no fuso. */
export const fimDoDia = (dia: string, fuso: string) =>
  new Date(instanteNoFuso(somarDias(dia, 1), fuso).getTime() - 1);

/**
 * Instante de um fato já ocorrido no dia escolhido. Hoje é agora (com um minuto de folga, porque a
 * API recusa futuro e o relógio do aparelho pode estar adiantado), sem sair do dia; dia passado é o
 * começo ou o fim dele, conforme o fato comece ou termine algo.
 */
export function instanteDoFato(
  dia: string,
  fuso: string,
  borda: 'inicio' | 'fim',
  agora = new Date(),
): Date {
  const inicio = instanteNoFuso(dia, fuso);
  if (dia === diaNoFuso(agora, fuso)) {
    return new Date(Math.max(inicio.getTime(), agora.getTime() - 60_000));
  }
  return borda === 'inicio' ? inicio : fimDoDia(dia, fuso);
}

/** Último dia de um período `[inicio, fim)`: o instante de fim já não conta. */
export const ultimoDia = (fim: string, fuso: string) =>
  diaNoFuso(new Date(Date.parse(fim) - 1), fuso);

/** `Data` pura dispensa o fuso; instante exige o do condomínio. */
export function formatarData(valor: string, fuso = 'UTC'): string {
  const dia = /^\d{4}-\d{2}-\d{2}$/.test(valor) ? valor : diaNoFuso(new Date(valor), fuso);
  return dia.split('-').reverse().join('/');
}
