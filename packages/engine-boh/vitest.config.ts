import { defineProject } from 'vitest/config';

export default defineProject({
  test: {
    environment: 'node',
    // visual.test.ts is the Playwright spec shipped to consumers, not a Vitest suite.
    exclude: ['src/tessDiff/visual.test.ts'],
    include: ['src/**/*.test.ts'],
    name: 'engine-boh',
  },
});
