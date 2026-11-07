import path from 'path';
import { fileURLToPath } from 'url';
import { readConfig } from '@vizstro/core/dist/chefVizConfig.js';
import {
  VIZSTRO_BASELINE_DIR,
  VIZSTRO_PLAYWRIGHT_WORKERS,
} from '@vizstro/shared/dist/constants.js';
import getStoryData from '@vizstro/shared/dist/utils/getStoryData.js';
import { createStage } from '@vizstro/shared/dist/utils/stageRenderer.js';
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
  const storybookPort = port || config.storybook.port || 6006;

  await buildStorybook({ projectRoot });

  const serveStage = createStage({ label: `Starting Storybook on port ${storybookPort}` });
  const serverProc = startStorybookServer({ port: storybookPort, projectRoot });

  try {
    try {
      await waitForStorybook({
        port: storybookPort,
        serverProc,
        timeoutMs: STORYBOOK_READY_TIMEOUT_MS,
      });
      serveStage.succeed(`ready at http://localhost:${storybookPort}`);
    } catch (error) {
      serveStage.fail('server never became ready');
      throw error;
    }

    const discoverStage = createStage({ label: 'Discovering stories' });
    const storyIndexPath = path.resolve(projectRoot, config.storybook.indexPath);
    const stories = getStoryData({ indexPath: storyIndexPath }) as StoryMeta[];
    discoverStage.succeed(`${stories.length} found`);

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
