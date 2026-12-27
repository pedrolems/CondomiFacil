import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Pencil, UserRoundCheck } from 'lucide-react-native';
import { space } from '@condomifacil/design-tokens';
import { Banner, Button, Choice, Dialog, Text } from '@condomifacil/ui';
import { Carregando, ErroAoCarregar } from '../../compartilhado/componentes/Estados';
import { useAvisar } from '../../compartilhado/provedores/AvisosProvider';
import { formatarData, hojeNoFuso } from '../../compartilhado/utilitarios/datas';
import { textoDoErroDeDados } from '../../compartilhado/utilitarios/erros-de-dados';
import { Cartao } from '../contexto/CartaoDaUnidade';
import { SituacaoDaUnidade } from '../contexto/SituacaoDaUnidade';
import {
  Desocupacao,
  ESCOLHER_HABILITADO,
  MudancaDeMorador,
  RetornoDoProprietario,
} from './AcoesDaUnidade';
import { Titulo } from './comum';
import { Contratos, situacaoDoContrato } from './Contratos';
import { useContratos } from './consultas-de-governanca';
import {
  useBlocos,
  useDefinirHabilitado,
  useUnidade,
  useVinculosDaUnidade,
  type Painel,
  type Unidade,
  type Vinculo,
} from './consultas';
import { funcoesDe, TIPO_DE_VINCULO } from './rotulos';
import { SeloDeRegularizacao } from './Unidades';

const vinculoNaUnidade = (v: Vinculo, unidadeId: string) =>
  v.unidades.filter((u) => u.unidade_id === unidadeId);

/** Escolha e confirmação do morador habilitado (RN-CD-04). */
function TrocaDeHabilitado({
  painel,
  unidade,
  pessoas,
}: {
  painel: Painel;
  unidade: Unidade;
  pessoas: Vinculo[];
}) {
  const avisar = useAvisar();
  const definir = useDefinirHabilitado(painel, unidade.id);
  const [aberto, setAberto] = useState(false);
  const [escolhido, setEscolhido] = useState<{ id: string; nome: string }>();
  const [confirmando, setConfirmando] = useState(false);
  const atual = unidade.morador_habilitado;
  const elegiveis = pessoas.flatMap((p) =>
    vinculoNaUnidade(p, unidade.id)
      .filter(
        (u) =>
          u.tipo_vinculo !== 'dependente' && u.vinculo_unidade_id !== atual?.vinculo_unidade_id,
      )
      .map((u) => ({ id: u.vinculo_unidade_id, nome: p.nome, tipo: u.tipo_vinculo })),
  );
  const fechar = () => {
    setAberto(false);
    setEscolhido(undefined);
    setConfirmando(false);
  };
  const gravar = (id: string) =>
    definir.mutate(id, {
      onSuccess: () => {
        fechar();
        avisar('Morador habilitado definido.');
      },
      onError: fechar,
    });

  return (
    <>
      {definir.error && <Banner tom="danger" texto={textoDoErroDeDados(definir.error)} anunciar />}
      <Button
        rotulo="Definir morador habilitado"
        icone={UserRoundCheck}
        variante="secundario"
        onPress={() => setAberto(true)}
      />
      <Dialog
        titulo={confirmando ? 'Trocar o morador habilitado?' : 'Definir morador habilitado'}
        visivel={aberto}
        aoFechar={fechar}
      >
        {confirmando && escolhido && atual ? (
          <>
            <Text>{`${escolhido.nome} passa a ser o morador habilitado. ${atual.nome} deixa de ser o morador habilitado.`}</Text>
            <Button
              rotulo="Trocar morador habilitado"
              carregando={definir.isPending}
              onPress={() => gravar(escolhido.id)}
            />
            <Button rotulo="Manter como está" variante="secundario" onPress={fechar} />
          </>
        ) : (
          <>
            {elegiveis.length ? (
              <View role="radiogroup" aria-label="Pessoas da unidade">
                {elegiveis.map((e) => (
                  <Choice
                    key={e.id}
                    tipo="radio"
                    rotulo={`${e.nome} · ${TIPO_DE_VINCULO[e.tipo]}`}
                    marcado={escolhido?.id === e.id}
                    onChange={() => setEscolhido(e)}
                  />
                ))}
              </View>
            ) : (
              <Text>Nenhuma outra pessoa desta unidade pode ser o morador habilitado.</Text>
            )}
            {/* Sem habilitado atual não há troca a confirmar. */}
            {escolhido && (
              <Button
                rotulo={atual ? 'Continuar' : 'Definir'}
                carregando={definir.isPending}
                onPress={() => (atual ? setConfirmando(true) : gravar(escolhido.id))}
              />
            )}
            <Button rotulo="Cancelar" variante="secundario" onPress={fechar} />
          </>
        )}
      </Dialog>
    </>
  );
}

