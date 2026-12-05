// Renders brand assets from apps/web/public/logo.svg via headless Chrome.
// Usage: node scripts/render-logo.mjs
// Output: logo.png (root + public), apple-touch-icon.png, og.png
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const root = path.resolve(fileURLToPath(import.meta.url), '../..');
const publicDir = path.join(root, 'apps/web/public');
const svgPath = path.join(publicDir, 'logo.svg');
const svg = readFileSync(svgPath, 'utf8');

/** Pull the OfflineTiles outline paths so the OG card matches the in-app wordmark. */
const wordmarkSrc = readFileSync(path.join(root, 'apps/web/src/modules/landing/wordmark.ts'), 'utf8');
const offlinePath = wordmarkSrc.match(/offline:\s*'([^']+)'/)?.[1];
const tilesPath = wordmarkSrc.match(/tiles:\s*'([^']+)'/)?.[1];
if (!offlinePath || !tilesPath) throw new Error('Could not parse WORDMARK paths from wordmark.ts');

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].filter(Boolean);
const chrome = CHROME_CANDIDATES.find((p) => existsSync(p));
if (!chrome) throw new Error('Chrome not found. Set CHROME_PATH.');

const PINK = '#FF4DB8';
const VIOLET = '#A855F7';
const BG = '#070B12';
/** TILES / headline endings match logo violet. */
const TILES = VIOLET;

function logoHtml(size) {
  return svg.replace('<svg', `<svg width="${size}" height="${size}"`);
}

function wordmarkHtml(height) {
  const width = Math.round(height * (1437 / 104));
  return `<svg width="${width}" height="${height}" viewBox="8 -2 1437 104" aria-hidden="true">
    <path fill="#F2F5F9" d="${offlinePath}"/>
    <path fill="${TILES}" d="${tilesPath}"/>
  </svg>`;
}

