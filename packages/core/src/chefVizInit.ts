import fs from 'fs';
import path from 'path';
import type { VizstroConfig } from '@vizstro/shared/dist/types.js';

const DEFAULT_CONFIG: VizstroConfig = {
  baselineDir: './vizstro/baselines',
  baselineSource: {
    type: 'local',
  },
  bistroMode: true,
  dependencyGraph: {
    enabled: true,
    gitRef: 'main',
  },
  // Worker count is not a tier differentiator - optimal is usually 2-4 workers
  // Visual tests are I/O bound (screenshots, network), so more workers don't always help
  parallelization: {
    workers: 3,
  },
  testSources: {
    indexPath: './storybook-static/index.json',
    port: 6006,
    type: 'storybook',
  },
  tier: 'free',
};

/**
 * Initializes Vizstro in the project and sets up configuration files.
 * Chef Viz opens the kitchen and lays out all ingredients for the bistro.
 */
async function chefVizInit({
  projectRoot = process.cwd(),
}: {
  projectRoot?: string;
}): Promise<void> {
  const configPath = path.join(projectRoot, 'vizstro.config.json');
  const baselineDir = path.join(projectRoot, DEFAULT_CONFIG.baselineDir);

  // Check if config already exists
  if (fs.existsSync(configPath)) {
    throw new Error('Vizstro is already initialized. Config file exists at vizstro.config.json');
  }

  // Create baseline directory
  if (!fs.existsSync(baselineDir)) {
    fs.mkdirSync(baselineDir, { recursive: true });
  }

  // Write default config
  fs.writeFileSync(configPath, JSON.stringify(DEFAULT_CONFIG, null, 2) + '\n', 'utf8');

  // Update .gitignore to exclude entire vizstro directory
  const gitignorePath = path.join(projectRoot, '.gitignore');
  const gitignoreEntry = '\n# Vizstro\nvizstro/\n';

  if (fs.existsSync(gitignorePath)) {
    const gitignoreContent = fs.readFileSync(gitignorePath, 'utf8');
    const needsVizstroEntry = !gitignoreContent.includes('vizstro/');

    if (needsVizstroEntry) {
      fs.appendFileSync(gitignorePath, gitignoreEntry, 'utf8');
    }
  } else {
    fs.writeFileSync(gitignorePath, gitignoreEntry, 'utf8');
  }
}

export default chefVizInit;
