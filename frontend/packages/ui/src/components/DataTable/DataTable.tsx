import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { ArrowDown, ArrowUp } from 'lucide-react-native';
import { radius, space, touchTarget } from '@condomifacil/design-tokens';
import { useTheme } from '../../theme/ThemeProvider';
import { anelDeFoco, useFoco } from '../foco';
import { Text } from '../Text/Text';

export type ColunaDaTabela = {
  chave: string;
  titulo: string;
  ordenavel?: boolean;
  /** Números alinhados à direita (DS 10.22). */
  numerica?: boolean;
};

export type LinhaDaTabela = {
  chave: string;
  /** Uma célula por coluna; a primeira identifica a linha. */
  celulas: ReactNode[];
  /** Torna a primeira célula um botão com este nome acessível. */
  abrir?: { nome: string; onPress: () => void };
};

export type DataTableProps = {
  rotulo: string;
  colunas: ColunaDaTabela[];
  linhas: LinhaDaTabela[];
  ordenacao?: { chave: string; direcao: 'asc' | 'desc' };
  aoOrdenar?: (chave: string) => void;
  /** Faixa compacta: cada linha vira um cartão. */
  compacta?: boolean;
};

const celula = (conteudo: ReactNode) =>
  typeof conteudo === 'string' ? <Text variante="bodySm">{conteudo}</Text> : conteudo;

function Acionavel({
  nome,
  onPress,
  children,
}: {
  nome: string;
  onPress: () => void;
  children: ReactNode;
}) {
  const { tema } = useTheme();
  const { focado, aoFocar, aoDesfocar } = useFoco();
  return (
    <Pressable
      accessibilityRole="button"
      aria-label={nome}
      onPress={onPress}
      onFocus={aoFocar}
      onBlur={aoDesfocar}
      style={[
        { minHeight: touchTarget.min, justifyContent: 'center', borderRadius: radius.sm },
        focado && anelDeFoco(tema.focus),
      ]}
    >
      {/* Texto em cor de link: a célula que abre não pode parecer só texto. */}
      {typeof children === 'string' ? (
        <Text variante="label" style={{ color: tema.link }}>
          {children}
        </Text>
      ) : (
        children
      )}
    </Pressable>
  );
}

/** Tabela do painel (DS 10.22); na faixa compacta vira lista de cartões. */
export function DataTable(props: DataTableProps) {
  const { rotulo, colunas, linhas, ordenacao, aoOrdenar, compacta } = props;
  const { tema } = useTheme();

  if (compacta) {
    return (
      <View role="list" aria-label={rotulo} style={{ gap: space[3] }}>
        {linhas.map((l) => (
          <View
            key={l.chave}
            role="listitem"
            style={{
              gap: space[2],
              padding: space[4],
              borderRadius: radius.md,
              backgroundColor: tema.surface,
            }}
          >
            {l.celulas.map((c, i) =>
              i === 0 && l.abrir ? (
                <Acionavel key={colunas[i]!.chave} {...l.abrir}>
                  {c}
                </Acionavel>
              ) : (
                <View key={colunas[i]!.chave} style={{ gap: space[1] }}>
                  {i > 0 && (
                    <Text variante="labelSm" tom="secondary">
                      {colunas[i]!.titulo}
                    </Text>
                  )}
                  {celula(c)}
                </View>
              ),
            )}
          </View>
        ))}
      </View>
    );
  }

  const estiloDaCelula = (c: ColunaDaTabela) =>
    ({
      flex: 1,
      paddingHorizontal: space[2],
      alignItems: c.numerica ? 'flex-end' : 'flex-start',
      justifyContent: 'center',
    }) as const;
  const estiloDaLinha = {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: tema.border.divider,
  } as const;

  return (
    <View role="table" aria-label={rotulo}>
      <View role="row" style={estiloDaLinha}>
        {colunas.map((c) => {
          const ordem = ordenacao?.chave === c.chave ? ordenacao.direcao : undefined;
          const Seta = ordem === 'desc' ? ArrowDown : ArrowUp;
          const titulo = (
            <Text variante="labelSm" tom="secondary">
              {c.titulo}
            </Text>
          );
          return (
            <View
              key={c.chave}
              role="columnheader"
              {...(ordem && { 'aria-sort': ordem === 'asc' ? 'ascending' : 'descending' })}
              style={estiloDaCelula(c)}
            >
              {c.ordenavel && aoOrdenar ? (
                <Acionavel nome={`Ordenar por ${c.titulo}`} onPress={() => aoOrdenar(c.chave)}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[1] }}>
                    {titulo}
                    {ordem && (
                      <View aria-hidden>
                        <Seta size={16} color={tema.text.secondary} />
                      </View>
                    )}
                  </View>
                </Acionavel>
              ) : (
                titulo
              )}
            </View>
          );
        })}
      </View>
      {linhas.map((l) => (
        <View key={l.chave} role="row" style={estiloDaLinha}>
          {l.celulas.map((conteudo, i) => (
            <View key={colunas[i]!.chave} role="cell" style={estiloDaCelula(colunas[i]!)}>
              {i === 0 && l.abrir ? (
                <Acionavel {...l.abrir}>{conteudo}</Acionavel>
              ) : (
                celula(conteudo)
              )}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}
