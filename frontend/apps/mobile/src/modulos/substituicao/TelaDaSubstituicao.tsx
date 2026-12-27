// Tela do síndico (ativa e registra o retorno) e do subsíndico (só consulta), em qualquer modalidade.
import { Carregando, ErroAoCarregar, Indisponivel } from '../../compartilhado/componentes/Estados';
import { Pagina } from '../../compartilhado/componentes/Pagina';
import { useContexto } from '../contexto/ContextoProvider';
import { Substituicao } from './Substituicao';

export function TelaDaSubstituicao() {
  const { ativa, opcoes, erro, recarregar, perdaDeMandato } = useContexto();
  const contexto = ativa?.contexto;
  const tem = (papel: string) => contexto?.papeis.some((p) => p.papel === papel);
  const papel = tem('sindico') ? 'sindico' : tem('subsindico') ? 'subsindico' : null;

  return (
    <Pagina>
      {erro ? (
        <ErroAoCarregar erro={erro} aoTentar={recarregar} />
      ) : !opcoes ? (
        <Carregando />
      ) : !contexto || !papel ? (
        <Indisponivel
          descricao={
            perdaDeMandato && perdaDeMandato.condominioId === contexto?.condominio_id
              ? perdaDeMandato.texto
              : undefined
          }
        />
      ) : (
        <Substituicao
          key={contexto.condominio_id}
          destino={{ condominioId: contexto.condominio_id, papel, prefixo: '/v1/sindico' }}
          fuso={contexto.fuso_horario}
          podeOperar={papel === 'sindico'}
        />
      )}
    </Pagina>
  );
}
