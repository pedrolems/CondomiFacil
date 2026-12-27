import { useQuery } from '@tanstack/react-query';
import { validarMorador, type ComponentesMorador } from '@condomifacil/shared-types/morador';
import {
  validarProprietarioNaoResidente,
  type ComponentesProprietarioNaoResidente,
} from '@condomifacil/shared-types/proprietario-nao-residente';
import type { ClienteSessao } from '../../infraestrutura/api/cliente-sessao';
import { RespostaForaDoContrato } from '../../infraestrutura/api/erros';
import { useSessao } from '../acesso/SessaoProvider';
import type { Contexto, UnidadeDoContexto } from './papeis';

type Morador = ComponentesMorador['schemas'];
type Proprietario = ComponentesProprietarioNaoResidente['schemas'];

export type DadosDaUnidade =
  | {
      papel: 'morador';
      condominio: Morador['CondominioMorador'];
      unidade: Morador['UnidadeMorador'];
    }
  | {
      papel: 'proprietario_nao_residente';
      unidade: Proprietario['UnidadeProprietarioNaoResidente'];
    };

function conferir<T>(valido: boolean, dado: unknown): T {
  if (!valido) throw new RespostaForaDoContrato('corpo fora do contrato da unidade');
  return dado as T;
}

async function consultar(
  cliente: ClienteSessao,
  papel: UnidadeDoContexto['papel'],
  condominioId: string,
  unidadeId: string,
  signal: AbortSignal,
): Promise<DadosDaUnidade> {
  const opcoes = {
    cabecalhos: { 'X-Condominio-Id': condominioId, 'X-Unidade-Id': unidadeId },
    signal,
  };
  const ler = (caminho: string) => cliente.requisitar('GET', caminho, undefined, opcoes);
  if (papel === 'proprietario_nao_residente') {
    const u = await ler('/v1/proprietario-nao-residente/unidade');
    return {
      papel,
      unidade: conferir(
        validarProprietarioNaoResidente('UnidadeProprietarioNaoResidente', u).valido,
        u,
      ),
    };
  }
  const [c, u] = await Promise.all([ler('/v1/morador/condominio'), ler('/v1/morador/unidade')]);
  return {
    papel,
    condominio: conferir(validarMorador('CondominioMorador', c).valido, c),
    unidade: conferir(validarMorador('UnidadeMorador', u).valido, u),
  };
}

export function useUnidadeAtiva(contexto: Contexto, unidade: UnidadeDoContexto) {
  const { cliente, perfil } = useSessao();
  return useQuery({
    queryKey: [
      perfil?.id,
      contexto.condominio_id,
      unidade.unidade_id,
      unidade.papel,
      'unidade-ativa',
      null,
    ],
    queryFn: ({ signal }) =>
      consultar(cliente, unidade.papel, contexto.condominio_id, unidade.unidade_id, signal),
  });
}
