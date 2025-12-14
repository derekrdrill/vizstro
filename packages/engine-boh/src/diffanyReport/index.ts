import fs from 'fs';
import path from 'path';
import { readConfig } from '@vizstro/core/src/chefVizConfig';
import { VIZSTRO_DIFFS_JSON_FILENAME } from '@vizstro/shared/src/constants';
import getStoryData from '@vizstro/shared/src/utils/getStoryData';
import type { DiffResult } from '../tessDiff/types';
import { addRemovedEntries, getSnapshotEntries } from './helpers';
import type { DiffEntry } from './types';

/**
 * Generates diffs.json metadata for the report UI.
 * Diffany the Expo prepares the findings for presentation.
 *
 * Can generate from:
 * 1. tessDiff results (preferred - has all data)
 * 2. File system scan of test-results directory (fallback)
 */
async function diffanyReport({
  diffResults,
  projectRoot = process.cwd(),
}: {
  diffResults?: DiffResult[];
  projectRoot?: string;
}): Promise<DiffEntry[]> {
  const config = readConfig({ projectRoot });
  const baselineDir = path.resolve(projectRoot, config.baselineDir);
  const resultsDir = path.join(projectRoot, 'test-results');
  const storyIndexPath =
    config.testSources.indexPath || path.join(projectRoot, 'storybook-static', 'index.json');

  // If we have diffResults, use them directly (preferred)
  if (diffResults && diffResults.length > 0) {
    return generateFromResults({
      baselineDir,
      diffResults,
      projectRoot,
      resultsDir,
      storyIndexPath,
    });
  }

  // Otherwise, scan file system (fallback)
  return generateFromFileSystem({
    baselineDir,
    resultsDir,
    storyIndexPath,
  });
}

/**
 * Generates diff entries from tessDiff results.
 */
function generateFromResults({
  baselineDir,
  diffResults,
  projectRoot,
  resultsDir,
  storyIndexPath,
}: {
  baselineDir: string;
  diffResults: DiffResult[];
  projectRoot: string;
  resultsDir: string;
  storyIndexPath: string;
}): DiffEntry[] {
  const storyData = getStoryData({ indexPath: storyIndexPath });
  const storyMetaMap = new Map(
    storyData.map(story => [
      story.id,
      {
        name: story.name || null,
        title: story.type || null,
      },
    ]),
  );

  const entries: DiffEntry[] = [];

  for (const result of diffResults) {
    if (result.passed) {
      continue; // Skip passed tests
    }

    const storyMeta = storyMetaMap.get(result.storyId);
    const label = result.storyName || result.storyId || 'Unknown story';

    if (result.actualPath && !result.expectedPath) {
      // New snapshot
      entries.push({
        actual: getRelativePath({ from: projectRoot, to: result.actualPath }),
        diff: result.diffPath
          ? getRelativePath({ from: projectRoot, to: result.diffPath })
          : undefined,
        expected: undefined,
        label,
        storyId: result.storyId,
        storyName: storyMeta?.name || null,
        storyTitle: storyMeta?.title || null,
        type: 'new',
      });
    } else if (result.actualPath && result.expectedPath) {
      // Changed snapshot
      entries.push({
        actual: getRelativePath({ from: projectRoot, to: result.actualPath }),
        diff: result.diffPath
          ? getRelativePath({ from: projectRoot, to: result.diffPath })
          : undefined,
        expected: getRelativePath({ from: projectRoot, to: result.expectedPath }),
        label,
        storyId: result.storyId,
        storyName: storyMeta?.name || null,
        storyTitle: storyMeta?.title || null,
        type: 'changed',
      });
    }
  }

  // Add removed entries by comparing baseline with current stories
  const removedEntries = addRemovedEntries({
    baselineDir,
    entries,
    resultsDir,
    storyIndexPath,
    storyMetaById: storyMetaMap,
  });

  return removedEntries;
}

/**
 * Generates diff entries by scanning the file system (fallback method).
 */
function generateFromFileSystem({
  baselineDir,
  resultsDir,
  storyIndexPath,
}: {
  baselineDir: string;
  resultsDir: string;
  storyIndexPath: string;
}): DiffEntry[] {
  const storyData = getStoryData({ indexPath: storyIndexPath });
  const storyMetaMap = new Map(
    storyData.map(story => [
      story.id,
      {
        name: story.name || null,
        title: story.type || null,
      },
    ]),
  );

  if (!fs.existsSync(resultsDir)) {
    return [];
  }

  const { entries } = getSnapshotEntries({ resultsDir, storyMetaById: storyMetaMap });
  const removedEntries = addRemovedEntries({
    baselineDir,
    entries,
    resultsDir,
    storyIndexPath,
    storyMetaById: storyMetaMap,
  });

  return removedEntries;
}

/**
 * Gets a relative path from project root, ensuring POSIX format.
 */
function getRelativePath({ from, to }: { from: string; to: string }): string {
  return path.relative(from, to).replace(/\\/g, '/');
}

/**
 * Writes diffs.json to the output path.
 */
function writeDiffsJson({
  entries,
  outputPath,
}: {
  entries: DiffEntry[];
  outputPath: string;
}): void {
  const outputDir = path.dirname(outputPath);
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }
  fs.writeFileSync(outputPath, JSON.stringify(entries, null, 2), 'utf8');
}

/**
 * Generates and writes diffs.json for the report.
 */
async function generateReport({
  diffResults,
  outputPath,
  projectRoot = process.cwd(),
}: {
  diffResults?: DiffResult[];
  outputPath?: string;
  projectRoot?: string;
}): Promise<DiffEntry[]> {
  const finalOutputPath =
    outputPath || path.join(projectRoot, 'test-results', VIZSTRO_DIFFS_JSON_FILENAME);

  const entries = await diffanyReport({
    diffResults,
    projectRoot,
  });

  writeDiffsJson({ entries, outputPath: finalOutputPath });

  return entries;
}

export default generateReport;
export { diffanyReport };
export type { DiffEntry };
