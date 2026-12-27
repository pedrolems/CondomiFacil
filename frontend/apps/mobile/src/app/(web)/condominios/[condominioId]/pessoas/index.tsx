import { Pessoas } from '../../../../../modulos/administracao/Pessoas';
import { TelaDoPainel } from '../../../../../modulos/administracao/Moldura';

export default function Rota() {
  return <TelaDoPainel secao="pessoas">{(painel) => <Pessoas painel={painel} />}</TelaDoPainel>;
}
