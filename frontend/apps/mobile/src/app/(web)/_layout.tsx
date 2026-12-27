import { Stack } from 'expo-router';
import { GuardaDeSessao } from '../../compartilhado/navegacao/GuardaDeSessao';

// Painel (DS 11.9): cada tela desenha a própria moldura.
export default function LayoutDoPainel() {
  return (
    <GuardaDeSessao exige="liberada">
      <Stack screenOptions={{ headerShown: false }} />
    </GuardaDeSessao>
  );
}
