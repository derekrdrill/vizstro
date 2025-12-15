import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

// Inline types and utilities to avoid @vizstro/shared dependency
interface StoryData {
  id: string;
  name?: string;
  title?: string;
  type?: string;
  importPath?: string;
}

type StoryDataIndex = {
  entries?: Record<string, StoryData>;
  stories?: Record<string, StoryData>;
};

function getStorybookIframeUrl({
  port = 6006,
  storyId,
}: {
  storyId: string;
  port?: number;
}): string {
  return `http://localhost:${port}/iframe.html?id=${storyId}&viewMode=story`;
}

function getStoryData({ indexPath }: { indexPath: string }): StoryData[] {
  const hasStorybookIndex = fs.existsSync(indexPath);

  if (!hasStorybookIndex) {
    throw new Error(
      `${indexPath} not found. Run \`yarn build-storybook\` or \`npm run storybook:build\` first.`,
    );
  }

  // Load the Storybook index produced by build-storybook
  const storyDataIndex = JSON.parse(fs.readFileSync(indexPath, 'utf8')) as StoryDataIndex;

  // Filter out docs-only entries; we only want snapshot stories
  const storyDataEntries = Object.values(storyDataIndex.entries || storyDataIndex.stories || {});
  const storyData = storyDataEntries.filter(entry => entry.type !== 'docs');

  return storyData;
}

// Story-specific tolerance overrides (can be customized via config in the future)
const STORY_TOLERANCE_OVERRIDES: Record<
  string,
  { threshold?: number; maxDiffPixelRatio?: number; settleMs?: number }
> = {};

function getStoryTolerance(storyId: string) {
  return STORY_TOLERANCE_OVERRIDES[storyId] || {};
}

test.describe('Visual Regression Tests', () => {
  // Get configuration from environment variables (set by Vizstro CLI)
  const projectRoot = process.env.VIZSTRO_PROJECT_ROOT || process.cwd();
  const baselineDir =
    process.env.VIZSTRO_BASELINE_DIR || path.join(projectRoot, 'vizstro', 'baselines');
  const port = Number(process.env.VIZSTRO_STORYBOOK_PORT) || 6006;
  const update = process.env.VIZSTRO_UPDATE === 'true';
  const storyIndexPath =
    process.env.VIZSTRO_STORY_INDEX_PATH ||
    path.join(projectRoot, 'storybook-static', 'index.json');

  // Get all stories from Storybook index
  // If this fails, the error will be visible in Playwright's output
  const stories = getStoryData({ indexPath: storyIndexPath });

  for (const story of stories) {
    test(`${story.title || story.id} - ${story.name || story.id}`, async ({ page }) => {
      const tolerance = getStoryTolerance(story.id);
      const threshold = tolerance.threshold ?? 0.01;
      const maxDiffPixelRatio = tolerance.maxDiffPixelRatio ?? 0.01;
      const settleMs = tolerance.settleMs ?? 200;

      // Navigate to story
      const url = getStorybookIframeUrl({ port, storyId: story.id });
      await page.goto(url, { waitUntil: 'domcontentloaded' });

      // Wait for root element (fallback to body)
      const snapshotRoot = page.locator('#root');
      const snapshotRootCount = await snapshotRoot.count();
      const snapshotTarget = snapshotRootCount > 0 ? snapshotRoot.first() : page.locator('body');
      await snapshotTarget.waitFor({ state: 'visible', timeout: 10000 });

      // Wait for network idle
      await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});

      // Wait for images
      const images = await snapshotTarget.locator('img').all();
      await Promise.all(
        images.map(img =>
          img
            .evaluate((el: Element) => {
              const imgEl = el as HTMLImageElement;
              return new Promise<void>(resolve => {
                if (imgEl.complete) {
                  resolve();
                  return;
                }
                imgEl.addEventListener('load', () => resolve(), { once: true });
                imgEl.addEventListener('error', () => resolve(), { once: true });
                setTimeout(() => resolve(), 10000);
              });
            })
            .catch(() => {}),
        ),
      );

      // Settle time
      await page.waitForTimeout(settleMs);

      // Disable animations
      await page.addStyleTag({
        content: '*,*::before,*::after{transition:none!important;animation:none!important;}',
      });

      // Capture screenshot
      const screenshot = await snapshotTarget.screenshot();

      if (update) {
        // Update mode: save snapshot
        const snapshotPath = path.join(baselineDir, `${story.id}.png`);
        const dir = path.dirname(snapshotPath);
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(snapshotPath, screenshot);
      } else {
        // Diff mode: compare with baseline
        process.env.PLAYWRIGHT_SNAPSHOT_DIR = baselineDir;
        await expect(screenshot).toMatchSnapshot(`${story.id}.png`, {
          maxDiffPixelRatio,
          threshold,
        });
      }
    });
  }
});
