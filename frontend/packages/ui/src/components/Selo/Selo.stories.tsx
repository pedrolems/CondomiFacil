// Selo de estado (DS 10.8): ícone e texto juntos.
import { CircleMinus, Clock, House, KeyRound, TriangleAlert } from 'lucide-react-native';
import { Selo } from './Selo';

export default { title: 'Feedback/Selo de estado', component: Selo };

export const Neutro = {
  args: { tom: 'neutral', icone: House, texto: 'Ocupada pelo proprietário' },
};
export const Informacao = {
  name: 'Informação',
  args: { tom: 'info', icone: KeyRound, texto: 'Alugada' },
};
export const Atencao = {
  name: 'Atenção',
  args: { tom: 'warning', icone: Clock, texto: 'Contrato vence em 12 dias' },
};
export const Perigo = { args: { tom: 'danger', icone: TriangleAlert, texto: 'Contrato vencido' } };
export const Desocupada = { args: { tom: 'neutral', icone: CircleMinus, texto: 'Desocupada' } };
