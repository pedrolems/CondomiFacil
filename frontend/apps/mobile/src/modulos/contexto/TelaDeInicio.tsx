import { useRouter } from 'expo-router';
import { Info } from 'lucide-react-native';
import { Button, StatusView, Text } from '@condomifacil/ui';
import { Carregando, ErroAoCarregar } from '../../compartilhado/componentes/Estados';
import { Pagina } from '../../compartilhado/componentes/Pagina';
import { TEXTOS } from '../acesso/mensagens';
import { useSessao } from '../acesso/SessaoProvider';
import { Cartao, CartaoDaUnidade } from './CartaoDaUnidade';
import { useContexto } from './ContextoProvider';
import { acessoAoPainel, textoDosPapeis } from './papeis';
import { SeletorDeUnidade } from './SeletorDeUnidade';

/** Início por perfil (E12): unidade, entrada do painel ou o texto provisório do perfil. */
export function TelaDeInicio() {
  const router = useRouter();
  const { perfil } = useSessao();
  const { opcoes, ativa, erro, recarregar } = useContexto();
  const primeiroNome = perfil?.nome.split(' ')[0];
  const painel = ativa && acessoAoPainel(ativa.contexto);
  const substituicao = ativa?.contexto.papeis.some(
    (p) => p.papel === 'sindico' || p.papel === 'subsindico',
  );

  return (
    <Pagina>
      {erro ? (
        <ErroAoCarregar erro={erro} aoTentar={recarregar} />
      ) : !opcoes ? (
        <Carregando />
      ) : !ativa ? (
        <StatusView tom="info" icone={Info} titulo={TEXTOS.acessoEncerrado} />
      ) : (
        <>
          <SeletorDeUnidade />
          <Text variante="titleMd" accessibilityRole="header" aria-level={2}>
            {primeiroNome ? `Olá, ${primeiroNome}` : 'Olá'}
          </Text>
          {ativa.unidade && (
            <CartaoDaUnidade key={ativa.chave} contexto={ativa.contexto} unidade={ativa.unidade} />
          )}
          {substituicao && (
            <Button
              rotulo="Substituição do síndico"
              variante="secundario"
              onPress={() => router.push('/sindico/substituicao')}
            />
          )}
          {painel ? (
            <Button
              rotulo="Administração do condomínio"
              onPress={() => router.push(`/condominios/${ativa.contexto.condominio_id}/unidades`)}
            />
          ) : (
            !ativa.unidade && (
              <Cartao titulo={ativa.contexto.condominio_nome}>
                <Text>{textoDosPapeis(ativa.contexto.papeis)}</Text>
                {!substituicao && (
                  <Text tom="secondary">
                    A tela inicial do seu perfil chega numa próxima etapa.
                  </Text>
                )}
              </Cartao>
            )
          )}
        </>
      )}
      <Button
        rotulo="Abrir minha conta"
        variante="secundario"
        onPress={() => router.push('/conta')}
      />
    </Pagina>
  );
}
