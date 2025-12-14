import fs from 'fs';
import path from 'path';
import type { DependencyGraph } from '../buildDependencyGraph/buildDependencyGraph';

/**
 * Cache file location for dependency graph.
 */
function getCachePath({ projectRoot }: { projectRoot: string }): string {
  return path.join(projectRoot, 'vizstro', 'dependency-graph-cache.json');
}

/**
 * Loads cached dependency graph if it exists and is valid.
 */
function getCachedGraph({ projectRoot }: { projectRoot: string }): DependencyGraph | null {
  const cachePath = getCachePath({ projectRoot });

  if (!fs.existsSync(cachePath)) {
    return null;
  }

  try {
    const cacheContent = fs.readFileSync(cachePath, 'utf8');
    const cache = JSON.parse(cacheContent) as {
      graph: Record<string, string[]>;
      timestamp: number;
    };

    // Check if cache is recent (within 1 hour)
    const oneHourInMs = 60 * 60 * 1000;
    const oneHourAgo = Date.now() - oneHourInMs;
    const isCacheExpired = cache.timestamp < oneHourAgo;

    if (isCacheExpired) {
      return null;
    }

    // Convert back to Map
    const graph = new Map<string, string[]>(Object.entries(cache.graph));
    return graph;
  } catch {
    return null;
  }
}

/**
 * Saves dependency graph to cache.
 */
function saveCachedGraph({
  graph,
  projectRoot,
}: {
  graph: DependencyGraph;
  projectRoot: string;
}): void {
  const cachePath = getCachePath({ projectRoot });
  const cacheDir = path.dirname(cachePath);

  if (!fs.existsSync(cacheDir)) {
    fs.mkdirSync(cacheDir, { recursive: true });
  }

  // Convert Map to object for JSON serialization
  const graphObject: Record<string, string[]> = {};
  for (const [key, value] of graph.entries()) {
    graphObject[key] = value;
  }

  const cache = {
    graph: graphObject,
    timestamp: Date.now(),
  };

  fs.writeFileSync(cachePath, JSON.stringify(cache, null, 2), 'utf8');
}

export { getCachedGraph, getCachePath, saveCachedGraph };
