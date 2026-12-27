// Substituição do síndico por ausência programada (RN-CD-12, 27, 28), na administradora e no
// síndico. O subsíndico só consulta.
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CalendarCheck, CalendarClock, CalendarX } from 'lucide-react-native';
import { DateField, lerData, Selo, Text, TextField } from '@condomifacil/ui';
import type { ComponentesAdministradora } from '@condomifacil/shared-types/administradora';
import { Carregando, ErroAoCarregar } from '../../compartilhado/componentes/Estados';
import { useAvisar } from '../../compartilhado/provedores/AvisosProvider';
import {
  formatarData,
  hojeNoFuso,
  horaNoFuso,
  instanteNoFuso,
  somarDias,
  ultimoDia,
} from '../../compartilhado/utilitarios/datas';
import {
  AcaoEmDialogo,
  BotaoDeEnvio,
  conferirData,
  Efeito,
  Motivo,
  useEnvio,
} from '../administracao/acoes';
import { conferirCom, useApi, type Destino } from '../administracao/consultas';
import { useMandatos, type Mandato } from '../administracao/consultas-de-governanca';
import { Cartao } from '../contexto/CartaoDaUnidade';

type Situacao = ComponentesAdministradora['schemas']['SubstituicaoAdministradora'];

export const SO_DO_SINDICO =
  'Esta função é do síndico. Você passa a ter acesso quando a substituição pelo subsíndico estiver ativa.';
const FIM_DOS_MANDATOS = 'O fim previsto não pode passar do fim dos mandatos';

const MOTIVOS = {
  ferias: 'Férias',
  viagem: 'Viagem',
  afastamento_temporario: 'Afastamento temporário',
  outro: 'Outro',
};

const mascararHora = (texto: string) => {
  const d = texto.replace(/\D/g, '').slice(0, 4);
  return [d.slice(0, 2), d.slice(2)].filter(Boolean).join(':');
};
const HORA_VALIDA = /^([01]\d|2[0-3]):[0-5]\d$/;

type PropsDoFormulario = {
  destino: Destino;
  fuso: string;
  /** Instante em que acaba o primeiro dos dois mandatos, quando se sabe (administradora). */
  limite?: string;
  fechar: () => void;
};

function FormularioDeAusencia({ destino, fuso, limite, fechar }: PropsDoFormulario) {
  const avisar = useAvisar();
  const hoje = hojeNoFuso(fuso);
  const [inicio, setInicio] = useState(formatarData(hoje));
  const [hora, setHora] = useState('');
  const [fim, setFim] = useState('');
  const [motivo, setMotivo] = useState('');
  const envio = useEnvio<'inicio' | 'hora' | 'fim_previsto'>(destino, {
    esquema: 'SubstituicaoAdministradora',
    campos: ['inicio', 'fim_previsto'],
    aoConcluir: () => {
      fechar();
      avisar('Substituição registrada.');
    },
  });

  const enviar = () => {
    const i = inicio ? lerData(inicio) : hoje;
    const f = fim ? lerData(fim) : null;
    const erros = {
      inicio: !i
        ? conferirData(inicio).erro
        : i < hoje
          ? 'O início não pode ser um dia anterior a hoje.'
          : undefined,
      hora: hora && !HORA_VALIDA.test(hora) ? 'Informe uma hora válida, como 14:30.' : undefined,
      fim_previsto: !fim
        ? 'Informe o fim previsto.'
        : !f
          ? conferirData(fim).erro
          : i && f < i
            ? 'O fim previsto não pode ser anterior ao início.'
            : limite && f > ultimoDia(limite, fuso)
              ? `${FIM_DOS_MANDATOS} (${formatarData(ultimoDia(limite, fuso))}).`
              : undefined,
    };
    if (envio.recusar(erros)) return;
    // Fim exclusivo: o dia escolhido vale inteiro, sem passar do fim dos mandatos.
    const ate = instanteNoFuso(somarDias(f!, 1), fuso).getTime();
    envio.enviar('substituicao/ativacao', {
      // Hoje sem hora: sem `inicio`, vale o instante do pedido.
      ...((i !== hoje || hora) && {
        inicio: instanteNoFuso(i!, fuso, hora || '00:00').toISOString(),
      }),
      fim_previsto: new Date(limite ? Math.min(ate, Date.parse(limite)) : ate).toISOString(),
      ...(motivo && { motivo }),
    });
  };

  return (
    <>
      <Efeito>
        O subsíndico ganha as funções de síndico, exceto ativar e desativar a substituição.
      </Efeito>
      <DateField rotulo="Início" valor={inicio} onChange={setInicio} erro={envio.erros.inicio} />
      <TextField
        rotulo="Hora de início (opcional)"
        ajuda="hh:mm. Em branco: hoje, começa agora; outro dia, à meia-noite."
        inputMode="numeric"
        valor={hora}
        onChangeText={(t) => setHora(mascararHora(t))}
        erro={envio.erros.hora}
      />
      <DateField
        rotulo="Fim previsto"
        ajuda="Último dia da substituição, em dd/mm/aaaa."
        valor={fim}
        onChange={setFim}
        // Sem a data do limite (síndico), a recusa do servidor é o fim dos mandatos.
        erro={
          envio.erros.fim_previsto === 'Valor inválido.'
            ? `${FIM_DOS_MANDATOS}.`
            : envio.erros.fim_previsto
        }
      />
      <Motivo opcoes={MOTIVOS} valor={motivo} onChange={setMotivo} />
      <BotaoDeEnvio envio={envio} rotulo="Registrar ausência" onPress={enviar} />
    </>
  );
}

