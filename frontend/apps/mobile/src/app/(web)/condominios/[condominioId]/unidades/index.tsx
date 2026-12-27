import { Unidades } from '../../../../../modulos/administracao/Unidades';
import { TelaDoPainel } from '../../../../../modulos/administracao/Moldura';

export default function Rota() {
  return <TelaDoPainel secao="unidades">{(painel) => <Unidades painel={painel} />}</TelaDoPainel>;
}
