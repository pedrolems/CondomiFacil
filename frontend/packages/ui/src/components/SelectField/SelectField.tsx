import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { ChevronsUpDown, CircleX } from 'lucide-react-native';
import { radius, space, touchTarget } from '@condomifacil/design-tokens';
import { useTheme } from '../../theme/ThemeProvider';
import { Choice } from '../Choice/Choice';
import { Dialog } from '../Dialog/Dialog';
import { anelDeFoco, useFoco } from '../foco';
import { Text } from '../Text/Text';
import { TextField } from '../TextField/TextField';

export type OpcaoDeSelecao = { valor: string; rotulo: string; descricao?: string };

export type SelectFieldProps = {
  rotulo: string;
  valor: string | null;
  opcoes: OpcaoDeSelecao[];
  onChange: (valor: string) => void;
  ajuda?: string;
  erro?: string;
  /** Campo de busca na folha, para listas longas. */
  comBusca?: boolean;
};

/** Escolha de uma opção (DS 10.5) numa folha inferior; o nome acessível traz o valor atual. */
export function SelectField(props: SelectFieldProps) {
  const { rotulo, valor, opcoes, onChange, ajuda, erro, comBusca } = props;
  const { tema } = useTheme();
  const { focado, aoFocar, aoDesfocar } = useFoco();
  const [aberto, setAberto] = useState(false);
  const [busca, setBusca] = useState('');
  const atual = opcoes.find((o) => o.valor === valor)?.rotulo ?? 'Escolher';
  const visiveis = opcoes.filter((o) => o.rotulo.toLowerCase().includes(busca.toLowerCase()));
  const fechar = () => {
    setAberto(false);
    setBusca('');
  };
  return (
    <View style={{ gap: space[1] }}>
      <Text variante="labelSm" aria-hidden>
        {rotulo}
      </Text>
      <Pressable
        accessibilityRole="button"
        aria-label={`${rotulo}: ${atual}${erro ? `. ${erro}` : ''}`}
        onPress={() => setAberto(true)}
        onFocus={aoFocar}
        onBlur={aoDesfocar}
        style={[
          {
            minHeight: touchTarget.min,
            flexDirection: 'row',
            alignItems: 'center',
            gap: space[2],
            paddingHorizontal: space[3],
            borderRadius: radius.sm,
            borderWidth: erro ? 2 : 1,
            borderColor: erro ? tema.danger.fg : tema.border.control,
            backgroundColor: tema.surfaceRaised,
          },
          focado && anelDeFoco(tema.focus),
        ]}
      >
        <Text style={{ flex: 1 }} aria-hidden>
          {atual}
        </Text>
        <View aria-hidden>
          <ChevronsUpDown size={20} color={tema.text.secondary} />
        </View>
      </Pressable>
      {erro ? (
        <View style={{ flexDirection: 'row', gap: space[2] }}>
          <View aria-hidden>
            <CircleX size={16} color={tema.danger.fg} />
          </View>
          <Text variante="bodySm" role="alert" style={{ flex: 1, color: tema.danger.fg }}>
            {erro}
          </Text>
        </View>
      ) : ajuda ? (
        <Text variante="bodySm" tom="secondary">
          {ajuda}
        </Text>
      ) : null}
      <Dialog titulo={rotulo} visivel={aberto} aoFechar={fechar} posicao="rodape">
        {comBusca && <TextField rotulo="Buscar" valor={busca} onChangeText={setBusca} />}
        <View role="radiogroup" aria-label={rotulo}>
          {visiveis.map((o) => (
            <Choice
              key={o.valor}
              tipo="radio"
              rotulo={o.rotulo}
              descricao={o.descricao}
              marcado={o.valor === valor}
              onChange={() => {
                onChange(o.valor);
                fechar();
              }}
            />
          ))}
        </View>
        {!visiveis.length && <Text tom="secondary">Nenhuma opção encontrada.</Text>}
      </Dialog>
    </View>
  );
}
