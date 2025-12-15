import { readConfig } from '@vizstro/core/dist/chefVizConfig.js';
import type { StoryData } from '@vizstro/shared/dist/types.js';
import { filterAffectedStories, getChangedFiles } from './helpers/index.js';
import type { DependencyGraphOptions, DependencyGraphResult } from './types';

/**
 * Builds dependency graph and returns affected stories based on git diff.
 * Free tier: Basic file path matching.
 * Pro tier: Advanced AST parsing with transitive dependencies (commented for future).
 *
 * Sous Tess analyzes which ingredients (stories) need attention based on what changed.
 */
async function tessDependencyGraph({
  gitRef,
  projectRoot = process.cwd(),
  stories,
}: {
  gitRef?: string;
  projectRoot?: string;
  stories: StoryData[];
}): Promise<DependencyGraphResult> {
  const config = readConfig({ projectRoot });
  const configGitRef = config.dependencyGraph.gitRef;
  const baselineRef = gitRef || configGitRef || 'main';

  // If dependency graph is disabled, return all stories
  if (!config.dependencyGraph.enabled) {
    return {
      affectedStories: stories,
      changedFiles: [],
    };
  }

  // Get changed files from git diff
  const changedFiles = await getChangedFiles({
    gitRef: baselineRef,
    projectRoot,
  });

  // If no changed files, return all stories (or empty if that's the desired behavior)
  // For now, return all stories to be safe
  if (changedFiles.length === 0) {
    return {
      affectedStories: stories,
      changedFiles: [],
    };
  }

  // Filter stories based on changed files
  const affectedStories = await filterAffectedStories({
    changedFiles,
    projectRoot,
    stories,
    tier: config.tier,
  });

  return {
    affectedStories,
    changedFiles,
  };
}

export default tessDependencyGraph;
export type { DependencyGraphOptions, DependencyGraphResult };
