import { TelaDoPainel } from '../../../../../modulos/administracao/Moldura';
import { Mandatos } from '../../../../../modulos/administracao/Mandatos';

export default function Rota() {
  return <TelaDoPainel secao="mandatos">{(painel) => <Mandatos painel={painel} />}</TelaDoPainel>;
}
