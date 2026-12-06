/**
 * Captures a 1440×900 Diffany demo screenshot (Changed card on Slider,
 * plus Added and Removed) for the README and docs/public.
 */
import { createServer } from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const docsRoot = path.resolve(__dirname, '..');
const repoRoot = path.resolve(docsRoot, '..');
const publicRoot = path.join(docsRoot, 'public');
const demoIndex = path.join(publicRoot, 'demo/index.html');

const WIDTH = 1440;
const HEIGHT = 900;

function contentType({ filePath }) {
  if (filePath.endsWith('.html')) return 'text/html; charset=utf-8';
  if (filePath.endsWith('.js')) return 'application/javascript';
  if (filePath.endsWith('.css')) return 'text/css';
  if (filePath.endsWith('.png')) return 'image/png';
  if (filePath.endsWith('.json')) return 'application/json';
  if (filePath.endsWith('.txt')) return 'text/plain';
  if (filePath.endsWith('.woff2')) return 'font/woff2';
  return 'application/octet-stream';
}

function startStaticServer() {
  return new Promise((resolve, reject) => {
    const server = createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
      let relative = urlPath === '/' ? '/index.html' : urlPath;
      if (relative.endsWith('/')) relative = `${relative}index.html`;
      const filePath = path.join(publicRoot, relative);
      if (!filePath.startsWith(publicRoot) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      res.writeHead(200, { 'Content-Type': contentType({ filePath }) });
      fs.createReadStream(filePath).pipe(res);
    });

    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      if (!address || typeof address === 'string') {
        reject(new Error('Failed to bind screenshot server'));
        return;
      }
      resolve({ port: address.port, server });
    });
  });
}

async function expectSliderSelected({ sliderTab }) {
  const selected = await sliderTab.getAttribute('aria-selected');
  if (selected !== 'true') {
    throw new Error(`Expected Slider tab selected, got aria-selected=${selected}`);
  }
}

async function main() {
  if (!fs.existsSync(demoIndex)) {
    throw new Error('Demo missing. Run `node docs/scripts/generate-demo.mjs` first.');
  }

  const { port, server } = await startStaticServer();
  // Prefer the shared OS Playwright cache when the sandbox/local install is empty.
  if (!process.env.PLAYWRIGHT_BROWSERS_PATH) {
    const homeCache = path.join(
      process.env.HOME || '',
      'Library/Caches/ms-playwright',
    );
    if (process.platform === 'darwin' && fs.existsSync(homeCache)) {
      process.env.PLAYWRIGHT_BROWSERS_PATH = homeCache;
    }
  }
  const browser = await chromium.launch({ headless: true });

  try {
    const page = await browser.newPage({
      deviceScaleFactor: 1,
      viewport: { height: HEIGHT, width: WIDTH },
    });

    await page.goto(`http://127.0.0.1:${port}/demo/index.html`, { waitUntil: 'networkidle' });
    await page.getByText('Profile › Header').waitFor();

    // Compact chrome so Changed (slider) + Added + Removed fit in 1440×900.
    await page.addStyleTag({
      content: `
        .report-header { position: static !important; }
        .stat-grid { gap: 0.5rem !important; margin-bottom: 0.35rem !important; }
        .stat-card { padding: 0.5rem 0.75rem !important; }
        .diff-stage { max-height: 160px !important; }
        .diff-block { margin-bottom: 0.5rem !important; }
      `,
    });

    const changedCard = page.locator('.diff-block').filter({ hasText: 'Profile › Header' });
    const sliderTab = changedCard.getByRole('tab', { name: 'Slider' });
    await sliderTab.click();
    await expectSliderSelected({ sliderTab });
    const slider = changedCard.getByRole('slider');
    await slider.waitFor();
    await changedCard.scrollIntoViewIfNeeded();

    // Park the wipe on the Edit profile pill. The <img> fills the stage with
    // object-contain, so use the letterboxed bitmap, not the element box.
    const clickX = await slider.evaluate(node => {
      const img = node.querySelector('img[alt="Expected"]');
      if (!(img instanceof HTMLImageElement) || !img.naturalWidth) return null;
      const rect = node.getBoundingClientRect();
      const scale = Math.min(rect.width / img.naturalWidth, rect.height / img.naturalHeight);
      const displayedWidth = img.naturalWidth * scale;
      const offsetX = (rect.width - displayedWidth) / 2;
      return offsetX + displayedWidth * 0.76;
    });
    const sliderBox = await slider.boundingBox();
    if (clickX == null || !sliderBox) {
      throw new Error('Could not resolve slider click target on the fixture button');
    }
    await slider.click({
      position: {
        x: clickX,
        y: sliderBox.height / 2,
      },
    });
    const sliderValue = Number(await slider.getAttribute('aria-valuenow'));
    if (!Number.isFinite(sliderValue) || sliderValue < 52 || sliderValue > 80) {
      throw new Error(`Expected slider over the button, got aria-valuenow=${sliderValue}`);
    }

    // Keep header + stats, then pin scroll so Changed sits high with Added above and Removed below.
    await page.evaluate(() => {
      const changed = [...document.querySelectorAll('.diff-block')].find(node =>
        node.textContent?.includes('Profile › Header'),
      );
      if (!changed) return;
      const top = changed.getBoundingClientRect().top + window.scrollY - 220;
      window.scrollTo(0, Math.max(0, top));
    });

    const destDocs = path.join(publicRoot, 'diffany-report.png');
    const destGithub = path.join(repoRoot, '.github/diffany-report.png');
    fs.mkdirSync(path.dirname(destGithub), { recursive: true });

    await page.screenshot({
      path: destDocs,
      type: 'png',
      clip: { x: 0, y: 0, width: WIDTH, height: HEIGHT },
    });
    fs.copyFileSync(destDocs, destGithub);

    console.log(`Wrote ${path.relative(repoRoot, destDocs)}`);
    console.log(`Wrote ${path.relative(repoRoot, destGithub)}`);
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
