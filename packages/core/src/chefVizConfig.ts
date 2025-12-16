import fs from 'fs';
import path from 'path';
import type { VizstroConfig } from '@vizstro/shared/dist/types.js';

/**
 * Reads the Vizstro configuration file.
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

    return config;
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error(`Invalid JSON in vizstro.config.json: ${error.message}`);
    }
    throw error;
  }
}

/**
 * Gets bistro mode setting.
 */
function getBistroMode({ projectRoot = process.cwd() }: { projectRoot?: string }): boolean {
  try {
    const config = readConfig({ projectRoot });
    return config.bistroMode ?? true;
  } catch {
    return true; // Default to true
  }
}

export { getBistroMode, readConfig };
