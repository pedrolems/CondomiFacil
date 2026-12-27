import { useEffect } from 'react';
import { AccessibilityInfo, Platform, View } from 'react-native';
import { radius, space } from '@condomifacil/design-tokens';
import { useTheme } from '../../theme/ThemeProvider';
import { Text } from '../Text/Text';

export type MensagemRapidaProps = {
  texto: string;
  aoFechar: () => void;
  duracaoMs?: number;
};

/** Mensagem rápida (DS 10.11): confirma no rodapé por 5 segundos; nunca para erro que exige ação. */
export function MensagemRapida({ texto, aoFechar, duracaoMs = 5000 }: MensagemRapidaProps) {
  const { tema } = useTheme();
  useEffect(() => {
    const id = setTimeout(aoFechar, duracaoMs);
    return () => clearTimeout(id);
  }, [aoFechar, duracaoMs]);
  useEffect(() => {
    if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(texto);
  }, [texto]);
  return (
    <View
      role="status"
      accessibilityLiveRegion="polite"
      style={{
        position: 'absolute',
        left: space[4],
        right: space[4],
        bottom: space[6],
        alignItems: 'center',
        pointerEvents: 'none',
      }}
    >
      <View
        style={{
          maxWidth: 480,
          padding: space[3],
          borderRadius: radius.md,
          backgroundColor: tema.text.primary,
        }}
      >
        <Text variante="bodySm" style={{ color: tema.bg }}>
          {texto}
        </Text>
      </View>
    </View>
  );
}
