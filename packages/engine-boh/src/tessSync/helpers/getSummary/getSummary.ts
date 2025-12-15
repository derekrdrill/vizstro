import fs from 'fs';
import path from 'path';
import bistroFormatter from '@vizstro/shared/dist/utils/bistroFormatter.js';

/**
 * Gets a summary of the baseline sync operation.
 */
async function getSummary({
  baselineDir,
  baselineRef,
  bistroMode = false,
  port,
  tmpDir,
}: {
  baselineDir: string;
  baselineRef: string;
  bistroMode?: boolean;
  port: number;
  tmpDir: string;
}): Promise<void> {
  // Use the actual baselineDir that was used (from original project config)
  // Count snapshots in the temp directory's baseline location
  // baselineDir is relative (e.g., "./vizstro/baselines"), so join with tmpDir
  const tempBaselineDir = path.isAbsolute(baselineDir)
    ? baselineDir
    : path.join(tmpDir, path.normalize(baselineDir));
  const snapshotCount = countSnapshots({ snapshotsDir: tempBaselineDir });

  console.log(
    bistroFormatter.middle({
      bistroMode,
      emoji: '📦',
      message: `Baseline complete for ref=${baselineRef} (snapshots: ${snapshotCount}, port=${port})`,
    }),
  );
}

/**
 * Counts all snapshot files recursively.
 */
function countSnapshots({ snapshotsDir }: { snapshotsDir: string }): number {
  const hasSnapshotsDir = fs.existsSync(snapshotsDir);
  if (!hasSnapshotsDir) {
    return 0;
  }

  return countFilesRecursive({ dir: snapshotsDir });
}

/**
 * Recursively counts PNG snapshot files in a directory.
 */
function countFilesRecursive({ dir }: { dir: string }): number {
  let count = 0;
  const entries = fs.readdirSync(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    const isDirectory = entry.isDirectory();
    const isFile = entry.isFile();

    if (isDirectory) {
      count += countFilesRecursive({ dir: fullPath });
    } else if (isFile && entry.name.endsWith('.png')) {
      // Only count PNG files (snapshots)
      count++;
    }
  }

  return count;
}

export default getSummary;
