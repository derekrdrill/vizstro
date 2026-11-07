import path from 'path';
import { VIZSTRO_BASELINE_DIR } from '@vizstro/shared/dist/constants.js';

/**
 * Compute canonical paths for visual regression runs based on projectRoot.
 * Centralizes baseline and snapshot layout to match reference setup.
 */
export function computeVisualPaths(projectRoot: string) {
  const baselineDir = path.resolve(projectRoot, VIZSTRO_BASELINE_DIR);
  const snapshotsDir = path.resolve(baselineDir, 'vizstro.visual.test.js-snapshots');
  const testResultsDir = path.resolve(projectRoot, 'vizstro/test-results');
  const snapshotDir = snapshotsDir;
  const snapshotPathTemplate = '{snapshotDir}/{arg}-{platform}.png';
  return { baselineDir, snapshotDir, snapshotPathTemplate, snapshotsDir, testResultsDir };
}
