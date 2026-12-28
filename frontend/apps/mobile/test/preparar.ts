import { configure } from '@testing-library/react-native';

// Sem cache do Jest, a primeira abertura de uma tela trava por segundos e estoura o prazo padrão, de 1 s.
configure({ asyncUtilTimeout: 10000 });

jest.mock('expo-router', () => {
  const { createElement } = jest.requireActual<typeof import('react')>('react');
  const { Text } = jest.requireActual<typeof import('react-native')>('react-native');
  const { useContext } = jest.requireActual<typeof import('react')>('react');
  const { mockRoteador, mockParametros, TelaDaPilha } =
    jest.requireActual<typeof import('./roteador')>('./roteador');
  return {
    // `Stack.Screen` só registra as opções, para conferir o título da barra.
    Stack: {
      Screen: ({ options }: { options?: { title?: string } }) => {
        mockRoteador.titulo = options?.title;
        return null;
      },
    },
    useRouter: () => mockRoteador,
    useLocalSearchParams: () => useContext(TelaDaPilha)?.parametros ?? mockParametros,
    useIsFocused: () => useContext(TelaDaPilha)?.emFoco ?? true,
    // O redirecionamento vira um texto, para a guarda poder ser conferida.
    Redirect: ({ href }: { href: string }) => createElement(Text, null, `redirecionou:${href}`),
  };
});

// Sem o provedor nativo, as margens seguras são zero, como na web.
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual('react-native-safe-area-context/jest/mock').default,
);
