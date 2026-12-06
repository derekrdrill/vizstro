import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import {
  VIZSTRO_ACTUAL_FILE_SUFFIX,
  VIZSTRO_BASELINE_DIR,
  VIZSTRO_DIFFS_JSON_FILENAME,
  VIZSTRO_DIFF_FILE_SUFFIX,
  VIZSTRO_RESULTS_SUBPATH,
} from '@vizstro/shared/dist/constants.js';
import type { DiffResult } from '@vizstro/shared/dist/types.js';

type DiffEntry = {
  actual?: string | null;
  diff?: string | null;
  diffRatio?: number | null;
  error?: string | null;
  expected?: string | null;
  // true = the run could not produce a comparison (crash / timeout) → an ERROR
  // to fix. false = a real visual CHANGE to review (added / changed / removed).
  isError: boolean;
  label: string;
  pixelsChanged?: number | null;
  storyId: string | null;
  storyName: string | null;
  storyTitle: string | null;
  type: 'new' | 'changed' | 'removed';
};

type ReportMeta = {
  added: number;
  branch: string | null;
  changed: number;
  errored: number;
  generatedAt: string;
  passed: number;
  removed: number;
  total: number;
};

type ReportConfig = {
  defaultCollapsed: boolean;
  groupByHierarchy: boolean;
};

type WriteDiffReportResult = {
  diffsPath: string;
  entries: DiffEntry[];
  meta: ReportMeta;
  reportDir: string;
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

function isNewStorySignal({ error }: { error?: string | null }): boolean {
  if (!error) return false;
  return /VIZSTRO_NEW_STORY|snapshot doesn't exist|no baseline yet/i.test(error);
}

function storyLabel({
  storyId,
  storyName,
  storyTitle,
}: {
  storyId: string;
  storyName?: string | null;
  storyTitle?: string | null;
}): string {
  if (storyTitle && storyName) return `${storyTitle} › ${storyName}`;
  return storyTitle || storyName || storyId;
}

/**
 * Builds Diffany report data from a diff run:
 * - stages expected/actual/diff images under vizstro/report/test-results
 * - writes vizstro/report/diffs.json for the report UI
 * - classifies each entry as added / changed / removed / errored
 * - surfaces orphan baselines (story deleted) as removed
 */
function writeDiffReport({
  projectRoot = process.cwd(),
  reportConfig,
  results,
}: {
  projectRoot?: string;
  reportConfig?: ReportConfig;
  results: DiffResult[];
}): WriteDiffReportResult {
  const reportDir = path.join(projectRoot, 'vizstro', 'report');
  const mediaRoot = path.join(reportDir, VIZSTRO_RESULTS_SUBPATH);
  const testResultsDir = path.join(projectRoot, 'vizstro', 'test-results');
  const baselineSnapshotsDir = path.resolve(
    projectRoot,
    VIZSTRO_BASELINE_DIR,
    'vizstro.visual.test.js-snapshots',
  );

  ensureEmptyDir({ dirPath: mediaRoot });
  fs.mkdirSync(reportDir, { recursive: true });

  const failedResults = results.filter(result => !result.passed);
  const currentStoryIds = new Set(results.map(result => result.storyId));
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
    const expectedSource = path.join(baselineSnapshotsDir, `${storyId}.png`);
    const baselineExists = fs.existsSync(expectedSource);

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
      source: baselineExists ? expectedSource : null,
    });

    // No baseline (+ actual and/or an explicit new-story signal) → added.
    // Baseline only, no actual → removed (rare via Playwright; orphans handled below).
    // Otherwise a pixel mismatch → changed.
    const isNew = !hasExpected && (hasActual || isNewStorySignal({ error: result.error }));

    const type: DiffEntry['type'] = isNew
      ? 'new'
      : !hasActual && hasExpected
        ? 'removed'
        : 'changed';

    // True infra errors only: nothing to review. Added / changed / removed are
    // always reviewable deltas — never conflated with timeouts/crashes.
    const isError = type === 'changed' && !hasActual && !hasDiff && !hasExpected;

    entries.push({
      actual: hasActual ? `${VIZSTRO_RESULTS_SUBPATH}/${storyId}/actual.png` : null,
      diff: hasDiff ? `${VIZSTRO_RESULTS_SUBPATH}/${storyId}/diff.png` : null,
      diffRatio: result.diffRatio ?? null,
      // Keep pixel-diff detail for changed; clear noise for added/removed.
      error: type === 'changed' || isError ? (result.error ?? null) : null,
      expected: hasExpected ? `${VIZSTRO_RESULTS_SUBPATH}/${storyId}/expected.png` : null,
      isError,
      label: storyLabel({
        storyId,
        storyName: result.storyName,
        storyTitle: result.storyTitle,
      }),
      pixelsChanged: result.pixelsChanged ?? null,
      storyId,
      storyName: result.storyName ?? null,
      storyTitle: result.storyTitle ?? null,
      type,
    });
  }

  // Orphan baselines: PNG on disk with no matching current story → removed.
  if (fs.existsSync(baselineSnapshotsDir)) {
    for (const entry of fs.readdirSync(baselineSnapshotsDir, { withFileTypes: true })) {
      if (!entry.isFile() || !entry.name.endsWith('.png')) continue;

      const storyId = entry.name.replace(/\.png$/i, '');
      if (currentStoryIds.has(storyId)) continue;

      const storyMediaDir = path.join(mediaRoot, storyId);
      fs.mkdirSync(storyMediaDir, { recursive: true });
      const hasExpected = copyIfExists({
        destination: path.join(storyMediaDir, 'expected.png'),
        source: path.join(baselineSnapshotsDir, entry.name),
      });

      entries.push({
        actual: null,
        diff: null,
        diffRatio: null,
        error: null,
        expected: hasExpected ? `${VIZSTRO_RESULTS_SUBPATH}/${storyId}/expected.png` : null,
        isError: false,
        label: storyId,
        pixelsChanged: null,
        storyId,
        storyName: null,
        storyTitle: null,
        type: 'removed',
      });
    }
  }

  const diffsPath = path.join(reportDir, VIZSTRO_DIFFS_JSON_FILENAME);
  fs.writeFileSync(diffsPath, `${JSON.stringify(entries, null, 2)}\n`, 'utf8');

  const total = results.length;
  const failed = failedResults.length;
  // Changes (added/updated/removed) are counted from entries that actually
  // produced a reviewable delta; errors are counted separately so the two
  // never conflate.
  const changeEntries = entries.filter(entry => !entry.isError);
  const meta: ReportMeta = {
    added: changeEntries.filter(entry => entry.type === 'new').length,
    branch: readGitBranch({ projectRoot }),
    changed: changeEntries.filter(entry => entry.type === 'changed').length,
    errored: entries.filter(entry => entry.isError).length,
    generatedAt: new Date().toISOString(),
    passed: total - failed,
    removed: changeEntries.filter(entry => entry.type === 'removed').length,
    total,
  };
  fs.writeFileSync(
    path.join(reportDir, 'report-meta.json'),
    `${JSON.stringify(meta, null, 2)}\n`,
    'utf8',
  );

  // Report UI preferences (grouping/collapse). Written only when provided so the
  // report falls back to its own defaults if a run omits config.
  if (reportConfig) {
    fs.writeFileSync(
      path.join(reportDir, 'report-config.json'),
      `${JSON.stringify(reportConfig, null, 2)}\n`,
      'utf8',
    );
  }

  return { diffsPath, entries, meta, reportDir };
}

export type { DiffEntry, ReportConfig, ReportMeta };

export default writeDiffReport;
