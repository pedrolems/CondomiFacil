// Registro de mandato (RN-CD-10, RN-VO-06).
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Button, DateField, Dialog, lerData, SelectField } from '@condomifacil/ui';
import { Carregando, ErroAoCarregar } from '../../compartilhado/componentes/Estados';
import { useAvisar } from '../../compartilhado/provedores/AvisosProvider';
import {
  formatarData,
  hojeNoFuso,
  instanteDoFato,
  instanteNoFuso,
  somarDias,
} from '../../compartilhado/utilitarios/datas';
import { nomeDaUnidade } from '../contexto/papeis';
import { BotaoDeEnvio, conferirData, Efeito, useEnvio } from './acoes';
import { Formulario, Titulo } from './comum';
import type { Painel } from './consultas';
import { useTodasAsPessoas, type Mandato } from './consultas-de-governanca';
import { FUNCAO_DO_MANDATO } from './Mandatos';

const CAMPOS = [
  'funcao',
  'vinculo_condominio_id',
  'unidade_referencia_id',
  'inicio',
  'fim',
] as const;

export function NovoMandato({ painel }: { painel: Painel }) {
  const router = useRouter();
  const avisar = useAvisar();
  const pessoas = useTodasAsPessoas(painel);
  const hoje = hojeNoFuso(painel.fuso);
  const [funcao, setFuncao] = useState<Mandato['funcao'] | null>(null);
  const [pessoa, setPessoa] = useState<string | null>(null);
  const [unidade, setUnidade] = useState<string | null>(null);
  const [inicio, setInicio] = useState(formatarData(hoje));
  const [fim, setFim] = useState('');
  const [confirmando, setConfirmando] = useState(false);
  const envio = useEnvio<(typeof CAMPOS)[number]>(painel, {
    esquema: 'MandatoAdministradora',
    campos: CAMPOS,
    aoConcluir: () => {
      avisar('Mandato registrado.');
      router.replace(`/condominios/${painel.condominioId}/mandatos`);
    },
  });

  if (pessoas.isPending) return <Carregando />;
  if (!pessoas.data) {
    return <ErroAoCarregar erro={pessoas.error} aoTentar={() => void pessoas.refetch()} />;
  }
  const escolhida = pessoas.data.find((p) => p.id === pessoa);
  const comUnidade = funcao !== null && funcao !== 'sindico_profissional';
  const exigeUnidade = funcao === 'sindico_morador' || funcao === 'subsindico';
  const unidadesDaPessoa = [
    ...new Map((escolhida?.unidades ?? []).map((u) => [u.unidade_id, u])).values(),
  ];

  const corpo = () => {
    const i = conferirData(inicio);
    const f = fim ? lerData(fim) : null;
    const erros = {
      funcao: funcao ? undefined : 'Campo obrigatório.',
      vinculo_condominio_id: escolhida ? undefined : 'Campo obrigatório.',
      unidade_referencia_id: exigeUnidade && !unidade ? 'Campo obrigatório.' : undefined,
      inicio: i.erro,
      fim: !fim
        ? undefined
        : !f
          ? conferirData(fim).erro
          : i.dia && f < i.dia
            ? 'O fim do mandato não pode ser anterior ao início.'
            : undefined,
    };
    if (envio.recusar(erros)) return null;
    return {
      vinculo_condominio_id: escolhida!.id,
      funcao: funcao!,
      inicio: instanteDoFato(i.dia!, painel.fuso, 'inicio').toISOString(),
      ...(comUnidade && unidade && { unidade_referencia_id: unidade }),
      // `[inicio, fim)`: o último dia vale inteiro.
      ...(f && { fim: instanteNoFuso(somarDias(f, 1), painel.fuso).toISOString() }),
    };
  };

  return (
    <>
      <Titulo texto="Registrar mandato" />
      <Formulario>
        <SelectField
          rotulo="Função"
          valor={funcao}
          erro={envio.erros.funcao}
          opcoes={Object.entries(FUNCAO_DO_MANDATO).map(([valor, rotulo]) => ({ valor, rotulo }))}
          onChange={(v) => {
            setFuncao(v as Mandato['funcao']);
            setUnidade(null);
          }}
        />
        <SelectField
          rotulo="Pessoa"
          comBusca
          valor={pessoa}
          erro={envio.erros.vinculo_condominio_id}
          opcoes={pessoas.data.map((p) => ({ valor: p.id, rotulo: p.nome, descricao: p.email }))}
          onChange={(v) => {
            setPessoa(v);
            setUnidade(null);
          }}
        />
        {comUnidade && (
          <SelectField
            rotulo={exigeUnidade ? 'Unidade do mandato' : 'Unidade do mandato (opcional)'}
            valor={unidade}
            erro={envio.erros.unidade_referencia_id}
            ajuda={escolhida ? undefined : 'Escolha a pessoa primeiro.'}
            opcoes={[
              ...(exigeUnidade ? [] : [{ valor: '', rotulo: 'Nenhuma' }]),
              ...unidadesDaPessoa.map((u) => ({ valor: u.unidade_id, rotulo: nomeDaUnidade(u) })),
            ]}
            onChange={setUnidade}
          />
        )}
        <DateField
          rotulo="Início do mandato"
          valor={inicio}
          onChange={setInicio}
          erro={envio.erros.inicio}
        />
        <DateField
          rotulo="Fim do mandato (opcional)"
          ajuda="Último dia do mandato, em dd/mm/aaaa."
          valor={fim}
          onChange={setFim}
          erro={envio.erros.fim}
        />
        <Button rotulo="Registrar" onPress={() => corpo() && setConfirmando(true)} />
        <Dialog
          titulo="Registrar o mandato?"
          visivel={confirmando}
          aoFechar={() => setConfirmando(false)}
        >
          <Efeito>{`${escolhida?.nome} passa a ter as funções do cargo a partir de ${inicio}. Um mandato registrado por engano só sai sendo encerrado.`}</Efeito>
          <BotaoDeEnvio
            envio={envio}
            rotulo="Confirmar registro"
            onPress={() => {
              const c = corpo();
              if (c) envio.enviar('mandatos', c);
              else setConfirmando(false);
            }}
          />
          <Button rotulo="Voltar" variante="secundario" onPress={() => setConfirmando(false)} />
        </Dialog>
      </Formulario>
    </>
  );
}
