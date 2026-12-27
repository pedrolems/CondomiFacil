import { Platform, View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { radius, space } from '@condomifacil/design-tokens';
import { useTheme } from '../../theme/ThemeProvider';
import { Text } from '../Text/Text';

export type SeloProps = {
  /** Nome exato do estado (DS 4.5). */
  texto: string;
  tom: 'neutral' | 'info' | 'success' | 'warning' | 'danger';
  /** O ícone acompanha a cor: estado nunca só por cor. */
  icone: LucideIcon;
};

/** Selo de estado (DS 10.8), não tocável; no app o leitor ouve "Estado: ...". */
export function Selo({ texto, tom, icone: Icone }: SeloProps) {
  const { tema } = useTheme();
  return (
    <View
      // Na web `aria-label` não vale em elemento genérico: o texto visível é o nome.
      {...(Platform.OS !== 'web' && { accessible: true, accessibilityLabel: `Estado: ${texto}` })}
      style={{
        alignSelf: 'flex-start',
        minHeight: space[6],
        flexDirection: 'row',
        alignItems: 'center',
        gap: space[1],
        paddingHorizontal: space[2],
        borderRadius: radius.full,
        backgroundColor: tema[tom].container,
      }}
    >
      <View aria-hidden>
        <Icone size={16} color={tema[tom].onContainer} />
      </View>
      <Text variante="labelSm" style={{ color: tema[tom].onContainer }}>
        {texto}
      </Text>
    </View>
  );
}
