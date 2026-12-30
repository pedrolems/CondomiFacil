export const ARMAZENAMENTO = Symbol('ARMAZENAMENTO');

/** Objetos privados, guardados só pelo id do arquivo (UUID). Nome original não entra aqui. */
export interface ArmazenamentoDeObjetos {
  /** Grava inteiro ou nada; id repetido é erro. */
  guardar(id: string, conteudo: Buffer): Promise<void>;
  ler(id: string): Promise<Buffer>;
  apagar(id: string): Promise<void>;
}
