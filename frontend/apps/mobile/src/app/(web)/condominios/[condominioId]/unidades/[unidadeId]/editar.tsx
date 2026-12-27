import { useLocalSearchParams } from 'expo-router';
import { EditarUnidade } from '../../../../../../modulos/administracao/FormularioDeUnidade';
import { TelaDoPainel } from '../../../../../../modulos/administracao/Moldura';

export default function Rota() {
  const { unidadeId } = useLocalSearchParams<{ unidadeId: string }>();
  return (
    <TelaDoPainel secao="unidades">
      {(painel) => <EditarUnidade key={unidadeId} painel={painel} unidadeId={unidadeId} />}
    </TelaDoPainel>
  );
}
