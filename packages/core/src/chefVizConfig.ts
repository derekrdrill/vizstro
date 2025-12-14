import fs from 'fs';
import path from 'path';
import type { VizstroConfig } from '@vizstro/shared/src/types';

/**
 * Reads and validates the Vizstro configuration file.
 */
function readConfig({ projectRoot = process.cwd() }: { projectRoot?: string }): VizstroConfig {
  const configPath = path.join(projectRoot, 'vizstro.config.json');

  if (!fs.existsSync(configPath)) {
    throw new Error("Vizstro config not found. Run 'vizstro init' to initialize the project.");
  }

  try {
    const configContent = fs.readFileSync(configPath, 'utf8');
    const config = JSON.parse(configContent) as VizstroConfig;

    // Validate required fields
    if (!config.baselineDir || !config.testSources || !config.parallelization) {
      throw new Error('Invalid config: missing required fields');
    }

    // Validate worker count (minimum 1, free tier max 3, pro tier max 10)
    if (config.parallelization.workers < 1) {
      throw new Error('Worker count must be at least 1.');
    }

    if (config.tier === 'free' && config.parallelization.workers > 3) {
      throw new Error('Free tier allows maximum 3 workers. Upgrade to Pro for more.');
    }

    if (config.tier === 'pro' && config.parallelization.workers > 10) {
      throw new Error('Pro tier allows maximum 10 workers.');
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

  // Validate worker count after update (minimum 1, free tier max 3, pro tier max 10)
  if (updatedConfig.parallelization.workers < 1) {
    throw new Error('Worker count must be at least 1.');
  }

  if (updatedConfig.tier === 'free' && updatedConfig.parallelization.workers > 3) {
    throw new Error('Free tier allows maximum 3 workers. Upgrade to Pro for more.');
  }

  if (updatedConfig.tier === 'pro' && updatedConfig.parallelization.workers > 10) {
    throw new Error('Pro tier allows maximum 10 workers.');
  }

  // Write updated config
  fs.writeFileSync(configPath, JSON.stringify(updatedConfig, null, 2) + '\n', 'utf8');

  return updatedConfig;
}

export { readConfig, updateConfig };
