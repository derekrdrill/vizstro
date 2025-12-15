import fs from 'fs';
import path from 'path';
import isCI from '@vizstro/shared/dist/utils/isCI.js';
import type { VizstroConfig } from '@vizstro/shared/dist/types.js';

/**
 * Reads and validates the Vizstro configuration file.
 */
function readConfig({ projectRoot = process.cwd() }: { projectRoot?: string }): VizstroConfig {
  const configPath = path.join(projectRoot, 'vizstro.config.json');

  if (!fs.existsSync(configPath)) {
    throw new Error("Vizstro config not found. Run 'viz init' to initialize the project.");
  }

  try {
    const configContent = fs.readFileSync(configPath, 'utf8');
    const config = JSON.parse(configContent) as VizstroConfig;

    // Validate required fields
    if (
      !config.baselineDir ||
      !config.baselineSource ||
      !config.testSources ||
      !config.parallelization
    ) {
      throw new Error('Invalid config: missing required fields');
    }

    // Validate baselineSource type
    const validSourceTypes = ['local', 'github-artifacts', 's3', 'vizstro-cloud'];
    if (!validSourceTypes.includes(config.baselineSource.type)) {
      throw new Error(
        `Invalid baselineSource.type: ${config.baselineSource.type}. Must be one of: ${validSourceTypes.join(', ')}`,
      );
    }

    // Validate worker count (minimum 1, maximum 10)
    // Note: More workers isn't always faster - visual tests are I/O bound (screenshots, network)
    // Optimal is usually 2-4 workers. Same for all tiers - worker count is not a tier differentiator.
    if (config.parallelization.workers < 1) {
      throw new Error('Worker count must be at least 1.');
    }

    if (config.parallelization.workers > 10) {
      throw new Error(
        'Worker count cannot exceed 10. More workers can slow down visual tests due to resource contention.',
      );
    }

    return config;
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error(`Invalid JSON in vizstro.config.json: ${error.message}`);
    }
    throw error;
  }
}

/**
 * Updates the Vizstro configuration file.
 * Chef Viz adjusts the kitchen layout and operational standards.
 */
function updateConfig({
  projectRoot = process.cwd(),
  updates,
}: {
  updates: Partial<VizstroConfig>;
  projectRoot?: string;
}): VizstroConfig {
  const config = readConfig({ projectRoot });
  const configPath = path.join(projectRoot, 'vizstro.config.json');

  // Merge updates
  const updatedConfig: VizstroConfig = {
    ...config,
    ...updates,
    baselineSource: {
      ...config.baselineSource,
      ...updates.baselineSource,
    },
    dependencyGraph: {
      ...config.dependencyGraph,
      ...updates.dependencyGraph,
    },
    parallelization: {
      ...config.parallelization,
      ...updates.parallelization,
    },
    testSources: { ...config.testSources, ...updates.testSources },
  };

  // Validate worker count after update (minimum 1, maximum 10)
  // Note: More workers isn't always faster - visual tests are I/O bound
  // Same for all tiers - worker count is not a tier differentiator.
  if (updatedConfig.parallelization.workers < 1) {
    throw new Error('Worker count must be at least 1.');
  }

  if (updatedConfig.parallelization.workers > 10) {
    throw new Error(
      'Worker count cannot exceed 10. More workers can slow down visual tests due to resource contention.',
    );
  }

  // Write updated config
  fs.writeFileSync(configPath, JSON.stringify(updatedConfig, null, 2) + '\n', 'utf8');

  return updatedConfig;
}

/**
 * Gets bistro mode setting, with CLI override support.
 * Reads from config by default, but CLI flag can override.
 */
function getBistroMode({
  cliOverride,
  projectRoot = process.cwd(),
}: {
  cliOverride?: boolean;
  projectRoot?: string;
}): boolean {
  // CLI flag takes precedence
  if (cliOverride !== undefined) {
    return cliOverride;
  }

  // Otherwise, read from config
  try {
    const config = readConfig({ projectRoot });
    return config.bistroMode;
  } catch {
    // If config doesn't exist, default to false (safer for CI)
    // Check if we're in CI environment
    const inCI = isCI();

    return !inCI; // Default to true in local dev, false in CI
  }
}

export { getBistroMode, readConfig, updateConfig };
