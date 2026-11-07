import { spawn } from 'child_process';
import fs from 'fs';
import { tmpdir } from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { readConfig } from '@vizstro/core/dist/chefVizConfig.js';
import {
  VIZSTRO_BASELINE_DIR,
  VIZSTRO_PLAYWRIGHT_WORKERS,
} from '@vizstro/shared/dist/constants.js';
import { colors, createStage } from '@vizstro/shared/dist/utils/stageRenderer.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type CapturedResult = { ok: boolean; output: string };

/**
 * Resolve a CLI name to its platform-correct executable. npm/yarn/npx are
 * `.cmd` shims on Windows and must carry the extension when shell is disabled.
 */
function resolveBin(name: string): string {
  if (process.platform === 'win32' && ['npm', 'npx', 'yarn'].includes(name)) {
    return `${name}.cmd`;
  }
  return name;
}

/**
 * Async command runner so stage spinners keep ticking. Never use execSync for
 * long stages — it freezes the event loop and the UI looks stuck at 0ms.
 *
 * Commands are spawned argv-style with `shell: false`: user-controlled values
 * (git refs, paths) are passed as discrete arguments and never interpolated
 * into a shell string, so they can't inject or break the command.
 */
function runCaptured({
  args,
  command,
  cwd,
  env,
}: {
  args: string[];
  command: string;
  cwd: string;
  env?: NodeJS.ProcessEnv;
}): Promise<CapturedResult> {
  const debug = Boolean(process.env.DEBUG_VIZSTRO);

  return new Promise(resolve => {
    const proc = spawn(resolveBin(command), args, {
      cwd,
      env: env ? { ...process.env, ...env } : process.env,
      shell: false,
      stdio: debug ? 'inherit' : ['ignore', 'pipe', 'pipe'],
    });

    let output = '';
    if (!debug) {
      proc.stdout?.on('data', (data: Buffer) => {
        output += data.toString();
      });
      proc.stderr?.on('data', (data: Buffer) => {
        output += data.toString();
      });
    }

    proc.on('error', error => {
      resolve({ ok: false, output: output || error.message });
    });
    proc.on('close', code => {
      resolve({ ok: code === 0, output });
    });
  });
}

/**
 * Export a git ref's tree into destDir without a shell pipe. Spawns
 * `git archive <ref>` and streams its stdout into `tar -x`, keeping the ref a
 * discrete argument (no `git archive ... | tar` shell string to inject into).
 */
