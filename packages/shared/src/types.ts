/**
 * Minimal shared types for Vizstro core functionality
 */

/** Diffany report UI preferences. All optional; sensible defaults applied. */
interface VizstroReportConfig {
  /** Collapse hierarchy groups by default. Defaults to false (expanded). */
  defaultCollapsed?: boolean;
  /** Group stories into collapsible folders by Storybook title path. Defaults to true. */
  groupByHierarchy?: boolean;
}

interface VizstroConfig {
  /**
   * Git branch/ref to sync baselines from (e.g. "main", "master", "release/1.x").
   * Defaults to "main" when omitted.
   */
  baselineRef?: string;
  /** Fancy CLI messaging. Defaults to true when omitted. */
  bistroMode?: boolean;
  /** Diffany report UI preferences. */
  report?: VizstroReportConfig;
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

export type { DiffResult, StoryData, VizstroConfig, VizstroReportConfig };
