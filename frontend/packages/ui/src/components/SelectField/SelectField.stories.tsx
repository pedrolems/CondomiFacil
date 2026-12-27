// Campo de escolha (DS 10.5): abre uma folha com as opções.
import { SelectField } from './SelectField';

export default {
  title: 'Formulário/Campo de escolha',
  component: SelectField,
  args: {
    rotulo: 'Bloco',
    valor: null,
    opcoes: [
      { valor: 'a', rotulo: 'Bloco A' },
      { valor: 'b', rotulo: 'Bloco B' },
    ],
    onChange: () => {},
  },
};

export const Vazio = {};
export const Preenchido = { args: { valor: 'a' } };
export const ComErro = { name: 'Com erro', args: { erro: 'Campo obrigatório.' } };
