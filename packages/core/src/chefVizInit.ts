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

  // Update .gitignore — ignore local Vizstro artifacts and ephemeral diff runners.
  const gitignorePath = path.join(projectRoot, '.gitignore');
  const gitignorePatterns = ['vizstro/', 'vizstro.visual.test.js', 'playwright.config.vizstro.js'];

  ensureGitignoreEntries({ gitignorePath, patterns: gitignorePatterns });
}

function ensureGitignoreEntries({
  gitignorePath,
  patterns,
}: {
  gitignorePath: string;
  patterns: string[];
}): void {
  const existing = fs.existsSync(gitignorePath) ? fs.readFileSync(gitignorePath, 'utf8') : '';
  const missing = patterns.filter(pattern => !existing.includes(pattern));
  if (missing.length === 0) return;

  const block = ['', '# Vizstro', ...missing, ''].join('\n');
  if (existing) {
    fs.appendFileSync(gitignorePath, block, 'utf8');
    return;
  }

  fs.writeFileSync(gitignorePath, `${block.trimStart()}`, 'utf8');
}

export default chefVizInit;
