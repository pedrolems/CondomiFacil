import { View } from 'react-native';
import { CircleX, Lock } from 'lucide-react-native';
import { space } from '@condomifacil/design-tokens';
import { StatusView } from '@condomifacil/ui';
import { ErroApi } from '../../infraestrutura/api/erros';
import { textoDoErroDeDados } from '../utilitarios/erros-de-dados';

const AREA_INDISPONIVEL = 'Esta área não está disponível para o seu acesso.';

export function Carregando({ titulo = 'Carregando…' }: { titulo?: string }) {
  return (
    <View style={{ paddingVertical: space[8] }}>
      <StatusView carregando titulo={titulo} />
    </View>
  );
}

/** Sem permissão ou inexistente: a mesma tela, sem confirmar que o recurso existe. */
export function Indisponivel({ descricao = AREA_INDISPONIVEL }: { descricao?: string }) {
  return <StatusView tom="info" icone={Lock} titulo="Indisponível" descricao={descricao} />;
}

export function ErroAoCarregar({ erro, aoTentar }: { erro: unknown; aoTentar: () => void }) {
  if (erro instanceof ErroApi && (erro.status === 403 || erro.status === 404)) {
    return <Indisponivel descricao={textoDoErroDeDados(erro)} />;
  }
  return (
    <StatusView
      tom="danger"
      icone={CircleX}
      titulo="Não foi possível carregar"
      descricao={textoDoErroDeDados(erro)}
      acao={{ rotulo: 'Tentar de novo', onPress: aoTentar }}
    />
  );
}
