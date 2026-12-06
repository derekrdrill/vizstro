/**
 * Storybook-style fixture PNGs for the Diffany demo (expected / actual / diff
 * plus distinct added + removed surfaces).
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

const sharedCss = `
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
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
    border: 0;
    color: #fff;
    font-size: 13px;
    font-weight: 650;
    border-radius: 999px;
    padding: 10px 18px;
    cursor: default;
  }
  .btn-expected {
    background: #0ea5e9;
    box-shadow: 0 8px 16px rgba(14, 165, 233, 0.28);
  }
  .btn-actual {
    background: #f59e0b;
    box-shadow: 0 8px 16px rgba(245, 158, 11, 0.32);
  }
  .btn-diff {
    position: relative;
    background: #ff2ebd;
    color: #fff;
    box-shadow: 0 0 0 4px rgba(255, 46, 189, 0.35);
  }
  .chip {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    background: #fff;
    border: 1px solid #dbeafe;
    border-radius: 999px;
    padding: 8px 14px 8px 8px;
    box-shadow: 0 6px 18px rgba(14, 165, 233, 0.12);
  }
  .chip .avatar {
    width: 32px;
    height: 32px;
    font-size: 11px;
  }
  .chip-copy { display: flex; align-items: center; gap: 8px; }
  .chip-name { font-size: 13px; font-weight: 650; color: #0f172a; }
  .chip-status {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-size: 11px;
    font-weight: 650;
    color: #15803d;
    background: #dcfce7;
    border-radius: 999px;
    padding: 3px 8px;
  }
  .chip-dot {
    width: 6px;
    height: 6px;
    border-radius: 999px;
    background: #22c55e;
  }
  .legacy {
    display: flex;
    align-items: center;
    gap: 14px;
    width: 100%;
    max-width: 520px;
    background: #f7f7f4;
    border: 1px solid #c8c5bc;
    border-radius: 2px;
    padding: 14px 16px;
    box-shadow: 1px 1px 0 #ddd8cc;
  }
  .legacy-photo {
    width: 44px;
    height: 44px;
    border-radius: 2px;
    background: #7c8494;
    color: #fff;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.04em;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .legacy-kicker {
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: #8a867c;
  }
  .legacy-name {
    margin-top: 2px;
    font-size: 14px;
    font-weight: 650;
    color: #2f2e2b;
  }
  .legacy-btn {
    margin-left: auto;
    border: 1px solid #9a9588;
    background: #eceae3;
    color: #2f2e2b;
    font-size: 12px;
    font-weight: 600;
    border-radius: 2px;
    padding: 6px 11px;
    cursor: default;
  }
`;

function shell({ inner, width, height, background }) {
  return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <style>
      ${sharedCss}
      html, body {
        width: ${width}px;
        height: ${height}px;
        background: ${background};
      }
    </style>
  </head>
  <body>
    <div class="canvas">${inner}</div>
  </body>
</html>`;
}

const headerCard = ({ buttonClass }) => `<div class="card">
  <div class="avatar">JC</div>
  <div class="copy">
    <div class="name">Justin Case</div>
    <div class="meta">Product designer · justin@studio.app</div>
  </div>
  <button class="btn ${buttonClass}">Edit profile</button>
</div>`;

const variants = [
  {
    name: 'expected',
    width: 720,
    height: 280,
    background: '#e8eef4',
    inner: headerCard({ buttonClass: 'btn-expected' }),
  },
  {
    name: 'actual',
    width: 720,
    height: 280,
    background: '#e8eef4',
    inner: headerCard({ buttonClass: 'btn-actual' }),
  },
  {
    name: 'diff',
    width: 720,
    height: 280,
    background: '#e8eef4',
    inner: headerCard({ buttonClass: 'btn-diff' }),
  },
  {
    name: 'compact',
    width: 720,
    height: 160,
    background: '#e8f4ff',
    inner: `<div class="chip">
      <div class="avatar">JC</div>
      <div class="chip-copy">
        <span class="chip-name">Justin Case</span>
        <span class="chip-status"><span class="chip-dot"></span>Online</span>
      </div>
    </div>`,
  },
  {
    name: 'legacy',
    width: 720,
    height: 220,
    background: '#ece9e2',
    inner: `<div class="legacy">
      <div class="legacy-photo">JC</div>
      <div class="copy">
        <div class="legacy-kicker">User record</div>
        <div class="legacy-name">Case, Justin — Designer</div>
      </div>
      <button class="legacy-btn">View</button>
    </div>`,
  },
];

async function main() {
  if (!process.env.PLAYWRIGHT_BROWSERS_PATH && process.platform === 'darwin') {
    const homeCache = path.join(process.env.HOME || '', 'Library/Caches/ms-playwright');
    if (fs.existsSync(homeCache)) process.env.PLAYWRIGHT_BROWSERS_PATH = homeCache;
  }

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ deviceScaleFactor: 2 });

  fs.mkdirSync(destFoh, { recursive: true });
  fs.mkdirSync(destDocs, { recursive: true });

  for (const variant of variants) {
    await page.setViewportSize({ height: variant.height, width: variant.width });
    await page.setContent(
      shell({
        background: variant.background,
        height: variant.height,
        inner: variant.inner,
        width: variant.width,
      }),
      { waitUntil: 'networkidle' },
    );
    const file = `${variant.name}.png`;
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
