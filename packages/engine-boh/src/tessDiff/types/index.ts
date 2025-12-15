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
  error?: string;
  expectedPath?: string;
  passed: boolean;
  storyId: string;
  storyName?: string;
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

export type { ComparisonResult, DiffResult, SnapshotData, StoryTolerance, TessDiffOptions };