/** Social card: same composition as before, updated pink/violet mark + wordmark. */
function ogHtml() {
  // Cut-diagram geometry (matches CutDiagram defaults, scaled for the card).
  const TILE = 52;
  const COLS = 9;
  const ROWS = 7;
  const W = COLS * TILE;
  const H = ROWS * TILE;
  const poly = [
    [118, 58],
    [302, 34],
    [424, 130],
    [398, 300],
    [236, 346],
    [70, 236],
  ].map(([x, y]) => [x * (TILE / 48), y * (TILE / 48)]);
  const polyD = poly.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('') + 'Z';
  const gridLines = [];
  for (let c = 0; c <= COLS; c++) gridLines.push(`M${c * TILE} 0V${H}`);
  for (let r = 0; r <= ROWS; r++) gridLines.push(`M0 ${r * TILE}H${W}`);
  const edgeTiles = [
    [2, 1],
    [3, 0],
    [4, 0],
    [5, 1],
    [6, 2],
    [7, 2],
    [7, 3],
    [7, 4],
    [6, 5],
    [5, 6],
    [4, 6],
    [3, 6],
    [2, 5],
    [1, 4],
    [1, 3],
    [1, 2],
  ];

  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@125,800&display=swap');
    * { box-sizing: border-box; }
    html, body { margin: 0; width: 1200px; height: 630px; overflow: hidden; }
    body {
      background: ${BG};
      color: #F2F5F9;
      font-family: 'Archivo', 'Arial Narrow', Arial, sans-serif;
      font-variation-settings: 'wdth' 125;
    }
    .card {
      position: relative;
      width: 1200px;
      height: 630px;
      padding: 56px 64px;
      background:
        linear-gradient(rgba(148,176,204,0.05) 1px, transparent 1px) 0 0 / 48px 48px,
        linear-gradient(90deg, rgba(148,176,204,0.05) 1px, transparent 1px) 0 0 / 48px 48px,
        radial-gradient(ellipse 55% 70% at 88% 55%, rgba(168,85,247,0.16), transparent 60%),
        radial-gradient(ellipse 40% 50% at 12% 80%, rgba(255,77,184,0.1), transparent 55%),
        ${BG};
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 16px;
    }
    .copy {
      position: absolute;
      left: 64px;
      top: 210px;
      max-width: 520px;
    }
    h1 {
      margin: 0;
      font-size: 64px;
      font-weight: 800;
      line-height: 1.05;
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }
    h1 .accent { color: ${VIOLET}; }
    .art {
      position: absolute;
      right: 48px;
      top: 50%;
      transform: translateY(-46%);
      width: 520px;
      height: 400px;
    }
    .art svg { display: block; width: 100%; height: 100%; overflow: visible; }
  </style>
</head>
<body>
  <div class="card" id="stage">
    <div class="brand">
      ${logoHtml(56)}
      ${wordmarkHtml(22)}
    </div>
    <div class="copy">
      <h1>Offline maps.<br/><span class="accent">Cut to shape.</span></h1>
    </div>
    <div class="art" aria-hidden="true">
      <svg viewBox="0 0 ${W} ${H}">
        <defs>
          <pattern id="checker" width="12" height="12" patternUnits="userSpaceOnUse">
            <path d="M0 0h6v6H0zM6 6h6v6H6z" fill="rgba(148,176,204,0.34)" opacity="0.5"/>
          </pattern>
          <clipPath id="clip"><path d="${polyD}"/></clipPath>
        </defs>
        <path d="${gridLines.join('')}" fill="none" stroke="rgba(148,176,204,0.16)" stroke-width="1"/>
        ${edgeTiles
          .map(
            ([c, r]) =>
              `<rect x="${c * TILE}" y="${r * TILE}" width="${TILE}" height="${TILE}" fill="url(#checker)" stroke="rgba(148,176,204,0.34)"/>`,
          )
          .join('')}
        <g clip-path="url(#clip)">
          <rect width="${W}" height="${H}" fill="#10263D"/>
          <path d="M${318 * (TILE / 48)} ${252 * (TILE / 48)}L${452 * (TILE / 48)} ${196 * (TILE / 48)}L${476 * (TILE / 48)} ${340 * (TILE / 48)}L${296 * (TILE / 48)} ${384 * (TILE / 48)}Z" fill="#081424"/>
          <g fill="none" stroke="${PINK}" opacity="0.55">
            <path d="M92 118L404 88M112 304L424 246" stroke-width="1" transform="scale(${TILE / 48})"/>
            <path d="M36 252L182 190L302 212L462 118M204 16L232 182L208 380" stroke-width="2.5" transform="scale(${TILE / 48})" opacity="0.85"/>
          </g>
          <path d="${gridLines.join('')}" fill="none" stroke="${BG}" stroke-width="1" opacity="0.7"/>
        </g>
        <path d="${polyD}" fill="none" stroke="${PINK}" stroke-width="2.5" stroke-linejoin="miter"/>
        ${poly
          .map(
            ([x, y]) =>
              `<rect x="${x - 5}" y="${y - 5}" width="10" height="10" fill="${BG}" stroke="${PINK}" stroke-width="2"/>`,
          )
          .join('')}
      </svg>
    </div>
  </div>
</body>
</html>`;
}

const server = createServer((req, res) => {
  const url = req.url?.split('?')[0] ?? '/';
  if (url === '/og') {
    res.writeHead(200, { 'content-type': 'text/html' }).end(ogHtml());
    return;
  }
  if (url === '/logo') {
    res
      .writeHead(200, { 'content-type': 'text/html' })
      .end(`<!doctype html><html><body style="margin:0;background:#050508">
<div id="stage" style="width:1254px;height:1254px;display:grid;place-items:center">${logoHtml(1050)}</div>
</body></html>`);
    return;
  }
  res.writeHead(404).end();
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const { port } = server.address();

const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: true,
  defaultViewport: { width: 1254, height: 1254, deviceScaleFactor: 1 },
  args: ['--hide-scrollbars'],
});

try {
  const page = await browser.newPage();

  // Square mark
  await page.goto(`http://127.0.0.1:${port}/logo`, { waitUntil: 'networkidle0' });
  const stage = await page.$('#stage');
  const logoBuf = await stage.screenshot({ type: 'png', omitBackground: false });
  writeFileSync(path.join(root, 'logo.png'), logoBuf);
  writeFileSync(path.join(publicDir, 'logo.png'), logoBuf);
  console.log(`logo.png  ${(logoBuf.length / 1024).toFixed(0)} KB`);

  // Apple touch icon
  await page.setViewport({ width: 180, height: 180, deviceScaleFactor: 1 });
  await page.setContent(`<!doctype html>
<html><body style="margin:0;background:${BG};width:180px;height:180px;display:grid;place-items:center">
${logoHtml(148)}
</body></html>`);
  const apple = await page.screenshot({ type: 'png' });
  writeFileSync(path.join(publicDir, 'apple-touch-icon.png'), apple);
  console.log(`apple-touch-icon.png  ${(apple.length / 1024).toFixed(0)} KB`);

  // Open Graph card 1200×630
  await page.setViewport({ width: 1200, height: 630, deviceScaleFactor: 1 });
  await page.goto(`http://127.0.0.1:${port}/og`, { waitUntil: 'networkidle0' });
  // Wait for Archivo so the headline isn’t a fallback face.
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  const og = await page.screenshot({ type: 'png' });
  writeFileSync(path.join(publicDir, 'og.png'), og);
  console.log(`og.png  ${(og.length / 1024).toFixed(0)} KB`);
} finally {
  await browser.close();
  server.close();
}
