// Mandatos e substituição do síndico, só da administradora (RN-CD-10, 12, 13, RN-VO-15).
import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { CalendarCheck, CalendarClock, CircleSlash, Plus, XCircle } from 'lucide-react-native';
import { space } from '@condomifacil/design-tokens';
import { Button, Choice, DataTable, DateField, Selo, SelectField } from '@condomifacil/ui';
import { useAvisar } from '../../compartilhado/provedores/AvisosProvider';
import {
  diaNoFuso,
  formatarData,
  hojeNoFuso,
  instanteDoFato,
  ultimoDia,
} from '../../compartilhado/utilitarios/datas';
import { nomeDaUnidade } from '../contexto/papeis';
import { Substituicao } from '../substituicao/Substituicao';
import { AcaoEmDialogo, BotaoDeEnvio, conferirData, Efeito, Motivo, useEnvio } from './acoes';
import { Lista, Titulo, useCompacta } from './comum';
import { useBlocos, useTodasAsUnidades, type Painel } from './consultas';
import { useMandatos, type EncerramentoDeMandato, type Mandato } from './consultas-de-governanca';

export const FUNCAO_DO_MANDATO = {
  sindico_morador: 'Síndico morador',
  sindico_profissional: 'Síndico profissional',
  subsindico: 'Subsíndico',
  conselho_fiscal: 'Conselho fiscal',
} as const;

function situacao(m: Mandato, agora: number) {
  const inicio = Date.parse(m.inicio);
  const fim = m.fim ? Date.parse(m.fim) : null;
  if (fim !== null && fim <= inicio) return 'cancelado';
  if (inicio > agora) return 'futuro';
  return fim !== null && fim <= agora ? 'encerrado' : 'vigente';
}

const SELOS = {
  vigente: { tom: 'info', icone: CalendarCheck, texto: 'Vigente' },
  futuro: { tom: 'warning', icone: CalendarClock, texto: 'Ainda não começou' },
  encerrado: { tom: 'neutral', icone: CircleSlash, texto: 'Encerrado' },
  cancelado: { tom: 'neutral', icone: XCircle, texto: 'Cancelado' },
} as const;

/** O que acontece ao encerrar, pelo que se sabe dos mandatos vigentes. */
function efeito(m: Mandato, futuro: boolean, sub: Mandato | undefined) {
  if (futuro) {
    return 'Este mandato nunca passa a valer. O subsíndico não assume, o período fica livre para outro mandato e o histórico guarda o motivo.';
  }
  if (m.funcao === 'sindico_morador' || m.funcao === 'sindico_profissional') {
    return sub
      ? `${sub.nome}, no cargo de subsíndico, assume na hora as funções do síndico, exceto ativar e desativar a substituição, até começar um novo mandato. A substituição em aberto também se encerra.`
      : 'Não há subsíndico com mandato vigente: ninguém assume as funções do síndico. A substituição em aberto também se encerra.';
  }
  return `O cargo fica vago até a próxima eleição.${m.funcao === 'subsindico' ? ' A substituição em aberto também se encerra.' : ''}`;
}

function FormularioDeEncerramento({
  painel,
  mandato,
  fechar,
}: {
  painel: Painel;
  mandato: Mandato;
  fechar: () => void;
}) {
  const avisar = useAvisar();
  const futuro = Date.parse(mandato.inicio) > Date.now();
  const hoje = hojeNoFuso(painel.fuso);
  const [data, setData] = useState(formatarData(hoje));
  const [motivo, setMotivo] = useState('');
  const vigentes = useMandatos(painel, { vigentes: 'true', funcao: 'subsindico' });
  const envio = useEnvio<'fim' | 'encerramento_motivo', EncerramentoDeMandato>(painel, {
    esquema: 'EncerramentoMandatoAdministradora',
    campos: ['fim', 'encerramento_motivo'],
    aoConcluir: (r) => {
      fechar();
      avisar(
        futuro
          ? 'Mandato cancelado.'
          : r.subsindico_assume
            ? 'Mandato encerrado. O subsíndico assume as funções do síndico.'
            : r.alerta_sem_subsindico
              ? 'Mandato encerrado. O condomínio está sem subsíndico.'
              : 'Mandato encerrado.',
      );
    },
  });
  const enviar = () => {
    const d = futuro
      ? undefined
      : conferirData(data, {
          hoje,
          minimo: diaNoFuso(new Date(mandato.inicio), painel.fuso),
          antesDoMinimo: 'A data não pode ser anterior ao início do mandato.',
        });
    const erros = { fim: d?.erro, encerramento_motivo: motivo ? undefined : 'Escolha o motivo.' };
    if (envio.recusar(erros)) return;
    // Cancelar: agora (o servidor grava `fim = inicio`). Encerrar: nunca antes do início.
    const fim = d
      ? new Date(
          Math.max(
            Date.parse(mandato.inicio),
            instanteDoFato(d.dia!, painel.fuso, 'fim').getTime(),
          ),
        )
      : new Date(Date.now() - 60_000);
    envio.enviar(`mandatos/${encodeURIComponent(mandato.id)}/encerramento`, {
      fim: fim.toISOString(),
      encerramento_motivo: motivo,
    });
  };
  const sub = vigentes.data?.pages[0]?.itens[0];
  return (
    <>
      {!vigentes.isPending && <Efeito>{efeito(mandato, futuro, sub)}</Efeito>}
      {!futuro && (
        <DateField
          rotulo="Data do encerramento"
          valor={data}
          onChange={setData}
          erro={envio.erros.fim}
        />
      )}
      <Motivo
        obrigatorio
        opcoes={{
          renuncia: 'Renúncia',
          destituicao: 'Destituição',
          desligamento_profissional: 'Desligamento do síndico profissional',
        }}
        valor={motivo}
        onChange={setMotivo}
        erro={envio.erros.encerramento_motivo}
      />
      <BotaoDeEnvio
        envio={envio}
        rotulo={futuro ? 'Cancelar mandato' : 'Encerrar mandato'}
        onPress={enviar}
      />
    </>
  );
}

