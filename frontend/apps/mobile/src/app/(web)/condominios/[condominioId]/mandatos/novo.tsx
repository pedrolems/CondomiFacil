import { TelaDoPainel } from '../../../../../modulos/administracao/Moldura';
import { NovoMandato } from '../../../../../modulos/administracao/NovoMandato';

export default function Rota() {
  return (
    <TelaDoPainel secao="mandatos">{(painel) => <NovoMandato painel={painel} />}</TelaDoPainel>
  );
}
