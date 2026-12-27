import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Banner, Button, SelectField, TextField } from '@condomifacil/ui';
import { Carregando, ErroAoCarregar } from '../../compartilhado/componentes/Estados';
import { useAvisar } from '../../compartilhado/provedores/AvisosProvider';
import { errosPorCampo } from '../../compartilhado/utilitarios/erros-de-dados';
import { useChaveDeIdempotencia } from '../../compartilhado/utilitarios/idempotencia';
import { ErroApi } from '../../infraestrutura/api/erros';
import { usePausa } from '../acesso/hooks';
import { Formulario, Titulo } from './comum';
import {
  useBlocos,
  useGravarUnidade,
  useUnidade,
  type Bloco,
  type Painel,
  type Unidade,
} from './consultas';

const SEM_BLOCO = '';
const CAMPOS = ['identificacao', 'bloco_id', 'fracao_ideal'] as const;
type Erros = Partial<Record<(typeof CAMPOS)[number], string>>;

/** O estado inicial é lido uma vez: a `versao` enviada é a que a pessoa viu (C21-12). */
function Campos({
  painel,
  blocos,
  unidade,
  aoMudarNoServidor,
  aviso,
}: {
  painel: Painel;
  blocos: Bloco[];
  unidade?: Unidade;
  aoMudarNoServidor: (mensagem: string) => void;
  aviso?: string;
}) {
  const router = useRouter();
  const avisar = useAvisar();
  const gravar = useGravarUnidade(painel);
  const idempotencia = useChaveDeIdempotencia();
  const { pausado, pausar } = usePausa();
  const [identificacao, setIdentificacao] = useState(unidade?.identificacao ?? '');
  const [bloco, setBloco] = useState(unidade?.bloco_id ?? SEM_BLOCO);
  const [fracao, setFracao] = useState(
    unidade?.fracao_ideal == null ? '' : String(unidade.fracao_ideal).replace('.', ','),
  );
  const [erros, setErros] = useState<Erros>({});
  const [geral, setGeral] = useState<string>();

  const enviar = () => {
    const numero = fracao.trim() ? Number(fracao.trim().replace(',', '.')) : null;
    const locais: Erros = {};
    if (!identificacao.trim()) locais.identificacao = 'Campo obrigatório.';
    if (numero !== null && !(numero > 0)) locais.fracao_ideal = 'Informe um número maior que zero.';
    setErros(locais);
    setGeral(undefined);
    if (Object.keys(locais).length) return;

    const corpo = {
      identificacao: identificacao.trim(),
      bloco_id: bloco || null,
      fracao_ideal: numero,
      ...(unidade?.versao !== undefined && { versao: unidade.versao }),
    };
    gravar.mutate(
      unidade ? { id: unidade.id, corpo } : { corpo, chave: idempotencia.chavePara(corpo) },
      {
        onSuccess: (gravada) => {
          idempotencia.concluir();
          avisar(unidade ? 'Unidade atualizada.' : 'Unidade cadastrada.');
          router.replace(`/condominios/${painel.condominioId}/unidades/${gravada.id}`);
        },
        onError: (e) => {
          if (e instanceof ErroApi && e.status === 429) pausar(e.esperarSegundos ?? 60);
          if (unidade && e instanceof ErroApi && e.codigo === 'CONFLITO_DADO_ALTERADO') {
            aoMudarNoServidor(e.message);
            return;
          }
          const r = errosPorCampo(e, CAMPOS);
          setErros(r.porCampo);
          setGeral(r.geral);
        },
      },
    );
  };

  return (
    <Formulario>
      {(geral ?? aviso) && <Banner tom="danger" texto={(geral ?? aviso)!} anunciar />}
      <TextField
        rotulo="Identificação"
        ajuda="Por exemplo: Apto 101, Casa 12 ou Sala 304."
        valor={identificacao}
        onChangeText={setIdentificacao}
        erro={erros.identificacao}
      />
      {Boolean(blocos.length) && (
        <SelectField
          rotulo="Bloco"
          valor={bloco}
          onChange={setBloco}
          erro={erros.bloco_id}
          opcoes={[
            { valor: SEM_BLOCO, rotulo: 'Sem bloco' },
            ...blocos.map((b) => ({ valor: b.id, rotulo: b.nome })),
          ]}
        />
      )}
      <TextField
        rotulo="Fração ideal (opcional)"
        keyboardType="decimal-pad"
        valor={fracao}
        onChangeText={setFracao}
        erro={erros.fracao_ideal}
      />
      <Button
        rotulo={unidade ? 'Salvar unidade' : 'Cadastrar unidade'}
        carregando={gravar.isPending}
        onPress={enviar}
        {...(pausado
          ? ({
              desabilitado: true,
              motivoDesabilitado: 'Aguarde um pouco para tentar de novo.',
            } as const)
          : ({ desabilitado: false } as const))}
      />
    </Formulario>
  );
}

export function NovaUnidade({ painel }: { painel: Painel }) {
  const blocos = useBlocos(painel);
  return (
    <>
      <Titulo texto="Nova unidade" />
      {blocos.isPending ? (
        <Carregando />
      ) : !blocos.data ? (
        <ErroAoCarregar erro={blocos.error} aoTentar={() => void blocos.refetch()} />
      ) : (
        <Campos painel={painel} blocos={blocos.data} aoMudarNoServidor={() => undefined} />
      )}
    </>
  );
}

export function EditarUnidade({ painel, unidadeId }: { painel: Painel; unidadeId: string }) {
  const blocos = useBlocos(painel);
  const consulta = useUnidade(painel, unidadeId);
  const [recarga, setRecarga] = useState<{ n: number; aviso?: string }>({ n: 0 });
  // Dados em cache podem estar velhos: o formulário só abre com a leitura desta visita.
  const pronta = consulta.isFetchedAfterMount && !consulta.isError;

  return (
    <>
      <Titulo texto="Editar unidade" />
      {consulta.isError && !consulta.isFetching ? (
        <ErroAoCarregar erro={consulta.error} aoTentar={() => void consulta.refetch()} />
      ) : blocos.error && !blocos.data ? (
        <ErroAoCarregar erro={blocos.error} aoTentar={() => void blocos.refetch()} />
      ) : !blocos.data || !consulta.data || (!pronta && recarga.n === 0) ? (
        <Carregando />
      ) : (
        <Campos
          key={recarga.n}
          painel={painel}
          blocos={blocos.data}
          unidade={consulta.data}
          aviso={recarga.aviso}
          aoMudarNoServidor={(aviso) => {
            void consulta.refetch().then(() => setRecarga((r) => ({ n: r.n + 1, aviso })));
          }}
        />
      )}
    </>
  );
}
