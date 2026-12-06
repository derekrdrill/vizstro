import fs from 'fs';
import type {
  DiffResult,
  PlaywrightJSONReport,
  PlaywrightJSONSuite,
  StoryMeta,
} from '../../types/index.js';

function parseDiffStats({ error }: { error?: string }): {
  diffRatio?: number;
  pixelsChanged?: number;
} {
  if (!error) return {};

  // e.g. "2876 pixels (ratio 0.01 of all image pixels) are different."
  const match = error.match(/(\d+)\s+pixels?\s+\(ratio\s+([\d.]+)[^)]*\)\s+are different/i);
  if (!match) return {};

  const pixelsChanged = Number(match[1]);
  const diffRatio = Number(match[2]);
  return {
    diffRatio: Number.isFinite(diffRatio) ? diffRatio : undefined,
    pixelsChanged: Number.isFinite(pixelsChanged) ? pixelsChanged : undefined,
  };
}

function isNewStoryError({ error }: { error?: string }): boolean {
  if (!error) return false;
  return /VIZSTRO_NEW_STORY|snapshot doesn't exist/i.test(error);
}

function summarizeDiffError({ error }: { error?: string }): string | undefined {
  if (!error) return undefined;

  // Missing baseline = new story to review, not an infra failure message.
  if (isNewStoryError({ error })) {
    return 'New story — no baseline yet';
  }

  const { pixelsChanged } = parseDiffStats({ error });
  if (pixelsChanged !== undefined) {
    return `Visual diff: ${pixelsChanged.toLocaleString()} pixels changed`;
  }

  const firstUsefulLine = error
    .split('\n')
    .map(line => line.trim())
    .find(line => line && !line.startsWith('Call log') && !line.startsWith('-'));

  return firstUsefulLine?.replace(/^Error:\s*/i, '').slice(0, 120) || 'Visual diff detected';
}

function parseResults({
  reportPath,
  stories,
}: {
  reportPath: string;
  stories: StoryMeta[];
}): DiffResult[] {
  const titleMap = new Map<string, StoryMeta>();
  for (const story of stories) {
    const title = `${story.title || story.id} - ${story.name || story.id}`;
    titleMap.set(title, story);
  }

  if (!fs.existsSync(reportPath)) {
    return stories.map(story => ({
      error: 'Playwright JSON report not found',
      passed: false,
      storyId: story.id,
      storyName: story.name,
      storyTitle: story.title,
    }));
  }

  const report = JSON.parse(fs.readFileSync(reportPath, 'utf8')) as PlaywrightJSONReport;
  const resultByStoryId = new Map<string, DiffResult>();

  function collectFromSuites(suites: PlaywrightJSONSuite[] = []): void {
    for (const suite of suites) {
      if (suite.suites) {
        collectFromSuites(suite.suites);
      }

      for (const spec of suite.specs || []) {
        const story = titleMap.get(spec.title || '');
        if (!story) continue;

        const tests = spec.tests || [];
        const outcomeStatuses: string[] = [];
        let capturedError: string | undefined;

        for (const test of tests) {
          // Playwright JSON uses test.status as expected/unexpected/flaky/skipped,
          // while results[].status is the actual run outcome (passed/failed/...).
          for (const run of test.results || []) {
            if (run.status) {
              outcomeStatuses.push(run.status);
            }
            if (!capturedError && run.error?.message) {
              capturedError = run.error.message;
            }
          }

          if (!capturedError && test.error?.message) {
            capturedError = test.error.message;
          }

          if ((test.results || []).length === 0 && typeof test.status === 'string') {
            outcomeStatuses.push(test.status);
          }
        }

        const passed =
          typeof spec.ok === 'boolean'
            ? spec.ok
            : outcomeStatuses.length > 0 &&
              outcomeStatuses.every(
                status => status === 'passed' || status === 'expected' || status === 'flaky',
              );

        const stats = passed ? {} : parseDiffStats({ error: capturedError });
        resultByStoryId.set(story.id, {
          diffRatio: stats.diffRatio,
          error: passed
            ? undefined
            : summarizeDiffError({ error: capturedError }) || 'Visual diff detected',
          passed,
          pixelsChanged: stats.pixelsChanged,
          storyId: story.id,
          storyName: story.name,
          storyTitle: story.title,
        });
      }
    }
  }

  collectFromSuites(report.suites);

  return stories.map(story => {
    const existing = resultByStoryId.get(story.id);
    return (
      existing ?? {
        error: 'Test result not found',
        passed: false,
        storyId: story.id,
        storyName: story.name,
        storyTitle: story.title,
      }
    );
  });
}

export { parseDiffStats, summarizeDiffError };

export default parseResults;
