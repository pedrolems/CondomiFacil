import type { StorybookConfig } from '@storybook/react-native';

const main: StorybookConfig = {
  // As mesmas stories do catálogo web, junto dos componentes (biblioteca-de-componentes.md §6.1).
  stories: ['../../../packages/ui/src/components/*/*.stories.tsx'],
};

export default main;
