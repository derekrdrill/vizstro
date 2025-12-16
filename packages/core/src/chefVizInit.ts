import fs from 'fs';
import path from 'path';
import type { VizstroConfig } from '@vizstro/shared/dist/types.js';

const DEFAULT_CONFIG: VizstroConfig = {
  baselineDir: './vizstro/baselines',
  baselineSource: {
    type: 'local',
  },
  bistroMode: true,
  parallelization: {
    workers: 3,
  },
  testSources: {
    indexPath: './storybook-static/index.json',
    port: 6006,
    type: 'storybook',
  },
};

/**
 * Initializes Vizstro in the project.
 * Creates baseline directory structure and config file.
 */
async function chefVizInit({
  projectRoot = process.cwd(),
}: {
  projectRoot?: string;
}): Promise<void> {
  const configPath = path.join(projectRoot, 'vizstro.config.json');
  const baselineDir = path.join(projectRoot, DEFAULT_CONFIG.baselineDir);
  const snapshotsDir = path.join(baselineDir, 'vizstro.visual.test.js-snapshots');
  const testResultsDir = path.join(projectRoot, 'vizstro', 'test-results');

  // Check if config already exists
  if (fs.existsSync(configPath)) {
    throw new Error('Vizstro is already initialized. Config file exists at vizstro.config.json');
  }

  // Create baseline directory structure
  fs.mkdirSync(snapshotsDir, { recursive: true });
  fs.mkdirSync(testResultsDir, { recursive: true });

  // Write default config
  fs.writeFileSync(configPath, JSON.stringify(DEFAULT_CONFIG, null, 2) + '\n', 'utf8');

  // Update .gitignore
  const gitignorePath = path.join(projectRoot, '.gitignore');
  const gitignoreEntry = '\n# Vizstro\nvizstro/\n';

  if (fs.existsSync(gitignorePath)) {
    const gitignoreContent = fs.readFileSync(gitignorePath, 'utf8');
    if (!gitignoreContent.includes('vizstro/')) {
      fs.appendFileSync(gitignorePath, gitignoreEntry, 'utf8');
    }
  } else {
    fs.writeFileSync(gitignorePath, gitignoreEntry, 'utf8');
  }
}

export default chefVizInit;
