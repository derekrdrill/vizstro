import fs from 'fs';
import path from 'path';
import {
  VIZSTRO_ACTUAL_FILE_SUFFIX,
  VIZSTRO_DIFF_FILE_SUFFIX,
  VIZSTRO_EXPECTED_FILE_SUFFIX,
  VIZSTRO_RESULTS_SUBPATH,
} from '@vizstro/shared/dist/constants.js';

/**
 * Walks the results directory to locate snapshot images and classify them.
 */
function getSnapshotEntries({
  resultsDir,
  storyMetaById,
}: {
  resultsDir: string;
  storyMetaById: Map<string, { name: string | null; title: string | null }> | null;
}): {
  entries: Array<{
    actual?: string;
    diff?: string;
    expected?: string;
    label: string;
    storyId: string | null;
    storyName: string | null;
    storyTitle: string | null;
    type: 'new' | 'changed';
  }>;
} {
  const found: Array<{
    actual?: string;
    diff?: string;
    expected?: string;
    label: string;
    storyId: string | null;
    storyName: string | null;
    storyTitle: string | null;
    type: 'new' | 'changed';
  }> = [];
  const stack = [resultsDir];

  while (stack.length > 0) {
    const folder = stack.pop();
    if (!folder) continue;

    const entries = fs.readdirSync(folder, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(folder, entry.name);

      if (entry.isDirectory()) {
        stack.push(fullPath);
        continue;
      }

      if (!entry.isFile()) continue;

      if (entry.name.endsWith(VIZSTRO_DIFF_FILE_SUFFIX)) {
        const base = entry.name.replace(/-diff\.png$/, '');
        const expected = path.join(folder, `${base}${VIZSTRO_EXPECTED_FILE_SUFFIX}`);
        const actual = path.join(folder, `${base}${VIZSTRO_ACTUAL_FILE_SUFFIX}`);
        const hasExpectedAndActual = fs.existsSync(expected) && fs.existsSync(actual);

        if (hasExpectedAndActual) {
          const relDiff = getPosixRelativePath(resultsDir, fullPath);
          const labelBase = getLabelFromRelativePath(relDiff);
          const display = getDisplayFields({ baseLabel: labelBase, storyMetaById });
          found.push({
            actual: path.join(VIZSTRO_RESULTS_SUBPATH, getPosixRelativePath(resultsDir, actual)),
            diff: path.join(VIZSTRO_RESULTS_SUBPATH, relDiff),
            expected: path.join(
              VIZSTRO_RESULTS_SUBPATH,
              getPosixRelativePath(resultsDir, expected),
            ),
            label: display.label,
            storyId: display.storyId,
            storyName: display.storyName,
            storyTitle: display.storyTitle,
            type: 'changed',
          });
        }
        continue;
      }

      if (entry.name.endsWith(VIZSTRO_ACTUAL_FILE_SUFFIX)) {
        const base = entry.name.replace(/-actual\.png$/, '');
        const expected = path.join(folder, `${base}${VIZSTRO_EXPECTED_FILE_SUFFIX}`);
        const diff = path.join(folder, `${base}${VIZSTRO_DIFF_FILE_SUFFIX}`);
        const expectedExists = fs.existsSync(expected);
        const diffExists = fs.existsSync(diff);
        const isNewSnapshot = !expectedExists;

        if (isNewSnapshot) {
          const relActual = getPosixRelativePath(resultsDir, fullPath);
          const labelBase = getLabelFromRelativePath(relActual);
          const display = getDisplayFields({ baseLabel: labelBase, storyMetaById });
          found.push({
            actual: path.join(VIZSTRO_RESULTS_SUBPATH, relActual),
            diff: diffExists
              ? path.join(VIZSTRO_RESULTS_SUBPATH, getPosixRelativePath(resultsDir, diff))
              : undefined,
            expected: undefined,
            label: display.label,
            storyId: display.storyId,
            storyName: display.storyName,
            storyTitle: display.storyTitle,
            type: 'new',
          });
        }
      }
    }
  }

  return { entries: found };
}

/**
 * Returns a POSIX-style relative path (with forward slashes).
 */
function getPosixRelativePath(rootDir: string, fullPath: string): string {
  return path.relative(rootDir, fullPath).replace(/\\/g, '/');
}

/**
 * Derives a readable label from a snapshot relative path.
 */
function getLabelFromRelativePath(relPath: string): string {
  const name = relPath.includes('/') ? relPath.split('/').pop() || relPath : relPath;
  return name.replace(/-(diff|actual)\.png$/, '').replace(/\.png$/, '');
}

/**
 * Derives display fields (label, story id/name/title) from a snapshot label.
 */
function getDisplayFields({
  baseLabel,
  storyMetaById,
}: {
  baseLabel: string;
  storyMetaById: Map<string, { name: string | null; title: string | null }> | null;
}): {
  label: string;
  storyId: string | null;
  storyName: string | null;
  storyTitle: string | null;
} {
  const storyId = getNameWithoutPlatformSuffix(baseLabel);
  const meta = storyMetaById?.get(storyId);
  const storyName = meta?.name || null;
  const storyTitle = meta?.title || null;
  const label = storyId || baseLabel || 'No story title found';

  return { label, storyId, storyName, storyTitle };
}

/**
 * Strips platform-specific suffixes from a snapshot name.
 */
function getNameWithoutPlatformSuffix(name: string): string {
  return name.replace(/-(linux|darwin|win32)$/, '');
}

export default getSnapshotEntries;
export { getDisplayFields, getNameWithoutPlatformSuffix, getPosixRelativePath };
