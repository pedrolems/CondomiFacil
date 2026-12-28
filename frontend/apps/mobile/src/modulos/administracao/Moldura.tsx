import { useEffect, useState, type ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  useWindowDimensions,
  View,
} from 'react-native';
import { useIsFocused, useLocalSearchParams, useRouter } from 'expo-router';
import {
  Briefcase,
  Building2,
  Check,
  Gavel,
  House,
  Menu,
  Repeat,
  UserRound,
  Users,
  type LucideIcon,
} from 'lucide-react-native';
import { radius, space, touchTarget } from '@condomifacil/design-tokens';
import { Dialog, Text, useTheme } from '@condomifacil/ui';
import { Carregando, ErroAoCarregar, Indisponivel } from '../../compartilhado/componentes/Estados';
import { useMargens } from '../../compartilhado/componentes/margens';
import { useContexto } from '../contexto/ContextoProvider';
import { acessoAoPainel, NOME_DO_PAPEL, type Contexto } from '../contexto/papeis';
import type { Painel } from './consultas';

const LARGURA_EXPANDIDA = 1024;
const LARGURA_MEDIA = 600;
const LARGURA_DO_CONTEUDO = 1280;

type Secao = 'unidades' | 'pessoas' | 'funcionarios' | 'mandatos';

const SECOES: { id: Secao; rotulo: string; icone: LucideIcon }[] = [
  { id: 'unidades', rotulo: 'Unidades e moradores', icone: Building2 },
  { id: 'pessoas', rotulo: 'Pessoas', icone: Users },
  { id: 'funcionarios', rotulo: 'Funcionários', icone: Briefcase },
  { id: 'mandatos', rotulo: 'Mandatos', icone: Gavel },
];
/** Mandatos não têm equivalente na autogestão. */
const SO_DA_ADMINISTRADORA: Secao[] = ['mandatos'];

function Item({
  icone: Icone,
  rotulo,
  onPress,
  ativo,
  marcado,
  soIcone,
  cor,
}: {
  icone: LucideIcon;
  rotulo: string;
  onPress: () => void;
  ativo?: boolean;
  /** Mostra a marca à direita: na folha do Menu o fundo sozinho não distingue o item no escuro. */
  marcado?: boolean;
  soIcone?: boolean;
  cor?: string;
}) {
  const { tema } = useTheme();
  const corDoItem = cor ?? tema.text.primary;
  const corNoAtivo = ativo ? tema.info.onContainer : corDoItem;
  return (
    <Pressable
      accessibilityRole="button"
      aria-label={rotulo}
      {...(ativo && { 'aria-current': 'page' as const, accessibilityState: { selected: true } })}
      onPress={onPress}
      style={{
        minHeight: touchTarget.min,
        minWidth: touchTarget.min,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: soIcone ? 'center' : 'flex-start',
        gap: space[3],
        paddingHorizontal: soIcone ? 0 : space[3],
        borderRadius: radius.md,
        backgroundColor: ativo ? tema.info.container : 'transparent',
      }}
    >
      <View aria-hidden>
        <Icone size={24} color={corNoAtivo} />
      </View>
      {!soIcone && (
        <Text variante="label" style={{ color: corNoAtivo }}>
          {rotulo}
        </Text>
      )}
      {marcado && (
        <View aria-hidden testID="marca-do-ativo" style={{ marginLeft: 'auto' }}>
          <Check size={24} color={corNoAtivo} />
        </View>
      )}
    </Pressable>
  );
}

