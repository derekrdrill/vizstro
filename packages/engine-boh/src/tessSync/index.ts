import fs from 'fs';
import { tmpdir } from 'os';
import path from 'path';
import simpleGit from 'simple-git';
import { getBistroMode, readConfig } from '@vizstro/core/dist/chefVizConfig.js';
import bistroFormatter from '@vizstro/shared/dist/utils/bistroFormatter.js';
import createSpinner from '@vizstro/shared/dist/utils/createSpinner.js';
import getValidatedBaselineGitStatus from '@vizstro/shared/dist/utils/getValidatedBaselineGitStatus.js';
import isCI from '@vizstro/shared/dist/utils/isCI.js';
import {
  exportBaselineTree,
  getSummary,
  installDependencies,
  runVrtUpdate,
  startStorybook,
  syncArtifacts,
  validatePrereqs,
} from './helpers/index.js';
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
  const inCI = isCI();
  const git = simpleGit(projectRoot);
  let tmpDir = '';
  let serverPid: number | null = null;

  // Warn if syncing local baselines in CI (but allow it)
  if (inCI) {
    console.warn(
      bistroFormatter.info({
        bistroMode: finalBistroMode,
        message:
          `⚠️  WARNING: Syncing local baselines in CI environment.\n\n` +
          `CI baselines (GitHub artifacts, S3, or Vizstro Cloud) are the recommended source of truth.\n` +
          `Local baseline sync should typically only happen in local development.\n\n` +
          `Continuing with local baseline sync...`,
      }),
    );
  }

  // Validate baseline source is local
  if (config.baselineSource.type !== 'local') {
    throw new Error(
      `❌ Baseline sync only works with local baseline source.\n\n` +
        `Current baseline source: ${config.baselineSource.type}\n` +
        `Change baselineSource.type to "local" in vizstro.config.json`,
    );
  }

  const cleanup = createCleanup();
  setupCleanupHandlers({ cleanup });

  try {
    // Condensed validation with spinner
    const validationSpinner = createSpinner({
      text: 'Preparing workspace...',
    });
    validationSpinner.start();

    await validatePrereqs({
      baselineRef,
      git,
      skipStatusCheck,
    });

    const gitStatus = await getValidatedBaselineGitStatus({
      baselineDir: config.baselineDir,
      projectRoot,
    });

    tmpDir = createTempDirectory();
    validationSpinner.succeed(
      bistroFormatter.middle({
        bistroMode: finalBistroMode,
        message: `Workspace ready (temp: ${path.basename(tmpDir)})`,
      }),
    );

    if (gitStatus.isTracked) {
      console.warn(
        bistroFormatter.info({
          bistroMode: finalBistroMode,
          message: gitStatus.message,
        }),
      );
      // Always allow continuation - defensive validation, not restrictive
    }

    // Export baseline tree with spinner
    const exportSpinner = createSpinner({
      text: `Exporting baseline tree from ${baselineRef}...`,
    });
    exportSpinner.start();
    await exportBaselineTree({
      baselineRef,
      projectRoot,
      tmpDir,
    });
    exportSpinner.succeed();

    process.chdir(tmpDir);

    // Install dependencies with spinner
    const installSpinner = createSpinner({
      text: 'Installing dependencies...',
    });
    installSpinner.start();
    await installDependencies({ tier: config.tier, tmpDir });
    installSpinner.succeed();

    // Build and start Storybook with spinner
    const storybookSpinner = createSpinner({
      text: 'Building and starting Storybook...',
    });
    storybookSpinner.start();
    serverPid = await startStorybook({
      port: storybookPort,
      tmpDir,
    });
    storybookSpinner.succeed();

    // Run VRT update (progress is handled inside tessDiff)
    await runVrtUpdate({
      bistroMode: finalBistroMode,
      originalProjectRoot: projectRoot,
      port: storybookPort,
      tmpDir,
    });

    process.chdir(projectRoot);

    // Sync artifacts with spinner
    const syncSpinner = createSpinner({
      text: 'Syncing artifacts back to working tree...',
    });
    syncSpinner.start();
    await syncArtifacts({
      baselineDir: config.baselineDir,
      projectRoot,
      tmpDir,
    });
    syncSpinner.succeed();

    await getSummary({
      baselineDir: config.baselineDir,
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
// function logProgress({
//   bistroMode,
//   emoji,
//   message,
// }: {
//   bistroMode: boolean;
//   emoji?: string;
//   message: string;
// }): void {
//   console.log(
//     bistroFormatter.middle({
//       bistroMode,
//       emoji,
//       message,
//     }),
//   );
// }

export default tessSync;
