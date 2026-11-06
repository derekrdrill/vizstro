import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { readConfig } from '@vizstro/core/dist/chefVizConfig.js';
import {
  VIZSTRO_ACTUAL_FILE_SUFFIX,
  VIZSTRO_DIFFS_JSON_FILENAME,
  VIZSTRO_DIFF_FILE_SUFFIX,
  VIZSTRO_RESULTS_SUBPATH,
} from '@vizstro/shared/dist/constants.js';
import type { DiffResult } from '@vizstro/shared/dist/types.js';

type DiffEntry = {
  actual?: string | null;
  diff?: string | null;
  diffRatio?: number | null;
  expected?: string | null;
  label: string;
  pixelsChanged?: number | null;
  storyId: string | null;
  storyName: string | null;
  storyTitle: string | null;
  type: 'new' | 'changed' | 'removed';
};

function findFileByName({
  fileName,
  rootDir,
}: {
  fileName: string;
  rootDir: string;
}): string | null {
  if (!fs.existsSync(rootDir)) return null;

  const stack = [rootDir];
  while (stack.length > 0) {
    const dir = stack.pop();
    if (!dir) continue;

    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        stack.push(fullPath);
        continue;
      }
      if (entry.name === fileName) {
        return fullPath;
      }
    }
  }

  return null;
}

function readGitBranch({ projectRoot }: { projectRoot: string }): string | null {
  try {
    return execSync('git rev-parse --abbrev-ref HEAD', {
      cwd: projectRoot,
      stdio: ['ignore', 'pipe', 'ignore'],
    })
      .toString()
      .trim();
  } catch {
    return null;
  }
}

function ensureEmptyDir({ dirPath }: { dirPath: string }): void {
  if (fs.existsSync(dirPath)) {
    fs.rmSync(dirPath, { force: true, recursive: true });
  }
  fs.mkdirSync(dirPath, { recursive: true });
}

function copyIfExists({
  destination,
  source,
}: {
  destination: string;
  source: string | null;
}): boolean {
  if (!source || !fs.existsSync(source)) return false;
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.copyFileSync(source, destination);
  return true;
}

/**
 * Builds Diffany report data from a diff run:
 * - stages expected/actual/diff images under vizstro/report/test-results
 * - writes vizstro/report/diffs.json for the report UI
 */
function writeDiffReport({
  projectRoot = process.cwd(),
  results,
}: {
  projectRoot?: string;
  results: DiffResult[];
}): { diffsPath: string; reportDir: string } {
  const config = readConfig({ projectRoot });
  const reportDir = path.join(projectRoot, 'vizstro', 'report');
  const mediaRoot = path.join(reportDir, VIZSTRO_RESULTS_SUBPATH);
  const testResultsDir = path.join(projectRoot, 'vizstro', 'test-results');
  const baselineSnapshotsDir = path.resolve(
    projectRoot,
    config.baselineDir,
    'vizstro.visual.test.js-snapshots',
  );
  const platform = process.platform;

  ensureEmptyDir({ dirPath: mediaRoot });
  fs.mkdirSync(reportDir, { recursive: true });

  const failedResults = results.filter(result => !result.passed);
  const entries: DiffEntry[] = [];

  for (const result of failedResults) {
    const storyId = result.storyId;
    const storyMediaDir = path.join(mediaRoot, storyId);
    fs.mkdirSync(storyMediaDir, { recursive: true });

    const actualSource = findFileByName({
      fileName: `${storyId}${VIZSTRO_ACTUAL_FILE_SUFFIX}`,
      rootDir: testResultsDir,
    });
    const diffSource = findFileByName({
      fileName: `${storyId}${VIZSTRO_DIFF_FILE_SUFFIX}`,
      rootDir: testResultsDir,
    });
    const expectedSource = path.join(baselineSnapshotsDir, `${storyId}-${platform}.png`);

    const hasActual = copyIfExists({
      destination: path.join(storyMediaDir, 'actual.png'),
      source: actualSource,
    });
    const hasDiff = copyIfExists({
      destination: path.join(storyMediaDir, 'diff.png'),
      source: diffSource,
    });
    const hasExpected = copyIfExists({
      destination: path.join(storyMediaDir, 'expected.png'),
      source: fs.existsSync(expectedSource) ? expectedSource : null,
    });

    const type: DiffEntry['type'] =
      !hasExpected && hasActual ? 'new' : !hasActual && hasExpected ? 'removed' : 'changed';

    entries.push({
      actual: hasActual ? `${VIZSTRO_RESULTS_SUBPATH}/${storyId}/actual.png` : null,
      diff: hasDiff ? `${VIZSTRO_RESULTS_SUBPATH}/${storyId}/diff.png` : null,
      diffRatio: result.diffRatio ?? null,
      expected: hasExpected ? `${VIZSTRO_RESULTS_SUBPATH}/${storyId}/expected.png` : null,
      label:
        result.storyTitle && result.storyName
          ? `${result.storyTitle} › ${result.storyName}`
          : result.storyTitle || result.storyName || storyId,
      pixelsChanged: result.pixelsChanged ?? null,
      storyId,
      storyName: result.storyName ?? null,
      storyTitle: result.storyTitle ?? null,
      type,
    });
  }

  const diffsPath = path.join(reportDir, VIZSTRO_DIFFS_JSON_FILENAME);
  fs.writeFileSync(diffsPath, `${JSON.stringify(entries, null, 2)}\n`, 'utf8');

  const total = results.length;
  const failed = failedResults.length;
  const meta = {
    added: entries.filter(entry => entry.type === 'new').length,
    branch: readGitBranch({ projectRoot }),
    changed: entries.filter(entry => entry.type === 'changed').length,
    failed,
    generatedAt: new Date().toISOString(),
    passed: total - failed,
    removed: entries.filter(entry => entry.type === 'removed').length,
    total,
  };
  fs.writeFileSync(
    path.join(reportDir, 'report-meta.json'),
    `${JSON.stringify(meta, null, 2)}\n`,
    'utf8',
  );

  return { diffsPath, reportDir };
}

export default writeDiffReport;
