import fs from 'fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PlaywrightJSONReport, StoryMeta } from '../../types/index.js';
import parseResults, { parseDiffStats, summarizeDiffError } from './parseResults.js';

vi.mock('fs');

const PIXEL_ERROR =
  'Error: Screenshot comparison failed:\n\n  2876 pixels (ratio 0.01 of all image pixels) are different.';

const stories: StoryMeta[] = [
  { id: 'button--primary', name: 'Primary', title: 'Button' },
  { id: 'card--default', name: 'Default', title: 'Card' },
];

const mockReport = ({ report }: { report: PlaywrightJSONReport }) => {
  vi.mocked(fs.existsSync).mockReturnValue(true);
  vi.mocked(fs.readFileSync).mockReturnValue(JSON.stringify(report));
};

describe('parseDiffStats', () => {
  it('extracts pixel count and ratio from a Playwright mismatch message', () => {
    expect(parseDiffStats({ error: PIXEL_ERROR })).toEqual({
      diffRatio: 0.01,
      pixelsChanged: 2876,
    });
  });

  it('handles a single pixel', () => {
    expect(parseDiffStats({ error: '1 pixel (ratio 0.0001 of all) are different' })).toEqual({
      diffRatio: 0.0001,
      pixelsChanged: 1,
    });
  });

  it('returns nothing for unrelated or missing errors', () => {
    expect(parseDiffStats({ error: 'Timeout 10000ms exceeded' })).toEqual({});
    expect(parseDiffStats({})).toEqual({});
  });
});

describe('summarizeDiffError', () => {
  it('labels new stories', () => {
    expect(summarizeDiffError({ error: 'VIZSTRO_NEW_STORY: button--primary' })).toBe(
      'New story — no baseline yet',
    );
    expect(summarizeDiffError({ error: "A snapshot doesn't exist at /tmp/x.png" })).toBe(
      'New story — no baseline yet',
    );
  });

  it('summarizes pixel diffs with the changed pixel count', () => {
    expect(summarizeDiffError({ error: PIXEL_ERROR })).toBe(
      `Visual diff: ${(2876).toLocaleString()} pixels changed`,
    );
  });

  it('uses the first useful line of a generic error', () => {
    const error = 'Error: Timeout 10000ms exceeded.\nCall log:\n- waiting for #root';
    expect(summarizeDiffError({ error })).toBe('Timeout 10000ms exceeded.');
  });

  it('truncates long generic errors to 120 characters', () => {
    expect(summarizeDiffError({ error: 'x'.repeat(300) })).toHaveLength(120);
  });

  it('returns undefined without an error', () => {
    expect(summarizeDiffError({})).toBeUndefined();
  });
});

describe('parseResults', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('marks every story errored when the report is missing', () => {
    vi.mocked(fs.existsSync).mockReturnValue(false);

    const results = parseResults({ reportPath: '/tmp/results.json', stories });

    expect(results.map(result => result.error)).toEqual([
      'Playwright JSON report not found',
      'Playwright JSON report not found',
    ]);
    expect(results.every(result => !result.passed)).toBe(true);
  });

  it('maps passing and diffing specs from nested suites', () => {
    mockReport({
      report: {
        suites: [
          {
            suites: [
              {
                specs: [
                  {
                    ok: true,
                    tests: [{ results: [{ status: 'passed' }] }],
                    title: 'Button - Primary',
                  },
                  {
                    ok: false,
                    tests: [{ results: [{ error: { message: PIXEL_ERROR }, status: 'failed' }] }],
                    title: 'Card - Default',
                  },
                ],
              },
            ],
          },
        ],
      },
    });

    const [button, card] = parseResults({ reportPath: '/tmp/results.json', stories });

    expect(button).toMatchObject({ error: undefined, passed: true, storyId: 'button--primary' });
    expect(card).toMatchObject({
      diffRatio: 0.01,
      passed: false,
      pixelsChanged: 2876,
      storyId: 'card--default',
    });
  });

  it.each([
    { expected: true, status: 'flaky' },
    { expected: false, status: 'failed' },
  ])('falls back to run status "$status" when spec.ok is absent', ({ expected, status }) => {
    mockReport({
      report: {
        suites: [{ specs: [{ tests: [{ results: [{ status }] }], title: 'Button - Primary' }] }],
      },
    });

    const [button] = parseResults({ reportPath: '/tmp/results.json', stories: [stories[0]] });

    expect(button.passed).toBe(expected);
  });

  it('reports stories missing from the run', () => {
    mockReport({ report: { suites: [] } });

    const results = parseResults({ reportPath: '/tmp/results.json', stories });

    expect(results.map(result => result.error)).toEqual([
      'Test result not found',
      'Test result not found',
    ]);
  });
});
