import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { getBistroMode } from '@vizstro/core/dist/chefVizConfig.js';
import bistroFormatter from '@vizstro/shared/dist/utils/bistroFormatter.js';
import copyReportApp from './copyReportApp.js';

const REPORT_PORT = 4177;

async function report(): Promise<void> {
  const projectRoot = process.cwd();
  const bistroMode = getBistroMode({ projectRoot });
  const reportDir = path.join(projectRoot, 'vizstro', 'report');
  const diffsPath = path.join(reportDir, 'diffs.json');

  try {
    if (!fs.existsSync(diffsPath)) {
      throw new Error(
        'No report data found. Run "viz diff" first so Vizstro can generate vizstro/report/diffs.json.',
      );
    }

    console.log(
      bistroFormatter.start({
        bistroMode,
        character: 'diffany',
        message: "Opening the expo floor for tonight's visual findings...",
      }),
    );

    copyReportApp({ projectRoot });

    const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
    const serverProc = spawn(
      npx,
      ['http-server', reportDir, '-p', String(REPORT_PORT), '-c-1', '--silent'],
      {
        cwd: projectRoot,
        stdio: 'ignore',
      },
    );

    const reportUrl = `http://localhost:${REPORT_PORT}`;

    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => resolve(), 800);
      serverProc.once('error', error => {
        clearTimeout(timeout);
        reject(error);
      });
      serverProc.once('exit', code => {
        clearTimeout(timeout);
        if (code !== null && code !== 0) {
          reject(new Error(`Report server exited early (code ${code})`));
        }
      });
    });

    const openCommand =
      process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'start' : 'xdg-open';
    spawn(openCommand, [reportUrl], {
      detached: true,
      shell: process.platform === 'win32',
      stdio: 'ignore',
    }).unref();

    console.log(
      bistroFormatter.end({
        bistroMode,
        character: 'diffany',
        message: `Report ready at ${reportUrl} (Ctrl+C to stop)`,
      }),
    );

    const keepAlive = () => {
      // Keep the CLI process alive while the static server runs.
    };
    setInterval(keepAlive, 60_000);

    const shutdown = () => {
      try {
        serverProc.kill();
      } catch {
        // Ignore cleanup issues.
      }
      process.exit(0);
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (error) {
    console.error(
      bistroFormatter.error({
        bistroMode,
        character: 'diffany',
        message: error instanceof Error ? error.message : String(error),
      }),
    );
    process.exit(1);
  }
}

export default report;
