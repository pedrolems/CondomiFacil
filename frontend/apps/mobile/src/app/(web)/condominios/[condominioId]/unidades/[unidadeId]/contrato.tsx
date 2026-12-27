import { useLocalSearchParams } from 'expo-router';
import { TelaDoPainel } from '../../../../../../modulos/administracao/Moldura';
import { NovoContrato } from '../../../../../../modulos/administracao/NovoContrato';

export default function Rota() {
  const { unidadeId } = useLocalSearchParams<{ unidadeId: string }>();
  return (
    <TelaDoPainel secao="unidades">
      {(painel) => <NovoContrato key={unidadeId} painel={painel} unidadeId={unidadeId} />}
    </TelaDoPainel>
  );
}
