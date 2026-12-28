import { StatusBar, View } from 'react-native';
import { useIsFocused, useRouter } from 'expo-router';
import { Building2 } from 'lucide-react-native';
import { space } from '@condomifacil/design-tokens';
import { ListRow, Text, useTheme } from '@condomifacil/ui';
import { Carregando, ErroAoCarregar, Indisponivel } from '../../compartilhado/componentes/Estados';
import { useMargens } from '../../compartilhado/componentes/margens';
import { Pagina } from '../../compartilhado/componentes/Pagina';
import { useContexto } from '../contexto/ContextoProvider';
import { acessoAoPainel, textoDosPapeis } from '../contexto/papeis';

export function Condominios() {
  const router = useRouter();
  const emFoco = useIsFocused();
  const margens = useMargens();
  const { tema, esquema } = useTheme();
  const { contextos, erro, recarregar } = useContexto();
  const meus = contextos?.filter(acessoAoPainel);
  return (
    <View
      style={{
        flex: 1,
        paddingTop: margens.top,
        paddingBottom: margens.bottom,
        backgroundColor: tema.bg,
      }}
    >
      {emFoco && <StatusBar barStyle={esquema === 'escuro' ? 'light-content' : 'dark-content'} />}
      <Pagina>
        <Text variante="titleLg" accessibilityRole="header">
          Escolher condomínio
        </Text>
        {erro ? (
          <ErroAoCarregar erro={erro} aoTentar={recarregar} />
        ) : !meus ? (
          <Carregando />
        ) : !meus.length ? (
          <Indisponivel />
        ) : (
          <View style={{ gap: space[1] }}>
            {meus.map((c) => (
              <ListRow
                key={c.condominio_id}
                icone={Building2}
                titulo={c.condominio_nome}
                descricao={textoDosPapeis(c.papeis)}
                onPress={() => router.push(`/condominios/${c.condominio_id}/unidades`)}
              />
            ))}
          </View>
        )}
      </Pagina>
    </View>
  );
}
