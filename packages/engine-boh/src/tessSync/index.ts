import fs from 'fs';
import { tmpdir } from 'os';
import path from 'path';
import simpleGit from 'simple-git';
import { getBistroMode, readConfig } from '@vizstro/core/src/chefVizConfig';
import bistroFormatter from '@vizstro/shared/src/utils/bistroFormatter';
import {
  exportBaselineTree,
  getSummary,
  installDependencies,
  runVrtUpdate,
  startStorybook,
  syncArtifacts,
  validatePrereqs,
} from './helpers';
import type { CleanupArgs } from './types';

/**
 * Syncs baselines from a git reference (default: main) without switching branches.
 * Flow: export ref via git archive -> install deps -> build + serve Storybook -> VRT update ->
 * sync snapshots + story index back into the current working tree (gitignored).
 *
 * Sous Tess brings in fresh ingredients from storage, ensuring the pantry is stocked.
 */
async function tessSync({
  baselineRef = 'main',
  bistroMode,
  projectRoot = process.cwd(),
  skipStatusCheck = false,
  storybookPort = 6006,
}: {
  baselineRef?: string;
  bistroMode?: boolean;
  projectRoot?: string;
  skipStatusCheck?: boolean;
  storybookPort?: number;
}): Promise<void> {
  const config = readConfig({ projectRoot });
  const finalBistroMode = bistroMode ?? getBistroMode({});
  const git = simpleGit(projectRoot);
  let tmpDir = '';
  let serverPid: number | null = null;

  const cleanup = createCleanup();
  setupCleanupHandlers({ cleanup });

  try {
    logProgress({
      bistroMode: finalBistroMode,
      emoji: '📋',
      message: 'Validating prerequisites...',
    });
    await validatePrereqs({
      baselineRef,
      git,
      skipStatusCheck,
    });

    tmpDir = createTempDirectory();
    logProgress({ bistroMode: finalBistroMode, message: `Using temp directory: ${tmpDir}` });

    logProgress({
      bistroMode: finalBistroMode,
      emoji: '📦',
      message: `Exporting baseline tree from ${baselineRef}...`,
    });
    await exportBaselineTree({
      baselineRef,
      projectRoot,
      tmpDir,
    });

    process.chdir(tmpDir);

    logProgress({
      bistroMode: finalBistroMode,
      emoji: '📥',
      message: 'Installing dependencies...',
    });
    await installDependencies({ tmpDir });

    logProgress({
      bistroMode: finalBistroMode,
      emoji: '🏗️',
      message: 'Building and starting Storybook...',
    });
    serverPid = await startStorybook({
      port: storybookPort,
      tmpDir,
    });

    logProgress({
      bistroMode: finalBistroMode,
      emoji: '🍳',
      message: 'Running visual regression tests to capture baselines...',
    });
    await runVrtUpdate({
      port: storybookPort,
      tmpDir,
    });

    process.chdir(projectRoot);

    logProgress({
      bistroMode: finalBistroMode,
      emoji: '📤',
      message: 'Syncing artifacts back to working tree...',
    });
    await syncArtifacts({
      baselineDir: config.baselineDir,
      projectRoot,
      tmpDir,
    });

    await getSummary({
      baselineRef,
      bistroMode: finalBistroMode,
      port: storybookPort,
      tmpDir,
    });
  } catch (error) {
    await cleanup({ serverPid, tmpDir });
    throw error;
  } finally {
    await cleanup({ serverPid, tmpDir });
  }
}

/**
 * Creates a cleanup function for temp directory and server process.
 */
function createCleanup(): (args: CleanupArgs) => Promise<void> {
  return async ({ serverPid, tmpDir }) => {
    const hasServerPid = serverPid !== null;
    if (hasServerPid) {
      try {
        process.kill(serverPid);
      } catch {
        // Process may already be dead
      }
    }

    const hasTempDir = tmpDir && fs.existsSync(tmpDir);
    if (hasTempDir) {
      fs.rmSync(tmpDir, { force: true, recursive: true });
    }
  };
}

/**
 * Sets up cleanup handlers for process signals and exit.
 * Note: These handlers won't have access to serverPid/tmpDir, but that's okay
 * as the finally block will handle cleanup.
 */
function setupCleanupHandlers({
  cleanup,
}: {
  cleanup: (args: CleanupArgs) => Promise<void>;
}): void {
  // These handlers are best-effort; main cleanup happens in finally block
  process.on('SIGINT', () => {
    cleanup({ serverPid: null, tmpDir: '' });
  });
  process.on('SIGTERM', () => {
    cleanup({ serverPid: null, tmpDir: '' });
  });
}

/**
 * Creates a temporary directory for baseline export.
 */
function createTempDirectory(): string {
  return fs.mkdtempSync(path.join(tmpdir(), 'vizstro-baseline-'));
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

export default tessSync;