export function Mandatos({ painel }: { painel: Painel }) {
  const router = useRouter();
  const compacta = useCompacta();
  const [funcao, setFuncao] = useState('');
  const [soVigentes, setSoVigentes] = useState(false);
  const consulta = useMandatos(painel, {
    funcao: funcao || undefined,
    vigentes: soVigentes ? 'true' : undefined,
  });
  const unidades = useTodasAsUnidades(painel, true);
  const blocos = useBlocos(painel);
  const nomeDe = (id: string | null | undefined) => {
    if (!id) return 'Sem unidade';
    const u = unidades.data?.find((x) => x.id === id);
    if (!u) return '—';
    return nomeDaUnidade({
      identificacao: u.identificacao,
      bloco_nome: blocos.data?.find((b) => b.id === u.bloco_id)?.nome,
    });
  };

  return (
    <>
      <Titulo
        texto="Mandatos"
        acao={
          <Button
            rotulo="Registrar mandato"
            icone={Plus}
            onPress={() => router.push(`/condominios/${painel.condominioId}/mandatos/novo`)}
          />
        }
      />
      <View style={{ gap: space[3], maxWidth: 640 }}>
        <SelectField
          rotulo="Função"
          valor={funcao}
          onChange={setFuncao}
          opcoes={[
            { valor: '', rotulo: 'Todas as funções' },
            ...Object.entries(FUNCAO_DO_MANDATO).map(([valor, rotulo]) => ({ valor, rotulo })),
          ]}
        />
        <Choice
          tipo="checkbox"
          rotulo="Somente vigentes"
          marcado={soVigentes}
          onChange={() => setSoVigentes((v) => !v)}
        />
      </View>
      <Lista consulta={consulta} vazio="Nenhum mandato encontrado.">
        {(mandatos) => (
          <DataTable
            rotulo="Mandatos"
            compacta={compacta}
            colunas={[
              { chave: 'nome', titulo: 'Nome' },
              { chave: 'funcao', titulo: 'Função' },
              { chave: 'unidade', titulo: 'Unidade' },
              { chave: 'inicio', titulo: 'Início' },
              { chave: 'fim', titulo: 'Fim' },
              { chave: 'estado', titulo: 'Estado' },
              { chave: 'acoes', titulo: 'Ações' },
            ]}
            linhas={mandatos.map((m) => {
              const s = situacao(m, Date.now());
              const acao = s === 'futuro' ? 'Cancelar mandato' : 'Encerrar mandato';
              const emAberto = !m.encerramento_motivo && (s === 'futuro' || s === 'vigente');
              return {
                chave: m.id,
                celulas: [
                  m.nome,
                  FUNCAO_DO_MANDATO[m.funcao],
                  nomeDe(m.unidade_referencia_id),
                  formatarData(m.inicio, painel.fuso),
                  s === 'cancelado'
                    ? '—'
                    : m.fim
                      ? formatarData(ultimoDia(m.fim, painel.fuso))
                      : 'Sem prazo',
                  <Selo key="e" {...SELOS[s]} />,
                  emAberto ? (
                    <AcaoEmDialogo
                      key="a"
                      rotulo={acao}
                      nomeAcessivel={`${acao} de ${m.nome}`}
                      titulo={`${s === 'futuro' ? 'Cancelar' : 'Encerrar'} o mandato de ${m.nome}?`}
                      variante="texto"
                    >
                      {(fechar) => (
                        <FormularioDeEncerramento painel={painel} mandato={m} fechar={fechar} />
                      )}
                    </AcaoEmDialogo>
                  ) : (
                    ''
                  ),
                ],
              };
            })}
          />
        )}
      </Lista>
      <Substituicao destino={painel} fuso={painel.fuso} podeOperar />
    </>
  );
}
