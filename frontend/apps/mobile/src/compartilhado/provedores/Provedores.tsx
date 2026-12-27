import type { ReactNode } from 'react';
import { ContextoProvider } from '../../modulos/contexto/ContextoProvider';
import { AvisosProvider } from './AvisosProvider';
import { DadosProvider } from './DadosProvider';

/** Dados, avisos e contexto; dentro da sessão e do tema. */
export function Provedores({ children }: { children: ReactNode }) {
  return (
    <DadosProvider>
      <AvisosProvider>
        <ContextoProvider>{children}</ContextoProvider>
      </AvisosProvider>
    </DadosProvider>
  );
}
