// Contratos de locação da unidade: lista, renovação e encerramento (RN-CD-20, 21).
import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { CalendarCheck, CalendarX, CircleSlash, UserPlus } from 'lucide-react-native';
import { space } from '@condomifacil/design-tokens';
import { Button, DateField, lerData, Selo, Text } from '@condomifacil/ui';
import { Carregando, ErroAoCarregar } from '../../compartilhado/componentes/Estados';
import { useAvisar } from '../../compartilhado/provedores/AvisosProvider';
import { formatarData, hojeNoFuso } from '../../compartilhado/utilitarios/datas';
import { Cartao } from '../contexto/CartaoDaUnidade';
import { AcaoEmDialogo, BotaoDeEnvio, conferirData, Efeito, Motivo, useEnvio } from './acoes';
import type { Painel, Unidade } from './consultas';
import type { Contrato, useContratos } from './consultas-de-governanca';

export function situacaoDoContrato(c: Contrato, hoje: string) {
  if (c.encerrado_em) return 'encerrado';
  return c.fim_contratual && c.fim_contratual < hoje ? 'vencido' : 'vigente';
}

const SELOS = {
  vigente: { tom: 'success', icone: CalendarCheck, texto: 'Vigente' },
  vencido: { tom: 'warning', icone: CalendarX, texto: 'Vencido' },
  encerrado: { tom: 'neutral', icone: CircleSlash, texto: 'Encerrado' },
} as const;

const caminho = (c: Contrato, acao: string) =>
  `contratos-de-locacao/${encodeURIComponent(c.id)}/${acao}`;

type Props = { painel: Painel; contrato: Contrato; fechar: () => void };

function FormularioDeRenovacao({ painel, contrato, fechar }: Props) {
  const avisar = useAvisar();
  const [data, setData] = useState(
    contrato.fim_contratual ? formatarData(contrato.fim_contratual) : '',
  );
  const envio = useEnvio<'fim_contratual'>(painel, {
    esquema: 'ContratoLocacaoAdministradora',
    campos: ['fim_contratual'],
    aoConcluir: () => {
      fechar();
      avisar('Contrato renovado.');
    },
  });
  const enviar = () => {
    const fim = data ? lerData(data) : null;
    const erro = !data
      ? undefined
      : !fim
        ? conferirData(data).erro
        : fim < contrato.inicio_contratual
          ? 'A data de fim do contrato não pode ser anterior à de início.'
          : fim < hojeNoFuso(painel.fuso)
            ? 'A nova data de fim não pode estar no passado.'
            : undefined;
    if (envio.recusar({ fim_contratual: erro })) return;
    envio.enviar(caminho(contrato, 'renovacao'), { fim_contratual: fim });
  };
  return (
    <>
      <DateField
        rotulo="Nova data de fim"
        ajuda="Em branco: prazo indeterminado."
        valor={data}
        onChange={setData}
        erro={envio.erros.fim_contratual}
      />
      <BotaoDeEnvio envio={envio} rotulo="Renovar contrato" onPress={enviar} />
    </>
  );
}

function FormularioDeEncerramento({ painel, contrato, fechar }: Props) {
  const avisar = useAvisar();
  const hoje = hojeNoFuso(painel.fuso);
  const [data, setData] = useState(formatarData(hoje));
  const [motivo, setMotivo] = useState('');
  const envio = useEnvio<'encerrado_em'>(painel, {
    esquema: 'ContratoLocacaoAdministradora',
    campos: ['encerrado_em'],
    aoConcluir: () => {
      fechar();
      avisar('Contrato encerrado.');
    },
  });
  const enviar = () => {
    const d = conferirData(data, {
      hoje,
      minimo: contrato.inicio_contratual,
      antesDoMinimo: 'A data de encerramento não pode ser anterior à de início do contrato.',
    });
    if (envio.recusar({ encerrado_em: d.erro }) || !d.dia) return;
    envio.enviar(caminho(contrato, 'encerramento'), {
      encerrado_em: d.dia,
      ...(motivo && { motivo }),
    });
  };
  return (
    <>
      <DateField
        rotulo="Data de encerramento"
        valor={data}
        onChange={setData}
        erro={envio.erros.encerrado_em}
      />
      <Motivo
        opcoes={{
          fim_do_prazo: 'Fim do prazo',
          saida_antecipada: 'Saída antecipada',
          acordo_entre_as_partes: 'Acordo entre as partes',
          outro: 'Outro',
        }}
        valor={motivo}
        onChange={setMotivo}
      />
      {/* A carência é parâmetro do condomínio, que a API não informa: sem número de dias. */}
      <Efeito>
        Depois do fim da locação (o que vier primeiro: encerramento ou fim do contrato), o inquilino
        e os dependentes ainda entram durante a carência.
      </Efeito>
      <BotaoDeEnvio envio={envio} rotulo="Encerrar contrato" onPress={enviar} />
    </>
  );
}

export function Contratos({
  painel,
  unidade,
  consulta,
}: {
  painel: Painel;
  unidade: Unidade;
  consulta: ReturnType<typeof useContratos>;
}) {
  const router = useRouter();
  const hoje = hojeNoFuso(painel.fuso);
  const contratos = consulta.data;
  return (
    <Cartao titulo="Contratos de locação">
      {consulta.isPending ? (
        <Carregando />
      ) : !contratos ? (
        <ErroAoCarregar erro={consulta.error} aoTentar={() => void consulta.refetch()} />
      ) : (
        <>
          {!contratos.length && <Text tom="secondary">Nenhum contrato nesta unidade.</Text>}
          {contratos.map((c) => (
            <View key={c.id} style={{ paddingVertical: space[2], gap: space[2] }}>
              <Text variante="label">{c.inquilino_nome}</Text>
              <Text variante="bodySm" tom="secondary">
                {`Início: ${formatarData(c.inicio_contratual)} · ${c.fim_contratual ? `Fim: ${formatarData(c.fim_contratual)}` : 'Prazo indeterminado'}${c.encerrado_em ? ` · Encerrado em ${formatarData(c.encerrado_em)}` : ''}`}
              </Text>
              <Selo {...SELOS[situacaoDoContrato(c, hoje)]} />
              {!c.encerrado_em && (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
                  <AcaoEmDialogo
                    rotulo="Renovar contrato"
                    nomeAcessivel={`Renovar contrato de ${c.inquilino_nome}`}
                    titulo={`Renovar contrato de ${c.inquilino_nome}`}
                  >
                    {(fechar) => (
                      <FormularioDeRenovacao painel={painel} contrato={c} fechar={fechar} />
                    )}
                  </AcaoEmDialogo>
                  <AcaoEmDialogo
                    rotulo="Encerrar contrato"
                    nomeAcessivel={`Encerrar contrato de ${c.inquilino_nome}`}
                    titulo={`Encerrar o contrato de ${c.inquilino_nome}?`}
                    variante="texto"
                  >
                    {(fechar) => (
                      <FormularioDeEncerramento painel={painel} contrato={c} fechar={fechar} />
                    )}
                  </AcaoEmDialogo>
                </View>
              )}
            </View>
          ))}
          {!contratos.some((c) => situacaoDoContrato(c, hoje) === 'vigente') && (
            <Button
              rotulo="Cadastrar inquilino"
              icone={UserPlus}
              variante="secundario"
              onPress={() =>
                router.push(`/condominios/${painel.condominioId}/unidades/${unidade.id}/contrato`)
              }
            />
          )}
        </>
      )}
    </Cartao>
  );
}
