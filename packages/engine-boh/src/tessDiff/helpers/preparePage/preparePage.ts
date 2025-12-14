import {
  VIZSTRO_NETWORK_IDLE_TIMEOUT,
  VIZSTRO_VISIBILITY_TIMEOUT,
  getStorybookIframeUrl,
} from '@vizstro/shared/src/constants';
import awaitImages from '@vizstro/shared/src/utils/awaitImages';
import getSnapshotTarget from '@vizstro/shared/src/utils/getSnapshotTarget';
import type { Page } from '@playwright/test';
import type { StoryData } from '@vizstro/shared/src/types';
import type { StoryTolerance } from '../../types';

/**
 * Prepares a page for snapshot capture by navigating to the story,
 * waiting for all content to load, and disabling animations.
 */
async function preparePage({
  page,
  port,
  story,
  tolerance,
}: {
  page: Page;
  story: StoryData;
  port: number;
  tolerance: StoryTolerance;
}): Promise<void> {
  const url = getStorybookIframeUrl({ port, storyId: story.id });
  await page.goto(url, { waitUntil: 'domcontentloaded' });

  const snapshotTarget = await getSnapshotTarget({ page });
  await snapshotTarget.waitFor({ state: 'visible', timeout: VIZSTRO_VISIBILITY_TIMEOUT });

  // Best-effort wait for late network activity (e.g., async image fetches)
  await page
    .waitForLoadState('networkidle', { timeout: VIZSTRO_NETWORK_IDLE_TIMEOUT })
    .catch(() => {
      // Ignore timeout - networkidle is best effort
    });

  // Ensure images inside the target have finished loading to reduce flake
  await awaitImages({ page, snapshotTarget });

  // Allow a brief settle so image resampling finishes before snapshot
  const settleMs = tolerance.settleMs ?? 200;
  await page.waitForTimeout(settleMs);

  // Disable transitions/animations that can create pixel drift in snapshots
  await page.addStyleTag({
    content: '*,*::before,*::after{transition:none!important;animation:none!important;}',
  });
}

export default preparePage;
