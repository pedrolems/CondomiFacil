/** Limite do contrato e do check do banco: 10 MB. */
export const LIMITE_DO_COMPROVANTE = 10 * 1024 * 1024;

const ASSINATURAS = [
  ['application/pdf', 'pdf', '255044462d'],
  ['image/jpeg', 'jpg', 'ffd8ff'],
  ['image/png', 'png', '89504e470d0a1a0a'],
] as const;

export type TipoDeMidia = (typeof ASSINATURAS)[number][0];

/** Pelos primeiros bytes; vazio e desconhecido não têm tipo. */
export function tipoPeloConteudo(conteudo: Buffer): TipoDeMidia | undefined {
  const inicio = conteudo.subarray(0, 8).toString('hex');
  return ASSINATURAS.find(([, , bytes]) => inicio.startsWith(bytes))?.[0];
}

/** `Content-Type` sem parâmetros, só se for um dos aceitos. */
export function midiaDoCabecalho(valor: string | undefined): TipoDeMidia | undefined {
  const tipo = valor?.split(';')[0]!.trim().toLowerCase();
  return ASSINATURAS.find(([midia]) => midia === tipo)?.[0];
}

export const extensaoDe = (midia: string) => ASSINATURAS.find(([m]) => m === midia)?.[1] ?? 'bin';
