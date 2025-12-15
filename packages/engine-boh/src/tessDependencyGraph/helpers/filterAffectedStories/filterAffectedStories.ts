import type { StoryData } from '@vizstro/shared/dist/types.js';
import filterAffectedStoriesPro from './filterAffectedStoriesPro/filterAffectedStoriesPro.js';

/**
 * Filters stories based on changed files.
 * Free tier: Simple string matching on import paths.
 * Pro tier: Uses AST parsing and transitive dependencies.
 */
async function filterAffectedStories({
  changedFiles,
  projectRoot,
  stories,
  tier,
}: {
  changedFiles: string[];
  projectRoot: string;
  stories: StoryData[];
  tier: 'free' | 'pro';
}): Promise<StoryData[]> {
  if (changedFiles.length === 0) {
    // No changes, return all stories (or empty based on config)
    return stories;
  }

  // Free tier: Basic file path matching
  const affectedStories = stories.filter(story => {
    const storyImportPath = story.importPath;
    if (!storyImportPath) {
      // If story has no import path, include it (safer default)
      return true;
    }

    // Check if any changed file matches the story's import path
    const isAffected = changedFiles.some(changedFile => {
      // Normalize paths for comparison
      const normalizedChangedFile = changedFile.replace(/\\/g, '/');
      const normalizedImportPath = storyImportPath.replace(/\\/g, '/');

      // Direct match
      if (normalizedChangedFile === normalizedImportPath) {
        return true;
      }

      // Check if changed file is in the same directory or is a parent
      // e.g., if story imports from "components/Button/Button.tsx"
      // and "components/Button/Button.tsx" changed, match it
      if (normalizedImportPath.includes(normalizedChangedFile)) {
        return true;
      }

      // Check if changed file is a dependency (simple heuristic)
      // e.g., if story imports from "components/Button/index.ts"
      // and "components/Button/Button.tsx" changed, match it
      const changedFileDir = normalizedChangedFile.substring(
        0,
        normalizedChangedFile.lastIndexOf('/'),
      );
      const importPathDir = normalizedImportPath.substring(
        0,
        normalizedImportPath.lastIndexOf('/'),
      );

      if (changedFileDir === importPathDir) {
        return true;
      }

      return false;
    });

    return isAffected;
  });

  // Pro tier: Advanced dependency analysis with AST parsing
  if (tier === 'pro') {
    return filterAffectedStoriesPro({
      changedFiles,
      projectRoot,
      stories,
    });
  }

  return affectedStories;
}

export default filterAffectedStories;
