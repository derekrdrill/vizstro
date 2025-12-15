/**
 * Shared TypeScript types for Vizstro
 */

type VizstroTier = 'free' | 'pro';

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

type BaselineSourceType = 'local' | 'github-artifacts' | 's3' | 'vizstro-cloud';

interface BaselineSource {
  type: BaselineSourceType;
  // For github-artifacts
  artifactName?: string;
  workflowRunId?: string;
  // For s3
  bucket?: string;
  key?: string;
  region?: string;
  // For vizstro-cloud
  projectId?: string;
  apiKey?: string;
}

interface VizstroConfig {
  baselineDir: string;
  baselineSource: BaselineSource;
  testSources: TestSources;
  parallelization: ParallelizationConfig;
  bistroMode: boolean;
  tier: VizstroTier;
  dependencyGraph: DependencyGraphConfig;
}

interface StoryData {
  id: string;
  name?: string;
  title?: string;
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
  BaselineSource,
  BaselineSourceType,
  DependencyGraphConfig,
  DiffEntry,
  ParallelizationConfig,
  StoryData,
  TestSourceType,
  TestSources,
  VizstroConfig,
  VizstroTier,
};
