/**
 * Builds a static Diffany demo under docs/public/demo from the engine-foh
 * export + Storybook/test fixtures (same placeholder PNGs as engine-foh stories).
 */
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const docsRoot = path.resolve(__dirname, '..');
const repoRoot = path.resolve(docsRoot, '..');
const engineFohOut = path.join(repoRoot, 'packages/engine-foh/out');
const fixtureImages = path.join(
  repoRoot,
  'packages/engine-foh/src/components/_fixtures/images',
);
const demoDir = path.join(docsRoot, 'public/demo');
const publicFixtures = path.join(docsRoot, 'public/fixtures');

const FIXTURE_PATHS = {
  actual: 'fixtures/actual.png',
  compact: 'fixtures/compact.png',
  diff: 'fixtures/diff.png',
  expected: 'fixtures/expected.png',
  legacy: 'fixtures/legacy.png',
};

const diffs = [
  {
    actual: FIXTURE_PATHS.actual,
    diff: FIXTURE_PATHS.diff,
    diffRatio: 0.01,
    error: 'Visual diff: 1,842 pixels changed',
    expected: FIXTURE_PATHS.expected,
    isError: false,
    label: 'Profile › Header',
    pixelsChanged: 1842,
    storyId: 'components-profile--header',
    storyName: 'Header',
    storyTitle: 'Components/Profile',
    type: 'changed',
  },
  {
    actual: FIXTURE_PATHS.compact,
    diff: null,
    error: null,
    expected: null,
    isError: false,
    label: 'Profile › Compact',
    storyId: 'components-profile--compact',
    storyName: 'Compact',
    storyTitle: 'Components/Profile',
    type: 'new',
  },
  {
    actual: null,
    diff: null,
    error: null,
    expected: FIXTURE_PATHS.legacy,
    isError: false,
    label: 'Profile › Legacy',
    storyId: 'components-profile--legacy',
    storyName: 'Legacy',
    storyTitle: 'Components/Profile',
    type: 'removed',
  },
];

const meta = {
  added: 1,
  branch: 'feature/report',
  changed: 1,
  errored: 0,
  generatedAt: '2026-12-06T17:42:00.000Z',
  passed: 8,
  removed: 1,
  total: 11,
};

const reportConfig = {
  defaultCollapsed: false,
  // Flat list keeps Added / Changed / Removed stacked for the README screenshot.
  groupByHierarchy: false,
};

function copyDirSync({ from, to }) {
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

function hasFohExport() {
  return fs.existsSync(path.join(engineFohOut, 'index.html'));
}

function ensureEngineFohBuild() {
  if (hasFohExport()) return;
  // Vercel wraps `next build` as docs' Next 16, which crashes engine-foh (Next 15).
  // The committed public/demo is used there instead.
  if (process.env.VERCEL) return;
  console.log('Building @vizstro/engine-foh for the demo report…');
  execSync('pnpm --filter @vizstro/engine-foh build', {
    cwd: repoRoot,
    stdio: 'inherit',
  });
}

const DEMO_ASSET_PREFIX = '/demo/report-next/';

function toInlineJson({ value }) {
  return JSON.stringify(value ?? null).replace(/</g, '\\u003c');
}

function rewriteNextAssetUrls({ content }) {
  return content
    .replaceAll('./_next/', DEMO_ASSET_PREFIX)
    .replaceAll('/_next/', DEMO_ASSET_PREFIX);
}

function rewriteTextFiles({ dir }) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      rewriteTextFiles({ dir: fullPath });
      continue;
    }
    if (!/\.(html|js|css|txt|json|map)$/.test(entry.name)) continue;
    const content = fs.readFileSync(fullPath, 'utf8');
    const next = rewriteNextAssetUrls({ content });
    if (next !== content) fs.writeFileSync(fullPath, next, 'utf8');
  }
}

/**
 * Next.js forbids a `_next` folder under `public/` (conflicts with the host
 * app). Nested Diffany exports must live under `/demo/report-next` instead.
 */
function relocateNextAssets({ reportDir }) {
  const from = path.join(reportDir, '_next');
  const to = path.join(reportDir, 'report-next');
  if (fs.existsSync(from)) {
    fs.rmSync(to, { force: true, recursive: true });
    fs.renameSync(from, to);
  }
  rewriteTextFiles({ dir: reportDir });
}

function hydrateIndexHtml({ reportDir }) {
  const indexPath = path.join(reportDir, 'index.html');
  if (!fs.existsSync(indexPath)) {
    throw new Error(`Missing demo index at ${indexPath}`);
  }

  const payload = { diffs, meta, reportConfig };
  const inlineScript = `<script>window.__VIZSTRO__=${toInlineJson({ value: payload })};</script>`;

  let html = fs.readFileSync(indexPath, 'utf8');
  if (!html.includes('window.__VIZSTRO__')) {
    html = html.includes('</head>')
      ? html.replace('</head>', `${inlineScript}</head>`)
      : `${inlineScript}${html}`;
  } else {
    html = html.replace(
      /window\.__VIZSTRO__=[\s\S]*?;<\/script>/,
      `window.__VIZSTRO__=${toInlineJson({ value: payload })};</script>`,
    );
  }

  fs.writeFileSync(indexPath, html, 'utf8');
}

function main() {
  ensureEngineFohBuild();

  if (hasFohExport()) {
    fs.rmSync(demoDir, { force: true, recursive: true });
    copyDirSync({ from: engineFohOut, to: demoDir });
  } else if (fs.existsSync(path.join(demoDir, 'index.html'))) {
    console.log('Using committed demo report (engine-foh export not built).');
  } else {
    throw new Error(
      'No Diffany demo: build @vizstro/engine-foh or commit docs/public/demo.',
    );
  }

  fs.mkdirSync(publicFixtures, { recursive: true });
  for (const name of ['actual.png', 'compact.png', 'diff.png', 'expected.png', 'legacy.png']) {
    fs.copyFileSync(path.join(fixtureImages, name), path.join(publicFixtures, name));
  }

  fs.writeFileSync(path.join(demoDir, 'diffs.json'), `${JSON.stringify(diffs, null, 2)}\n`);
  fs.writeFileSync(path.join(demoDir, 'report-meta.json'), `${JSON.stringify(meta, null, 2)}\n`);
  fs.writeFileSync(
    path.join(demoDir, 'report-config.json'),
    `${JSON.stringify(reportConfig, null, 2)}\n`,
  );

  relocateNextAssets({ reportDir: demoDir });
  hydrateIndexHtml({ reportDir: demoDir });
  console.log(`Demo report ready at ${path.relative(repoRoot, demoDir)}`);
}

main();
