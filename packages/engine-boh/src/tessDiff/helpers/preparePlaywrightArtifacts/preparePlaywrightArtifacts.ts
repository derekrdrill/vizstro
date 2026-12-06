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
  const reporterFile = path.join(projectRoot, 'vizstro.reporter.cjs');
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

  // Custom reporter: emits one sentinel line per finished test so the CLI can
  // render its own live per-component list instead of Playwright's raw output.
  const reporterContent = `const MARKER = '@@VIZ_TEST@@';
const IS_UPDATE = process.env.VIZSTRO_UPDATE === 'true';

// Classify each finished test so the CLI can distinguish:
//   added   — new story, no baseline yet (amber)
//   changed — pixel mismatch vs baseline (amber)
//   errored — infra failure: timeout, crash, element missing (red)
// A screenshot comparison ALWAYS emits expected/actual/diff image attachments;
// their presence is the definitive signal of a pixel change. An infra error
// never gets that far. We avoid matching on Playwright's mismatch wording
// because it changes between versions. During baseline capture there is no
// comparison, so any non-pass is an error.
function classifyOutcome(result) {
  if (result.status === 'passed') return 'passed';
  if (IS_UPDATE) return 'errored';

  const detail = (result.errors || [])
    .map(function (error) {
      return (error && (error.message || error.value)) || '';
    })
    .join('\\n');

  // New story / missing baseline — a CHANGE (added), never an infra error.
  if (/VIZSTRO_NEW_STORY|snapshot doesn't exist/i.test(detail)) {
    return 'added';
  }

  const attachments = result.attachments || [];
  const hasComparisonImage = attachments.some(function (attachment) {
    const attachmentPath = (attachment && attachment.path) || '';
    const attachmentName = (attachment && attachment.name) || '';
    return (
      /(expected|actual|diff)\\.png$/i.test(attachmentPath) ||
      /(expected|actual|diff)/i.test(attachmentName)
    );
  });
  if (hasComparisonImage) return 'changed';

  // Fallback: recognize the screenshot assertion by its (version-dependent) text.
  const looksLikeMismatch =
    /tohavescreenshot|screenshot comparison failed|pixels .*are different/i.test(detail);
  return looksLikeMismatch ? 'changed' : 'errored';
}

class VizstroReporter {
  onTestEnd(test, result) {
    try {
      process.stdout.write(
        MARKER +
          JSON.stringify({
            duration: result.duration,
            outcome: classifyOutcome(result),
            title: test.title,
          }) +
          '\\n',
      );
    } catch (error) {
      // Never let reporting break the test run.
    }
  }
}
module.exports = VizstroReporter;
`;
  fs.writeFileSync(reporterFile, reporterContent);

  const workerCount = Number.isFinite(workers) ? workers : 1;
  const configContent = `module.exports = {
  testDir: ${JSON.stringify(projectRoot)},
  testMatch: 'vizstro.visual.test.js',
  snapshotDir: ${JSON.stringify(snapshotsDir)},
  // No {platform} suffix: one baseline PNG per story shared across OSes
  // (macOS local, Linux CI) so captures compare 1:1 everywhere.
  snapshotPathTemplate: '{snapshotDir}/{arg}{ext}',
  outputDir: ${JSON.stringify(testResultsDir)},
  workers: ${workerCount},
  // Vizstro reporter = live per-component progress; json = structured summary.
  reporter: [
    [${JSON.stringify(reporterFile)}],
    ['json', { outputFile: ${JSON.stringify(resultsFile)} }],
  ],
};
`;
  fs.writeFileSync(configFile, configContent);

  return { configFile, reporterFile, resultsFile, testFilePath };
}

export default preparePlaywrightArtifacts;
