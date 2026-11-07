import path from 'path';
import { fileURLToPath } from 'url';
import { getBistroMode, readConfig } from '@vizstro/core/dist/chefVizConfig.js';
import {
  VIZSTRO_BASELINE_DIR,
  VIZSTRO_PLAYWRIGHT_WORKERS,
} from '@vizstro/shared/dist/constants.js';
import bistroFormatter from '@vizstro/shared/dist/utils/bistroFormatter.js';
import getStoryData from '@vizstro/shared/dist/utils/getStoryData.js';
import type { DiffResult } from '@vizstro/shared/dist/types.js';
import buildStorybook from './helpers/buildStorybook/buildStorybook.js';
import cleanupArtifacts from './helpers/cleanupArtifacts/cleanupArtifacts.js';
import preparePlaywrightArtifacts from './helpers/preparePlaywrightArtifacts/preparePlaywrightArtifacts.js';
import runPlaywright from './helpers/runPlaywright/runPlaywright.js';
import startStorybookServer from './helpers/startStorybookServer/startStorybookServer.js';
import waitForStorybook from './helpers/waitForStorybook/waitForStorybook.js';
import type { StoryMeta } from './types/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const STORYBOOK_READY_TIMEOUT_MS = 60_000;
const SERVER_MONITOR_INTERVAL_MS = 2_000;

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
  const storybookPort = port || config.storybook.port || 6006;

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
    await waitForStorybook({
      port: storybookPort,
      serverProc,
      timeoutMs: STORYBOOK_READY_TIMEOUT_MS,
    });

    console.log(
      bistroFormatter.middle({
        bistroMode,
        emoji: '✔',
        message: `Storybook ready at http://localhost:${storybookPort}`,
      }),
    );

    const storyIndexPath = path.resolve(projectRoot, config.storybook.indexPath);
    const stories = getStoryData({ indexPath: storyIndexPath }) as StoryMeta[];

    console.log(
      bistroFormatter.middle({
        bistroMode,
        emoji: '📚',
        message: `Found ${stories.length} stories to test`,
      }),
    );

    const testFileSource = path.join(__dirname, 'visual.test.js');
    const artifacts = preparePlaywrightArtifacts({
      baselineDir: VIZSTRO_BASELINE_DIR,
      projectRoot,
      testFileSource,
      workers: VIZSTRO_PLAYWRIGHT_WORKERS,
    });

    try {
      return await runPlaywright({
        artifacts,
        bistroMode,
        indexPath: storyIndexPath,
        projectRoot,
        resultsFile: artifacts.resultsFile,
        serverMonitorIntervalMs: SERVER_MONITOR_INTERVAL_MS,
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
