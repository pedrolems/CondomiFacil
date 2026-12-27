import { PreCadastro } from '../../../../../modulos/administracao/PreCadastro';
import { TelaDoPainel } from '../../../../../modulos/administracao/Moldura';

export default function Rota() {
  return <TelaDoPainel secao="pessoas">{(painel) => <PreCadastro painel={painel} />}</TelaDoPainel>;
}
