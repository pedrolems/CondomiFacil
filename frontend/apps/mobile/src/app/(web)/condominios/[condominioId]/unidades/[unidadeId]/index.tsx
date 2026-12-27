import { useLocalSearchParams } from 'expo-router';
import { UnidadeDetalhe } from '../../../../../../modulos/administracao/UnidadeDetalhe';
import { TelaDoPainel } from '../../../../../../modulos/administracao/Moldura';

export default function Rota() {
  const { unidadeId } = useLocalSearchParams<{ unidadeId: string }>();
  return (
    <TelaDoPainel secao="unidades">
      {(painel) => <UnidadeDetalhe key={unidadeId} painel={painel} unidadeId={unidadeId} />}
    </TelaDoPainel>
  );
}
