/**
 * Shared TypeScript types for Vizstro
 */

type VizstroTier = 'free' | 'pro' | 'enterprise';

type TestSourceType = 'storybook' | 'urls' | 'components';

interface TestSources {
  type: TestSourceType;
  port?: number;
  indexPath?: string;
  urls?: string[];
}

interface ParallelizationConfig {
  workers: number;
}

interface DependencyGraphConfig {
  enabled: boolean;
  gitRef: string;
}

interface VizstroConfig {
  baselineDir: string;
  testSources: TestSources;
  parallelization: ParallelizationConfig;
  bistroMode: boolean;
  tier: VizstroTier;
  dependencyGraph: DependencyGraphConfig;
}

interface StoryData {
  id: string;
  name?: string;
  type?: string;
  importPath?: string;
}

interface DiffEntry {
  label: string;
  type: 'new' | 'changed' | 'removed';
  expected?: string;
  actual?: string;
  diff?: string;
}

export type {
  VizstroTier,
  TestSourceType,
  TestSources,
  ParallelizationConfig,
  DependencyGraphConfig,
  VizstroConfig,
  StoryData,
  DiffEntry,
};

