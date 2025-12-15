import type { StoryData } from '@vizstro/shared/dist/types.js';
import buildDependencyGraph from '../../buildDependencyGraph/buildDependencyGraph.js';
import findTransitiveDependencies from '../../findTransitiveDependencies/findTransitiveDependencies.js';
import { getCachedGraph, saveCachedGraph } from '../../getCachedGraph/getCachedGraph.js';

/**
 * Pro tier: Advanced dependency analysis using AST parsing.
 * - Parses source files to build actual dependency graph
 * - Tracks transitive dependencies (if A imports B, and B changed, test A)
 * - Caches dependency graphs for performance
 * - Handles complex import patterns (barrel exports, re-exports, etc.)
 */
async function filterAffectedStoriesPro({
  changedFiles,
  projectRoot,
  stories,
}: {
  changedFiles: string[];
  projectRoot: string;
  stories: StoryData[];
}): Promise<StoryData[]> {
  if (changedFiles.length === 0) {
    return stories;
  }

  // Try to load cached dependency graph
  let graph = getCachedGraph({ projectRoot });

  // If no cache, build the graph
  if (!graph) {
    try {
      graph = await buildDependencyGraph({ projectRoot });
      // Cache the graph for future runs (only if build succeeded)
      const hasValidGraph = graph && graph.size > 0;
      if (hasValidGraph) {
        saveCachedGraph({ graph, projectRoot });
      }
    } catch (error) {
      // If graph building fails, fall back to free tier behavior
      // Return all stories to be safe (don't skip any tests)
      const isError = error instanceof Error;
      const errorMessage = isError ? error.message : String(error);
      console.warn(
        `[vizstro] Failed to build dependency graph: ${errorMessage}. Falling back to all stories.`,
      );
      return stories;
    }
  }

  // Find all files that transitively depend on changed files
  const normalizedChangedFiles = changedFiles.map(file => file.replace(/\\/g, '/'));
  const affectedFiles = findTransitiveDependencies({
    changedFiles: normalizedChangedFiles,
    graph,
  });

  // Map affected files to stories
  const affectedStories = stories.filter(story => {
    const storyImportPath = story.importPath;
    const hasImportPath = storyImportPath !== undefined;

    if (!hasImportPath) {
      // If story has no import path, include it (safer default)
      return true;
    }

    const normalizedImportPath = storyImportPath.replace(/\\/g, '/');

    // Check if story's import path is in the affected files
    return Array.from(affectedFiles).some(affectedFile => {
      return isStoryAffectedByFile({ affectedFile, normalizedImportPath });
    });
  });

  return affectedStories;
}

/**
 * Checks if a story is affected by a changed file.
 */
function isStoryAffectedByFile({
  affectedFile,
  normalizedImportPath,
}: {
  affectedFile: string;
  normalizedImportPath: string;
}): boolean {
  const normalizedAffectedFile = affectedFile.replace(/\\/g, '/');

  // Direct match
  const isDirectMatch = normalizedImportPath === normalizedAffectedFile;
  if (isDirectMatch) {
    return true;
  }

  // Check if affected file is in the same directory
  const affectedFileDir = normalizedAffectedFile.substring(
    0,
    normalizedAffectedFile.lastIndexOf('/'),
  );
  const importPathDir = normalizedImportPath.substring(0, normalizedImportPath.lastIndexOf('/'));
  const isInSameDirectory = affectedFileDir === importPathDir;

  if (isInSameDirectory) {
    return true;
  }

  // Check if import path contains affected file (for index.ts cases)
  const importPathContainsFile = normalizedImportPath.includes(normalizedAffectedFile);

  return importPathContainsFile;
}

export default filterAffectedStoriesPro;
