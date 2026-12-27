import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { MensagemRapida } from '@condomifacil/ui';

const Contexto = createContext<((texto: string) => void) | null>(null);

/** Uma mensagem rápida por vez (DS 10.11), por cima de qualquer tela. */
export function AvisosProvider({ children }: { children: ReactNode }) {
  const [aviso, setAviso] = useState<{ texto: string; n: number } | null>(null);
  const avisar = useCallback(
    (texto: string) => setAviso((a) => ({ texto, n: (a?.n ?? 0) + 1 })),
    [],
  );
  const fechar = useCallback(() => setAviso(null), []);
  return (
    <Contexto.Provider value={avisar}>
      <View style={{ flex: 1 }}>
        {children}
        {aviso && <MensagemRapida key={aviso.n} texto={aviso.texto} aoFechar={fechar} />}
      </View>
    </Contexto.Provider>
  );
}

export function useAvisar() {
  const avisar = useContext(Contexto);
  if (!avisar) throw new Error('useAvisar precisa estar dentro de AvisosProvider.');
  return avisar;
}
