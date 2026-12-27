import { NovaUnidade } from '../../../../../modulos/administracao/FormularioDeUnidade';
import { TelaDoPainel } from '../../../../../modulos/administracao/Moldura';

export default function Rota() {
  return (
    <TelaDoPainel secao="unidades">{(painel) => <NovaUnidade painel={painel} />}</TelaDoPainel>
  );
}
