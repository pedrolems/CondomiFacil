// Campo de data (DS 10.6): digitação dd/mm/aaaa.
import { DateField } from './DateField';

export default {
  title: 'Formulário/Campo de data',
  component: DateField,
  args: { rotulo: 'Data de saída', valor: '', onChange: () => {} },
};

export const Vazio = {};
export const Preenchido = { args: { valor: '31/12/2026' } };
export const ComErro = {
  name: 'Com erro',
  args: { valor: '31/02/2026', erro: 'Informe uma data válida, como 31/12/2026.' },
};
