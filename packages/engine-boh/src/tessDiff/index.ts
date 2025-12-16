import { execSync, spawn, type ChildProcess } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getBistroMode, readConfig } from '@vizstro/core/dist/chefVizConfig.js';
import bistroFormatter from '@vizstro/shared/dist/utils/bistroFormatter.js';
import getStoryData from '@vizstro/shared/dist/utils/getStoryData.js';
import type { DiffResult } from '@vizstro/shared/dist/types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const STORYBOOK_READY_TIMEOUT_MS = 60_000;
const SERVER_MONITOR_INTERVAL_MS = 2_000;

type StoryMeta = {
  id: string;
  name?: string;
  title?: string;
};

type PlaywrightArtifacts = {
  configFile: string;
  resultsFile: string;
  testFilePath: string;
};

type PlaywrightJSONResult = {
  error?: { message?: string };
  status?: string;
};

type PlaywrightJSONTest = {
  error?: { message?: string };
  results?: PlaywrightJSONResult[];
  status?: string;
};

type PlaywrightJSONSpec = {
  tests?: PlaywrightJSONTest[];
  title?: string;
};

type PlaywrightJSONSuite = {
  specs?: PlaywrightJSONSpec[];
  suites?: PlaywrightJSONSuite[];
};

type PlaywrightJSONReport = {
  suites?: PlaywrightJSONSuite[];
};

async function buildStorybook({
  bistroMode,
  projectRoot,
}: {
  bistroMode: boolean;
  projectRoot: string;
}): Promise<void> {
  const staticDir = path.join(projectRoot, 'storybook-static');
  if (fs.existsSync(staticDir)) {
    fs.rmSync(staticDir, { force: true, recursive: true });
  }

  console.log(
    bistroFormatter.middle({
      bistroMode,
      emoji: '🔨',
      message: 'Building Storybook...',
    }),
  );

  try {
    execSync('npm run storybook:build', { cwd: projectRoot, stdio: 'inherit' });
  } catch {
    try {
      execSync('yarn storybook:build', { cwd: projectRoot, stdio: 'inherit' });
    } catch {
      throw new Error('Failed to build Storybook. Make sure a storybook:build script exists.');
    }
  }
}

