import { VIZSTRO_IMAGE_LOAD_TIMEOUT } from "../constants";
import type { Page, Locator } from "@playwright/test";

/**
 * Evaluated in the browser context to check whether all images under a selector
 * have finished loading (complete with natural dimensions).
 *
 * @param selector CSS selector for the snapshot root to inspect
 * @returns true if all images are loaded or none are present; false otherwise
 */
function hasEverySnapshotImageLoaded(snapshotTargetSelector: string): boolean {
  // Locate the snapshot root by selector
  const snapshotRoot = document.querySelector(snapshotTargetSelector);
  if (!snapshotRoot) {
    return false;
  }

  // Collect every image within the snapshot root
  const snapshotImageElements = Array.from(
    snapshotRoot.querySelectorAll("img"),
  );
  if (!snapshotImageElements.length) {
    return true;
  }

  // Ensure each image has finished loading and has natural dimensions
  const hasEveryImageLoaded = snapshotImageElements.every(
    (img) => img.complete && (img.naturalWidth > 0 || img.naturalHeight > 0),
  );

  return hasEveryImageLoaded;
}

/**
 * Derives a stable selector for the snapshot target, defaulting to body when no id exists.
 */
async function getSnapshotTargetSelector(
  snapshotTarget: Locator,
): Promise<string> {
  return snapshotTarget.evaluate(
    (node: Element | null) => (node?.id ? `#${node.id}` : "body"),
  );
}

/**
 * Waits until all images under the provided selector are fully loaded (best-effort).
 */
async function awaitImagesToLoad({
  page,
  snapshotTargetSelector,
}: {
  page: Page;
  snapshotTargetSelector: string;
}): Promise<void> {
  await page
    .waitForFunction(hasEverySnapshotImageLoaded, snapshotTargetSelector, {
      timeout: VIZSTRO_IMAGE_LOAD_TIMEOUT,
    })
    .catch(() => {
      // Ignore timeout - proceed with snapshot even if images aren't fully loaded
    });
}

/**
 * Waits for all images within the snapshot target (or body) to finish loading
 * before proceeding, but ignores timeouts so snapshots still run.
 */
async function awaitImages({
  page,
  snapshotTarget,
}: {
  page: Page;
  snapshotTarget: Locator;
}): Promise<void> {
  // Resolve a stable selector for the snapshot root (fall back to body when no id)
  const snapshotTargetSelector = await getSnapshotTargetSelector(snapshotTarget);

  // Poll the target until all images are fully loaded; tolerate timeout
  await awaitImagesToLoad({ page, snapshotTargetSelector });
}

export default awaitImages;

