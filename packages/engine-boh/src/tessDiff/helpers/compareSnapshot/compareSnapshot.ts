import { expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import {
  VIZSTRO_MAX_DIFF_PIXEL_RATIO,
  VIZSTRO_SNAPSHOT_THRESHOLD,
} from '@vizstro/shared/src/constants';
import type { StoryData } from '@vizstro/shared/src/types';
import type { ComparisonResult, SnapshotData, StoryTolerance } from '../../types';
import { getSnapshotPath, saveSnapshot } from '../captureStorySnapshot/captureStorySnapshot';

/**
 * Compares a captured snapshot with the baseline using Playwright's toMatchSnapshot.
 * Matches the approach from familial-reboot visual.test.ts.
 */
async function compareSnapshot({
  baselineDir,
  page,
  snapshot,
  story,
  tolerance,
}: {
  page: import('@playwright/test').Page;
  snapshot: SnapshotData;
  story: StoryData;
  baselineDir: string;
  tolerance: StoryTolerance;
}): Promise<ComparisonResult> {
  const expectedSnapshot = `${story.id}.png`;
  const threshold = tolerance.threshold ?? VIZSTRO_SNAPSHOT_THRESHOLD;
  const maxDiffPixelRatio = tolerance.maxDiffPixelRatio ?? VIZSTRO_MAX_DIFF_PIXEL_RATIO;

  // Use Playwright's toMatchSnapshot with retry logic (matches familial-reboot)
  try {
    await matchSnapshotWithRetry({
      baselineDir,
      expectedSnapshot,
      maxDiffPixelRatio,
      page,
      snapshot: snapshot.buffer,
      threshold,
    });

    // If comparison passes, return success
    return {
      expectedPath: getSnapshotPath({ baselineDir, storyId: story.id }),
      passed: true,
    };
  } catch (error) {
    // Playwright's toMatchSnapshot throws on mismatch
    // Extract paths from Playwright's test results
    const actualPath = saveSnapshot({ snapshot });
    const expectedPath = getSnapshotPath({ baselineDir, storyId: story.id });
    const diffPath = findPlaywrightDiffPath({ baselineDir, storyId: story.id });

    return {
      actualPath,
      diffPath,
      error: error instanceof Error ? error.message : String(error),
      expectedPath,
      passed: false,
    };
  }
}

/**
 * Matches snapshot with retry logic (matches familial-reboot visual.test.ts).
 * On flake, gives the page a bit more time and retries once.
 */
async function matchSnapshotWithRetry({
  baselineDir,
  expectedSnapshot,
  maxDiffPixelRatio,
  page,
  snapshot,
  threshold,
}: {
  baselineDir: string;
  expectedSnapshot: string;
  maxDiffPixelRatio: number;
  page: import('@playwright/test').Page;
  snapshot: Buffer;
  threshold: number;
}): Promise<void> {
  // Set Playwright's snapshot directory via environment variable
  // This tells toMatchSnapshot where to find/store snapshots
  const originalSnapshotDir = process.env.PLAYWRIGHT_SNAPSHOT_DIR;
  process.env.PLAYWRIGHT_SNAPSHOT_DIR = baselineDir;

  try {
    await expect(snapshot).toMatchSnapshot(expectedSnapshot, {
      maxDiffPixelRatio,
      threshold,
    });
  } catch {
    // On flake, give the page a bit more time and retry once (matches familial-reboot)
    await page.waitForTimeout(400);
    await expect(snapshot).toMatchSnapshot(expectedSnapshot, {
      maxDiffPixelRatio,
      threshold,
    });
  } finally {
    // Restore original snapshot directory
    if (originalSnapshotDir) {
      process.env.PLAYWRIGHT_SNAPSHOT_DIR = originalSnapshotDir;
    } else {
      delete process.env.PLAYWRIGHT_SNAPSHOT_DIR;
    }
  }
}

/**
 * Finds the Playwright-generated diff image path.
 * Playwright stores diff images in test-results directory when toMatchSnapshot fails.
 */
function findPlaywrightDiffPath({
  baselineDir,
  storyId,
}: {
  baselineDir: string;
  storyId: string;
}): string | undefined {
  // Playwright generates diffs when toMatchSnapshot fails
  // Look for diff in baseline directory and test-results
  const possiblePaths = [
    path.join(baselineDir, `${storyId}-diff.png`),
    path.join(process.cwd(), 'test-results', `${storyId}-diff.png`),
    path.join(process.cwd(), 'test-results', 'snapshots', `${storyId}-diff.png`),
  ];

  for (const possiblePath of possiblePaths) {
    if (fs.existsSync(possiblePath)) {
      return possiblePath;
    }
  }

  return undefined;
}

export default compareSnapshot;
