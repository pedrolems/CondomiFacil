import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Clock, TriangleAlert } from 'lucide-react-native';
import { radius, space } from '@condomifacil/design-tokens';
import { Selo, Text, useTheme } from '@condomifacil/ui';
import { Carregando, ErroAoCarregar } from '../../compartilhado/componentes/Estados';
import { formatarData } from '../../compartilhado/utilitarios/datas';
import { useUnidadeAtiva } from './consultas';
import { nomeDaUnidade, type Contexto, type UnidadeDoContexto } from './papeis';
import { SituacaoDaUnidade } from './SituacaoDaUnidade';

/** DS 4.5: o aviso de vencimento começa 30 dias antes do fim. */
const AVISO_DE_VENCIMENTO_DIAS = 30;

const VINCULO = {
  proprietario_representante: 'Proprietário',
  inquilino: 'Inquilino',
  dependente: 'Dependente',
} as const;

export function Cartao({ titulo, children }: { titulo: string; children: ReactNode }) {
  const { tema } = useTheme();
  return (
    <View
      style={{
        gap: space[2],
        padding: space[4],
        borderRadius: radius.md,
        backgroundColor: tema.surface,
      }}
    >
      <Text variante="titleSm" accessibilityRole="header" aria-level={2}>
        {titulo}
      </Text>
      {children}
    </View>
  );
}

/** Dias contados pela API; sem eles e com data de fim, o contrato já terminou (D35, D40). */
const diasDoContrato = (u: {
  contrato_fim?: string | null;
  contrato_vence_em_dias?: number | null;
}) => (u.contrato_fim ? (u.contrato_vence_em_dias ?? -1) : null);

function SeloDoContrato({ dias }: { dias: number }) {
  if (dias < 0) return <Selo tom="danger" icone={TriangleAlert} texto="Contrato vencido" />;
  const texto =
    dias === 0 ? 'Contrato vence hoje' : `Contrato vence em ${dias} ${dias === 1 ? 'dia' : 'dias'}`;
  return <Selo tom="warning" icone={Clock} texto={texto} />;
}

/** Unidade ativa do morador ou do proprietário não residente; só o que a API devolve (RN-CD-19). */
export function CartaoDaUnidade({
  contexto,
  unidade,
}: {
  contexto: Contexto;
  unidade: UnidadeDoContexto;
}) {
  const consulta = useUnidadeAtiva(contexto, unidade);
  if (consulta.isPending) return <Carregando />;
  if (!consulta.data) {
    return <ErroAoCarregar erro={consulta.error} aoTentar={() => void consulta.refetch()} />;
  }
  const dados = consulta.data;
  const nome = nomeDaUnidade({
    identificacao: dados.unidade.identificacao,
    bloco_nome: dados.unidade.bloco,
  });

  if (dados.papel === 'morador') {
    const u = dados.unidade;
    const dias = diasDoContrato(u);
    return (
      <>
        <Cartao titulo={nome}>
          <Text tom="secondary">{dados.condominio.nome}</Text>
          <SituacaoDaUnidade situacao={u.situacao_ocupacao} />
          <Text>{`Seu vínculo: ${VINCULO[u.meu_vinculo]}`}</Text>
          {u.morador_habilitado && <Text>Você é o morador habilitado.</Text>}
        </Cartao>
        {u.meu_vinculo === 'inquilino' && dias !== null && dias <= AVISO_DE_VENCIMENTO_DIAS && (
          <Cartao titulo="Contrato de locação">
            <Text>
              {dias < 0
                ? `Seu contrato terminou em ${formatarData(u.contrato_fim!)}.`
                : `Seu contrato vai até ${formatarData(u.contrato_fim!)}. Fale com o proprietário sobre a renovação.`}
            </Text>
            <SeloDoContrato dias={dias} />
          </Cartao>
        )}
      </>
    );
  }

  const u = dados.unidade;
  const dias = diasDoContrato(u);
  return (
    <Cartao titulo={nome}>
      <SituacaoDaUnidade situacao={u.situacao_ocupacao} />
      {u.situacao_ocupacao === 'alugada' && (
        <>
          {u.contrato_inicio && (
            <Text>{`Início do contrato: ${formatarData(u.contrato_inicio)}`}</Text>
          )}
          <Text>
            {u.contrato_fim
              ? `Fim do contrato: ${formatarData(u.contrato_fim)}`
              : 'Contrato por prazo indeterminado'}
          </Text>
          {dias !== null && dias <= AVISO_DE_VENCIMENTO_DIAS && <SeloDoContrato dias={dias} />}
        </>
      )}
    </Cartao>
  );
}
