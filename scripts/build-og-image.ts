/**
 * Renders the social preview (apps/web/public/og.png, 1200 x 630) from the same real data the landing
 * page uses: the Dubai coast render, the sample polygon, the zoom-12 tiles it keeps and the size of
 * the real sample export. Nothing is invented: if you regenerate the samples, re-run this.
 *
 * Usage:  pnpm build-og-image     (needs Google Chrome and network access for the web font)
 *         CHROME_PATH=/path/to/chrome pnpm build-og-image
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import {
  EXPORT_TOTALS,
  GRID_POLYGON_TILES,
  GRID_ZOOM,
  PRECISION_ZOOMS,
  REGION_POLYGON,
} from '../apps/web/src/modules/landing/precision.data.ts';

const root = path.resolve(fileURLToPath(import.meta.url), '../..');
const landing = path.join(root, 'apps/web/src/modules/landing');
const chrome = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].find((p): p is string => Boolean(p) && existsSync(p as string));
if (!chrome) throw new Error('Chrome not found. Set CHROME_PATH.');

const generated = readFileSync(path.join(landing, 'landing-maps.data.ts'), 'utf8');
const viewJson = /export const AREA_VIEW = (\{.*?\}) as const;/.exec(generated)?.[1];
if (!viewJson) throw new Error('AREA_VIEW not found in landing-maps.data.ts. Run pnpm build-landing-maps.');
const view = JSON.parse(viewJson) as { center: [number, number]; zoom: number; width: number; height: number };

// Web Mercator in the same convention as MapLibre (512 px world at zoom 0), as in landing/geo.ts.
const toNorm = ([lon, lat]: readonly [number, number]): [number, number] => {
  const phi = (Math.min(85.05112877980659, Math.max(-85.05112877980659, lat)) * Math.PI) / 180;
  return [(lon + 180) / 360, (1 - Math.log(Math.tan(phi) + 1 / Math.cos(phi)) / Math.PI) / 2];
};
const [cx, cy] = toNorm(view.center);
const world = 512 * 2 ** view.zoom;
const project = (p: readonly [number, number]): [number, number] => {
  const [x, y] = toNorm(p);
  return [(x - cx) * world + view.width / 2, (y - cy) * world + view.height / 2];
};
const corner = (x: number, y: number): [number, number] => [
  (x / 2 ** GRID_ZOOM - cx) * world + view.width / 2,
  (y / 2 ** GRID_ZOOM - cy) * world + view.height / 2,
];
const [ox, oy] = corner(0, 0);
const tilePx = corner(1, 0)[0] - ox;
const polygon = REGION_POLYGON.map((p) => project(p));
const polygonPath = `M${polygon.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`;
const tiles = GRID_POLYGON_TILES.map(([x, y]) => corner(x, y));

const image = readFileSync(path.join(landing, 'assets/maps/area-streets.webp')).toString('base64');
const MB = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;
const raster = EXPORT_TOTALS.raster;

// Crop the picture to a square around the polygon so it fills the frame.
const xs = polygon.map((p) => p[0]);
const ys = polygon.map((p) => p[1]);
const size = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(Math.max(...ys) - Math.min(...ys))) * 1.1;
const crop = {
  x: (Math.min(...xs) + Math.max(...xs)) / 2 - size / 2,
  y: (Math.min(...ys) + Math.max(...ys)) / 2 - size / 2,
  size,
};

const html = `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&family=JetBrains+Mono:wght@400..700&display=swap" rel="stylesheet">
<style>
  * { box-sizing: border-box; margin: 0; }
  body { width: 1200px; height: 630px; background: #070b12; color: #f2f5f9; font-family: 'Archivo', sans-serif; position: relative; overflow: hidden; }
  .grid { position: absolute; inset: 0; background-image: linear-gradient(rgba(148,176,204,.08) 1px, transparent 1px), linear-gradient(90deg, rgba(148,176,204,.08) 1px, transparent 1px); background-size: 60px 60px; }
  .copy { position: absolute; left: 64px; top: 64px; width: 560px; }
  .kicker { display: flex; gap: 10px; align-items: center; font: 500 18px 'JetBrains Mono', monospace; letter-spacing: .18em; color: #4FD1FF; text-transform: uppercase; }
  .kicker i { width: 12px; height: 12px; background: #4FD1FF; }
  h1 { margin-top: 28px; font-weight: 800; font-stretch: 125%; font-size: 54px; line-height: 1.04; text-transform: uppercase; }
  h1 em { font-style: normal; color: #ff85b3; }
  p { margin-top: 24px; font-size: 24px; line-height: 1.4; color: #A3B3C6; }
  .brand { position: absolute; left: 64px; bottom: 56px; font: 800 30px 'Archivo'; font-stretch: 125%; letter-spacing: 0; text-transform: uppercase; }
  .brand b { color: #ff85b3; }
  .map { position: absolute; right: 56px; top: 56px; width: 518px; height: 518px; border: 2px solid rgba(148,176,204,.4); overflow: hidden; background: #0C121C; }
  .map svg { display: block; width: 100%; height: 100%; }
  .chip { position: absolute; right: 80px; bottom: 80px; padding: 14px 18px; background: rgba(7,11,18,.92); border: 1px solid rgba(148,176,204,.5); font: 600 20px 'JetBrains Mono', monospace; }
  .chip small { display: block; margin-top: 6px; font-weight: 400; font-size: 16px; color: #A3B3C6; }
</style></head><body>
<div class="grid"></div>
<div class="copy">
  <div class="kicker"><i></i>Online MBTiles generator</div>
  <h1>Raster &amp; vector MBTiles, <em>cut to your polygon</em></h1>
  <p>Select an area. Pick a style. Download one file for offline use.</p>
</div>
<div class="brand">Offline<b>Tiles</b></div>
<div class="map">
  <svg viewBox="${crop.x} ${crop.y} ${crop.size} ${crop.size}">
    <image href="data:image/webp;base64,${image}" width="${view.width}" height="${view.height}"/>
    ${tiles
      .map(
        ([x, y]) =>
          `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${tilePx}" height="${tilePx}" fill="#4FD1FF" fill-opacity=".16" stroke="#4FD1FF" stroke-width="2.5"/>`,
      )
      .join('')}
    <path d="${polygonPath}" fill="#ff85b3" fill-opacity=".12" stroke="#ff85b3" stroke-width="7" stroke-linejoin="round"/>
  </svg>
</div>
<div class="chip">map.mbtiles<small>${MB(raster.polygonBytes)} · ${raster.polygonTiles} tiles · z${PRECISION_ZOOMS.min}–${PRECISION_ZOOMS.max}</small></div>
</body></html>`;

const browser = await puppeteer.launch({ executablePath: chrome, headless: true });
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1200, height: 630, deviceScaleFactor: 1 });
  await page.setContent(html, { waitUntil: 'load' });
  await page.evaluate('document.fonts.ready.then(() => true)');
  const png = await page.screenshot({ type: 'png' });
  const out = path.join(root, 'apps/web/public/og.png');
  writeFileSync(out, png);
  console.log(`og.png  ${(png.length / 1024).toFixed(0)} KB`);
} finally {
  await browser.close();
}