/** Só a administradora lista mandatos; é deles que sai a data limite. */
function AusenciaDaAdministradora(props: PropsDoFormulario) {
  const painel = { ...props.destino, fuso: props.fuso, prefixo: '/v1/administradora' as const };
  const vigentes = useMandatos(painel, { vigentes: 'true' });
  const limite = (vigentes.data?.pages.flatMap((p) => p.itens) ?? [])
    .filter((m: Mandato) => m.funcao !== 'conselho_fiscal' && m.fim)
    .map((m) => m.fim!)
    .sort((a, b) => Date.parse(a) - Date.parse(b))[0];
  return <FormularioDeAusencia {...props} limite={limite} />;
}

function Retorno({
  destino,
  agendada,
  fechar,
}: {
  destino: Destino;
  agendada: boolean;
  fechar: () => void;
}) {
  const avisar = useAvisar();
  const envio = useEnvio(destino, {
    esquema: 'SubstituicaoAdministradora',
    aoConcluir: () => {
      fechar();
      avisar(agendada ? 'Substituição agendada cancelada.' : 'Retorno registrado.');
    },
  });
  return (
    <>
      <Efeito>
        {agendada
          ? 'A substituição não começa.'
          : 'O subsíndico perde as funções de síndico na hora.'}
      </Efeito>
      <BotaoDeEnvio
        envio={envio}
        rotulo="Confirmar"
        onPress={() => envio.enviar('substituicao/desativacao', {})}
      />
    </>
  );
}

const quando = (instante: string, fuso: string) => {
  const hora = horaNoFuso(new Date(instante), fuso);
  return `${formatarData(instante, fuso)}${hora === '00:00' ? '' : ` às ${hora}`}`;
};

export function Substituicao({
  destino,
  fuso,
  podeOperar,
}: {
  destino: Destino;
  fuso: string;
  podeOperar: boolean;
}) {
  const { cliente, opcoes, chave, base } = useApi(destino);
  const conferir = conferirCom(destino, 'SubstituicaoAdministradora');
  const consulta = useQuery({
    queryKey: chave('substituicao'),
    queryFn: async ({ signal }) =>
      conferir<Situacao>(
        await cliente.requisitar('GET', `${base}/substituicao`, undefined, opcoes(signal)),
      ),
  });
  const dados = consulta.data;

  let corpo;
  if (consulta.isPending) corpo = <Carregando />;
  else if (!dados) {
    corpo = <ErroAoCarregar erro={consulta.error} aoTentar={() => void consulta.refetch()} />;
  } else {
    const s = dados.substituicao?.estado === 'encerrada' ? null : dados.substituicao;
    const agendada = !dados.ativa && Boolean(s);
    const Formulario =
      destino.papel === 'administradora' ? AusenciaDaAdministradora : FormularioDeAusencia;
    corpo = (
      <>
        {dados.ativa ? (
          <Selo tom="info" icone={CalendarCheck} texto="Ativa" />
        ) : agendada ? (
          <Selo tom="warning" icone={CalendarClock} texto="Agendada" />
        ) : (
          <Selo tom="neutral" icone={CalendarX} texto="Inativa" />
        )}
        {s && (
          <>
            <Text>{`Quem substitui: ${s.beneficiario.nome}`}</Text>
            <Text>{`Início: ${quando(s.inicio, fuso)}`}</Text>
            <Text>{`Fim previsto: ${formatarData(ultimoDia(s.fim_previsto, fuso))}`}</Text>
            {s.motivo && (
              <Text>{`Motivo: ${MOTIVOS[s.motivo as keyof typeof MOTIVOS] ?? s.motivo}`}</Text>
            )}
          </>
        )}
        {!s && !dados.subsindico_disponivel && (
          <Text>Substituição indisponível: o condomínio não tem subsíndico.</Text>
        )}
        {!podeOperar && !dados.ativa && <Text>{SO_DO_SINDICO}</Text>}
        {podeOperar && s && (
          <AcaoEmDialogo
            rotulo={agendada ? 'Cancelar substituição' : 'Registrar retorno'}
            titulo={agendada ? 'Cancelar a substituição?' : 'Registrar o retorno?'}
          >
            {(fechar) => <Retorno destino={destino} agendada={agendada} fechar={fechar} />}
          </AcaoEmDialogo>
        )}
        {podeOperar && !s && dados.subsindico_disponivel && (
          <AcaoEmDialogo rotulo="Registrar ausência" titulo="Registrar ausência do síndico">
            {(fechar) => <Formulario destino={destino} fuso={fuso} fechar={fechar} />}
          </AcaoEmDialogo>
        )}
      </>
    );
  }
  return <Cartao titulo="Substituição do síndico">{corpo}</Cartao>;
}
