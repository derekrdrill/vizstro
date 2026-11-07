/**
 * Minimal shared types for Vizstro core functionality
 */

interface VizstroConfig {
  /**
   * Git branch/ref to sync baselines from (e.g. "main", "master", "release/1.x").
   * Defaults to "main" when omitted.
   */
  baselineRef?: string;
  /** Fancy CLI messaging. Defaults to true when omitted. */
  bistroMode?: boolean;
  storybook: {
    /** Path to Storybook's index.json (usually after build-storybook). */
    indexPath: string;
    /** Port used to serve Storybook during sync/diff. */
    port: number;
  };
}

interface StoryData {
  id: string;
  name?: string;
  title?: string;
  type?: string;
  importPath?: string;
}

interface DiffResult {
  storyId: string;
  storyName?: string;
  storyTitle?: string;
  passed: boolean;
  error?: string;
  expectedPath?: string;
  actualPath?: string;
  diffPath?: string;
  pixelsChanged?: number;
  diffRatio?: number;
}

export type { DiffResult, StoryData, VizstroConfig };
