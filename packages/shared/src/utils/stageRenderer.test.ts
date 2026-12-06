import { stripVTControlCharacters } from 'util';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  colors,
  createProgressList,
  createStage,
  formatDuration,
  SYMBOLS,
} from './stageRenderer.js';

const originalIsTTY = process.stdout.isTTY;

const setTTY = ({ isTTY }: { isTTY: boolean }) => {
  Object.defineProperty(process.stdout, 'isTTY', { configurable: true, value: isTTY });
};

const captureStdout = () => {
  const write = vi.spyOn(process.stdout, 'write').mockReturnValue(true);
  return () => write.mock.calls.map(([chunk]) => stripVTControlCharacters(String(chunk)));
};

describe('stageRenderer', () => {
  beforeEach(() => {
    vi.stubEnv('NO_COLOR', '');
    setTTY({ isTTY: false });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    setTTY({ isTTY: Boolean(originalIsTTY) });
  });

  describe('formatDuration', () => {
    it.each([
      { expected: '250ms', ms: 250 },
      { expected: '1.5s', ms: 1500 },
      { expected: '', ms: -1 },
      { expected: '', ms: Number.NaN },
    ])('formats $ms as "$expected"', ({ expected, ms }) => {
      expect(formatDuration(ms)).toBe(expected);
    });
  });

  describe('colors', () => {
    it('is a passthrough without a TTY', () => {
      expect(colors.red('x')).toBe('x');
    });

    it('wraps text in ANSI codes on a TTY', () => {
      setTTY({ isTTY: true });

      expect(colors.red('x')).toBe('\u001b[31mx\u001b[0m');
    });
  });

  describe('createProgressList', () => {
    it.each([
      { outcome: 'passed', symbol: SYMBOLS.success },
      { outcome: 'added', symbol: SYMBOLS.added },
      { outcome: 'changed', symbol: SYMBOLS.bullet },
      { outcome: 'removed', symbol: SYMBOLS.removed },
      { outcome: 'errored', symbol: SYMBOLS.failure },
    ] as const)('prints $outcome items with "$symbol"', ({ outcome, symbol }) => {
      const output = captureStdout();
      const list = createProgressList({ title: 'Comparing', total: 1 });

      list.item({ durationMs: 120, label: 'Button › Primary', outcome });
      list.done();

      expect(output()).toEqual([
        `${SYMBOLS.arrow} Comparing (1)\n`,
        `  ${symbol} Button › Primary 120ms\n`,
      ]);
    });

    it('omits the duration when none is given', () => {
      const output = captureStdout();
      const list = createProgressList({ title: 'Comparing', total: 1 });

      list.item({ label: 'Card', outcome: 'passed' });

      expect(output()[1]).toBe(`  ${SYMBOLS.success} Card\n`);
    });
  });

  describe('createStage', () => {
    it('prints the label, then a success line with detail', () => {
      const output = captureStdout();

      createStage({ label: 'Building Storybook' }).succeed('42 stories');

      const [start, finish] = output();
      expect(start).toBe(`${SYMBOLS.arrow} Building Storybook\n`);
      expect(finish).toMatch(/^✓ Building Storybook — 42 stories \d+ms\n$/);
    });

    it('prints a failure line', () => {
      const output = captureStdout();

      createStage({ label: 'Serving' }).fail();

      expect(output()[1]).toMatch(/^✗ Serving \d+ms\n$/);
    });
  });
});