function startStorybookServer({
  port,
  projectRoot,
}: {
  port: number;
  projectRoot: string;
}): ChildProcess {
  const serverProc = spawn('npx', ['http-server', 'storybook-static', '-p', port.toString()], {
    cwd: projectRoot,
    detached: false,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  if (process.env.DEBUG_VIZSTRO) {
    serverProc.stdout?.on('data', data => {
      process.stdout.write(`[DEBUG SB STDOUT] ${data.toString()}`);
    });
    serverProc.stderr?.on('data', data => {
      process.stderr.write(`[DEBUG SB STDERR] ${data.toString()}`);
    });
  }

  return serverProc;
}

async function waitForStorybook({
  port,
  serverProc,
}: {
  port: number;
  serverProc: ChildProcess;
}): Promise<void> {
  const start = Date.now();

  while (Date.now() - start < STORYBOOK_READY_TIMEOUT_MS) {
    if (serverProc.exitCode !== null || serverProc.killed) {
      throw new Error(
        `Storybook server exited before it was ready (code ${serverProc.exitCode ?? 'unknown'})`,
      );
    }

    try {
      const response = await fetch(`http://localhost:${port}`);
      if (response.ok) {
        return;
      }
    } catch {
      // Server not ready yet.
    }

    await new Promise(resolve => setTimeout(resolve, 1000));
  }

  throw new Error('Storybook failed to start within 60 seconds.');
}

function preparePlaywrightArtifacts({
  baselineDir,
  projectRoot,
  workers,
}: {
  baselineDir: string;
  projectRoot: string;
  workers?: number;
}): PlaywrightArtifacts {
  const baselinePath = path.resolve(projectRoot, baselineDir);
  const snapshotsDir = path.join(baselinePath, 'vizstro.visual.test.js-snapshots');
  const testResultsDir = path.join(projectRoot, 'vizstro', 'test-results');
  const configFile = path.join(projectRoot, 'playwright.config.vizstro.js');
  const testFilePath = path.join(projectRoot, 'vizstro.visual.test.js');
  const resultsFile = path.join(testResultsDir, 'results.json');

  fs.mkdirSync(snapshotsDir, { recursive: true });
  fs.mkdirSync(testResultsDir, { recursive: true });
  if (fs.existsSync(resultsFile)) {
    fs.rmSync(resultsFile);
  }

  const testFileSource = path.join(__dirname, 'visual.test.js');
  if (!fs.existsSync(testFileSource)) {
    throw new Error(
      `Test file not found at ${testFileSource}. Run "pnpm build" to compile engine-boh.`,
    );
  }
  fs.copyFileSync(testFileSource, testFilePath);

  const workerCount = Number.isFinite(workers) ? workers : 1;
  const configContent = `module.exports = {
  testDir: ${JSON.stringify(projectRoot)},
  testMatch: 'vizstro.visual.test.js',
  snapshotDir: ${JSON.stringify(snapshotsDir)},
  snapshotPathTemplate: '{snapshotDir}/{arg}-{platform}{ext}',
  outputDir: ${JSON.stringify(testResultsDir)},
  workers: ${workerCount},
  reporter: [
    ['list'],
    ['json', { outputFile: ${JSON.stringify(resultsFile)} }],
  ],
};
`;
  fs.writeFileSync(configFile, configContent);

  return { configFile, resultsFile, testFilePath };
}

function cleanupArtifacts({ configFile, resultsFile, testFilePath }: PlaywrightArtifacts): void {
  const files = [configFile, resultsFile, testFilePath];
  for (const file of files) {
    if (file && fs.existsSync(file)) {
      try {
        fs.rmSync(file, { force: true, recursive: false });
      } catch {
        // Intentionally ignore cleanup failures.
      }
    }
  }
}

function parseResults({
  reportPath,
  stories,
}: {
  reportPath: string;
  stories: StoryMeta[];
}): DiffResult[] {
  const titleMap = new Map<string, StoryMeta>();
  for (const story of stories) {
    const title = `${story.title || story.id} - ${story.name || story.id}`;
    titleMap.set(title, story);
  }

  if (!fs.existsSync(reportPath)) {
    return stories.map(story => ({
      error: 'Playwright JSON report not found',
      passed: false,
      storyId: story.id,
      storyName: story.name,
    }));
  }

  const report = JSON.parse(fs.readFileSync(reportPath, 'utf8')) as PlaywrightJSONReport;

  const resultByStoryId = new Map<string, DiffResult>();

  function collectFromSuites(suites: PlaywrightJSONSuite[] = []): void {
    for (const suite of suites) {
      if (suite.suites) {
        collectFromSuites(suite.suites);
      }

      for (const spec of suite.specs || []) {
        const story = titleMap.get(spec.title || '');
        if (!story) continue;

        const tests = spec.tests || [];
        const resultStatuses: string[] = [];
        let capturedError: string | undefined;

        for (const test of tests) {
          if (typeof test.status === 'string') {
            resultStatuses.push(test.status);
            if (!capturedError && test.error?.message) {
              capturedError = test.error.message;
            }
          }

          for (const run of test.results || []) {
            if (run.status) {
              resultStatuses.push(run.status);
            }
            if (!capturedError && run.error?.message) {
              capturedError = run.error.message;
            }
          }
        }

        const passed =
          resultStatuses.length > 0 && resultStatuses.every(status => status === 'passed');
        resultByStoryId.set(story.id, {
          error: passed ? undefined : capturedError || 'Visual diff detected',
          passed,
          storyId: story.id,
          storyName: story.name,
        });
      }
    }
  }

  collectFromSuites(report.suites);

  return stories.map(story => {
    const existing = resultByStoryId.get(story.id);
    return (
      existing ?? {
        error: 'Test result not found',
        passed: false,
        storyId: story.id,
        storyName: story.name,
      }
    );
  });
}

async function runPlaywright({
  artifacts,
  bistroMode,
  indexPath,
  projectRoot,
  resultsFile,
  serverProc,
  stories,
  storybookPort,
  update,
}: {
  artifacts: PlaywrightArtifacts;
  bistroMode: boolean;
  indexPath: string;
  projectRoot: string;
  resultsFile: string;
  serverProc: ChildProcess;
  stories: StoryMeta[];
  storybookPort: number;
  update: boolean;
}): Promise<DiffResult[]> {
  console.log(
    bistroFormatter.middle({
      bistroMode,
      emoji: '🧪',
      message: 'Running visual regression tests...',
    }),
  );

  const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
  const args = [
    'playwright',
    'test',
    '--config',
    artifacts.configFile,
    update ? '--update-snapshots' : '--update-snapshots=none',
  ];

  return new Promise<DiffResult[]>((resolve, reject) => {
    let testsFinished = false;
    let serverExitedEarly = false;
    let serverExitCode: number | null = null;

    const serverExitListener = (code: number | null) => {
      serverExitedEarly = !testsFinished;
      serverExitCode = code;
    };

    serverProc.on('exit', serverExitListener);

    const serverMonitor = setInterval(() => {
      if (serverExitedEarly && !testsFinished) {
        clearInterval(serverMonitor);
        reject(
          new Error(
            `Storybook server exited during test execution (code ${serverExitCode ?? 'unknown'}).`,
          ),
        );
      }
    }, SERVER_MONITOR_INTERVAL_MS);

    const proc = spawn(npx, args, {
      cwd: projectRoot,
      env: {
        ...process.env,
        VIZSTRO_PROJECT_ROOT: projectRoot,
        VIZSTRO_STORY_INDEX_PATH: indexPath,
        VIZSTRO_STORYBOOK_PORT: String(storybookPort),
        VIZSTRO_UPDATE: update ? 'true' : 'false',
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    proc.stdout?.setEncoding('utf8');
    proc.stdout?.on('data', data => process.stdout.write(data));

    proc.stderr?.setEncoding('utf8');
    proc.stderr?.on('data', data => process.stderr.write(data));

    proc.on('close', code => {
      testsFinished = true;
      clearInterval(serverMonitor);
      serverProc.off('exit', serverExitListener);

      try {
        const parsedResults = parseResults({ reportPath: resultsFile, stories });

        if (code === 0 || update) {
          resolve(parsedResults);
        } else {
          reject(new Error(`Playwright tests failed with exit code ${code}`));
        }
      } catch (error) {
        reject(
          error instanceof Error ? error : new Error('Failed to parse Playwright JSON report.'),
        );
      }
    });

    proc.on('error', error => {
      clearInterval(serverMonitor);
      serverProc.off('exit', serverExitListener);
      reject(error);
    });
  });
}

async function tessDiff({
  port = 6006,
  projectRoot = process.cwd(),
  update = false,
}: {
  port?: number;
  projectRoot?: string;
  update?: boolean;
}): Promise<DiffResult[]> {
  const config = readConfig({ projectRoot });
  const bistroMode = getBistroMode({ projectRoot });
  const storybookPort = port || config.testSources.port || 6006;

  await buildStorybook({ bistroMode, projectRoot });

  console.log(
    bistroFormatter.middle({
      bistroMode,
      emoji: '🍲',
      message: `Starting Storybook server on port ${storybookPort}...`,
    }),
  );

  const serverProc = startStorybookServer({ port: storybookPort, projectRoot });

  try {
    await waitForStorybook({ port: storybookPort, serverProc });

    console.log(
      bistroFormatter.middle({
        bistroMode,
        emoji: '✔',
        message: `Storybook ready at http://localhost:${storybookPort}`,
      }),
    );

    const storyIndexPath = path.resolve(projectRoot, config.testSources.indexPath);
    const stories = getStoryData({ indexPath: storyIndexPath });

    console.log(
      bistroFormatter.middle({
        bistroMode,
        emoji: '📚',
        message: `Found ${stories.length} stories to test`,
      }),
    );

    const artifacts = preparePlaywrightArtifacts({
      baselineDir: config.baselineDir,
      projectRoot,
      workers: config.parallelization.workers,
    });

    try {
      return await runPlaywright({
        artifacts,
        bistroMode,
        indexPath: storyIndexPath,
        projectRoot,
        resultsFile: artifacts.resultsFile,
        serverProc,
        stories,
        storybookPort,
        update,
      });
    } finally {
      cleanupArtifacts(artifacts);
    }
  } finally {
    if (serverProc && serverProc.pid) {
      try {
        serverProc.kill();
      } catch {
        // Ignore cleanup issues.
      }
    }
  }
}

export default tessDiff;
