// Tabela do painel (DS 10.22), com dados fictícios.
import { DataTable } from './DataTable';

export default {
  title: 'Dados/Tabela',
  component: DataTable,
  args: {
    rotulo: 'Unidades',
    colunas: [
      { chave: 'unidade', titulo: 'Unidade', ordenavel: true },
      { chave: 'situacao', titulo: 'Situação' },
    ],
    linhas: [
      {
        chave: '1',
        celulas: ['Apto 101', 'Alugada'],
        abrir: { nome: 'Abrir Apto 101', onPress: () => {} },
      },
      { chave: '2', celulas: ['Apto 102', 'Desocupada'] },
    ],
    ordenacao: { chave: 'unidade', direcao: 'asc' },
    aoOrdenar: () => {},
  },
};

export const Tabela = {};
export const Compacta = { name: 'Cartões (faixa compacta)', args: { compacta: true } };
