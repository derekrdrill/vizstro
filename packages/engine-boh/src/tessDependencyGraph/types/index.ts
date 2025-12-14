import type { StoryData } from '@vizstro/shared/src/types';

/**
 * Options for building the dependency graph.
 */
type DependencyGraphOptions = {
  gitRef?: string;
  projectRoot?: string;
};

/**
 * Result of dependency graph analysis.
 */
type DependencyGraphResult = {
  affectedStories: StoryData[];
  changedFiles: string[];
};

export type { DependencyGraphOptions, DependencyGraphResult };