export function UnidadeDetalhe({ painel, unidadeId }: { painel: Painel; unidadeId: string }) {
  const router = useRouter();
  const consulta = useUnidade(painel, unidadeId);
  const pessoas = useVinculosDaUnidade(painel, unidadeId);
  const blocos = useBlocos(painel);
  const contratos = useContratos(painel, unidadeId);

  if (consulta.isPending) return <Carregando />;
  const unidade = consulta.data;
  if (!unidade) {
    return <ErroAoCarregar erro={consulta.error} aoTentar={() => void consulta.refetch()} />;
  }
  const habilitado = unidade.morador_habilitado;
  const bloco = unidade.bloco_id
    ? (blocos.data?.find((b) => b.id === unidade.bloco_id)?.nome ?? '—')
    : 'Sem bloco';
  const hoje = hojeNoFuso(painel.fuso);
  // Com contrato vigente, desocupar e retorno não fazem sentido; a API é a autoridade.
  const semContratoVigente = !contratos.data?.some(
    (c) => situacaoDoContrato(c, hoje) === 'vigente',
  );
  const situacao = unidade.situacao_ocupacao;

  return (
    <>
      <Titulo
        texto={`Unidade ${unidade.identificacao}`}
        acao={
          <Button
            rotulo="Editar unidade"
            icone={Pencil}
            variante="secundario"
            onPress={() =>
              router.push(`/condominios/${painel.condominioId}/unidades/${unidade.id}/editar`)
            }
          />
        }
      />
      <SituacaoDaUnidade situacao={unidade.situacao_ocupacao} />
      {unidade.regularizacao_pendente && <SeloDeRegularizacao />}
      <Cartao titulo="Dados da unidade">
        <Text>{bloco}</Text>
        <Text>
          {`Fração ideal: ${unidade.fracao_ideal == null ? 'Não informada' : String(unidade.fracao_ideal).replace('.', ',')}`}
        </Text>
        <Text>
          {habilitado
            ? `Morador habilitado: ${habilitado.nome}, desde ${formatarData(habilitado.inicio, painel.fuso)}`
            : 'Morador habilitado: nenhum'}
        </Text>
      </Cartao>
      <Cartao titulo="Pessoas da unidade">
        {pessoas.isPending ? (
          <Carregando />
        ) : !pessoas.data ? (
          <ErroAoCarregar erro={pessoas.error} aoTentar={() => void pessoas.refetch()} />
        ) : !pessoas.data.length ? (
          <Text tom="secondary">Nenhuma pessoa nesta unidade.</Text>
        ) : (
          pessoas.data.map((p) => (
            <View key={p.id} style={{ paddingVertical: space[2] }}>
              <Text variante="label">{p.nome}</Text>
              <Text variante="bodySm" tom="secondary">
                {vinculoNaUnidade(p, unidade.id)
                  .map((u) => TIPO_DE_VINCULO[u.tipo_vinculo])
                  .join(' · ') || funcoesDe(p)}
              </Text>
              {vinculoNaUnidade(p, unidade.id).map((v) => (
                <View
                  key={v.vinculo_unidade_id}
                  style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}
                >
                  <MudancaDeMorador
                    painel={painel}
                    unidade={unidade}
                    pessoa={p}
                    vinculo={v}
                    contrato={contratos.data?.find(
                      (c) => c.inquilino_vinculo_id === p.id && !c.encerrado_em,
                    )}
                  />
                  {v.tipo_vinculo === 'proprietario_representante' &&
                    situacao !== 'residida_pelo_proprietario' &&
                    contratos.data &&
                    semContratoVigente && (
                      <RetornoDoProprietario
                        painel={painel}
                        unidade={unidade}
                        pessoa={p}
                        vinculo={v}
                      />
                    )}
                </View>
              ))}
            </View>
          ))
        )}
      </Cartao>
      <Contratos painel={painel} unidade={unidade} consulta={contratos} />
      {situacao !== 'desocupada' && !habilitado && (
        <Banner tom="warning" texto={ESCOLHER_HABILITADO} />
      )}
      {situacao !== 'desocupada' && contratos.data && semContratoVigente && (
        <Desocupacao painel={painel} unidade={unidade} />
      )}
      {/* Unidade desocupada não tem morador habilitado (RN-CD-24). */}
      {unidade.situacao_ocupacao !== 'desocupada' && pessoas.data && (
        <TrocaDeHabilitado painel={painel} unidade={unidade} pessoas={pessoas.data} />
      )}
    </>
  );
}
