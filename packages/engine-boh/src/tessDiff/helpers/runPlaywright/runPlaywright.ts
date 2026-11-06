import { spawn, type ChildProcess } from 'child_process';
import fs from 'fs';
import bistroFormatter from '@vizstro/shared/dist/utils/bistroFormatter.js';
import type { DiffResult, PlaywrightArtifacts, StoryMeta } from '../../types/index.js';
import parseResults from '../parseResults/parseResults.js';

async function runPlaywright({
  artifacts,
  bistroMode,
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
  bistroMode: boolean;
  indexPath: string;
  projectRoot: string;
  resultsFile: string;
  serverMonitorIntervalMs: number;
  serverProc: ChildProcess;
  stories: StoryMeta[];
  storybookPort: number;
  update: boolean;
}): Promise<DiffResult[]> {
  console.log(
    bistroFormatter.middle({
      bistroMode,
      emoji: '🧪',
      message: 'Running visual regression tests...',
    }),
  );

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
    let suppressFailureDump = false;
    let stdoutBuffer = '';

    const serverExitListener = (code: number | null) => {
      serverExitedEarly = !testsFinished;
      serverExitCode = code;
    };

    serverProc.on('exit', serverExitListener);

    const serverMonitor = setInterval(() => {
      if (serverExitedEarly && !testsFinished) {
        clearInterval(serverMonitor);
        reject(
          new Error(
            `Storybook server exited during test execution (code ${serverExitCode ?? 'unknown'}).`,
          ),
        );
      }
    }, serverMonitorIntervalMs);

    const isProgressLine = ({ line }: { line: string }): boolean => {
      const trimmed = line.trim();
      if (!trimmed) return false;
      // Live per-test progress from the list reporter.
      if (/^[✓✔✘×]\s/.test(trimmed) || /^\d+\s+(passed|failed|flaky|skipped)/i.test(trimmed)) {
        return true;
      }
      if (/^Running \d+ tests?/i.test(trimmed)) return true;
      return false;
    };

    const isFailureDumpStart = ({ line }: { line: string }): boolean => {
      const trimmed = line.trim();
      return (
        /^\d+\)\s/.test(trimmed) ||
        /^Error:\s/i.test(trimmed) ||
        /^Call log:/i.test(trimmed) ||
        /^attachment #/i.test(trimmed) ||
        /^Error Context:/i.test(trimmed) ||
        /^Locator:/i.test(trimmed) ||
        /^Snapshot:/i.test(trimmed) ||
        /toHaveScreenshot/.test(trimmed) ||
        /^\d+\s+failed/i.test(trimmed)
      );
    };

    const forwardPlaywrightChunk = ({ chunk }: { chunk: string }): void => {
      if (process.env.DEBUG_VIZSTRO) {
        process.stdout.write(chunk);
        return;
      }

      stdoutBuffer += chunk;
      const lines = stdoutBuffer.split('\n');
      stdoutBuffer = lines.pop() ?? '';

      for (const line of lines) {
        if (isProgressLine({ line })) {
          suppressFailureDump = false;
          process.stdout.write(`${line}\n`);
          continue;
        }

        if (isFailureDumpStart({ line })) {
          suppressFailureDump = true;
          continue;
        }

        if (suppressFailureDump) continue;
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
    proc.stdout?.on('data', (data: string) => forwardPlaywrightChunk({ chunk: data }));
    proc.stderr?.setEncoding('utf8');
    proc.stderr?.on('data', (data: string) => {
      if (process.env.DEBUG_VIZSTRO) {
        process.stderr.write(data);
      }
    });

    proc.on('close', code => {
      testsFinished = true;
      clearInterval(serverMonitor);
      serverProc.off('exit', serverExitListener);

      try {
        // Screenshot mismatches exit non-zero; still parse and return results so the
        // CLI can report visual diffs instead of treating this as an engine crash.
        const parsedResults = parseResults({ reportPath: resultsFile, stories });

        if (code === 0 || update || fs.existsSync(resultsFile)) {
          resolve(parsedResults);
          return;
        }

        reject(new Error(`Playwright tests failed with exit code ${code}`));
      } catch (error) {
        reject(
          error instanceof Error ? error : new Error('Failed to parse Playwright JSON report.'),
        );
      }
    });

    proc.on('error', error => {
      clearInterval(serverMonitor);
      serverProc.off('exit', serverExitListener);
      reject(error);
    });
  });
}

export default runPlaywright;
