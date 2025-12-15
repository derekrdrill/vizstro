import fs from 'fs';
import path from 'path';
import { getBistroMode, readConfig } from '@vizstro/core/dist/chefVizConfig.js';
import { VIZSTRO_DIFFS_JSON_FILENAME } from '@vizstro/shared/dist/constants.js';
import bistroFormatter from '@vizstro/shared/dist/utils/bistroFormatter.js';
import getStoryData from '@vizstro/shared/dist/utils/getStoryData.js';
import type { DiffResult } from '../tessDiff/types';
import { addRemovedEntries, getSnapshotEntries } from './helpers/index.js';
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
  bistroMode,
  diffResults,
  projectRoot = process.cwd(),
}: {
  bistroMode?: boolean;
  diffResults?: DiffResult[];
  projectRoot?: string;
}): Promise<DiffEntry[]> {
  const config = readConfig({ projectRoot });
  const finalBistroMode = bistroMode ?? getBistroMode({});
  const baselineDir = path.resolve(projectRoot, config.baselineDir);
  const resultsDir = path.join(projectRoot, 'test-results');
  const storyIndexPath =
    config.testSources.indexPath || path.join(projectRoot, 'storybook-static', 'index.json');

  // If we have diffResults, use them directly (preferred)
  if (diffResults && diffResults.length > 0) {
    logProgress({
      bistroMode: finalBistroMode,
      emoji: '📊',
      message: `Processing ${diffResults.length} test results...`,
    });
    return generateFromResults({
      baselineDir,
      bistroMode: finalBistroMode,
      diffResults,
      projectRoot,
      resultsDir,
      storyIndexPath,
    });
  }

  // Otherwise, scan file system (fallback)
  logProgress({
    bistroMode: finalBistroMode,
    emoji: '🔍',
    message: 'Scanning test-results directory for snapshots...',
  });
  return generateFromFileSystem({
    baselineDir,
    bistroMode: finalBistroMode,
    resultsDir,
    storyIndexPath,
  });
}

/**
 * Generates diff entries from tessDiff results.
 */
function generateFromResults({
  baselineDir,
  bistroMode = false,
  diffResults,
  projectRoot,
  resultsDir,
  storyIndexPath,
}: {
  baselineDir: string;
  bistroMode?: boolean;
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
  logProgress({ bistroMode, emoji: '🗑️', message: 'Checking for removed snapshots...' });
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
  bistroMode = false,
  resultsDir,
  storyIndexPath,
}: {
  baselineDir: string;
  bistroMode?: boolean;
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
  logProgress({ bistroMode, emoji: '📸', message: `Found ${entries.length} snapshot entries` });

  logProgress({ bistroMode, emoji: '🗑️', message: 'Checking for removed snapshots...' });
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
  bistroMode,
  diffResults,
  outputPath,
  projectRoot = process.cwd(),
}: {
  bistroMode?: boolean;
  diffResults?: DiffResult[];
  outputPath?: string;
  projectRoot?: string;
}): Promise<DiffEntry[]> {
  const finalOutputPath =
    outputPath || path.join(projectRoot, 'test-results', VIZSTRO_DIFFS_JSON_FILENAME);
  const finalBistroMode = bistroMode ?? getBistroMode({});

  const entries = await diffanyReport({
    bistroMode: finalBistroMode,
    diffResults,
    projectRoot,
  });

  logProgress({
    bistroMode: finalBistroMode,
    emoji: '💾',
    message: `Writing diffs.json with ${entries.length} entries...`,
  });
  writeDiffsJson({ entries, outputPath: finalOutputPath });

  logProgress({
    bistroMode: finalBistroMode,
    emoji: '✨',
    message: `Report metadata written to ${finalOutputPath}`,
  });

  return entries;
}

/**
 * Helper to log progress messages with consistent formatting.
 */
function logProgress({
  bistroMode,
  emoji,
  message,
}: {
  bistroMode: boolean;
  emoji?: string;
  message: string;
}): void {
  console.log(
    bistroFormatter.middle({
      bistroMode,
      emoji,
      message,
    }),
  );
}

export default generateReport;
export { diffanyReport };
export type { DiffEntry };
