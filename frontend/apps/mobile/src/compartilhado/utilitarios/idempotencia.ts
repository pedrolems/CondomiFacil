import { useCallback, useRef } from 'react';
import { novoIdentificador } from '../../infraestrutura/seguranca/novo-identificador';

/**
 * Uma `Idempotency-Key` por envio: repetir o mesmo corpo (falha de rede) reutiliza a chave; corpo
 * alterado gera outra. `concluir` descarta depois do sucesso.
 */
export function useChaveDeIdempotencia() {
  const atual = useRef<{ corpo: string; chave: string }>(undefined);
  const chavePara = useCallback((corpo: unknown) => {
    const texto = JSON.stringify(corpo);
    if (atual.current?.corpo !== texto) {
      atual.current = { corpo: texto, chave: novoIdentificador('') };
    }
    return atual.current.chave;
  }, []);
  const concluir = useCallback(() => {
    atual.current = undefined;
  }, []);
  return { chavePara, concluir };
}
