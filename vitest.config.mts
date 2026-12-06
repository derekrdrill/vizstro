import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    coverage: {
      exclude: [
        '**/node_modules/**',
        '**/dist/**',
        '**/out/**',
        '**/*.config.*',
        '**/*.d.ts',
        '**/*.stories.tsx',
        '**/*.test.ts',
        '**/*.test.tsx',
        // Playwright visual spec shipped to consumers, not unit-tested here.
        'packages/engine-boh/src/tessDiff/visual.test.ts',
      ],
      include: ['packages/*/src/**/*.{ts,tsx}'],
      provider: 'v8',
      reporter: ['text', 'html', 'lcov'],
      reportsDirectory: './coverage',
    },
    projects: ['packages/*'],
  },
});
