import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { ChevronsUpDown, UserRoundCheck } from 'lucide-react-native';
import { radius, space, touchTarget } from '@condomifacil/design-tokens';
import { Choice, Dialog, Text, useTheme } from '@condomifacil/ui';
import { useAvisar } from '../../compartilhado/provedores/AvisosProvider';
import { useContexto } from './ContextoProvider';
import { nomeDaOpcao, textoDosPapeis } from './papeis';

/** Seletor de unidade (DS 10.16). Com uma opção só, é apenas o nome. */
export function SeletorDeUnidade() {
  const { opcoes = [], ativa, selecionar } = useContexto();
  const { tema } = useTheme();
  const avisar = useAvisar();
  const [aberto, setAberto] = useState(false);
  if (!ativa) return null;

  const nome = nomeDaOpcao(ativa);
  const { papeis } = ativa.contexto;
  const acumula = new Set(papeis.map((p) => p.papel)).size > 1;
  const titulo = <Text variante="titleSm">{nome}</Text>;
  const condominios = [...new Set(opcoes.map((o) => o.contexto))];

  return (
    <View style={{ gap: space[1] }}>
      {opcoes.length === 1 ? (
        titulo
      ) : (
        <Pressable
          accessibilityRole="button"
          aria-label={`Trocar unidade: ${nome}`}
          onPress={() => setAberto(true)}
          style={{
            minHeight: touchTarget.min,
            flexDirection: 'row',
            alignItems: 'center',
            gap: space[2],
            borderRadius: radius.sm,
          }}
        >
          {titulo}
          <View aria-hidden>
            <ChevronsUpDown size={20} color={tema.text.primary} />
          </View>
        </Pressable>
      )}
      {ativa.unidade && (
        <Text variante="bodySm" tom="secondary">
          {ativa.contexto.condominio_nome}
        </Text>
      )}
      {(acumula || papeis.some((p) => p.em_substituicao)) && (
        <View style={{ flexDirection: 'row', gap: space[2], alignItems: 'center' }}>
          <View aria-hidden>
            <UserRoundCheck size={16} color={tema.text.secondary} />
          </View>
          <Text variante="bodySm" tom="secondary" style={{ flex: 1 }}>
            {`Atuando como: ${textoDosPapeis(papeis)}`}
          </Text>
        </View>
      )}
      <Dialog
        titulo="Escolher unidade"
        visivel={aberto}
        aoFechar={() => setAberto(false)}
        posicao="rodape"
      >
        {condominios.map((c) => (
          <View
            key={c.condominio_id}
            role="radiogroup"
            aria-label={c.condominio_nome}
            style={{ gap: space[1] }}
          >
            <Text variante="labelSm" tom="secondary">
              {c.condominio_nome}
            </Text>
            {opcoes
              .filter((o) => o.contexto === c)
              .map((o) => (
                <Choice
                  key={o.chave}
                  tipo="radio"
                  rotulo={nomeDaOpcao(o)}
                  marcado={o.chave === ativa.chave}
                  onChange={() => {
                    setAberto(false);
                    if (o.chave === ativa.chave) return;
                    selecionar(o);
                    avisar(`Mostrando ${nomeDaOpcao(o)}`);
                  }}
                />
              ))}
          </View>
        ))}
      </Dialog>
    </View>
  );
}
