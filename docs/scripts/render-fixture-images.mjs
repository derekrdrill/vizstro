/**
 * Storybook-style fixture PNGs for the Diffany demo (expected / actual / diff).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../..');
const destFoh = path.join(
  repoRoot,
  'packages/engine-foh/src/components/_fixtures/images',
);
const destDocs = path.join(repoRoot, 'docs/public/fixtures');

const WIDTH = 720;
const HEIGHT = 280;

const shell = ({ inner }) => `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <style>
      * { box-sizing: border-box; }
      html, body {
        margin: 0;
        width: ${WIDTH}px;
        height: ${HEIGHT}px;
        background: #e8eef4;
        font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif;
      }
      .canvas {
        width: 100%;
        height: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 32px;
      }
      .card {
        display: flex;
        align-items: center;
        gap: 16px;
        width: 100%;
        max-width: 560px;
        background: #fff;
        border: 1px solid #e2e8f0;
        border-radius: 16px;
        padding: 20px 22px;
        box-shadow: 0 10px 30px rgba(15, 23, 42, 0.08);
      }
      .avatar {
        width: 48px;
        height: 48px;
        border-radius: 999px;
        background: linear-gradient(135deg, #38bdf8, #6366f1);
        color: #fff;
        font-weight: 700;
        font-size: 15px;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .copy { flex: 1; min-width: 0; }
      .name { font-size: 16px; font-weight: 650; color: #0f172a; }
      .meta { margin-top: 3px; font-size: 13px; color: #64748b; }
      .btn {
        flex-shrink: 0;
        border: 1px solid #cbd5e1;
        background: #fff;
        color: #0f172a;
        font-size: 13px;
        font-weight: 600;
        border-radius: 8px;
        padding: 8px 14px;
        cursor: default;
      }
      .btn-actual {
        border-color: transparent;
        background: #2563eb;
        color: #fff;
        padding: 10px 18px;
        border-radius: 999px;
        box-shadow: 0 8px 16px rgba(37, 99, 235, 0.28);
      }
      .btn-diff {
        position: relative;
        border-color: transparent;
        background: #2563eb;
        color: #fff;
        padding: 10px 18px;
        border-radius: 999px;
        outline: 3px solid #ff3cac;
        box-shadow: 0 0 0 6px rgba(255, 60, 172, 0.35);
      }
      .btn-diff::after {
        content: "";
        position: absolute;
        inset: -4px;
        border-radius: 999px;
        background: rgba(255, 60, 172, 0.28);
        pointer-events: none;
      }
    </style>
  </head>
  <body>
    <div class="canvas">${inner}</div>
  </body>
</html>`;

const variants = {
  expected: shell({
    inner: `<div class="card">
        <div class="avatar">JC</div>
      <div class="copy">
        <div class="name">Justin Case</div>
        <div class="meta">Product designer · justin@studio.app</div>
      </div>
      <button class="btn">Edit profile</button>
    </div>`,
  }),
  actual: shell({
    inner: `<div class="card">
        <div class="avatar">JC</div>
      <div class="copy">
        <div class="name">Justin Case</div>
        <div class="meta">Product designer · justin@studio.app</div>
      </div>
      <button class="btn btn-actual">Edit profile</button>
    </div>`,
  }),
  diff: shell({
    inner: `<div class="card">
        <div class="avatar">JC</div>
      <div class="copy">
        <div class="name">Justin Case</div>
        <div class="meta">Product designer · justin@studio.app</div>
      </div>
      <button class="btn btn-diff">Edit profile</button>
    </div>`,
  }),
};

async function main() {
  if (!process.env.PLAYWRIGHT_BROWSERS_PATH && process.platform === 'darwin') {
    const homeCache = path.join(process.env.HOME || '', 'Library/Caches/ms-playwright');
    if (fs.existsSync(homeCache)) process.env.PLAYWRIGHT_BROWSERS_PATH = homeCache;
  }

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({
    deviceScaleFactor: 2,
    viewport: { height: HEIGHT, width: WIDTH },
  });

  fs.mkdirSync(destFoh, { recursive: true });
  fs.mkdirSync(destDocs, { recursive: true });

  for (const [name, html] of Object.entries(variants)) {
    await page.setContent(html, { waitUntil: 'networkidle' });
    const file = `${name}.png`;
    await page.screenshot({ path: path.join(destFoh, file), type: 'png' });
    fs.copyFileSync(path.join(destFoh, file), path.join(destDocs, file));
    console.log(`Wrote ${file}`);
  }

  await browser.close();
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
