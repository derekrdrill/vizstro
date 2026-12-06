import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'url';
import { defineProject } from 'vitest/config';

export default defineProject({
  plugins: [react()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    dedupe: ['react', 'react-dom'],
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    name: 'engine-foh',
    setupFiles: ['./.storybook/vitest.setup.ts'],
  },
});
