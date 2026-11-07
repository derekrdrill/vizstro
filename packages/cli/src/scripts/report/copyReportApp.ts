import fs from 'fs';
import { createRequire } from 'module';
import path from 'path';

const require = createRequire(import.meta.url);

const INDEX_HTML = 'index.html';
const DATA_FILES = {
  diffs: 'diffs.json',
  meta: 'report-meta.json',
  reportConfig: 'report-config.json',
} as const;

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

function readJsonIfExists({ filePath }: { filePath: string }): unknown {
  if (!fs.existsSync(filePath)) return null;
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return null;
  }
}

/**
 * Escapes a JSON string for safe embedding inside an inline <script> so a
 * "</script>" or stray "<" in the data can never break out of the tag.
 */
function toInlineJson({ value }: { value: unknown }): string {
  return JSON.stringify(value ?? null).replace(/</g, '\\u003c');
}

/**
 * Makes the static export self-contained and path-independent:
 * - inlines diffs/meta/report-config as `window.__VIZSTRO__` so the report
 *   needs no `fetch` (works when served AND when opened directly as a file).
 * - rewrites absolute `/_next/` asset URLs to relative `./_next/` so assets
 *   resolve whether the report is served from root, a subpath, or `file://`.
 */
function hydrateIndexHtml({ reportDir }: { reportDir: string }): void {
  const indexPath = path.join(reportDir, INDEX_HTML);
  if (!fs.existsSync(indexPath)) return;

  const payload = {
    diffs: readJsonIfExists({ filePath: path.join(reportDir, DATA_FILES.diffs) }) ?? [],
    meta: readJsonIfExists({ filePath: path.join(reportDir, DATA_FILES.meta) }),
    reportConfig: readJsonIfExists({ filePath: path.join(reportDir, DATA_FILES.reportConfig) }),
  };

  const inlineScript = `<script>window.__VIZSTRO__=${toInlineJson({ value: payload })};</script>`;

  let html = fs.readFileSync(indexPath, 'utf8');

  // Relative asset paths — safe for served-from-root too (`./_next` === `/_next`).
  html = html.replace(/"\/_next\//g, '"./_next/');

  // Inject the data before any app script runs (end of <head>).
  html = html.includes('</head>')
    ? html.replace('</head>', `${inlineScript}</head>`)
    : `${inlineScript}${html}`;

  fs.writeFileSync(indexPath, html, 'utf8');
}

/**
 * Copies the built Diffany static export into the project's report folder,
 * preserving diffs.json and staged test-results images, then hydrates the HTML
 * so it renders without a data fetch and from any location.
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

  const preserved = new Set([
    DATA_FILES.diffs,
    DATA_FILES.meta,
    DATA_FILES.reportConfig,
    'test-results',
  ]);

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

  hydrateIndexHtml({ reportDir });

  return reportDir;
}

export default copyReportApp;
