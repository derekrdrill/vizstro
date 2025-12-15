import { readConfig, updateConfig } from '@vizstro/core/dist/chefVizConfig.js';
import type { VizstroConfig } from '@vizstro/shared/dist/types.js';

type ConfigOptions = {
  workers?: string;
  bistroMode?: string;
  gitRef?: string;
};

/**
 * Manage Vizstro configuration.
 * Chef Viz adjusts the kitchen layout and operational standards.
 */
async function config(options: ConfigOptions): Promise<void> {
  try {
    const currentConfig = readConfig({});
    const updates: Partial<VizstroConfig> = {};

    if (options.workers) {
      updates.parallelization = { workers: Number(options.workers) };
    }
    if (options.bistroMode !== undefined) {
      updates.bistroMode = options.bistroMode === 'true';
    }
    if (options.gitRef) {
      updates.dependencyGraph = { ...currentConfig.dependencyGraph, gitRef: options.gitRef };
    }

    if (Object.keys(updates).length === 0) {
      console.log(JSON.stringify(currentConfig, null, 2));
    } else {
      updateConfig({ updates });
      console.log('✔ Configuration updated');
    }
  } catch (error) {
    console.error('Error:', error instanceof Error ? error.message : error);
    process.exit(1);
  }
}

export default config;
