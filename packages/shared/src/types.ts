/**
 * Minimal shared types for Vizstro core functionality
 */

interface TestSources {
  type: 'storybook';
  port: number;
  indexPath: string;
}

interface VizstroConfig {
  baselineDir: string;
  baselineSource: {
    type: 'local';
  };
  testSources: TestSources;
  parallelization: {
    workers: number;
  };
  bistroMode: boolean;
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
  passed: boolean;
  error?: string;
  expectedPath?: string;
  actualPath?: string;
  diffPath?: string;
}

export type { DiffResult, StoryData, TestSources, VizstroConfig };
