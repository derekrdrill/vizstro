import type { DiffEntry, ReportMeta } from '../../types';
import type { ReportGroup } from '../../utils/groupReportEntries';

/**
 * Placeholder PNGs live in ./images and are served by Storybook at /fixtures
 * (see .storybook/main.ts). Report entries store paths without a leading slash,
 * matching diffs.json; components that take a raw `src` use FIXTURE_IMAGES.
 */
const FIXTURE_PATHS = {
  actual: 'fixtures/actual.png',
  diff: 'fixtures/diff.png',
  expected: 'fixtures/expected.png',
};

const FIXTURE_IMAGES = {
  actual: `/${FIXTURE_PATHS.actual}`,
  diff: `/${FIXTURE_PATHS.diff}`,
  expected: `/${FIXTURE_PATHS.expected}`,
};

const changedEntry: DiffEntry = {
  actual: FIXTURE_PATHS.actual,
  diff: FIXTURE_PATHS.diff,
  diffRatio: 0.01,
  error: 'Visual diff: 12 pixels changed',
  expected: FIXTURE_PATHS.expected,
  isError: false,
  label: 'Button › Primary',
  pixelsChanged: 12,
  storyId: 'components-button--primary',
  storyName: 'Primary',
  storyTitle: 'Components/Button',
  type: 'changed',
};

const addedEntry: DiffEntry = {
  actual: FIXTURE_PATHS.actual,
  diff: null,
  error: null,
  expected: null,
  isError: false,
  label: 'Button › Ghost',
  storyId: 'components-button--ghost',
  storyName: 'Ghost',
  storyTitle: 'Components/Button',
  type: 'new',
};

const removedEntry: DiffEntry = {
  actual: null,
  diff: null,
  error: null,
  expected: FIXTURE_PATHS.expected,
  isError: false,
  label: 'Card › Legacy',
  storyId: 'components-card--legacy',
  storyName: 'Legacy',
  storyTitle: 'Components/Card',
  type: 'removed',
};

const erroredEntry: DiffEntry = {
  actual: null,
  diff: null,
  error: 'Timeout 10000ms exceeded.\nCall log:\n  - waiting for locator("#root") to be visible',
  expected: null,
  isError: true,
  label: 'Modal › Open',
  storyId: 'overlays-modal--open',
  storyName: 'Open',
  storyTitle: 'Overlays/Modal',
  type: 'changed',
};

const allEntries: DiffEntry[] = [changedEntry, addedEntry, removedEntry, erroredEntry];

const buttonGroup: ReportGroup = {
  items: [changedEntry, addedEntry],
  path: 'Components/Button',
  segments: ['Components', 'Button'],
};

const reportMeta: ReportMeta = {
  added: 1,
  branch: 'feature/report',
  changed: 1,
  errored: 1,
  generatedAt: '2026-12-06T17:42:00.000Z',
  passed: 8,
  removed: 1,
  total: 12,
};

export {
  addedEntry,
  allEntries,
  buttonGroup,
  changedEntry,
  erroredEntry,
  FIXTURE_IMAGES,
  removedEntry,
  reportMeta,
};
