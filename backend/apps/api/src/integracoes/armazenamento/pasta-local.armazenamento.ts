// Adaptador de desenvolvimento: pasta local, só dados fictícios.
import { link, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { ErroDeAplicacao } from '../../compartilhado/erros/index.js';
import { UUID } from '../../compartilhado/uuid.js';
import type { ArmazenamentoDeObjetos } from '../../modulos/arquivos/index.js';

const indisponivel = () =>
  Promise.reject(
    new ErroDeAplicacao(
      503,
      'SERVICO_INDISPONIVEL',
      'Os arquivos estão indisponíveis neste ambiente.',
    ),
  );

/** Fora de dev não há armazenamento: cada uso responde 503, e o resto da API segue. */
export const armazenamentoIndisponivel: ArmazenamentoDeObjetos = {
  guardar: indisponivel,
  ler: indisponivel,
  apagar: indisponivel,
};

export function armazenamentoLocal(ambiente: string, pasta: string): ArmazenamentoDeObjetos {
  if (ambiente !== 'dev') return armazenamentoIndisponivel;
  const caminho = (id: string) => {
    // Só UUID vira caminho: nada de travessia.
    if (!UUID.test(id)) throw new Error('identificador de objeto inválido');
    return path.join(pasta, id);
  };
  return {
    async guardar(id, conteudo) {
      const destino = caminho(id);
      await mkdir(pasta, { recursive: true, mode: 0o700 });
      const parcial = `${destino}.parcial`;
      try {
        await writeFile(parcial, conteudo, { flag: 'wx', mode: 0o600 });
        // link não sobrescreve objeto existente, ao contrário de rename.
        await link(parcial, destino);
      } finally {
        await rm(parcial, { force: true });
      }
    },
    // Sem o erro do Node, que traz o caminho.
    ler: async (id) => {
      try {
        return await readFile(caminho(id));
      } catch {
        throw new Error('objeto ausente no armazenamento');
      }
    },
    apagar: (id) => rm(caminho(id), { force: true }),
  };
}
