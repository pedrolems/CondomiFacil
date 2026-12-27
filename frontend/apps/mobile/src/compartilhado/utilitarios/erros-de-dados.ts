import { textoDoErro, TEXTOS } from '../../modulos/acesso/mensagens';
import { ErroApi } from '../../infraestrutura/api/erros';

/** Nestes status a `mensagem` do servidor é o texto aprovado. */
const COM_MENSAGEM_DO_SERVIDOR = new Set([400, 403, 404, 409, 422]);

export function textoDoErroDeDados(erro: unknown): string {
  if (erro instanceof ErroApi) {
    if (erro.status === 429) {
      const s = erro.esperarSegundos;
      return s ? `${TEXTOS.limiteDeTaxa} Espere cerca de ${s} s.` : TEXTOS.limiteDeTaxa;
    }
    if (COM_MENSAGEM_DO_SERVIDOR.has(erro.status) && erro.message) return erro.message;
  }
  return textoDoErro(erro);
}

/** 400: cada detalhe vai para o seu campo; o que não tem campo na tela fica no aviso geral. */
export function errosPorCampo<C extends string>(
  erro: unknown,
  campos: readonly C[],
): { porCampo: Partial<Record<C, string>>; geral?: string } {
  const porCampo: Partial<Record<C, string>> = {};
  if (erro instanceof ErroApi && erro.status === 400) {
    for (const d of erro.detalhes ?? []) {
      const campo = campos.find((c) => c === d.campo);
      if (campo) porCampo[campo] = d.mensagem;
    }
    if (Object.keys(porCampo).length) return { porCampo };
  }
  return { porCampo, geral: textoDoErroDeDados(erro) };
}
