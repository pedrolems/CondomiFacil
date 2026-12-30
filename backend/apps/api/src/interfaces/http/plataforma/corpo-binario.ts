import type { Readable } from 'node:stream';
import { RegraDeNegocioViolada } from '../../../compartilhado/erros/index.js';

const excedido = () =>
  new RegraDeNegocioViolada('COMPROVANTE_TAMANHO_EXCEDIDO', 'O arquivo pode ter no máximo 10 MB.');

/**
 * Corpo cru, contado em fluxo (Content-Length não vale como prova). Cada parte é copiada para um
 * buffer só, que dobra até o limite: guardar as partes deixaria um envio de 1 byte por parte esgotar
 * a memória. Passou do limite: recusa na hora e descarta o resto.
 */
export function lerCorpo(corpo: Readable, limite: number): Promise<Buffer> {
  return new Promise((resolver, rejeitar) => {
    const interrompido = () => new Error('corpo interrompido');
    // Já terminado é corpo vazio; já destruído não emite mais nada.
    if (corpo.readableEnded) return resolver(Buffer.alloc(0));
    if (corpo.destroyed) return rejeitar(interrompido());
    let destino = Buffer.alloc(0);
    let total = 0;
    const receber = (parte: Buffer) => {
      const novo = total + parte.length;
      if (novo > limite) {
        corpo.off('data', receber);
        destino = Buffer.alloc(0);
        corpo.resume();
        rejeitar(excedido());
        return;
      }
      if (novo > destino.length) {
        const maior = Buffer.alloc(Math.min(limite, Math.max(novo, destino.length * 2)));
        destino.copy(maior, 0, 0, total);
        destino = maior;
      }
      parte.copy(destino, total);
      total = novo;
    };
    corpo.on('data', receber);
    corpo.once('end', () => resolver(destino.subarray(0, total)));
    corpo.once('error', rejeitar);
    // Envio interrompido; depois do 'end', não faz nada.
    corpo.once('close', () => rejeitar(interrompido()));
  });
}
