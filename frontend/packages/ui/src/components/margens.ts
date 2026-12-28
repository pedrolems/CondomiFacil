import { useContext } from 'react';
import { initialWindowMetrics, SafeAreaInsetsContext } from 'react-native-safe-area-context';

const SEM_MARGENS = { top: 0, right: 0, bottom: 0, left: 0 };

/** Margens da área segura do aparelho; na web, e sem o provedor (Storybook, testes), são zero. */
export function useMargens() {
  const margens = useContext(SafeAreaInsetsContext) ?? SEM_MARGENS;
  // No Android de ponta a ponta a margem de baixo chega a incluir o teclado aberto, que já é
  // descontado à parte; o limite é a margem de quando o app abriu, sem teclado.
  const semTeclado = initialWindowMetrics?.insets.bottom ?? margens.bottom;
  return { ...margens, bottom: Math.min(margens.bottom, semTeclado) };
}
