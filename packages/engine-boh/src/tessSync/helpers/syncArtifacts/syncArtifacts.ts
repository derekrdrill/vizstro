import fs from 'fs';
import path from 'path';

/**
 * Syncs snapshots and story index back to the working tree.
 * Uses Vizstro's baseline directory structure.
 */
async function syncArtifacts({
  baselineDir,
  projectRoot,
  tmpDir,
}: {
  tmpDir: string;
  projectRoot: string;
  baselineDir: string;
}): Promise<void> {
  console.log('[vizstro-baseline] Copying snapshots back to working tree');

  const sourceSnapshotsDir = getSourceSnapshotsDir({ tmpDir });
  const targetSnapshotsDir = path.join(projectRoot, baselineDir);

  ensureTargetDirectoryExists({ targetSnapshotsDir });

  const hasSourceSnapshots = fs.existsSync(sourceSnapshotsDir);
  if (hasSourceSnapshots) {
    copySnapshots({ sourceSnapshotsDir, targetSnapshotsDir });
  }

  copyStoryIndexCache({ projectRoot, tmpDir });
  ensureGitignoreEntry({ projectRoot });
}

/**
 * Gets the source snapshots directory from temp tree config.
 */
function getSourceSnapshotsDir({ tmpDir }: { tmpDir: string }): string {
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
 * Ensures the target directory exists.
 */
function ensureTargetDirectoryExists({ targetSnapshotsDir }: { targetSnapshotsDir: string }): void {
  fs.mkdirSync(targetSnapshotsDir, { recursive: true });
}

/**
 * Copies snapshots from source to target (rsync -a --delete equivalent).
 */
function copySnapshots({
  sourceSnapshotsDir,
  targetSnapshotsDir,
}: {
  sourceSnapshotsDir: string;
  targetSnapshotsDir: string;
}): void {
  // Remove existing snapshots in target (--delete flag)
  removeExistingSnapshots({ targetSnapshotsDir });

  // Copy all files recursively (-a flag: archive mode, preserve attributes)
  copyRecursive({ dest: targetSnapshotsDir, src: sourceSnapshotsDir });
}

/**
 * Removes existing snapshots in target directory.
 */
function removeExistingSnapshots({ targetSnapshotsDir }: { targetSnapshotsDir: string }): void {
  const hasTargetDir = fs.existsSync(targetSnapshotsDir);
  if (!hasTargetDir) {
    return;
  }

  const existingFiles = fs.readdirSync(targetSnapshotsDir);
  for (const file of existingFiles) {
    const filePath = path.join(targetSnapshotsDir, file);
    fs.rmSync(filePath, { force: true, recursive: true });
  }
}

/**
 * Copies files recursively from source to destination.
 */
function copyRecursive({ dest, src }: { src: string; dest: string }): void {
  const entries = fs.readdirSync(src, { withFileTypes: true });

  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);

    const isDirectory = entry.isDirectory();
    if (isDirectory) {
      fs.mkdirSync(destPath, { recursive: true });
      copyRecursive({ dest: destPath, src: srcPath });
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

/**
 * Copies story index cache if it exists.
 */
function copyStoryIndexCache({
  projectRoot,
  tmpDir,
}: {
  tmpDir: string;
  projectRoot: string;
}): void {
  const sourceCache = path.join(tmpDir, 'vizstro', 'story-index-cache.json');
  const targetCache = path.join(projectRoot, 'vizstro', 'story-index-cache.json');

  const hasSourceCache = fs.existsSync(sourceCache);
  if (!hasSourceCache) {
    return;
  }

  fs.mkdirSync(path.dirname(targetCache), { recursive: true });
  fs.copyFileSync(sourceCache, targetCache);
}

/**
 * Ensures .gitignore contains Vizstro directory entry.
 */
function ensureGitignoreEntry({ projectRoot }: { projectRoot: string }): void {
  const gitignorePath = path.join(projectRoot, '.gitignore');
  const vizstroEntry = 'vizstro/';

  if (!fs.existsSync(gitignorePath)) {
    fs.writeFileSync(gitignorePath, `\n# Vizstro\n${vizstroEntry}\n`, 'utf8');
    return;
  }

  const gitignoreContent = fs.readFileSync(gitignorePath, 'utf8');
  const hasVizstroEntry = gitignoreContent.includes(vizstroEntry);

  if (!hasVizstroEntry) {
    // Check if Vizstro section exists
    if (gitignoreContent.includes('# Vizstro')) {
      // Append to existing Vizstro section
      const vizstroSectionIndex = gitignoreContent.indexOf('# Vizstro');
      const afterVizstro = gitignoreContent.substring(vizstroSectionIndex);
      const nextSectionIndex = afterVizstro.indexOf('\n#', 1);
      const insertIndex =
        nextSectionIndex > 0 ? vizstroSectionIndex + nextSectionIndex : gitignoreContent.length;
      const before = gitignoreContent.substring(0, insertIndex);
      const after = gitignoreContent.substring(insertIndex);
      fs.writeFileSync(gitignorePath, before + vizstroEntry + '\n' + after, 'utf8');
    } else {
      // Add new Vizstro section
      fs.appendFileSync(gitignorePath, `\n# Vizstro\n${vizstroEntry}\n`, 'utf8');
    }
  }
}

export default syncArtifacts;
