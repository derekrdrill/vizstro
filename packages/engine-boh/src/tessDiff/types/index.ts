import type { StoryData } from '@vizstro/shared/dist/types.js';

/**
 * Options for running tessDiff.
 */
type TessDiffOptions = {
  baselineDir?: string;
  bistroMode?: boolean;
  port?: number;
  projectRoot?: string;
  stories?: StoryData[];
  update?: boolean;
};

/**
 * Result of a diff comparison for a single story.
 */
type DiffResult = {
  actualPath?: string;
  diffPath?: string;
  diffRatio?: number;
  error?: string;
  expectedPath?: string;
  passed: boolean;
  pixelsChanged?: number;
  storyId: string;
  storyName?: string;
  storyTitle?: string;
};

/**
 * Story-specific tolerance overrides for flaky or image-heavy stories.
 */
type StoryTolerance = {
  maxDiffPixelRatio?: number;
  settleMs?: number;
  threshold?: number;
};

/**
 * Result of comparing a snapshot with its baseline.
 */
type ComparisonResult = {
  actualPath?: string;
  diffPath?: string;
  error?: string;
  expectedPath?: string;
  passed: boolean;
};

/**
 * Snapshot data captured from a story.
 */
type SnapshotData = {
  baselineDir: string;
  buffer: Buffer;
  storyId: string;
};

type StoryMeta = {
  id: string;
  name?: string;
  title?: string;
};

type PlaywrightArtifacts = {
  configFile: string;
  reporterFile: string;
  resultsFile: string;
  testFilePath: string;
};

type PlaywrightJSONResult = {
  error?: { message?: string };
  status?: string;
};

type PlaywrightJSONTest = {
  error?: { message?: string };
  results?: PlaywrightJSONResult[];
  status?: string;
};

type PlaywrightJSONSpec = {
  ok?: boolean;
  tests?: PlaywrightJSONTest[];
  title?: string;
};

type PlaywrightJSONSuite = {
  specs?: PlaywrightJSONSpec[];
  suites?: PlaywrightJSONSuite[];
};

type PlaywrightJSONReport = {
  suites?: PlaywrightJSONSuite[];
};

export type {
  ComparisonResult,
  DiffResult,
  PlaywrightArtifacts,
  PlaywrightJSONReport,
  PlaywrightJSONResult,
  PlaywrightJSONSpec,
  PlaywrightJSONSuite,
  PlaywrightJSONTest,
  SnapshotData,
  StoryMeta,
  StoryTolerance,
  TessDiffOptions,
};
