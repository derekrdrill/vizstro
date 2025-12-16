import { execSync, spawn } from 'child_process';
import fs from 'fs';
import { tmpdir } from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { getBistroMode, readConfig } from '@vizstro/core/dist/chefVizConfig.js';
import bistroFormatter from '@vizstro/shared/dist/utils/bistroFormatter.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function tessSync({
  baselineRef = 'main',
  projectRoot = process.cwd(),
}: {
  baselineRef?: string;
  projectRoot?: string;
}): Promise<void> {
  const config = readConfig({ projectRoot });
  const bistroMode = getBistroMode({ projectRoot });

  if (config.baselineSource.type !== 'local') {
    throw new Error(
      `Baseline sync only works with local baseline source. Current: ${config.baselineSource.type}`,
    );
  }

  try {
    console.log(
      bistroFormatter.middle({
        bistroMode,
        emoji: '🔄',
        message: `Fetching latest from ${baselineRef}...`,
      }),
    );

    // Fetch latest baseline branch
    execSync(`git fetch origin ${baselineRef}`, {
      cwd: projectRoot,
      stdio: 'inherit',
    });

    // Try to checkout baselines from origin/${baselineRef}
    console.log(
      bistroFormatter.middle({
        bistroMode,
        emoji: '📥',
        message: `Checking out baselines from origin/${baselineRef}...`,
      }),
    );

    try {
      execSync(`git checkout origin/${baselineRef} -- ${config.baselineDir}`, {
        cwd: projectRoot,
        stdio: 'inherit',
      });

      console.log(
        bistroFormatter.end({
          bistroMode,
          character: 'tess',
          message: 'Baselines synced successfully',
        }),
      );
      return;
    } catch {
      // Baselines not present in main; continue to generate
    }

    // Mimic reference flow: export main to a temporary directory and build baselines there
    const tmpDir = fs.mkdtempSync(path.join(tmpdir(), 'vizstro-sync-'));
    const originalCwd = process.cwd();

    try {
      // Step 1: Export main into a temp directory
      console.log(
        bistroFormatter.middle({
          bistroMode,
          emoji: '🔨',
          message: `Exporting ${baselineRef} branch to temporary directory...`,
        }),
      );

      execSync(`git archive origin/${baselineRef} | tar -x -C ${tmpDir}`, {
        cwd: projectRoot,
        stdio: 'inherit',
      });

      // Step 2: Install dependencies in temp directory
      process.chdir(tmpDir);
      console.log(
        bistroFormatter.middle({
          bistroMode,
          emoji: '📦',
          message: 'Installing dependencies...',
        }),
      );

      try {
        execSync('yarn install --ignore-scripts', { cwd: tmpDir, stdio: 'inherit' });
      } catch {
        try {
          execSync('npm install --ignore-scripts --legacy-peer-deps', {
            cwd: tmpDir,
            stdio: 'inherit',
          });
        } catch {
          throw new Error('Failed to install dependencies. Make sure package.json exists.');
        }
      }

      // Step 3: Create minimal config if needed
      const tmpConfigPath = path.join(tmpDir, 'vizstro.config.json');
      if (!fs.existsSync(tmpConfigPath)) {
        const tmpConfig = {
          baselineDir: config.baselineDir,
          baselineSource: { type: 'local' as const },
          bistroMode: config.bistroMode,
          parallelization: config.parallelization,
          testSources: config.testSources,
        };
        fs.writeFileSync(tmpConfigPath, JSON.stringify(tmpConfig, null, 2) + '\n');
      }

      // Step 4: Build Storybook
      console.log(
        bistroFormatter.middle({
          bistroMode,
          emoji: '🔨',
          message: 'Building Storybook...',
        }),
      );

      try {
        execSync('npm run storybook:build', { cwd: tmpDir, stdio: 'inherit' });
      } catch {
        try {
          execSync('yarn storybook:build', { cwd: tmpDir, stdio: 'inherit' });
        } catch {
          throw new Error('Failed to build Storybook. Make sure storybook:build script exists.');
        }
      }

      // Step 5: Serve Storybook and run Playwright (mimic reference project's run-vrt.sh update)
      console.log(
        bistroFormatter.middle({
          bistroMode,
          emoji: '🚀',
          message: 'Serving Storybook and generating baselines...',
        }),
      );

      // Start http-server in background (like reference project)
      const serveProc = spawn(
        'npx',
        ['http-server', 'storybook-static', '-p', config.testSources.port.toString()],
        {
          cwd: tmpDir,
          detached: false,
          stdio: 'pipe',
        },
      );

      // Wait for server to be ready
      await new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => {
          serveProc.kill();
          reject(new Error('Storybook server failed to start within 60 seconds'));
        }, 60000);

        const checkReady = setInterval(async () => {
          try {
            const response = await fetch(`http://localhost:${config.testSources.port}`);
            if (response.ok) {
              clearInterval(checkReady);
              clearTimeout(timeout);
              resolve();
            }
          } catch {
            // Not ready yet
          }
        }, 1000);
      });

      // Copy test file to temp dir (from compiled dist)
      const testFileSource = path.join(__dirname, '../tessDiff/visual.test.js');
      const testFileDest = path.join(tmpDir, 'vizstro.visual.test.js');
      if (fs.existsSync(testFileSource)) {
        fs.copyFileSync(testFileSource, testFileDest);
      } else {
        // Try alternative path (if running from source)
        const altPath = path.join(__dirname, '../../dist/tessDiff/visual.test.js');
        if (fs.existsSync(altPath)) {
          fs.copyFileSync(altPath, testFileDest);
        } else {
          throw new Error(`Test file not found at ${testFileSource} or ${altPath}`);
        }
      }

      // Create Playwright config (mimic reference project)
      const baselineDir = path.resolve(tmpDir, config.baselineDir);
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
  workers: ${config.parallelization.workers},
};
`;
      fs.writeFileSync(playwrightConfig, configContent);

      // Get story index path
      const indexPath = path.resolve(tmpDir, config.testSources.indexPath);

      // Run Playwright with --update-snapshots (mimic reference project's run-vrt.sh update)
      const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
      execSync(`${npx} playwright test --config ${playwrightConfig} --update-snapshots`, {
        cwd: tmpDir,
        env: {
          ...process.env,
          VIZSTRO_PROJECT_ROOT: tmpDir,
          VIZSTRO_STORY_INDEX_PATH: indexPath,
          VIZSTRO_STORYBOOK_PORT: String(config.testSources.port),
          VIZSTRO_UPDATE: 'true',
        },
        stdio: 'inherit',
      });

      // Kill server
      serveProc.kill();

      // Step 5: Copy back baselines/snapshots from the temp dir to the main project
      process.chdir(originalCwd);

      const sourceBaselines = path.resolve(tmpDir, config.baselineDir);
      const sourceSnapshots = path.join(sourceBaselines, 'vizstro.visual.test.js-snapshots');
      const targetBaselines = path.resolve(projectRoot, config.baselineDir);
      const targetSnapshots = path.join(targetBaselines, 'vizstro.visual.test.js-snapshots');

      if (fs.existsSync(sourceSnapshots)) {
        console.log(
          bistroFormatter.middle({
            bistroMode,
            emoji: '📋',
            message: 'Copying generated baselines to project...',
          }),
        );

        // Ensure target directory exists
        fs.mkdirSync(targetSnapshots, { recursive: true });

        // Copy all snapshot files
        const copyRecursive = (src: string, dest: string) => {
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
          .filter(f => f.endsWith('.png')).length;
        console.log(
          bistroFormatter.end({
            bistroMode,
            character: 'tess',
            message: `Baselines generated and synced successfully (${snapshotCount} snapshots)`,
          }),
        );
      } else {
        throw new Error(
          `Snapshots not found at ${sourceSnapshots}. Baselines may not have been generated.`,
        );
      }
    } finally {
      process.chdir(originalCwd);
      fs.rmSync(tmpDir, { force: true, recursive: true });
    }
  } catch (error) {
    console.error(
      bistroFormatter.error({
        bistroMode,
        character: 'tess',
        message: error instanceof Error ? error.message : String(error),
      }),
    );
    throw error;
  }
}

export default tessSync;
