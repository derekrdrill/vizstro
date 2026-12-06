import perfectionist from 'eslint-plugin-perfectionist';
import tseslint from 'typescript-eslint';
import { defineConfig } from 'eslint/config';

const eslintConfig = defineConfig([
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/build/**',
      '**/.next/**',
      '**/.source/**',
      '**/*.config.js',
      '**/*.config.mjs',
      '**/next-env.d.ts',
      '**/out/**',
      'docs/public/demo/**',
    ],
  },
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{js,jsx,ts,tsx}'],
    plugins: { perfectionist },
    rules: {
      'perfectionist/sort-enums': ['warn', { order: 'asc', type: 'natural' }],
      'perfectionist/sort-exports': ['warn', { order: 'asc', type: 'alphabetical' }],
      'perfectionist/sort-imports': [
        'warn',
        {
          groups: [
            'side-effect',
            'value-external',
            'value-internal',
            'type-external',
            'type-internal',
          ],
          internalPattern: ['^@vizstro/'],
          newlinesBetween: 0,
          order: 'asc',
          type: 'alphabetical',
        },
      ],
      'perfectionist/sort-intersection-types': ['warn', { order: 'asc', type: 'natural' }],
      'perfectionist/sort-jsx-props': ['warn', { order: 'asc', type: 'natural' }],
      'perfectionist/sort-objects': ['warn', { order: 'asc', type: 'natural' }],
    },
  },
]);

export default eslintConfig;
