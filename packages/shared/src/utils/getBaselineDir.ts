import path from 'path';
import type { BaselineSource } from '../types.js';
import fetchCIBaselines from './fetchCIBaselines.js';
import isCI from './isCI.js';

/**
 * Gets the baseline directory path based on baseline source configuration.
 * For local: returns the configured baselineDir.
 * For CI sources: downloads/extracts baselines and returns temp directory path.
 */
async function getBaselineDir({
  baselineDir: configBaselineDir,
  baselineSource,
  projectRoot = process.cwd(),
}: {
  baselineDir: string;
  baselineSource: BaselineSource;
  projectRoot?: string;
}): Promise<string> {
  const inCI = isCI();
  const isGitHubActions = Boolean(process.env.GITHUB_ACTIONS);

  // Auto-detect CI and default to GitHub artifacts if in CI and source is 'local'
  let effectiveSource = baselineSource;
  if (inCI && baselineSource.type === 'local') {
    // Auto-default to GitHub artifacts in CI (especially GitHub Actions)
    if (isGitHubActions) {
      effectiveSource = {
        artifactName: 'vizstro-baselines', // Sensible default
        type: 'github-artifacts',
      };
    } else {
      // In other CI environments, warn but allow local
      console.warn(
        `⚠️  WARNING: Using local baselines in CI environment.\n\n` +
          `CI baselines (GitHub artifacts, S3, or Vizstro Cloud) are the recommended source of truth.\n` +
          `Local baselines may not be aligned with the CI baseline source.\n\n` +
          `To use CI baselines, configure baselineSource in vizstro.config.json:\n` +
          `  { "type": "github-artifacts", "artifactName": "vizstro-baselines" }\n\n` +
          `Continuing with local baselines...`,
      );
    }
  }

  // Local baselines: return configured directory
  if (effectiveSource.type === 'local') {
    return path.resolve(projectRoot, configBaselineDir);
  }

  // CI baselines: fetch and return temp directory
  const ciBaselineDir = await fetchCIBaselines({
    projectRoot,
    source: effectiveSource,
  });

  return ciBaselineDir;
}

export default getBaselineDir;
