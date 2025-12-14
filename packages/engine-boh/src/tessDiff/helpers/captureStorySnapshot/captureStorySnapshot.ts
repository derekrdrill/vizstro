import fs from 'fs';
import path from 'path';
import getSnapshotTarget from '@vizstro/shared/src/utils/getSnapshotTarget';
import type { Page } from '@playwright/test';
import type { StoryData } from '@vizstro/shared/src/types';
import type { SnapshotData } from '../../types';

/**
 * Captures a snapshot of the current story state.
 */
async function captureStorySnapshot({
  baselineDir,
  page,
  story,
}: {
  page: Page;
  story: StoryData;
  baselineDir: string;
}): Promise<SnapshotData> {
  const snapshotTarget = await getSnapshotTarget({ page });
  const buffer = await snapshotTarget.screenshot();

  return {
    baselineDir,
    buffer,
    storyId: story.id,
  };
}

/**
 * Saves a snapshot to disk.
 */
function saveSnapshot({ snapshot }: { snapshot: SnapshotData }): string {
  const snapshotPath = getSnapshotPath({
    baselineDir: snapshot.baselineDir,
    storyId: snapshot.storyId,
  });
  const snapshotDir = path.dirname(snapshotPath);

  fs.mkdirSync(snapshotDir, { recursive: true });
  fs.writeFileSync(snapshotPath, snapshot.buffer);

  return snapshotPath;
}

/**
 * Gets the file path for a story snapshot.
 */
function getSnapshotPath({
  baselineDir,
  storyId,
}: {
  storyId: string;
  baselineDir: string;
}): string {
  return path.join(baselineDir, `${storyId}.png`);
}

export default captureStorySnapshot;
export { saveSnapshot, getSnapshotPath };
