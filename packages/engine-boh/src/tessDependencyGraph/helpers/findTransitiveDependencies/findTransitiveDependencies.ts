import type { DependencyGraph } from '../buildDependencyGraph/buildDependencyGraph';

/**
 * Finds all files that transitively depend on the changed files.
 * Pro tier: Uses dependency graph to find transitive dependencies.
 */
function findTransitiveDependencies({
  changedFiles,
  graph,
}: {
  changedFiles: string[];
  graph: DependencyGraph;
}): Set<string> {
  const affectedFiles = new Set<string>(changedFiles);
  const visited = new Set<string>();

  function traverse(filePath: string): void {
    // Prevent infinite loops (circular dependencies)
    if (visited.has(filePath)) {
      return;
    }

    visited.add(filePath);
    affectedFiles.add(filePath);

    // Find all files that import this file
    for (const [importingFile, imports] of graph.entries()) {
      // Skip if already processed
      if (visited.has(importingFile)) {
        continue;
      }

      const normalizedImports = imports.map(imp => imp.replace(/\\/g, '/'));
      const normalizedFilePath = filePath.replace(/\\/g, '/');

      const importsThisFile = normalizedImports.includes(normalizedFilePath);
      if (importsThisFile) {
        traverse(importingFile);
      }
    }
  }

  // Start traversal from each changed file
  for (const changedFile of changedFiles) {
    traverse(changedFile);
  }

  return affectedFiles;
}

export default findTransitiveDependencies;
