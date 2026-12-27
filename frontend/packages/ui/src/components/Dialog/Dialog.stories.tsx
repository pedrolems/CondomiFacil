// Diálogo (DS 10.13) e folha inferior (DS 10.12).
import { Button } from '../Button/Button';
import { Text } from '../Text/Text';
import { Dialog } from './Dialog';

export default { title: 'Feedback/Diálogo', component: Dialog };

export const Confirmacao = {
  name: 'Confirmação',
  args: {
    visivel: true,
    titulo: 'Trocar o morador habilitado?',
    aoFechar: () => {},
    children: (
      <>
        <Text>Ana Exemplo passa a ser o morador habilitado.</Text>
        <Button rotulo="Trocar morador habilitado" onPress={() => {}} />
        <Button rotulo="Manter como está" variante="secundario" onPress={() => {}} />
      </>
    ),
  },
};

export const Folha = {
  name: 'Folha inferior',
  args: {
    visivel: true,
    posicao: 'rodape',
    titulo: 'Escolher unidade',
    aoFechar: () => {},
    children: <Text>Bloco A · Apto 101</Text>,
  },
};
