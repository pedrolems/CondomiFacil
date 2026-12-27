// Mudança de morador, desocupação e retorno do proprietário (RN-CD-07, 18, 20, 24, 25).
import { useState } from 'react';
import { House, LogIn, LogOut } from 'lucide-react-native';
import { Banner, DateField } from '@condomifacil/ui';
import { useAvisar } from '../../compartilhado/provedores/AvisosProvider';
import { formatarData, hojeNoFuso, instanteDoFato } from '../../compartilhado/utilitarios/datas';
import { AcaoEmDialogo, BotaoDeEnvio, conferirData, Efeito, Motivo, useEnvio } from './acoes';
import type { Painel, Unidade, Vinculo } from './consultas';
import type { Contrato } from './consultas-de-governanca';

export const ESCOLHER_HABILITADO =
  'Escolha quem passa a responder pela unidade ou marque-a como desocupada.';
const FIM_DA_CARENCIA =
  'Contrato vencido é encerrado e o inquilino que está na carência perde o acesso na hora.';

type VinculoNaUnidade = Vinculo['unidades'][number];
const caminho = (unidade: Unidade, acao: string) =>
  `unidades/${encodeURIComponent(unidade.id)}/${acao}`;

function FormularioDeMudanca({
  painel,
  unidade,
  pessoa,
  vinculo,
  contrato,
  fechar,
}: {
  painel: Painel;
  unidade: Unidade;
  pessoa: Vinculo;
  vinculo: VinculoNaUnidade;
  contrato?: Contrato;
  fechar: () => void;
}) {
  const avisar = useAvisar();
  const hoje = hojeNoFuso(painel.fuso);
  const [data, setData] = useState(formatarData(hoje));
  const [motivo, setMotivo] = useState('');
  const envio = useEnvio<'saida_em'>(painel, {
    esquema: 'MudancaMoradorAdministradora',
    campos: ['saida_em'],
    aoConcluir: () => {
      fechar();
      avisar('Mudança registrada.');
    },
  });
  const inquilino = vinculo.tipo_vinculo === 'inquilino';
  const habilitado = unidade.morador_habilitado?.vinculo_unidade_id === vinculo.vinculo_unidade_id;

  const enviar = () => {
    const d = conferirData(data, {
      hoje,
      minimo: inquilino ? contrato?.inicio_contratual : undefined,
      antesDoMinimo: 'A data de saída não pode ser anterior à de início do contrato.',
    });
    if (envio.recusar({ saida_em: d.erro }) || !d.dia) return;
    envio.enviar(caminho(unidade, 'mudancas-de-morador'), {
      vinculo_unidade_id: vinculo.vinculo_unidade_id,
      saida_em: instanteDoFato(d.dia, painel.fuso, 'fim').toISOString(),
      ...(motivo && { motivo }),
    });
  };

  return (
    <>
      <DateField
        rotulo="Data de saída"
        valor={data}
        onChange={setData}
        erro={envio.erros.saida_em}
      />
      <Motivo
        opcoes={{
          venda_do_imovel: 'Venda do imóvel',
          mudanca_de_endereco: 'Mudança de endereço',
          fim_da_locacao: 'Fim da locação',
          cadastro_errado: 'Cadastro errado',
          outro: 'Outro',
        }}
        valor={motivo}
        onChange={setMotivo}
      />
      {inquilino && (
        <Banner
          tom="info"
          texto="Quem sai é o inquilino: o contrato de locação é encerrado na data da saída. Ele e os dependentes perdem o acesso na hora, sem carência."
        />
      )}
      {habilitado && <Banner tom="warning" texto={ESCOLHER_HABILITADO} />}
      <Efeito>{`${pessoa.nome} sai da unidade. O acesso é desativado na hora; o histórico fica.`}</Efeito>
      <BotaoDeEnvio envio={envio} rotulo="Confirmar mudança" onPress={enviar} />
    </>
  );
}

export function MudancaDeMorador(props: {
  painel: Painel;
  unidade: Unidade;
  pessoa: Vinculo;
  vinculo: VinculoNaUnidade;
  contrato?: Contrato;
}) {
  const { nome } = props.pessoa;
  return (
    <AcaoEmDialogo
      rotulo="Registrar mudança"
      nomeAcessivel={`Registrar mudança de ${nome}`}
      titulo={`Registrar mudança de ${nome}`}
      icone={LogOut}
      variante="texto"
    >
      {(fechar) => <FormularioDeMudanca {...props} fechar={fechar} />}
    </AcaoEmDialogo>
  );
}

