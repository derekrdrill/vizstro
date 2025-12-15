import { spawn } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import {
  VIZSTRO_MAX_DIFF_PIXEL_RATIO,
  VIZSTRO_SNAPSHOT_THRESHOLD,
} from '@vizstro/shared/dist/constants.js';
import type { StoryData } from '@vizstro/shared/dist/types.js';
import type { ComparisonResult, SnapshotData, StoryTolerance } from '../../types/index.js';
import { getSnapshotPath, saveSnapshot } from '../captureStorySnapshot/captureStorySnapshot.js';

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
 * Uses Playwright's test runner programmatically by creating a temporary test file.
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
  // Save snapshot buffer to a temporary file
  const tmpSnapshotFile = path.join(
    os.tmpdir(),
    `vizstro-snapshot-${Date.now()}-${Math.random().toString(36).substring(7)}.png`,
  );
  fs.writeFileSync(tmpSnapshotFile, snapshot);

  // Create a temporary test file that uses Playwright's test runner
  const tmpTestFile = path.join(
    os.tmpdir(),
    `vizstro-test-${Date.now()}-${Math.random().toString(36).substring(7)}.spec.ts`,
  );
  const testContent = `
import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

test('visual regression snapshot comparison', async () => {
  const snapshotBuffer = fs.readFileSync(${JSON.stringify(tmpSnapshotFile)});
  const baselineDir = ${JSON.stringify(baselineDir)};
  const expectedSnapshot = ${JSON.stringify(expectedSnapshot)};
  
  // Set Playwright's snapshot directory
  process.env.PLAYWRIGHT_SNAPSHOT_DIR = baselineDir;
  
  await expect(snapshotBuffer).toMatchSnapshot(expectedSnapshot, {
    maxDiffPixelRatio: ${maxDiffPixelRatio},
    threshold: ${threshold},
  });
});
`;

  fs.writeFileSync(tmpTestFile, testContent);

  try {
    // Run Playwright test runner on the temporary test file
    await runPlaywrightTest(tmpTestFile, baselineDir);
  } catch {
    // On flake, give the page a bit more time and retry once (matches familial-reboot)
    await page.waitForTimeout(400);
    await runPlaywrightTest(tmpTestFile, baselineDir);
  } finally {
    // Clean up temporary files
    try {
      fs.unlinkSync(tmpSnapshotFile);
      fs.unlinkSync(tmpTestFile);
    } catch {
      // Ignore cleanup errors
    }
  }
}

/**
 * Runs a Playwright test file using the test runner.
 */
function runPlaywrightTest(testFile: string, snapshotDir: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
    const proc = spawn(
      npx,
      [
        'playwright',
        'test',
        testFile,
        '--config',
        JSON.stringify({
          snapshotDir,
          testDir: path.dirname(testFile),
          use: {
            baseURL: 'http://localhost:6006',
          },
        }),
      ],
      {
        env: {
          ...process.env,
          PLAYWRIGHT_SNAPSHOT_DIR: snapshotDir,
        },
        stdio: 'pipe',
      },
    );

    let stdout = '';
    let stderr = '';

    proc.stdout?.on('data', data => {
      stdout += data.toString();
    });

    proc.stderr?.on('data', data => {
      stderr += data.toString();
    });

    proc.on('close', code => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`Playwright test failed: ${stderr || stdout}`));
      }
    });

    proc.on('error', error => {
      reject(error);
    });
  });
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
