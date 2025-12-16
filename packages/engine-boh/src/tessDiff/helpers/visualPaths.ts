import path from 'path';

/**
 * Compute canonical paths for visual regression runs based on projectRoot.
 * Centralizes baseline and snapshot layout to match reference setup.
 */
export function computeVisualPaths(projectRoot: string) {
  // Baselines reside under vizstro/baselines
  const baselineDir = path.resolve(projectRoot, 'vizstro/baselines');
  // Snapshots directory used by Playwright (matching the reference project)
  const snapshotsDir = path.resolve(baselineDir, 'vizstro.visual.test.js-snapshots');
  // Where test results (JSON, actual/diff images) go
  const testResultsDir = path.resolve(projectRoot, 'vizstro/test-results');
  // SnapshotDir that Playwright should consider
  const snapshotDir = snapshotsDir;
  // Simple, explicit template: include platform-specific suffix and a real file extension
  const snapshotPathTemplate = '{snapshotDir}/{arg}-{platform}.png';
  return { baselineDir, snapshotDir, snapshotPathTemplate, snapshotsDir, testResultsDir };
}
