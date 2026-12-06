import { spawn, type ChildProcess } from 'child_process';
import fs from 'fs';
import { colors, createProgressList } from '@vizstro/shared/dist/utils/stageRenderer.js';
import type { DiffResult, PlaywrightArtifacts, StoryMeta } from '../../types/index.js';
import parseResults from '../parseResults/parseResults.js';

const REPORTER_MARKER = '@@VIZ_TEST@@';

type ProgressOutcome = 'passed' | 'added' | 'changed' | 'removed' | 'errored';
type ReporterEvent = { duration?: number; outcome?: ProgressOutcome; title?: string };

function buildTitleMap({ stories }: { stories: StoryMeta[] }): Map<string, StoryMeta> {
  const titleMap = new Map<string, StoryMeta>();
  for (const story of stories) {
    const title = `${story.title || story.id} - ${story.name || story.id}`;
    titleMap.set(title, story);
  }
  return titleMap;
}

function storyLabel({ story, title }: { story?: StoryMeta; title?: string }): string {
  if (story?.title && story?.name) return `${story.title} › ${story.name}`;
  return story?.title || story?.name || story?.id || title || 'unknown story';
}

async function runPlaywright({
  artifacts,
  indexPath,
  projectRoot,
  resultsFile,
  serverMonitorIntervalMs,
  serverProc,
  stories,
  storybookPort,
  update,
}: {
  artifacts: PlaywrightArtifacts;
  indexPath: string;
  projectRoot: string;
  resultsFile: string;
  serverMonitorIntervalMs: number;
  serverProc: ChildProcess;
  stories: StoryMeta[];
  storybookPort: number;
  update: boolean;
}): Promise<DiffResult[]> {
  const titleMap = buildTitleMap({ stories });
  const progress = createProgressList({
    // Diffs frame non-matches as changes vs errors; capture has no comparison,
    // so a non-pass is simply a failed capture.
    framing: update
      ? { errorLabel: 'failed' }
      : {
          addedLabel: 'added',
          changeLabel: 'changed',
          errorLabel: 'errored',
          removedLabel: 'removed',
        },
    title: update ? 'Capturing baselines' : 'Comparing components',
    total: stories.length,
  });

  const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
  const args = [
    'playwright',
    'test',
    '--config',
    artifacts.configFile,
    update ? '--update-snapshots' : '--update-snapshots=none',
  ];

  return new Promise<DiffResult[]>((resolve, reject) => {
    let testsFinished = false;
    let serverExitedEarly = false;
    let serverExitCode: number | null = null;
    let stdoutBuffer = '';
    let capturedLogs = '';

    const serverExitListener = (code: number | null) => {
      serverExitedEarly = !testsFinished;
      serverExitCode = code;
    };

    serverProc.on('exit', serverExitListener);

    const serverMonitor = setInterval(() => {
      if (serverExitedEarly && !testsFinished) {
        clearInterval(serverMonitor);
        progress.done();
        reject(
          new Error(
            `Storybook server exited during test execution (code ${serverExitCode ?? 'unknown'}).`,
          ),
        );
      }
    }, serverMonitorIntervalMs);

    const handleReporterEvent = ({ event }: { event: ReporterEvent }): void => {
      const story = event.title ? titleMap.get(event.title) : undefined;
      progress.item({
        durationMs: event.duration,
        label: storyLabel({ story, title: event.title }),
        outcome: event.outcome ?? 'passed',
      });
    };

    const processChunk = ({ chunk }: { chunk: string }): void => {
      if (process.env.DEBUG_VIZSTRO) {
        process.stdout.write(chunk);
        return;
      }

      stdoutBuffer += chunk;
      const lines = stdoutBuffer.split('\n');
      stdoutBuffer = lines.pop() ?? '';

      for (const line of lines) {
        if (line.startsWith(REPORTER_MARKER)) {
          try {
            const event = JSON.parse(line.slice(REPORTER_MARKER.length)) as ReporterEvent;
            handleReporterEvent({ event });
          } catch {
            // Ignore malformed reporter lines.
          }
          continue;
        }
        // Everything else is raw Playwright output; keep it for logs-on-error.
        capturedLogs += `${line}\n`;
      }
    };

    const proc = spawn(npx, args, {
      cwd: projectRoot,
      env: {
        ...process.env,
        VIZSTRO_PROJECT_ROOT: projectRoot,
        VIZSTRO_STORY_INDEX_PATH: indexPath,
        VIZSTRO_STORYBOOK_PORT: String(storybookPort),
        VIZSTRO_UPDATE: update ? 'true' : 'false',
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    proc.stdout?.setEncoding('utf8');
    proc.stdout?.on('data', (data: string) => processChunk({ chunk: data }));
    proc.stderr?.setEncoding('utf8');
    proc.stderr?.on('data', (data: string) => {
      if (process.env.DEBUG_VIZSTRO) {
        process.stderr.write(data);
        return;
      }
      capturedLogs += data;
    });

    proc.on('close', code => {
      testsFinished = true;
      clearInterval(serverMonitor);
      serverProc.off('exit', serverExitListener);
      progress.done();

      try {
        // Screenshot mismatches exit non-zero; still parse and return results so the
        // CLI can report visual diffs instead of treating this as an engine crash.
        const parsedResults = parseResults({ reportPath: resultsFile, stories });

        if (code === 0 || update || fs.existsSync(resultsFile)) {
          resolve(parsedResults);
          return;
        }

        printCapturedLogs({ logs: capturedLogs });
        reject(new Error(`Playwright tests failed with exit code ${code}`));
      } catch (error) {
        printCapturedLogs({ logs: capturedLogs });
        reject(
          error instanceof Error ? error : new Error('Failed to parse Playwright JSON report.'),
        );
      }
    });

    proc.on('error', error => {
      clearInterval(serverMonitor);
      serverProc.off('exit', serverExitListener);
      progress.done();
      printCapturedLogs({ logs: capturedLogs });
      reject(error);
    });
  });
}

function printCapturedLogs({ logs }: { logs: string }): void {
  const trimmed = logs.trim();
  if (!trimmed) return;
  process.stdout.write(`\n${colors.dim('Detailed logs:')}\n`);
  process.stdout.write(`${trimmed}\n\n`);
}

export default runPlaywright;