/** Moldura do painel (DS 10.15 e 11.9). */
function Moldura({
  painel,
  contexto,
  secao,
  variosCondominios,
  children,
}: {
  painel: Painel;
  contexto: Contexto;
  secao: Secao;
  variosCondominios: boolean;
  children: ReactNode;
}) {
  const { tema } = useTheme();
  const { width } = useWindowDimensions();
  const router = useRouter();
  const emFoco = useIsFocused();
  const margens = useMargens();
  const [menu, setMenu] = useState(false);
  const expandida = width >= LARGURA_EXPANDIDA;
  const compacta = width < LARGURA_MEDIA;
  const respiro = expandida ? space[10] : compacta ? space[4] : space[6];
  const corDaBarra = tema.text.onBrand;

  const itens = SECOES.filter(
    (s) => painel.papel === 'administradora' || !SO_DA_ADMINISTRADORA.includes(s.id),
  ).map((s) => (
    <Item
      key={s.id}
      icone={s.icone}
      rotulo={s.rotulo}
      ativo={s.id === secao}
      marcado={compacta && s.id === secao}
      soIcone={!expandida && !compacta}
      onPress={() => {
        setMenu(false);
        router.push(`/condominios/${painel.condominioId}/${s.id}`);
      }}
    />
  ));

  return (
    // No Android de ponta a ponta a janela não encolhe com o teclado; no iOS quem resolve é o
    // ScrollView, que também rola até o campo ativo.
    <KeyboardAvoidingView
      behavior={Platform.OS === 'android' ? 'padding' : undefined}
      style={{ flex: 1, backgroundColor: tema.bg }}
    >
      {/* O azul da marca é escuro nos dois temas. Só a tela em foco manda na barra de status. */}
      {emFoco && <StatusBar barStyle="light-content" />}
      <View
        role="banner"
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: space[2],
          paddingHorizontal: space[4],
          paddingTop: space[2] + margens.top,
          paddingBottom: space[2],
          backgroundColor: tema.brand,
        }}
      >
        {compacta && (
          <Item icone={Menu} rotulo="Menu" soIcone cor={corDaBarra} onPress={() => setMenu(true)} />
        )}
        <View style={{ flex: 1 }}>
          <Text variante="titleSm" style={{ color: corDaBarra }}>
            {contexto.condominio_nome}
          </Text>
          <Text variante="bodySm" style={{ color: corDaBarra }}>
            {NOME_DO_PAPEL[painel.papel]}
          </Text>
        </View>
        {variosCondominios && (
          <Item
            icone={Repeat}
            rotulo="Trocar condomínio"
            soIcone
            cor={corDaBarra}
            onPress={() => router.push('/condominios')}
          />
        )}
        <Item
          icone={House}
          rotulo="Início"
          soIcone
          cor={corDaBarra}
          onPress={() => router.push('/inicio')}
        />
        <Item
          icone={UserRound}
          rotulo="Minha conta"
          soIcone
          cor={corDaBarra}
          onPress={() => router.push('/conta')}
        />
      </View>
      <View style={{ flex: 1, flexDirection: 'row' }}>
        {!compacta && (
          <View
            role="navigation"
            aria-label="Painel"
            style={{
              width: expandida ? 256 : 72,
              padding: space[3],
              paddingBottom: space[3] + margens.bottom,
              gap: space[2],
              backgroundColor: tema.surface,
            }}
          >
            {itens}
          </View>
        )}
        <ScrollView
          style={{ flex: 1 }}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          contentContainerStyle={{ padding: respiro, paddingBottom: respiro + margens.bottom }}
        >
          <View role="main" style={{ maxWidth: LARGURA_DO_CONTEUDO, width: '100%', gap: space[5] }}>
            {children}
          </View>
        </ScrollView>
      </View>
      <Dialog titulo="Menu" visivel={menu} aoFechar={() => setMenu(false)} posicao="rodape">
        {itens}
      </Dialog>
    </KeyboardAvoidingView>
  );
}

/**
 * Porta de entrada de toda tela do painel: o condomínio da URL só vale se estiver nos contextos do
 * usuário com papel que opera o painel. Fora disso, a mesma tela de indisponível.
 */
export function TelaDoPainel({
  secao,
  children,
}: {
  secao: Secao;
  children: (painel: Painel) => ReactNode;
}) {
  const { condominioId } = useLocalSearchParams<{ condominioId: string }>();
  const { opcoes, contextos, ativa, erro, recarregar, selecionar } = useContexto();
  const { tema } = useTheme();
  const emFoco = useIsFocused();
  const margens = useMargens();
  const contexto = contextos?.find((c) => c.condominio_id === condominioId);
  const acesso = contexto && acessoAoPainel(contexto);

  // O painel em foco é o contexto ativo: o que era de outro condomínio é descartado. Os painéis de
  // baixo na pilha seguem montados e não podem disputar o contexto.
  const opcao = acesso ? opcoes?.find((o) => o.contexto === contexto) : undefined;
  const trocar = emFoco && opcao && ativa?.contexto.condominio_id !== condominioId;
  useEffect(() => {
    if (trocar) selecionar(opcao);
  }, [trocar, opcao, selecionar]);

  const negada = acesso?.papel !== 'administradora' && SO_DA_ADMINISTRADORA.includes(secao);
  if (!contexto || !acesso || negada) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          paddingHorizontal: space[4],
          paddingTop: space[4] + margens.top,
          paddingBottom: space[4] + margens.bottom,
          backgroundColor: tema.bg,
        }}
      >
        {erro ? (
          <ErroAoCarregar erro={erro} aoTentar={recarregar} />
        ) : !contextos ? (
          <Carregando />
        ) : (
          <Indisponivel />
        )}
      </View>
    );
  }

  const painel: Painel = { ...acesso, condominioId, fuso: contexto.fuso_horario };
  return (
    <Moldura
      painel={painel}
      contexto={contexto}
      secao={secao}
      variosCondominios={contextos!.filter(acessoAoPainel).length > 1}
    >
      {/* Trocar de condomínio zera filtros e formulários. */}
      <View key={condominioId} style={{ gap: space[5] }}>
        {children(painel)}
      </View>
    </Moldura>
  );
}
