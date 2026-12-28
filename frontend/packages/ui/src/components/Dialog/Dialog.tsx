import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View } from 'react-native';
import { radius, space } from '@condomifacil/design-tokens';
import { useTheme } from '../../theme/ThemeProvider';
import { Button } from '../Button/Button';
import { useMargens } from '../margens';
import { Text } from '../Text/Text';

export type DialogProps = {
  titulo: string;
  visivel: boolean;
  aoFechar: () => void;
  children: ReactNode;
  /** `rodape` é a folha inferior (DS 10.12), que sempre traz o botão "Fechar". */
  posicao?: 'centro' | 'rodape';
};

/**
 * Diálogo (DS 10.13) e folha inferior (DS 10.12). Na web o `Modal` prende o foco, fecha com Esc e
 * devolve o foco à origem.
 */
export function Dialog({ titulo, visivel, aoFechar, children, posicao = 'centro' }: DialogProps) {
  const { tema } = useTheme();
  const folha = posicao === 'rodape';
  const margens = useMargens();
  if (!visivel) return null;
  // No iOS a janela nunca encolhe com o teclado; no Android, só a do diálogo central encolhe.
  const sobeComTeclado = Platform.OS === 'ios' || (folha && Platform.OS === 'android');
  // A folha vai até a borda em todo build Android (sem isso, só nos de ponta a ponta), para a margem
  // segura valer uma vez só; a janela então não encolhe com o teclado.
  return (
    <Modal
      transparent
      visible
      statusBarTranslucent={folha}
      navigationBarTranslucent={folha}
      onRequestClose={aoFechar}
      aria-label={titulo}
    >
      <KeyboardAvoidingView
        behavior={sobeComTeclado ? 'padding' : undefined}
        style={{
          flex: 1,
          justifyContent: folha ? 'flex-end' : 'center',
          alignItems: 'center',
          // Só na horizontal: o respiro de baixo é do teclado, e o cartão já para em 90% da altura.
          paddingHorizontal: folha ? 0 : space[4],
          paddingTop: margens.top,
        }}
      >
        {/* Fundo: atalho de toque; o leitor e o teclado usam os botões. */}
        <Pressable
          aria-hidden
          tabIndex={-1}
          onPress={aoFechar}
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            backgroundColor: tema.scrim,
          }}
        />
        <View
          style={{
            width: '100%',
            maxWidth: folha ? 640 : 400,
            maxHeight: '90%',
            padding: space[4],
            // A folha encosta na borda de baixo: soma a área segura do aparelho.
            paddingBottom: space[4] + (folha ? margens.bottom : 0),
            gap: space[4],
            borderRadius: radius.lg,
            backgroundColor: tema.surfaceRaised,
          }}
        >
          <Text variante="titleMd" accessibilityRole="header" aria-level={2}>
            {titulo}
          </Text>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ gap: space[3], padding: space[1] }}
          >
            {children}
          </ScrollView>
          {folha && <Button rotulo="Fechar" variante="secundario" onPress={aoFechar} />}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
