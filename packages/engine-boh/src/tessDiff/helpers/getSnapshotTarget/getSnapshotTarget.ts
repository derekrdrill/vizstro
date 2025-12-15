import { VIZSTRO_BODY_SELECTOR, VIZSTRO_ROOT_SELECTOR } from '@vizstro/shared/dist/constants.js';
import type { Locator, Page } from '@playwright/test';

/**
 * Resolves the locator to snapshot, preferring the configured root selector and
 * falling back to the document body when the root is missing.
 *
 * @param page Playwright page instance
 * @returns Locator targeting the snapshot container
 */
async function getSnapshotTarget({ page }: { page: Page }): Promise<Locator> {
  // Prefer the configured snapshot root when present
  const snapshotRoot = page.locator(VIZSTRO_ROOT_SELECTOR);
  const snapshotRootCount = await snapshotRoot.count();

  // Fallback to body when the snapshot root is absent
  const snapshotFallback = page.locator(VIZSTRO_BODY_SELECTOR);

  // Use the configured root when available; otherwise fall back to body
  const snapshotTarget = snapshotRootCount > 0 ? snapshotRoot : snapshotFallback;

  return snapshotTarget;
}

export default getSnapshotTarget;
