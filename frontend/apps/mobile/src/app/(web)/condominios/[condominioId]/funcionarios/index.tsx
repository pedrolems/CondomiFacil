import { TelaDoPainel } from '../../../../../modulos/administracao/Moldura';
import { Funcionarios } from '../../../../../modulos/administracao/Funcionarios';

export default function Rota() {
  return (
    <TelaDoPainel secao="funcionarios">{(painel) => <Funcionarios painel={painel} />}</TelaDoPainel>
  );
}
