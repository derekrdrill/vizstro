import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

interface StoryData {
  id: string;
  name?: string;
  title?: string;
  type?: string;
}

type StoryDataIndex = {
  entries?: Record<string, StoryData>;
  stories?: Record<string, StoryData>;
};

function getStorybookIframeUrl({
  port = 6006,
  storyId,
}: {
  port?: number;
  storyId: string;
}): string {
  return `http://localhost:${port}/iframe.html?id=${storyId}&viewMode=story`;
}

function getStoryData({ indexPath }: { indexPath: string }): StoryData[] {
  const normalizedPath = path.resolve(indexPath);

  if (!fs.existsSync(normalizedPath)) {
    throw new Error(
      `Storybook index not found at ${normalizedPath}. Run \`yarn build-storybook\` or \`npm run storybook:build\` first.`,
    );
  }

  const stats = fs.statSync(normalizedPath);
  if (!stats.isFile()) {
    throw new Error(`${normalizedPath} is a directory, not a file.`);
  }

  const fileContent = fs.readFileSync(normalizedPath, 'utf8');
  const storyDataIndex = JSON.parse(fileContent) as StoryDataIndex;

  const storyDataEntries = Object.values(storyDataIndex.entries || storyDataIndex.stories || {});
  return storyDataEntries.filter(entry => entry.type !== 'docs');
}

test.describe('Visual Regression Tests', () => {
  const projectRoot = process.env.VIZSTRO_PROJECT_ROOT || process.cwd();
  const port = Number(process.env.VIZSTRO_STORYBOOK_PORT) || 6006;
  // const update = process.env.VIZSTRO_UPDATE === 'true';
  const storyIndexPath =
    process.env.VIZSTRO_STORY_INDEX_PATH ||
    path.join(projectRoot, 'storybook-static', 'index.json');

  const stories = getStoryData({ indexPath: storyIndexPath });

  for (const story of stories) {
    test(`${story.title || story.id} - ${story.name || story.id}`, async ({ page }) => {
      const url = getStorybookIframeUrl({ port, storyId: story.id });
      await page.goto(url, { waitUntil: 'domcontentloaded' });

      // Keep body as the capture target so screenshots match existing baselines.
      // (#storybook-root crops differently and will fail every story until re-baselined.)
      const snapshotTarget = page.locator('body');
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
      await page.waitForTimeout(200);

      // Disable animations
      await page.addStyleTag({
        content: '*,*::before,*::after{transition:none!important;animation:none!important;}',
      });

      // Capture screenshot
      // const screenshot = await snapshotTarget.screenshot();

      // // Let Playwright handle snapshot saving/comparison (matches reference project)
      // // In update mode, Playwright will save to {snapshotDir}/{story.id}-{platform}.png
      // // In diff mode, Playwright will compare against {snapshotDir}/{story.id}-{platform}.png
      // await expect(screenshot).toMatchSnapshot(story.id, {
      //   maxDiffPixelRatio: 0.01,
      //   threshold: 0.01,
      // });
      // Use toHaveScreenshot directly on the locator (Playwright's recommended approach)
      // This will save to {snapshotDir}/{story.id}-{platform}.png in update mode
      await expect(snapshotTarget).toHaveScreenshot(`${story.id}.png`, {
        // Prefer a small absolute pixel budget over a % of the full canvas.
        // ~1% of 1280x720 (maxDiffPixelRatio) hides real component changes.
        //
        // threshold = per-pixel perceptual distance (0 strict → 1 lax).
        // Keep this fairly strict so subtle component color shifts still
        // count (0.1–0.2 can treat light fills as "same"). Absorb AA /
        // subpixel flicker with maxDiffPixels instead of loosening color.
        maxDiffPixels: 250,
        threshold: 0.05,
      });
    });
  }
});
