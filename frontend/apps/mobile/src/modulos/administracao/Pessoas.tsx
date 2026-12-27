import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { UserPlus } from 'lucide-react-native';
import { space } from '@condomifacil/design-tokens';
import { Button, DataTable, SelectField, TextField } from '@condomifacil/ui';
import { Lista, Titulo, useAtraso, useCompacta } from './comum';
import { usePessoas, type Painel } from './consultas';
import { funcoesDe, unidadesDe } from './rotulos';

export function Pessoas({ painel }: { painel: Painel }) {
  const router = useRouter();
  const compacta = useCompacta();
  const [busca, setBusca] = useState('');
  const [decrescente, setDecrescente] = useState(false);
  const texto = useAtraso(busca.trim());
  const consulta = usePessoas(painel, {
    busca: texto || undefined,
    ordenar: decrescente ? '-nome' : 'nome',
  });

  return (
    <>
      <Titulo
        texto="Pessoas"
        acao={
          <Button
            rotulo="Cadastrar pessoa"
            icone={UserPlus}
            onPress={() => router.push(`/condominios/${painel.condominioId}/pessoas/nova`)}
          />
        }
      />
      <View style={{ gap: space[3], maxWidth: 640 }}>
        <TextField rotulo="Buscar por nome ou e-mail" valor={busca} onChangeText={setBusca} />
        {compacta && (
          <SelectField
            rotulo="Ordem"
            valor={decrescente ? 'desc' : 'asc'}
            onChange={(v) => setDecrescente(v === 'desc')}
            opcoes={[
              { valor: 'asc', rotulo: 'Nome: de A a Z' },
              { valor: 'desc', rotulo: 'Nome: de Z a A' },
            ]}
          />
        )}
      </View>
      <Lista
        consulta={consulta}
        vazio={texto ? 'Nenhuma pessoa encontrada.' : 'Nenhuma pessoa cadastrada.'}
      >
        {(pessoas) => (
          <DataTable
            rotulo="Pessoas"
            compacta={compacta}
            ordenacao={{ chave: 'nome', direcao: decrescente ? 'desc' : 'asc' }}
            aoOrdenar={() => setDecrescente((d) => !d)}
            colunas={[
              { chave: 'nome', titulo: 'Nome', ordenavel: true },
              { chave: 'email', titulo: 'E-mail' },
              { chave: 'funcoes', titulo: 'Funções' },
              { chave: 'unidades', titulo: 'Unidades' },
            ]}
            linhas={pessoas.map((p) => ({
              chave: p.id,
              celulas: [p.nome, p.email, funcoesDe(p), unidadesDe(p)],
            }))}
          />
        )}
      </Lista>
    </>
  );
}
