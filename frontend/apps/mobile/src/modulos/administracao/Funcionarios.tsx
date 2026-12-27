// Funcionários ativos e desligamento (RN-CD-08, 09).
import { useState } from 'react';
import { View } from 'react-native';
import { UserCheck, UserMinus } from 'lucide-react-native';
import { space } from '@condomifacil/design-tokens';
import { DataTable, DateField, Selo, SelectField, TextField } from '@condomifacil/ui';
import { useAvisar } from '../../compartilhado/provedores/AvisosProvider';
import { formatarData, hojeNoFuso } from '../../compartilhado/utilitarios/datas';
import { AcaoEmDialogo, BotaoDeEnvio, conferirData, Efeito, Motivo, useEnvio } from './acoes';
import { Lista, Titulo, useAtraso, useCompacta } from './comum';
import type { Painel } from './consultas';
import {
  useFuncionarios,
  type FiltrosDeFuncionario,
  type Funcionario,
} from './consultas-de-governanca';

const ORDENS = [
  { valor: 'nome', rotulo: 'Nome: de A a Z' },
  { valor: '-nome', rotulo: 'Nome: de Z a A' },
  { valor: 'admitido_em', rotulo: 'Admissão: mais antiga primeiro' },
  { valor: '-admitido_em', rotulo: 'Admissão: mais recente primeiro' },
];

function FormularioDeDesligamento({
  painel,
  funcionario,
  fechar,
}: {
  painel: Painel;
  funcionario: Funcionario;
  fechar: () => void;
}) {
  const avisar = useAvisar();
  const hoje = hojeNoFuso(painel.fuso);
  const [data, setData] = useState(formatarData(hoje));
  const [motivo, setMotivo] = useState('');
  const envio = useEnvio<'desligado_em'>(painel, {
    esquema: 'DesligamentoFuncionarioAdministradora',
    campos: ['desligado_em'],
    aoConcluir: () => {
      fechar();
      avisar(`${funcionario.nome} desligado.`);
    },
  });
  const enviar = () => {
    const d = conferirData(data, { hoje });
    if (envio.recusar({ desligado_em: d.erro }) || !d.dia) return;
    envio.enviar(`funcionarios/${encodeURIComponent(funcionario.id)}/desligamento`, {
      desligado_em: d.dia,
      ...(motivo && { motivo }),
    });
  };
  return (
    <>
      <Efeito>O acesso é desativado na hora; o histórico fica.</Efeito>
      <DateField
        rotulo="Data do desligamento"
        valor={data}
        onChange={setData}
        erro={envio.erros.desligado_em}
      />
      <Motivo
        opcoes={{
          pedido_do_funcionario: 'Pedido do funcionário',
          dispensa: 'Dispensa',
          fim_do_contrato_com_a_empresa: 'Fim do contrato com a empresa',
          cadastro_errado: 'Cadastro errado',
          outro: 'Outro',
        }}
        valor={motivo}
        onChange={setMotivo}
      />
      <BotaoDeEnvio envio={envio} rotulo="Desligar funcionário" onPress={enviar} />
    </>
  );
}

export function Funcionarios({ painel }: { painel: Painel }) {
  const compacta = useCompacta();
  const [busca, setBusca] = useState('');
  const [setor, setSetor] = useState('');
  const [ordenar, setOrdenar] = useState<FiltrosDeFuncionario['ordenar']>('nome');
  const texto = useAtraso(busca.trim());
  const doSetor = useAtraso(setor.trim());
  const consulta = useFuncionarios(painel, {
    busca: texto || undefined,
    setor: doSetor || undefined,
    ordenar,
  });

  return (
    <>
      <Titulo texto="Funcionários" />
      <View style={{ gap: space[3], maxWidth: 640 }}>
        <TextField rotulo="Buscar por nome ou empresa" valor={busca} onChangeText={setBusca} />
        <TextField rotulo="Setor" valor={setor} onChangeText={setSetor} autoCapitalize="none" />
        <SelectField
          rotulo="Ordem"
          valor={ordenar}
          onChange={(v) => setOrdenar(v as FiltrosDeFuncionario['ordenar'])}
          opcoes={ORDENS}
        />
      </View>
      <Lista
        consulta={consulta}
        vazio={texto || doSetor ? 'Nenhum funcionário encontrado.' : 'Nenhum funcionário ativo.'}
      >
        {(funcionarios) => (
          <DataTable
            rotulo="Funcionários"
            compacta={compacta}
            colunas={[
              { chave: 'nome', titulo: 'Nome' },
              { chave: 'setor', titulo: 'Setor' },
              { chave: 'empresa', titulo: 'Empresa' },
              { chave: 'admissao', titulo: 'Admissão' },
              { chave: 'estado', titulo: 'Estado' },
              { chave: 'acoes', titulo: 'Ações' },
            ]}
            linhas={funcionarios.map((f) => ({
              chave: f.id,
              celulas: [
                f.nome,
                f.setor,
                f.empresa_nome ?? 'Próprio',
                formatarData(f.admitido_em),
                f.desligado_em ? (
                  <Selo
                    key="e"
                    tom="neutral"
                    icone={UserMinus}
                    texto={`Desligado em ${formatarData(f.desligado_em)}`}
                  />
                ) : (
                  <Selo key="e" tom="success" icone={UserCheck} texto="Ativo" />
                ),
                f.desligado_em ? (
                  ''
                ) : (
                  <AcaoEmDialogo
                    key="a"
                    rotulo="Desligar"
                    nomeAcessivel={`Desligar ${f.nome}`}
                    titulo={`Desligar ${f.nome}?`}
                    variante="texto"
                  >
                    {(fechar) => (
                      <FormularioDeDesligamento painel={painel} funcionario={f} fechar={fechar} />
                    )}
                  </AcaoEmDialogo>
                ),
              ],
            }))}
          />
        )}
      </Lista>
    </>
  );
}
