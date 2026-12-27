import { useEffect, useState, type ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { Inbox } from 'lucide-react-native';
import { space } from '@condomifacil/design-tokens';
import { Button, StatusView, Text } from '@condomifacil/ui';
import { Carregando, ErroAoCarregar } from '../../compartilhado/componentes/Estados';

/** Formulários: uma coluna de até 640, à esquerda (DS 6.4). */
export function Formulario({ children }: { children: ReactNode }) {
  return <View style={{ width: '100%', maxWidth: 640, gap: space[4] }}>{children}</View>;
}

export function Titulo({ texto, acao }: { texto: string; acao?: ReactNode }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: space[3],
      }}
    >
      <Text variante="titleLg" accessibilityRole="header">
        {texto}
      </Text>
      {acao}
    </View>
  );
}

export function useCompacta() {
  return useWindowDimensions().width < 600;
}

/** A busca só vai ao servidor quando a pessoa para de digitar. */
export function useAtraso(valor: string, ms = 300) {
  const [atrasado, setAtrasado] = useState(valor);
  useEffect(() => {
    const id = setTimeout(() => setAtrasado(valor), ms);
    return () => clearTimeout(id);
  }, [valor, ms]);
  return atrasado;
}

type ConsultaPaginada<T> = {
  data?: { pages: { itens: T[] }[] };
  error: unknown;
  isPending: boolean;
  refetch: () => unknown;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  fetchNextPage: () => unknown;
};

/** Carregando, erro, vazio e "Carregar mais" de uma lista por cursor. */
export function Lista<T>({
  consulta,
  vazio,
  children,
}: {
  consulta: ConsultaPaginada<T>;
  vazio: string;
  children: (itens: T[]) => ReactNode;
}) {
  if (consulta.isPending) return <Carregando />;
  if (!consulta.data) {
    return <ErroAoCarregar erro={consulta.error} aoTentar={() => void consulta.refetch()} />;
  }
  const itens = consulta.data.pages.flatMap((p) => p.itens);
  return (
    <>
      {itens.length ? children(itens) : <StatusView tom="info" icone={Inbox} titulo={vazio} />}
      {/* A página seguinte falhou: a lista já lida continua e o botão tenta de novo. */}
      {Boolean(consulta.error) && (
        <ErroAoCarregar erro={consulta.error} aoTentar={() => void consulta.fetchNextPage()} />
      )}
      {consulta.hasNextPage && (
        <Button
          rotulo="Carregar mais"
          variante="secundario"
          carregando={consulta.isFetchingNextPage}
          onPress={() => void consulta.fetchNextPage()}
        />
      )}
    </>
  );
}
