import { chromium, type Browser } from '@playwright/test';
import pLimit from 'p-limit';
import { getBistroMode, readConfig } from '@vizstro/core/src/chefVizConfig';
import bistroFormatter from '@vizstro/shared/src/utils/bistroFormatter';
import getStoryData from '@vizstro/shared/src/utils/getStoryData';
import type { StoryData } from '@vizstro/shared/src/types';
import tessDependencyGraph from '../tessDependencyGraph';
import { captureStorySnapshot, compareSnapshot, getStoryTolerance, preparePage } from './helpers';
import getRunningStorybookServer from './helpers/getRunningStorybookServer/getRunningStorybookServer';
import type { DiffResult, TessDiffOptions } from './types';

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
  const config = readConfig({ projectRoot });
  const finalBistroMode = bistroMode ?? getBistroMode({});
  const finalBaselineDir = baselineDir || config.baselineDir;
  const storybookPort = port || config.testSources.port || 6006;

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
  const workerCount = config.parallelization.workers;
  const limit = pLimit(workerCount);

  // Launch browser
  // Using a single browser instance is efficient - each story gets its own context for isolation
  const browser = await chromium.launch();
  const results: DiffResult[] = [];
  let completedCount = 0;
  const totalStories = storiesToTest.length;

  try {
    // Run stories in parallel with controlled concurrency
    // Each story runs in its own browser context for isolation (cookies, localStorage, etc.)
    const testPromises = storiesToTest.map(story =>
      limit(async () => {
        const result = await testStory({
          baselineDir: finalBaselineDir,
          browser,
          port: storybookPort,
          story,
          update,
        });

        completedCount++;
        const storyName = story.name || story.id;
        logProgress({
          bistroMode: finalBistroMode,
          emoji: '✅',
          message: `Completed ${storyName} (${completedCount}/${totalStories})`,
        });

        return result;
      }),
    );

    const testResults = await Promise.all(testPromises);
    results.push(...testResults);
  } finally {
    await browser.close();

    // Clean up server if we started it
    if (shouldCleanupServer && serverPid !== null) {
      try {
        process.kill(serverPid);
      } catch {
        // Process may already be dead
      }
    }
  }

  return results;
}

/**
 * Gets the list of stories to test.
 */
function getStoriesToTest({
  config,
  projectRoot,
  stories,
}: {
  config: ReturnType<typeof readConfig>;
  projectRoot: string;
  stories?: StoryData[];
}): StoryData[] {
  if (stories) {
    return stories;
  }

  const indexPath = config.testSources.indexPath || `${projectRoot}/storybook-static/index.json`;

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
  config: ReturnType<typeof readConfig>;
  projectRoot: string;
  stories?: StoryData[];
}): Promise<StoryData[]> {
  // If explicit stories provided, don't apply dependency graph
  if (stories) {
    return stories;
  }

  // If dependency graph is disabled, return all stories
  if (!config.dependencyGraph.enabled) {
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
 * Tests a single story.
 * Uses a browser context for isolation (cookies, localStorage, etc. don't leak between stories).
 */
async function testStory({
  baselineDir,
  browser,
  port,
  story,
  update,
}: {
  baselineDir: string;
  browser: Browser;
  port: number;
  story: StoryData;
  update: boolean;
}): Promise<DiffResult> {
  // Create a new context for isolation (better than newPage for parallel execution)
  const context = await browser.newContext();
  const page = await context.newPage();
  const tolerance = getStoryTolerance({ storyId: story.id });

  try {
    await preparePage({ page, port, story, tolerance });

    const snapshot = await captureStorySnapshot({
      baselineDir,
      page,
      story,
    });

    if (update) {
      // Update mode: just save the snapshot
      return {
        passed: true,
        storyId: story.id,
        storyName: story.name,
      };
    }

    // Diff mode: compare with baseline
    const comparison = await compareSnapshot({
      baselineDir,
      page,
      snapshot,
      story,
      tolerance,
    });

    return {
      actualPath: comparison.actualPath,
      diffPath: comparison.diffPath,
      error: comparison.error,
      expectedPath: comparison.expectedPath,
      passed: comparison.passed,
      storyId: story.id,
      storyName: story.name,
    };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : String(error),
      passed: false,
      storyId: story.id,
      storyName: story.name,
    };
  } finally {
    await page.close();
    await context.close();
  }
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
