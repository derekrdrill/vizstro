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
 * Async command runner so stage spinners keep ticking. Never use execSync for
 * long stages — it freezes the event loop and the UI looks stuck at 0ms.
 */
function runCaptured({
  command,
  cwd,
  env,
}: {
  command: string;
  cwd: string;
  env?: NodeJS.ProcessEnv;
}): Promise<CapturedResult> {
  const debug = Boolean(process.env.DEBUG_VIZSTRO);

  return new Promise(resolve => {
    const proc = spawn(command, {
      cwd,
      env: env ? { ...process.env, ...env } : process.env,
      shell: true,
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
    command: `git fetch origin ${resolvedBaselineRef}`,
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
    command: `git checkout origin/${resolvedBaselineRef} -- ${VIZSTRO_BASELINE_DIR}`,
    cwd: projectRoot,
  });
  if (checkedOut.ok) {
    checkoutStage.succeed('baselines synced');
    return;
  }
  checkoutStage.fail('none committed — generating fresh baselines');

  // Slow path: rebuild baselines from the ref in an isolated temp checkout.
  const tmpDir = fs.mkdtempSync(path.join(tmpdir(), 'vizstro-sync-'));
  const originalCwd = process.cwd();
  let serveProc: ReturnType<typeof spawn> | undefined;

  try {
    const exportStage = createStage({ label: `Exporting ${resolvedBaselineRef}` });
    const exported = await runCaptured({
      command: `git archive origin/${resolvedBaselineRef} | tar -x -C ${tmpDir}`,
      cwd: projectRoot,
    });
    if (!exported.ok) {
      exportStage.fail();
      printCapturedLogs({ label: 'Git logs:', output: exported.output });
      throw new Error(`Failed to export "${resolvedBaselineRef}".`);
    }
    exportStage.succeed();

    process.chdir(tmpDir);

    const installStage = createStage({ label: 'Installing dependencies' });
    let installed = await runCaptured({ command: 'yarn install --ignore-scripts', cwd: tmpDir });
    if (!installed.ok) {
      installed = await runCaptured({
        command: 'npm install --ignore-scripts --legacy-peer-deps',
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
    let built = await runCaptured({ command: 'npm run storybook:build', cwd: tmpDir });
    if (!built.ok) {
      built = await runCaptured({ command: 'yarn storybook:build', cwd: tmpDir });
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
    serveProc = spawn('npx', ['http-server', 'storybook-static', '-p', storybookPort.toString()], {
      cwd: tmpDir,
      detached: false,
      stdio: 'pipe',
    });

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
  snapshotPathTemplate: '{snapshotDir}/{arg}-{platform}{ext}',
  outputDir: ${JSON.stringify(testResultsDir)},
  workers: ${VIZSTRO_PLAYWRIGHT_WORKERS},
};
`;
    fs.writeFileSync(playwrightConfig, configContent);

    const indexPath = path.resolve(tmpDir, storyIndexPath);
    const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';

    const captureStage = createStage({ label: 'Capturing baselines' });
    const captured = await runCaptured({
      command: `${npx} playwright test --config ${playwrightConfig} --update-snapshots`,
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

    if (!captured.ok) {
      captureStage.fail();
      printCapturedLogs({ label: 'Detailed logs:', output: captured.output });
      throw new Error('Failed to capture baselines.');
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

    if (!fs.existsSync(sourceSnapshots)) {
      captureStage.fail();
      throw new Error(`Snapshots not found at ${sourceSnapshots}. Baselines were not generated.`);
    }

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

    const snapshotCount = fs
      .readdirSync(targetSnapshots)
      .filter(file => file.endsWith('.png')).length;
    captureStage.succeed(`${snapshotCount} baselines`);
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
