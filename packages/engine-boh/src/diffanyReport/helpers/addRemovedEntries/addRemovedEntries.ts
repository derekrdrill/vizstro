import fs from 'fs';
import path from 'path';
import { VIZSTRO_RESULTS_SUBPATH } from '@vizstro/shared/dist/constants.js';
import type { DiffEntry } from '../../types/index.js';
import {
  getDisplayFields,
  getNameWithoutPlatformSuffix,
  getPosixRelativePath,
} from '../getSnapshotEntries/getSnapshotEntries.js';

/**
 * Adds entries for removed snapshots by comparing baseline images against the current index.
 */
function addRemovedEntries({
  baselineDir,
  entries,
  resultsDir,
  storyIndexPath,
  storyMetaById,
}: {
  baselineDir: string;
  entries: DiffEntry[];
  resultsDir: string;
  storyIndexPath: string;
  storyMetaById: Map<string, { name: string | null; title: string | null }> | null;
}): DiffEntry[] {
  if (!fs.existsSync(baselineDir)) {
    return entries;
  }

  const storyIds = getStoryIds({ indexPath: storyIndexPath });
  const removedDir = path.join(resultsDir, 'removed');
  const removedDirExists = fs.existsSync(removedDir);

  if (!removedDirExists) {
    fs.mkdirSync(removedDir, { recursive: true });
  }

  const baselineFiles = fs.readdirSync(baselineDir).filter(file => file.endsWith('.png'));

  for (const file of baselineFiles) {
    const base = file.replace(/\.png$/, '');
    const storyId = getNameWithoutPlatformSuffix(base);
    const isInCurrentIndex = storyIds ? storyIds.has(storyId) : true;

    if (isInCurrentIndex) {
      continue;
    }

    const source = path.join(baselineDir, file);
    const target = path.join(removedDir, file);
    const hasCopiedAlready = fs.existsSync(target);

    if (!hasCopiedAlready) {
      fs.copyFileSync(source, target);
    }

    const rel = getPosixRelativePath(resultsDir, target);
    const display = getDisplayFields({
      baseLabel: getLabelFromRelativePath(rel),
      storyMetaById,
    });

    entries.push({
      actual: null,
      diff: null,
      expected: path.join(VIZSTRO_RESULTS_SUBPATH, rel),
      label: display.label,
      storyId: display.storyId,
      storyName: display.storyName,
      storyTitle: display.storyTitle,
      type: 'removed',
    });
  }

  return entries;
}

/**
 * Reads the Storybook index and returns a set of story ids.
 */
function getStoryIds({ indexPath }: { indexPath: string }): Set<string> | null {
  if (!fs.existsSync(indexPath)) {
    return null;
  }

  try {
    const raw = fs.readFileSync(indexPath, 'utf8');
    const parsed = JSON.parse(raw);
    const entries = parsed.entries || parsed.stories || {};
    const ids = Object.values(entries)
      .map((entry: unknown) => {
        const hasId = entry && typeof entry === 'object' && 'id' in entry;
        return hasId ? (entry as { id: string }).id : null;
      })
      .filter((id): id is string => Boolean(id));

    return new Set(ids);
  } catch {
    return null;
  }
}

/**
 * Derives a readable label from a snapshot relative path.
 */
function getLabelFromRelativePath(relPath: string): string {
  const name = relPath.includes('/') ? relPath.split('/').pop() || relPath : relPath;
  return name.replace(/-(diff|actual)\.png$/, '').replace(/\.png$/, '');
}

export default addRemovedEntries;
