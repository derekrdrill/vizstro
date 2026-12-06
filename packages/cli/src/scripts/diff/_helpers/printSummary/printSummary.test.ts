import { stripVTControlCharacters } from 'util';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  DiffEntry,
  ReportMeta,
} from '@vizstro/engine-boh/dist/tessDiff/helpers/writeDiffReport/writeDiffReport.js';
import printSummary from './printSummary.js';

const originalIsTTY = process.stdout.isTTY;

const baseMeta: ReportMeta = {
  added: 0,
  branch: 'main',
  changed: 0,
  errored: 0,
  generatedAt: '2026-12-06T00:00:00.000Z',
  passed: 0,
  removed: 0,
  total: 0,
};

const entry = (overrides: Partial<DiffEntry> & Pick<DiffEntry, 'label' | 'type'>): DiffEntry => ({
  isError: false,
  storyId: overrides.label,
  storyName: null,
  storyTitle: null,
  ...overrides,
});

const run = ({ entries = [], meta }: { entries?: DiffEntry[]; meta: Partial<ReportMeta> }) => {
  const write = vi.spyOn(process.stdout, 'write').mockReturnValue(true);
  printSummary({ entries, meta: { ...baseMeta, ...meta } });
  return write.mock.calls
    .map(([chunk]) => stripVTControlCharacters(String(chunk)))
    .join('')
    .split('\n')
    .filter(Boolean);
};

describe('printSummary', () => {
  beforeEach(() => {
    // Force ANSI output so the strip step is exercised.
    vi.stubEnv('NO_COLOR', '');
    Object.defineProperty(process.stdout, 'isTTY', { configurable: true, value: true });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    Object.defineProperty(process.stdout, 'isTTY', { configurable: true, value: originalIsTTY });
  });

  it('reports when no stories were compared', () => {
    expect(run({ meta: { total: 0 } })).toEqual(['• No stories were found to compare.']);
  });

  it('reports an all-clear run', () => {
    expect(run({ meta: { passed: 5, total: 5 } })).toEqual(['✓ All components match (5/5)']);
  });

  it('prints one line per category with the unchanged count on the last', () => {
    const lines = run({
      entries: [
        entry({ label: 'Button › Primary', type: 'new' }),
        entry({ error: 'Visual diff: 12 pixels changed', label: 'Card', type: 'changed' }),
        entry({ label: 'Card › Legacy', type: 'changed' }),
        entry({ label: 'old-story', type: 'removed' }),
        entry({
          error: 'Timeout 10000ms exceeded',
          isError: true,
          label: 'Modal',
          type: 'changed',
        }),
      ],
      meta: { added: 1, changed: 2, errored: 1, passed: 3, removed: 1, total: 8 },
    });

    expect(lines).toEqual([
      '+ 1 component added',
      '• 2 components changed',
      '- 1 component removed',
      '✗ 1 component errored (3/8 unchanged)',
      '  + Button › Primary — added',
      '  • Card — Visual diff: 12 pixels changed',
      '  • Card › Legacy — changed',
      '  - old-story — removed',
      '  ✗ Modal — Timeout 10000ms exceeded',
      'View the full report: viz report',
    ]);
  });

  it('attaches the unchanged count to the only category line', () => {
    const lines = run({
      entries: [entry({ label: 'Card', type: 'changed' })],
      meta: { changed: 1, passed: 4, total: 5 },
    });

    expect(lines[0]).toBe('• 1 component changed (4/5 unchanged)');
  });
});
