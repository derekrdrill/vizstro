import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DiffResult } from '@vizstro/shared/dist/types.js';
import writeDiffReport from './writeDiffReport.js';
import type { DiffEntry } from './writeDiffReport.js';

vi.mock('child_process', () => ({
  execSync: vi.fn(() => Buffer.from('feature/report\n')),
}));

const PNG = Buffer.from('png');

const writeFile = ({ filePath }: { filePath: string }) => {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, PNG);
};

describe('writeDiffReport', () => {
  let projectRoot: string;
  let baselineDir: string;
  let testResultsDir: string;

  const addBaseline = ({ storyId }: { storyId: string }) =>
    writeFile({ filePath: path.join(baselineDir, `${storyId}.png`) });
  const addActual = ({ storyId }: { storyId: string }) =>
    writeFile({ filePath: path.join(testResultsDir, `run-${storyId}`, `${storyId}-actual.png`) });
  const addDiff = ({ storyId }: { storyId: string }) =>
    writeFile({ filePath: path.join(testResultsDir, `run-${storyId}`, `${storyId}-diff.png`) });

  const entryFor = ({ entries, storyId }: { entries: DiffEntry[]; storyId: string }) =>
    entries.find(entry => entry.storyId === storyId);

  beforeEach(() => {
    projectRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'vizstro-report-'));
    baselineDir = path.join(
      projectRoot,
      'vizstro',
      'baselines',
      'vizstro.visual.test.js-snapshots',
    );
    testResultsDir = path.join(projectRoot, 'vizstro', 'test-results');
  });

  afterEach(() => {
    fs.rmSync(projectRoot, { force: true, recursive: true });
  });

  it('classifies new, changed, removed, and errored entries', () => {
    addBaseline({ storyId: 'changed' });
    addActual({ storyId: 'changed' });
    addDiff({ storyId: 'changed' });
    addActual({ storyId: 'added' });
    addBaseline({ storyId: 'gone' });

    const { entries } = writeDiffReport({
      projectRoot,
      results: [
        {
          error: 'Visual diff: 12 pixels changed',
          passed: false,
          pixelsChanged: 12,
          storyId: 'changed',
        },
        { error: 'New story — no baseline yet', passed: false, storyId: 'added' },
        { error: 'VIZSTRO_NEW_STORY', passed: false, storyId: 'signalled' },
        { passed: false, storyId: 'gone' },
        { error: 'Timeout 10000ms exceeded', passed: false, storyId: 'broken' },
        { passed: true, storyId: 'same' },
      ],
    });

    expect(entryFor({ entries, storyId: 'changed' })).toMatchObject({
      actual: 'test-results/changed/actual.png',
      diff: 'test-results/changed/diff.png',
      error: 'Visual diff: 12 pixels changed',
      expected: 'test-results/changed/expected.png',
      isError: false,
      pixelsChanged: 12,
      type: 'changed',
    });
    expect(entryFor({ entries, storyId: 'added' })).toMatchObject({
      error: null,
      expected: null,
      isError: false,
      type: 'new',
    });
    expect(entryFor({ entries, storyId: 'signalled' })).toMatchObject({
      isError: false,
      type: 'new',
    });
    expect(entryFor({ entries, storyId: 'gone' })).toMatchObject({
      actual: null,
      isError: false,
      type: 'removed',
    });
    expect(entryFor({ entries, storyId: 'broken' })).toMatchObject({
      error: 'Timeout 10000ms exceeded',
      isError: true,
      type: 'changed',
    });
    expect(entryFor({ entries, storyId: 'same' })).toBeUndefined();
  });

  it('copies staged media into the report directory', () => {
    addBaseline({ storyId: 'changed' });
    addActual({ storyId: 'changed' });

    const { reportDir } = writeDiffReport({
      projectRoot,
      results: [{ passed: false, storyId: 'changed' }],
    });

    expect(fs.existsSync(path.join(reportDir, 'test-results', 'changed', 'actual.png'))).toBe(true);
    expect(fs.existsSync(path.join(reportDir, 'test-results', 'changed', 'expected.png'))).toBe(
      true,
    );
  });

  it('surfaces orphan baselines as removed', () => {
    addBaseline({ storyId: 'deleted-story' });
    addBaseline({ storyId: 'current' });

    const { entries } = writeDiffReport({
      projectRoot,
      results: [{ passed: true, storyId: 'current' }],
    });

    expect(entries).toEqual([
      expect.objectContaining({
        expected: 'test-results/deleted-story/expected.png',
        isError: false,
        label: 'deleted-story',
        storyId: 'deleted-story',
        type: 'removed',
      }),
    ]);
  });

  it.each([
    { expected: 'Button › Primary', storyName: 'Primary', storyTitle: 'Button' },
    { expected: 'Button', storyName: undefined, storyTitle: 'Button' },
    { expected: 'Primary', storyName: 'Primary', storyTitle: undefined },
    { expected: 'button--primary', storyName: undefined, storyTitle: undefined },
  ])('labels $storyTitle / $storyName as "$expected"', ({ expected, storyName, storyTitle }) => {
    const { entries } = writeDiffReport({
      projectRoot,
      results: [
        { error: 'boom', passed: false, storyId: 'button--primary', storyName, storyTitle },
      ],
    });

    expect(entries[0].label).toBe(expected);
  });

  it('writes diffs.json, meta counts, and optional report config', () => {
    addBaseline({ storyId: 'changed' });
    addActual({ storyId: 'changed' });
    addActual({ storyId: 'added' });
    addBaseline({ storyId: 'orphan' });
    const results: DiffResult[] = [
      { passed: false, storyId: 'changed' },
      { passed: false, storyId: 'added' },
      { error: 'crash', passed: false, storyId: 'broken' },
      { passed: true, storyId: 'same-1' },
      { passed: true, storyId: 'same-2' },
    ];

    const { diffsPath, entries, meta, reportDir } = writeDiffReport({
      projectRoot,
      reportConfig: { defaultCollapsed: true, groupByHierarchy: false },
      results,
    });

    expect(JSON.parse(fs.readFileSync(diffsPath, 'utf8'))).toEqual(entries);
    expect(meta).toMatchObject({
      added: 1,
      branch: 'feature/report',
      changed: 1,
      errored: 1,
      passed: 2,
      removed: 1,
      total: 5,
    });
    expect(JSON.parse(fs.readFileSync(path.join(reportDir, 'report-meta.json'), 'utf8'))).toEqual(
      meta,
    );
    expect(JSON.parse(fs.readFileSync(path.join(reportDir, 'report-config.json'), 'utf8'))).toEqual(
      {
        defaultCollapsed: true,
        groupByHierarchy: false,
      },
    );
  });

  it('skips report-config.json when no config is provided', () => {
    const { reportDir } = writeDiffReport({ projectRoot, results: [] });

    expect(fs.existsSync(path.join(reportDir, 'report-config.json'))).toBe(false);
  });
});