function FormularioDeDesocupacao({
  painel,
  unidade,
  fechar,
}: {
  painel: Painel;
  unidade: Unidade;
  fechar: () => void;
}) {
  const avisar = useAvisar();
  const hoje = hojeNoFuso(painel.fuso);
  const [data, setData] = useState(formatarData(hoje));
  const envio = useEnvio<'desde'>(painel, {
    esquema: 'UnidadeAdministradora',
    campos: ['desde'],
    aoConcluir: () => {
      fechar();
      avisar('Unidade marcada como desocupada.');
    },
  });
  const enviar = () => {
    const d = conferirData(data, { hoje });
    if (envio.recusar({ desde: d.erro }) || !d.dia) return;
    envio.enviar(caminho(unidade, 'desocupacao'), {
      desde: instanteDoFato(d.dia, painel.fuso, 'inicio').toISOString(),
    });
  };
  return (
    <>
      <Efeito>{`Ninguém mora na unidade. O proprietário vota e responde por todas as cobranças. ${FIM_DA_CARENCIA}`}</Efeito>
      <DateField
        rotulo="Desocupada desde"
        valor={data}
        onChange={setData}
        erro={envio.erros.desde}
      />
      <BotaoDeEnvio envio={envio} rotulo="Marcar como desocupada" onPress={enviar} />
    </>
  );
}

export function Desocupacao(props: { painel: Painel; unidade: Unidade }) {
  return (
    <AcaoEmDialogo
      rotulo="Marcar como desocupada"
      titulo="Marcar a unidade como desocupada?"
      icone={House}
    >
      {(fechar) => <FormularioDeDesocupacao {...props} fechar={fechar} />}
    </AcaoEmDialogo>
  );
}

function FormularioDeRetorno({
  painel,
  unidade,
  pessoa,
  vinculo,
  fechar,
}: {
  painel: Painel;
  unidade: Unidade;
  pessoa: Vinculo;
  vinculo: VinculoNaUnidade;
  fechar: () => void;
}) {
  const avisar = useAvisar();
  const hoje = hojeNoFuso(painel.fuso);
  const [data, setData] = useState(formatarData(hoje));
  const envio = useEnvio<'inicio'>(painel, {
    esquema: 'UnidadeAdministradora',
    campos: ['inicio'],
    aoConcluir: () => {
      fechar();
      avisar(`${pessoa.nome} agora é o morador habilitado da unidade.`);
    },
  });
  const enviar = () => {
    const d = conferirData(data, { hoje });
    if (envio.recusar({ inicio: d.erro }) || !d.dia) return;
    envio.enviar(caminho(unidade, 'retorno-do-proprietario'), {
      vinculo_unidade_id: vinculo.vinculo_unidade_id,
      // Hoje: sem `inicio`, vale o instante do servidor.
      ...(d.dia !== hoje && {
        inicio: instanteDoFato(d.dia, painel.fuso, 'inicio').toISOString(),
      }),
    });
  };
  return (
    <>
      <Efeito>{`${pessoa.nome} volta a ser o morador habilitado da unidade. ${FIM_DA_CARENCIA}`}</Efeito>
      <DateField
        rotulo="Data do retorno"
        valor={data}
        onChange={setData}
        erro={envio.erros.inicio}
      />
      <BotaoDeEnvio envio={envio} rotulo="Confirmar retorno" onPress={enviar} />
    </>
  );
}

export function RetornoDoProprietario(props: {
  painel: Painel;
  unidade: Unidade;
  pessoa: Vinculo;
  vinculo: VinculoNaUnidade;
}) {
  const { nome } = props.pessoa;
  return (
    <AcaoEmDialogo
      rotulo="Proprietário volta a morar"
      nomeAcessivel={`Proprietário volta a morar: ${nome}`}
      titulo={`${nome} volta a morar na unidade?`}
      icone={LogIn}
      variante="texto"
    >
      {(fechar) => <FormularioDeRetorno {...props} fechar={fechar} />}
    </AcaoEmDialogo>
  );
}
