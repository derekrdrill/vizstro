import { chromium, type Browser } from '@playwright/test';
import { readConfig } from '@vizstro/core/src/chefVizConfig';
import getStoryData from '@vizstro/shared/src/utils/getStoryData';
import type { StoryData } from '@vizstro/shared/src/types';
import { captureStorySnapshot, compareSnapshot, getStoryTolerance, preparePage } from './helpers';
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
  port = 6006,
  projectRoot = process.cwd(),
  stories,
  update = false,
}: TessDiffOptions = {}): Promise<DiffResult[]> {
  const config = readConfig({ projectRoot });
  const finalBaselineDir = baselineDir || config.baselineDir;
  const storybookPort = port || config.testSources.port || 6006;

  // Get stories to test
  const storiesToTest = getStoriesToTest({ config, projectRoot, stories });

  // Launch browser
  const browser = await chromium.launch();
  const results: DiffResult[] = [];

  try {
    for (const story of storiesToTest) {
      const result = await testStory({
        baselineDir: finalBaselineDir,
        browser,
        port: storybookPort,
        story,
        update,
      });
      results.push(result);
    }
  } finally {
    await browser.close();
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
 * Tests a single story.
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
  const page = await browser.newPage();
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
  }
}

export default tessDiff;
