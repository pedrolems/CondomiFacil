import { CircleMinus, House, KeyRound } from 'lucide-react-native';
import { Selo } from '@condomifacil/ui';

export type Situacao = 'residida_pelo_proprietario' | 'alugada' | 'desocupada';

/** Termos e tons do DS 4.5. */
export const SITUACOES = {
  residida_pelo_proprietario: { texto: 'Ocupada pelo proprietário', tom: 'neutral', icone: House },
  alugada: { texto: 'Alugada', tom: 'info', icone: KeyRound },
  desocupada: { texto: 'Desocupada', tom: 'neutral', icone: CircleMinus },
} as const;

export const SituacaoDaUnidade = ({ situacao }: { situacao: Situacao }) => (
  <Selo {...SITUACOES[situacao]} />
);