function extractRefArchive({
  cwd,
  destDir,
  ref,
}: {
  cwd: string;
  destDir: string;
  ref: string;
}): Promise<CapturedResult> {
  return new Promise(resolve => {
    let output = '';
    let archiveFailed = false;

    const archive = spawn('git', ['archive', ref], {
      cwd,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    const tar = spawn('tar', ['-x', '-C', destDir], {
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    archive.stdout.pipe(tar.stdin);

    const collect = (data: Buffer) => {
      output += data.toString();
    };
    archive.stderr.on('data', collect);
    tar.stdout.on('data', collect);
    tar.stderr.on('data', collect);

    archive.on('error', error => {
      archiveFailed = true;
      output += error.message;
      tar.stdin.end();
    });
    archive.on('close', code => {
      if (code !== 0) archiveFailed = true;
    });

    tar.on('error', error => {
      resolve({ ok: false, output: output || error.message });
    });
    tar.on('close', code => {
      resolve({ ok: code === 0 && !archiveFailed, output });
    });
  });
}

function printCapturedLogs({ label, output }: { label: string; output: string }): void {
  const trimmed = output.trim();
  if (!trimmed) return;
  process.stdout.write(`\n${colors.dim(label)}\n`);
  process.stdout.write(`${trimmed}\n\n`);
}

async function tessSync({
  baselineRef,
  projectRoot = process.cwd(),
}: {
  baselineRef?: string;
  projectRoot?: string;
}): Promise<void> {
  const config = readConfig({ projectRoot });
  const resolvedBaselineRef = baselineRef || config.baselineRef || 'main';
  const storybookPort = config.storybook.port;
  const storyIndexPath = config.storybook.indexPath;

  // Fast path: fetch + checkout existing baselines straight from the ref.
  const fetchStage = createStage({ label: `Fetching ${resolvedBaselineRef}` });
  const fetched = await runCaptured({
    args: ['fetch', 'origin', resolvedBaselineRef],
    command: 'git',
    cwd: projectRoot,
  });
  if (!fetched.ok) {
    fetchStage.fail('git fetch failed');
    printCapturedLogs({ label: 'Git logs:', output: fetched.output });
    throw new Error(`Failed to fetch "${resolvedBaselineRef}" from origin.`);
  }
  fetchStage.succeed();

  const checkoutStage = createStage({
    label: `Checking out baselines from origin/${resolvedBaselineRef}`,
  });
  const checkedOut = await runCaptured({
    args: ['checkout', `origin/${resolvedBaselineRef}`, '--', VIZSTRO_BASELINE_DIR],
    command: 'git',
    cwd: projectRoot,
  });
  if (checkedOut.ok) {
    checkoutStage.succeed('baselines synced');
    return;
  }
  // Expected when baselines aren't in git yet — continue to generate them.
  checkoutStage.succeed('none committed — generating fresh baselines');

  // Slow path: rebuild baselines from the ref in an isolated temp checkout.
  const tmpDir = fs.mkdtempSync(path.join(tmpdir(), 'vizstro-sync-'));
  const originalCwd = process.cwd();
  let serveProc: ReturnType<typeof spawn> | undefined;

  try {
    const exportStage = createStage({ label: `Exporting ${resolvedBaselineRef}` });
    const exported = await extractRefArchive({
      cwd: projectRoot,
      destDir: tmpDir,
      ref: `origin/${resolvedBaselineRef}`,
    });
    if (!exported.ok) {
      exportStage.fail();
      printCapturedLogs({ label: 'Git logs:', output: exported.output });
      throw new Error(`Failed to export "${resolvedBaselineRef}".`);
    }
    exportStage.succeed();

    process.chdir(tmpDir);

    const installStage = createStage({ label: 'Installing dependencies' });
    let installed = await runCaptured({
      args: ['install', '--ignore-scripts'],
      command: 'yarn',
      cwd: tmpDir,
    });
    if (!installed.ok) {
      installed = await runCaptured({
        args: ['install', '--ignore-scripts', '--legacy-peer-deps'],
        command: 'npm',
        cwd: tmpDir,
      });
    }
    if (!installed.ok) {
      installStage.fail();
      printCapturedLogs({ label: 'Install logs:', output: installed.output });
      throw new Error('Failed to install dependencies. Make sure package.json exists.');
    }
    installStage.succeed();

    const tmpConfigPath = path.join(tmpDir, 'vizstro.config.json');
    if (!fs.existsSync(tmpConfigPath)) {
      const tmpConfig = { bistroMode: config.bistroMode, storybook: config.storybook };
      fs.writeFileSync(tmpConfigPath, JSON.stringify(tmpConfig, null, 2) + '\n');
    }

    const buildStage = createStage({ label: 'Building Storybook' });
    let built = await runCaptured({
      args: ['run', 'storybook:build'],
      command: 'npm',
      cwd: tmpDir,
    });
    if (!built.ok) {
      built = await runCaptured({ args: ['storybook:build'], command: 'yarn', cwd: tmpDir });
    }
    if (!built.ok) {
      buildStage.fail();
      printCapturedLogs({ label: 'Storybook build logs:', output: built.output });
      throw new Error('Failed to build Storybook. Make sure a "storybook:build" script exists.');
    }
    buildStage.succeed();

    // Internal-only: Storybook is served so Playwright can capture baselines from
    // the base ref. No URL — the user shouldn't open this (unlike viz diff).
    const serveStage = createStage({ label: 'Preparing baseline capture' });
    serveProc = spawn(
      resolveBin('npx'),
      ['http-server', 'storybook-static', '-p', storybookPort.toString()],
      {
        cwd: tmpDir,
        detached: false,
        stdio: 'pipe',
      },
    );

    try {
      await new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error('Storybook server failed to start within 60 seconds'));
        }, 60000);

        const checkReady = setInterval(async () => {
          try {
            const response = await fetch(`http://localhost:${storybookPort}`);
            if (response.ok) {
              clearInterval(checkReady);
              clearTimeout(timeout);
              resolve();
            }
          } catch {
            // Not ready yet.
          }
        }, 1000);
      });
      serveStage.succeed();
    } catch (error) {
      serveStage.fail('capture host never became ready');
      throw error;
    }

    // Copy compiled test file into the temp checkout.
    const testFileSource = path.join(__dirname, '../tessDiff/visual.test.js');
    const testFileDest = path.join(tmpDir, 'vizstro.visual.test.js');
    if (fs.existsSync(testFileSource)) {
      fs.copyFileSync(testFileSource, testFileDest);
    } else {
      const altPath = path.join(__dirname, '../../dist/tessDiff/visual.test.js');
      if (fs.existsSync(altPath)) {
        fs.copyFileSync(altPath, testFileDest);
      } else {
        throw new Error(`Test file not found at ${testFileSource} or ${altPath}`);
      }
    }

    const baselineDir = path.resolve(tmpDir, VIZSTRO_BASELINE_DIR);
    const snapshotsDir = path.join(baselineDir, 'vizstro.visual.test.js-snapshots');
    const testResultsDir = path.join(tmpDir, 'vizstro', 'test-results');
    fs.mkdirSync(snapshotsDir, { recursive: true });
    fs.mkdirSync(testResultsDir, { recursive: true });

    const playwrightConfig = path.join(tmpDir, 'playwright.config.vizstro.js');
    const configContent = `module.exports = {
  testDir: ${JSON.stringify(tmpDir)},
  testMatch: 'vizstro.visual.test.js',
  snapshotDir: ${JSON.stringify(snapshotsDir)},
  snapshotPathTemplate: '{snapshotDir}/{arg}{ext}',
  outputDir: ${JSON.stringify(testResultsDir)},
  workers: ${VIZSTRO_PLAYWRIGHT_WORKERS},
};
`;
    fs.writeFileSync(playwrightConfig, configContent);

    const indexPath = path.resolve(tmpDir, storyIndexPath);

    const captureStage = createStage({ label: 'Capturing baselines' });
    const captured = await runCaptured({
      args: ['playwright', 'test', '--config', playwrightConfig, '--update-snapshots'],
      command: 'npx',
      cwd: tmpDir,
      env: {
        VIZSTRO_PROJECT_ROOT: tmpDir,
        VIZSTRO_STORY_INDEX_PATH: indexPath,
        VIZSTRO_STORYBOOK_PORT: String(storybookPort),
        VIZSTRO_UPDATE: 'true',
      },
    });

    if (serveProc) {
      serveProc.kill();
      serveProc = undefined;
    }

    process.chdir(originalCwd);

    const sourceSnapshots = path.join(
      path.resolve(tmpDir, VIZSTRO_BASELINE_DIR),
      'vizstro.visual.test.js-snapshots',
    );
    const targetSnapshots = path.join(
      path.resolve(projectRoot, VIZSTRO_BASELINE_DIR),
      'vizstro.visual.test.js-snapshots',
    );

    const sourcePngCount = fs.existsSync(sourceSnapshots)
      ? fs.readdirSync(sourceSnapshots).filter(file => file.endsWith('.png')).length
      : 0;

    // Always keep whatever succeeded — a few story timeouts shouldn't discard the rest.
    if (sourcePngCount > 0) {
      fs.mkdirSync(targetSnapshots, { recursive: true });
      const copyRecursive = (src: string, dest: string): void => {
        const entries = fs.readdirSync(src, { withFileTypes: true });
        for (const entry of entries) {
          const srcPath = path.join(src, entry.name);
          const destPath = path.join(dest, entry.name);
          if (entry.isDirectory()) {
            fs.mkdirSync(destPath, { recursive: true });
            copyRecursive(srcPath, destPath);
          } else {
            fs.copyFileSync(srcPath, destPath);
          }
        }
      };
      copyRecursive(sourceSnapshots, targetSnapshots);
    }

    if (!captured.ok) {
      captureStage.fail(
        sourcePngCount > 0
          ? `wrote ${sourcePngCount} baselines, some stories failed`
          : 'no baselines written',
      );
      printCapturedLogs({ label: 'Detailed logs:', output: captured.output });
      throw new Error(
        sourcePngCount > 0
          ? `Baseline capture finished with failures (${sourcePngCount} baselines were still written to ${VIZSTRO_BASELINE_DIR}). Re-run after fixing the failing stories.`
          : 'Failed to capture baselines.',
      );
    }

    if (sourcePngCount === 0) {
      captureStage.fail();
      throw new Error(`Snapshots not found at ${sourceSnapshots}. Baselines were not generated.`);
    }

    captureStage.succeed(`${sourcePngCount} baselines`);
  } finally {
    if (serveProc) {
      try {
        serveProc.kill();
      } catch {
        // Ignore cleanup issues.
      }
    }
    process.chdir(originalCwd);
    fs.rmSync(tmpDir, { force: true, recursive: true });
  }
}

export default tessSync;
