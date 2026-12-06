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

// Preferred capture targets, tightest first. Storybook 7+ renders into
// #storybook-root; older versions use #root; <body> is the guaranteed fallback.
const SNAPSHOT_TARGET_SELECTORS = ['#storybook-root', '#root', 'body'] as const;

/**
 * Resolve the screenshot target deterministically.
 *
 * MUST be called only after the story has finished rendering (network idle,
 * images, settle). The choice is driven purely by the fully-rendered DOM, so
 * the baseline build (e.g. the baseline ref) and the candidate build (the
 * working tree) always pick the same target for a given story — otherwise the
 * same story would be cropped differently and fail with zero visual change.
 *
 * Precedence: first of #storybook-root / #root that is present AND has a
 * non-zero rendered box wins (tight crop). Stories that leave the root empty or
 * zero-size (overlays/portals to <body>, empty states) fall through to <body>,
 * which is always renderable — this also avoids toHaveScreenshot hanging on an
 * invisible element. boundingBox() is used instead of isVisible() because it
 * reflects rendered layout, not a timing-sensitive visibility flag.
 */
async function resolveSnapshotTarget({ page }: { page: import('@playwright/test').Page }) {
  for (const selector of SNAPSHOT_TARGET_SELECTORS) {
    if (selector === 'body') {
      break;
    }

    const locator = page.locator(selector).first();
    if ((await locator.count()) === 0) {
      continue;
    }

    const box = await locator.boundingBox();
    if (box && box.width > 0 && box.height > 0) {
      return locator;
    }
  }

  return page.locator('body');
}

test.describe('Visual Regression Tests', () => {
  const projectRoot = process.env.VIZSTRO_PROJECT_ROOT || process.cwd();
  const port = Number(process.env.VIZSTRO_STORYBOOK_PORT) || 6006;
  const storyIndexPath =
    process.env.VIZSTRO_STORY_INDEX_PATH ||
    path.join(projectRoot, 'storybook-static', 'index.json');

  const stories = getStoryData({ indexPath: storyIndexPath });

  for (const story of stories) {
    test(`${story.title || story.id} - ${story.name || story.id}`, async ({ page }) => {
      const url = getStorybookIframeUrl({ port, storyId: story.id });
      await page.goto(url, { waitUntil: 'domcontentloaded' });

      // Wait for network idle
      await page.waitForLoadState('networkidle', { timeout: 10_000 }).catch(() => {});

      // Wait for images (page-wide; target isn't chosen yet)
      const images = await page.locator('img').all();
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

      // Resolve the target only now that the story is fully rendered, so the
      // choice is based on settled layout (deterministic) — not a render race.
      const snapshotTarget = await resolveSnapshotTarget({ page });

      // Diff mode with --update-snapshots=none does not write an actual PNG when
      // the baseline is missing — Playwright just errors. Capture the actual
      // ourselves and fail with a stable marker so the reporter/report can
      // frame this as ADDED (new story), not an infra error.
      const isUpdate = process.env.VIZSTRO_UPDATE === 'true';
      const baselinePath = path.join(
        projectRoot,
        'vizstro',
        'baselines',
        'vizstro.visual.test.js-snapshots',
        `${story.id}.png`,
      );
      if (!isUpdate && !fs.existsSync(baselinePath)) {
        const actualDir = path.join(projectRoot, 'vizstro', 'test-results', story.id);
        fs.mkdirSync(actualDir, { recursive: true });
        await snapshotTarget.screenshot({
          animations: 'disabled',
          path: path.join(actualDir, `${story.id}-actual.png`),
        });
        throw new Error(
          `VIZSTRO_NEW_STORY: No baseline exists for "${story.id}" (new component/story).`,
        );
      }

      // Compare against (or, in update mode, write) the baseline for this story.
      // Playwright resolves the path via snapshotPathTemplate → {snapshotDir}/{story.id}.png.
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
