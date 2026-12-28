import { initialWindowMetrics, useSafeAreaInsets } from 'react-native-safe-area-context';

/** Margens da área segura do aparelho; na web são zero. */
export function useMargens() {
  const margens = useSafeAreaInsets();
  // No Android de ponta a ponta a margem de baixo chega a incluir o teclado aberto, que já é
  // descontado à parte; o limite é a margem de quando o app abriu, sem teclado.
  const semTeclado = initialWindowMetrics?.insets.bottom ?? margens.bottom;
  return { ...margens, bottom: Math.min(margens.bottom, semTeclado) };
}
