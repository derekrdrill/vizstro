import type { StorybookConfig } from '@storybook/react-vite';

const config: StorybookConfig = {
  framework: '@storybook/react-vite',
  staticDirs: [{ from: '../src/components/_fixtures/images', to: '/fixtures' }],
  stories: ['../src/**/*.stories.tsx'],
};

export default config;
