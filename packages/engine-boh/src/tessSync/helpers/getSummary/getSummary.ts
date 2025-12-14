import fs from 'fs';
import path from 'path';
import bistroFormatter from '@vizstro/shared/src/utils/bistroFormatter';

/**
 * Gets a summary of the baseline sync operation.
 */
async function getSummary({
  baselineRef,
  bistroMode = false,
  port,
  tmpDir,
}: {
  baselineRef: string;
  bistroMode?: boolean;
  port: number;
  tmpDir: string;
}): Promise<void> {
  const snapshotsDir = getSnapshotsDir({ tmpDir });
  const snapshotCount = countSnapshots({ snapshotsDir });

  console.log(
    bistroFormatter.middle({
      bistroMode,
      emoji: '📦',
      message: `Baseline complete for ref=${baselineRef} (snapshots: ${snapshotCount}, port=${port})`,
    }),
  );
}

/**
 * Gets the snapshots directory from temp tree config.
 */
function getSnapshotsDir({ tmpDir }: { tmpDir: string }): string {
  const tempConfigPath = path.join(tmpDir, 'vizstro.config.json');
  const defaultDir = path.join(tmpDir, 'vizstro', 'baselines');

  const hasConfig = fs.existsSync(tempConfigPath);
  if (!hasConfig) {
    return defaultDir;
  }

  const configContent = fs.readFileSync(tempConfigPath, 'utf8');
  const config = JSON.parse(configContent) as { baselineDir?: string } | null;

  const hasBaselineDir = config && typeof config.baselineDir === 'string';
  if (!hasBaselineDir) {
    return defaultDir;
  }

  const baselineDir = config.baselineDir as string;
  return path.join(tmpDir, baselineDir);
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
 * Recursively counts files in a directory.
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
    } else if (isFile) {
      count++;
    }
  }

  return count;
}

export default getSummary;
