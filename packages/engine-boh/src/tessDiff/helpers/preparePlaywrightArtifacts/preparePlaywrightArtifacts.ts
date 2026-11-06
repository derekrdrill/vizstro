import fs from 'fs';
import path from 'path';
import type { PlaywrightArtifacts } from '../../types/index.js';

function preparePlaywrightArtifacts({
  baselineDir,
  projectRoot,
  testFileSource,
  workers,
}: {
  baselineDir: string;
  projectRoot: string;
  testFileSource: string;
  workers?: number;
}): PlaywrightArtifacts {
  const baselinePath = path.resolve(projectRoot, baselineDir);
  const snapshotsDir = path.join(baselinePath, 'vizstro.visual.test.js-snapshots');
  const testResultsDir = path.join(projectRoot, 'vizstro', 'test-results');
  const configFile = path.join(projectRoot, 'playwright.config.vizstro.js');
  const testFilePath = path.join(projectRoot, 'vizstro.visual.test.js');
  const resultsFile = path.join(testResultsDir, 'results.json');

  fs.mkdirSync(snapshotsDir, { recursive: true });
  fs.mkdirSync(testResultsDir, { recursive: true });
  if (fs.existsSync(resultsFile)) {
    fs.rmSync(resultsFile);
  }

  if (!fs.existsSync(testFileSource)) {
    throw new Error(
      `Test file not found at ${testFileSource}. Run "pnpm build" to compile engine-boh.`,
    );
  }
  fs.copyFileSync(testFileSource, testFilePath);

  const workerCount = Number.isFinite(workers) ? workers : 1;
  const configContent = `module.exports = {
  testDir: ${JSON.stringify(projectRoot)},
  testMatch: 'vizstro.visual.test.js',
  snapshotDir: ${JSON.stringify(snapshotsDir)},
  snapshotPathTemplate: '{snapshotDir}/{arg}-{platform}{ext}',
  outputDir: ${JSON.stringify(testResultsDir)},
  workers: ${workerCount},
  // list = live ✓/✘ progress; json = structured results for the CLI summary.
  // Verbose failure dumps are filtered in runPlaywright.
  reporter: [
    ['list'],
    ['json', { outputFile: ${JSON.stringify(resultsFile)} }],
  ],
};
`;
  fs.writeFileSync(configFile, configContent);

  return { configFile, resultsFile, testFilePath };
}

export default preparePlaywrightArtifacts;
