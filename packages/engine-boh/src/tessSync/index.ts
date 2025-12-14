import fs from "fs";
import path from "path";
import { tmpdir } from "os";
import simpleGit from "simple-git";
import { readConfig } from "@vizstro/core/src/chefVizConfig";
import validatePrereqs from "./validatePrereqs/validatePrereqs";
import exportBaselineTree from "./exportBaselineTree/exportBaselineTree";
import installDependencies from "./installDependencies/installDependencies";
import startStorybook from "./startStorybook/startStorybook";
import runVrtUpdate from "./runVrtUpdate/runVrtUpdate";
import syncArtifacts from "./syncArtifacts/syncArtifacts";
import getSummary from "./getSummary/getSummary";

/**
 * Syncs baselines from a git reference (default: main) without switching branches.
 * Flow: export ref via git archive -> install deps -> build + serve Storybook -> VRT update ->
 * sync snapshots + story index back into the current working tree (gitignored).
 *
 * Sous Tess brings in fresh ingredients from storage, ensuring the pantry is stocked.
 */
async function tessSync({
  projectRoot = process.cwd(),
  baselineRef = "main",
  storybookPort = 6006,
  skipStatusCheck = false,
}: {
  projectRoot?: string;
  baselineRef?: string;
  storybookPort?: number;
  skipStatusCheck?: boolean;
}): Promise<void> {
  const config = readConfig({ projectRoot });
  const git = simpleGit(projectRoot);
  let tmpDir = "";
  let serverPid: number | null = null;

  const cleanup = createCleanup();
  setupCleanupHandlers({ cleanup });

  try {
    await validatePrereqs({
      projectRoot,
      baselineRef,
      skipStatusCheck,
      git,
    });

    tmpDir = createTempDirectory();
    console.log(`[vizstro-baseline] Using temp directory: ${tmpDir}`);

    await exportBaselineTree({
      projectRoot,
      baselineRef,
      tmpDir,
    });

    process.chdir(tmpDir);

    await installDependencies({ tmpDir });

    serverPid = await startStorybook({
      tmpDir,
      port: storybookPort,
    });

    await runVrtUpdate({
      tmpDir,
      port: storybookPort,
    });

    process.chdir(projectRoot);

    await syncArtifacts({
      tmpDir,
      projectRoot,
      baselineDir: config.baselineDir,
    });

    await getSummary({
      tmpDir,
      baselineRef,
      port: storybookPort,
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
function createCleanup(): (args: {
  serverPid: number | null;
  tmpDir: string;
}) => Promise<void> {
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
      fs.rmSync(tmpDir, { recursive: true, force: true });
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
  cleanup: (args: {
    serverPid: number | null;
    tmpDir: string;
  }) => Promise<void>;
}): void {
  // These handlers are best-effort; main cleanup happens in finally block
  process.on("SIGINT", () => {
    cleanup({ serverPid: null, tmpDir: "" });
  });
  process.on("SIGTERM", () => {
    cleanup({ serverPid: null, tmpDir: "" });
  });
}

/**
 * Creates a temporary directory for baseline export.
 */
function createTempDirectory(): string {
  return fs.mkdtempSync(path.join(tmpdir(), "vizstro-baseline-"));
}

export default tessSync;
