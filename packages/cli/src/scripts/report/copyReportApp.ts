import fs from 'fs';
import { createRequire } from 'module';
import path from 'path';

const require = createRequire(import.meta.url);

function copyDirSync({ from, to }: { from: string; to: string }): void {
  fs.mkdirSync(to, { recursive: true });

  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const sourcePath = path.join(from, entry.name);
    const destinationPath = path.join(to, entry.name);

    if (entry.isDirectory()) {
      copyDirSync({ from: sourcePath, to: destinationPath });
      continue;
    }

    fs.copyFileSync(sourcePath, destinationPath);
  }
}

function resolveReportAppOut(): string {
  const packageJsonPath = require.resolve('@vizstro/engine-foh/package.json');
  return path.join(path.dirname(packageJsonPath), 'out');
}

/**
 * Copies the built Diffany static export into the project's report folder,
 * preserving diffs.json and staged test-results images.
 */
function copyReportApp({ projectRoot = process.cwd() }: { projectRoot?: string }): string {
  const reportDir = path.join(projectRoot, 'vizstro', 'report');
  const reportAppOut = resolveReportAppOut();

  if (!fs.existsSync(reportAppOut)) {
    throw new Error(
      `Report app not found at ${reportAppOut}. Run "pnpm --filter @vizstro/engine-foh build" first.`,
    );
  }

  fs.mkdirSync(reportDir, { recursive: true });

  const preserved = new Set(['diffs.json', 'test-results']);

  for (const entry of fs.readdirSync(reportAppOut, { withFileTypes: true })) {
    if (preserved.has(entry.name)) continue;

    const sourcePath = path.join(reportAppOut, entry.name);
    const destinationPath = path.join(reportDir, entry.name);

    if (entry.isDirectory()) {
      if (fs.existsSync(destinationPath)) {
        fs.rmSync(destinationPath, { force: true, recursive: true });
      }
      copyDirSync({ from: sourcePath, to: destinationPath });
      continue;
    }

    fs.copyFileSync(sourcePath, destinationPath);
  }

  return reportDir;
}

export default copyReportApp;
