import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Plus, TriangleAlert } from 'lucide-react-native';
import { space } from '@condomifacil/design-tokens';
import { Button, DataTable, Selo, SelectField, TextField } from '@condomifacil/ui';
import { SituacaoDaUnidade, SITUACOES } from '../contexto/SituacaoDaUnidade';
import { Lista, Titulo, useAtraso, useCompacta } from './comum';
import { useBlocos, useUnidades, type Painel, type Unidade } from './consultas';

const TODOS = '';
const SEM_BLOCO = 'sem';

export function SeloDeRegularizacao() {
  return <Selo tom="warning" icone={TriangleAlert} texto="Regularização pendente" />;
}

export function Unidades({ painel }: { painel: Painel }) {
  const router = useRouter();
  const compacta = useCompacta();
  const [busca, setBusca] = useState('');
  const [bloco, setBloco] = useState(TODOS);
  const [situacao, setSituacao] = useState(TODOS);
  const [decrescente, setDecrescente] = useState(false);
  const texto = useAtraso(busca.trim());
  const blocos = useBlocos(painel);
  const consulta = useUnidades(painel, {
    busca: texto || undefined,
    bloco_id: bloco && bloco !== SEM_BLOCO ? bloco : undefined,
    sem_bloco: bloco === SEM_BLOCO ? 'true' : undefined,
    situacao_ocupacao: situacao || undefined,
    ordenar: decrescente ? '-identificacao' : 'identificacao',
  });
  const base = `/condominios/${painel.condominioId}/unidades`;
  const nomeDoBloco = (u: Unidade) =>
    u.bloco_id ? (blocos.data?.find((b) => b.id === u.bloco_id)?.nome ?? '—') : 'Sem bloco';

  return (
    <>
      <Titulo
        texto="Unidades e moradores"
        acao={
          <Button rotulo="Nova unidade" icone={Plus} onPress={() => router.push(`${base}/nova`)} />
        }
      />
      <View style={{ flexDirection: compacta ? 'column' : 'row', gap: space[3] }}>
        <View style={{ flex: compacta ? undefined : 2 }}>
          <TextField rotulo="Buscar unidade" valor={busca} onChangeText={setBusca} />
        </View>
        {Boolean(blocos.data?.length) && (
          <View style={{ flex: compacta ? undefined : 1 }}>
            <SelectField
              rotulo="Bloco"
              valor={bloco}
              onChange={setBloco}
              opcoes={[
                { valor: TODOS, rotulo: 'Todos os blocos' },
                ...blocos.data!.map((b) => ({ valor: b.id, rotulo: b.nome })),
                { valor: SEM_BLOCO, rotulo: 'Sem bloco' },
              ]}
            />
          </View>
        )}
        <View style={{ flex: compacta ? undefined : 1 }}>
          <SelectField
            rotulo="Situação"
            valor={situacao}
            onChange={setSituacao}
            opcoes={[
              { valor: TODOS, rotulo: 'Todas as situações' },
              ...Object.entries(SITUACOES).map(([valor, s]) => ({ valor, rotulo: s.texto })),
            ]}
          />
        </View>
        {compacta && (
          <SelectField
            rotulo="Ordem"
            valor={decrescente ? 'desc' : 'asc'}
            onChange={(v) => setDecrescente(v === 'desc')}
            opcoes={[
              { valor: 'asc', rotulo: 'Unidade: de A a Z' },
              { valor: 'desc', rotulo: 'Unidade: de Z a A' },
            ]}
          />
        )}
      </View>
      <Lista
        consulta={consulta}
        vazio={
          texto || bloco || situacao ? 'Nenhuma unidade encontrada.' : 'Nenhuma unidade cadastrada.'
        }
      >
        {(unidades) => (
          <DataTable
            rotulo="Unidades"
            compacta={compacta}
            ordenacao={{ chave: 'unidade', direcao: decrescente ? 'desc' : 'asc' }}
            aoOrdenar={() => setDecrescente((d) => !d)}
            colunas={[
              { chave: 'unidade', titulo: 'Unidade', ordenavel: true },
              { chave: 'bloco', titulo: 'Bloco' },
              { chave: 'situacao', titulo: 'Situação' },
              { chave: 'habilitado', titulo: 'Morador habilitado' },
            ]}
            linhas={unidades.map((u) => ({
              chave: u.id,
              abrir: {
                nome: `Abrir unidade ${u.identificacao}, ${nomeDoBloco(u)}`,
                onPress: () => router.push(`${base}/${u.id}`),
              },
              celulas: [
                u.identificacao,
                nomeDoBloco(u),
                <View key="s" style={{ gap: space[1], paddingVertical: space[2] }}>
                  <SituacaoDaUnidade situacao={u.situacao_ocupacao} />
                  {u.regularizacao_pendente && <SeloDeRegularizacao />}
                </View>,
                u.morador_habilitado?.nome ?? 'Nenhum',
              ],
            }))}
          />
        )}
      </Lista>
    </>
  );
}
