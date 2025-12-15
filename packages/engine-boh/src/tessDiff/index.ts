import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getBistroMode, readConfig } from '@vizstro/core/dist/chefVizConfig.js';
import bistroFormatter from '@vizstro/shared/dist/utils/bistroFormatter.js';
import getBaselineDir from '@vizstro/shared/dist/utils/getBaselineDir.js';
import getStoryData from '@vizstro/shared/dist/utils/getStoryData.js';
import getValidatedBaselineGitStatus from '@vizstro/shared/dist/utils/getValidatedBaselineGitStatus.js';
import type { StoryData } from '@vizstro/shared/dist/types.js';
import tessDependencyGraph from '../tessDependencyGraph/index.js';
import getRunningStorybookServer from './helpers/getRunningStorybookServer/getRunningStorybookServer.js';
import runTestFile from './helpers/runTestFile/runTestFile.js';
import type { DiffResult, TessDiffOptions } from './types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Runs visual regression tests against Storybook stories.
 * Sous Tess executes the visual tests, comparing current state with baselines.
 *
 * @param options Configuration options
 * @returns Array of diff results for each story
 */
async function tessDiff({
  baselineDir,
  bistroMode,
  port = 6006,
  projectRoot = process.cwd(),
  stories,
  update = false,
}: TessDiffOptions = {}): Promise<DiffResult[]> {
  // Try to read config, but allow it to be optional if baselineDir is provided
  let config: ReturnType<typeof readConfig> | null = null;
  try {
    config = readConfig({ projectRoot });
  } catch (error) {
    // If config doesn't exist and baselineDir is provided, we can continue with defaults
    if (!baselineDir) {
      throw error;
    }
    // Otherwise, use defaults for sync operations
  }

  const finalBistroMode = bistroMode ?? getBistroMode({ projectRoot });
  const storybookPort = port || config?.testSources?.port || 6006;

  // Resolve baseline directory (handles local and CI sources)
  const resolvedBaselineDir =
    baselineDir ||
    (config
      ? await getBaselineDir({
          baselineDir: config.baselineDir,
          baselineSource: config.baselineSource,
          projectRoot,
        })
      : null);

  if (!resolvedBaselineDir) {
    throw new Error('baselineDir is required when config is not available');
  }

  const finalBaselineDir = resolvedBaselineDir;

  // Validate baseline git status (only for local baselines and when config exists)
  if (config && config.baselineSource.type === 'local') {
    logProgress({
      bistroMode: finalBistroMode,
      emoji: '🔍',
      message: 'Validating baseline git status...',
    });
    const gitStatus = await getValidatedBaselineGitStatus({
      baselineDir: config.baselineDir,
      projectRoot,
    });

    if (gitStatus.isTracked) {
      console.warn(
        bistroFormatter.info({
          bistroMode: finalBistroMode,
          message: gitStatus.message,
        }),
      );
      // Always allow continuation - defensive validation, not restrictive
    }
  }

  // Get running Storybook server (build and serve if needed)
  const serverPid = await getRunningStorybookServer({
    bistroMode: finalBistroMode,
    port: storybookPort,
    projectRoot,
  });
  const shouldCleanupServer = serverPid !== null;

  // Get all stories first
  const allStories = getStoriesToTest({ config, projectRoot, stories });

  logProgress({
    bistroMode: finalBistroMode,
    emoji: '📚',
    message: `Found ${allStories.length} stories to test`,
  });

  // Apply dependency graph filtering if enabled and no explicit stories provided
  const storiesToTest = await getFilteredStories({
    allStories,
    config,
    projectRoot,
    stories,
  });

  const filteredCount = allStories.length - storiesToTest.length;
  if (filteredCount > 0) {
    logProgress({
      bistroMode: finalBistroMode,
      emoji: '🔍',
      message: `Dependency graph filtered to ${storiesToTest.length} affected stories`,
    });
  }

  // Get worker count from config (already validated: free tier max 3, pro tier unlimited)
  // Default to 3 workers if no config (free tier default)
  const workerCount = config?.parallelization?.workers || 3;

  try {
    // Use the test file from Vizstro repo (no generation needed in user's project)
    // This allows us to use toMatchSnapshot() within Playwright's test context
    // The test file reads configuration from environment variables
    // Note: __dirname points to dist/tessDiff after compilation
    const testFile = path.join(__dirname, 'visual.test.js');

    // Verify test file exists (helpful for debugging)
    if (!fs.existsSync(testFile)) {
      throw new Error(
        `Test file not found at ${testFile}. Make sure you've built the project with 'pnpm build'.`,
      );
    }

    // Run the test file using Playwright's test runner
    logProgress({
      bistroMode: finalBistroMode,
      emoji: '🍳',
      message: 'Running visual regression tests...',
    });

    const results = await runTestFile({
      baselineDir: finalBaselineDir,
      port: storybookPort,
      projectRoot,
      stories: storiesToTest,
      testFile,
      update,
      workers: workerCount,
    });

    // Log progress for each completed story
    results.forEach((result, index) => {
      const story = storiesToTest[index];
      const storyDisplayName =
        story.title && story.name ? `${story.title} - ${story.name}` : story.name || story.id;
      logProgress({
        bistroMode: finalBistroMode,
        emoji: result.passed ? '✅' : '❌',
        message: `Completed ${storyDisplayName} (${index + 1}/${results.length})`,
      });
    });

    return results;
  } finally {
    // Clean up server if we started it
    if (shouldCleanupServer && serverPid !== null) {
      try {
        process.kill(serverPid);
      } catch {
        // Process may already be dead
      }
    }
  }
}

/**
 * Gets the list of stories to test.
 */
function getStoriesToTest({
  config,
  projectRoot,
  stories,
}: {
  config: ReturnType<typeof readConfig> | null;
  projectRoot: string;
  stories?: StoryData[];
}): StoryData[] {
  if (stories) {
    return stories;
  }

  const indexPath = config?.testSources?.indexPath || `${projectRoot}/storybook-static/index.json`;

  return getStoryData({ indexPath });
}

/**
 * Applies dependency graph filtering if enabled.
 */
async function getFilteredStories({
  allStories,
  config,
  projectRoot,
  stories,
}: {
  allStories: StoryData[];
  config: ReturnType<typeof readConfig> | null;
  projectRoot: string;
  stories?: StoryData[];
}): Promise<StoryData[]> {
  // If explicit stories provided, don't apply dependency graph
  if (stories) {
    return stories;
  }

  // If no config or dependency graph is disabled, return all stories
  if (!config || !config.dependencyGraph.enabled) {
    return allStories;
  }

  // Apply dependency graph filtering
  const dependencyResult = await tessDependencyGraph({
    gitRef: config.dependencyGraph.gitRef,
    projectRoot,
    stories: allStories,
  });

  return dependencyResult.affectedStories;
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

export default tessDiff;
