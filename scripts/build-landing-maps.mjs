// Renders the real map pictures used by the landing page, from the real master dataset and the real
// built-in style presets (apps/web/src/modules/style-editor/presets), in headless Chrome.
//
//   area-*.webp       the Dubai coast sample region, one picture per style: hero demo, the steps,
//                     and the bounding box vs polygon comparison all draw on top of these
//   showcase-*.webp   one place, the five presets, at the same camera, plus small thumbnails
//
// Nothing is drawn by hand: the pictures are the product's own map rendering. The landing page
// ships them as static, content-hashed images, so visitors download no tiles and need no WebGL.
//
// Usage:  pnpm build-landing-maps       (needs Google Chrome and data/master/master.pmtiles)
//         CHROME_PATH=/path/to/chrome pnpm build-landing-maps
// Output: apps/web/src/modules/landing/assets/maps/*.webp
//         apps/web/src/modules/landing/landing-maps.data.ts
// Re-run when the presets, the camera below or the master dataset change, then commit the output.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import fsp from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PMTiles } from 'pmtiles';
import puppeteer from 'puppeteer-core';

const root = path.resolve(fileURLToPath(import.meta.url), '../..');
const web = path.join(root, 'apps/web');
const landing = path.join(web, 'src/modules/landing');
const outDir = path.join(landing, 'assets/maps');
const presetsDir = path.join(web, 'src/modules/style-editor/presets');
const masterPath = process.env.MASTER_PMTILES ?? path.join(root, 'data/master/master.pmtiles');
const fontsDir = path.join(root, 'data/assets/fonts');

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].filter(Boolean);
const chrome = CHROME_CANDIDATES.find((p) => existsSync(p));
if (!chrome) throw new Error('Chrome not found. Set CHROME_PATH.');
if (!existsSync(masterPath)) throw new Error(`Master dataset not found at ${masterPath}`);

// ── Cameras ────────────────────────────────────────────────────────────────────────────────────

/** Normalized Web Mercator (0..1, y down) to lon/lat. */
const normToLonLat = (x, y) => {
  const n = Math.PI - 2 * Math.PI * y;
  return [x * 360 - 180, (Math.atan(0.5 * (Math.exp(n) - Math.exp(-n))) * 180) / Math.PI];
};

// The sample region fills 6 x 6 tiles of zoom 12: x 2673..2678, y 1749..1754 (see precision.data.ts).
// The camera is centred on that block, so the tile grid sits in the middle of the picture.
const GRID_Z = 12;
const GRID_CENTER_TILE = [2676, 1752];
const AREA = {
  center: normToLonLat(GRID_CENTER_TILE[0] / 2 ** GRID_Z, GRID_CENTER_TILE[1] / 2 ** GRID_Z),
  zoom: 10,
  width: 960,
  height: 960,
};
// Dubai Marina and Palm Jumeirah, a place with water, parks, roads and a dense building footprint.
const SHOWCASE = { center: [55.153, 25.1045], zoom: 12.2, width: 1280, height: 720, thumb: [240, 135] };

const PRESETS = [
  { id: 'dark', name: 'Dark' },
  { id: 'light', name: 'Light' },
  { id: 'streets', name: 'Streets' },
  { id: 'minimal', name: 'Minimal' },
  { id: 'outdoor', name: 'Outdoor' },
];
const AREA_PRESETS = ['dark', 'light', 'streets'];

// ── Local tile and glyph server ────────────────────────────────────────────────────────────────

const fh = await fsp.open(masterPath, 'r');
const pmtiles = new PMTiles({
  getKey: () => masterPath,
  async getBytes(offset, length) {
    const buffer = Buffer.allocUnsafe(length);
    const { bytesRead } = await fh.read(buffer, 0, length, offset);
    const view = buffer.subarray(0, bytesRead);
    return { data: view.buffer.slice(view.byteOffset, view.byteOffset + view.byteLength) };
  },
});
const header = await pmtiles.getHeader();
const metadata = (await pmtiles.getMetadata()) ?? {};

const maplibreDist = path.join(web, 'node_modules/maplibre-gl/dist');
const statics = {
  '/': [path.join(root, 'scripts/landing-maps/render.html'), 'text/html'],
  '/maplibre-gl.js': [path.join(maplibreDist, 'maplibre-gl.js'), 'text/javascript'],
  '/maplibre-gl.css': [path.join(maplibreDist, 'maplibre-gl.css'), 'text/css'],
};

let origin = '';
const server = createServer(async (req, res) => {
  const url = (req.url ?? '/').split('?')[0];
  try {
    if (statics[url]) {
      res.writeHead(200, { 'content-type': statics[url][1] }).end(readFileSync(statics[url][0]));
      return;
    }
    if (url === '/tiles.json') {
      res.writeHead(200, { 'content-type': 'application/json' }).end(
        JSON.stringify({
          tilejson: '3.0.0',
          scheme: 'xyz',
          tiles: [`${origin}/tiles/{z}/{x}/{y}.pbf`],
          vector_layers: metadata.vector_layers ?? [],
          minzoom: header.minZoom,
          maxzoom: header.maxZoom,
        }),
      );
      return;
    }
    const tile = url.match(/^\/tiles\/(\d+)\/(\d+)\/(\d+)\.pbf$/);
    if (tile) {
      const result = await pmtiles.getZxy(+tile[1], +tile[2], +tile[3]);
      if (!result) res.writeHead(204).end();
      else res.writeHead(200, { 'content-type': 'application/x-protobuf' }).end(Buffer.from(result.data));
      return;
    }
    const font = url.match(/^\/fonts\/([^/]+)\/(\d+-\d+)\.pbf$/);
    if (font) {
      const file = path.join(fontsDir, decodeURIComponent(font[1]), `${font[2]}.pbf`);
      if (!file.startsWith(fontsDir) || !existsSync(file)) res.writeHead(404).end();
      else res.writeHead(200, { 'content-type': 'application/x-protobuf' }).end(readFileSync(file));
      return;
    }
    res.writeHead(404).end();
  } catch (error) {
    console.error('server error', url, error.message);
    res.writeHead(500).end();
  }
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
origin = `http://127.0.0.1:${server.address().port}`;

const presetStyle = (id) => {
  const style = JSON.parse(readFileSync(path.join(presetsDir, `${id}.json`), 'utf8'));
  for (const source of Object.values(style.sources)) {
    if (typeof source.url === 'string' && source.url.startsWith('/')) source.url = `${origin}${source.url.replace('/api', '')}`;
  }
  if (style.glyphs) style.glyphs = `${origin}/fonts/{fontstack}/{range}.pbf`;
  return style;
};

// ── Render ─────────────────────────────────────────────────────────────────────────────────────

const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: true,
  defaultViewport: { width: 1400, height: 1000, deviceScaleFactor: 1 },
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--hide-scrollbars'],
});

const sizeKb = (b64) => `${(Buffer.byteLength(b64, 'base64') / 1024).toFixed(0)} KB`;
const write = (name, b64) => {
  writeFileSync(path.join(outDir, name), Buffer.from(b64, 'base64'));
  console.log(`  ${name}  ${sizeKb(b64)}`);
};

try {
  const page = await browser.newPage();
  page.on('console', (m) => console.log('  [page]', m.text()));
  page.on('pageerror', (e) => console.error('  [page error]', e.message));
  await page.goto(`${origin}/`, { waitUntil: 'load' });
  mkdirSync(outDir, { recursive: true });

  console.log('area pictures');
  for (const id of AREA_PRESETS) {
    const { image } = await page.evaluate(
      (args) => window.renderMap(args),
      { style: presetStyle(id), center: AREA.center, zoom: AREA.zoom, width: AREA.width, height: AREA.height, quality: 0.8 },
    );
    write(`area-${id}.webp`, image);
  }

  console.log('showcase pictures');
  for (const { id } of PRESETS) {
    const { image, thumb } = await page.evaluate(
      (args) => window.renderMap(args),
      { style: presetStyle(id), center: SHOWCASE.center, zoom: SHOWCASE.zoom, width: SHOWCASE.width, height: SHOWCASE.height, quality: 0.82, thumb: SHOWCASE.thumb },
    );
    write(`showcase-${id}.webp`, image);
    write(`showcase-${id}-thumb.webp`, thumb);
  }
} finally {
  await browser.close();
  server.close();
  await fh.close();
}

// ── Generated module ───────────────────────────────────────────────────────────────────────────

const names = (prefix, ids, suffix = '') => ids.map((id) => ({ id, ident: `${prefix}${id[0].toUpperCase()}${id.slice(1)}${suffix}` }));
const areaImports = names('area', AREA_PRESETS);
const showcaseImports = names('showcase', PRESETS.map((p) => p.id));
const thumbImports = names('showcase', PRESETS.map((p) => p.id), 'Thumb');
const importLine = (ident, file) => `import ${ident} from './assets/maps/${file}';`;

const source = `// Generated by scripts/build-landing-maps.mjs. Do not edit.
// Real renders of the master dataset with the built-in style presets. See that script for how.
${areaImports.map((a) => importLine(a.ident, `area-${a.id}.webp`)).join('\n')}
${showcaseImports.map((a) => importLine(a.ident, `showcase-${a.id}.webp`)).join('\n')}
${thumbImports.map((a, i) => importLine(a.ident, `showcase-${showcaseImports[i].id}-thumb.webp`)).join('\n')}

/** Camera of the area pictures: the sample region, centred on its 6 x 6 block of zoom-12 tiles. */
export const AREA_VIEW = ${JSON.stringify(AREA)} as const;

/** Camera shared by all showcase pictures: one place, five styles. */
export const SHOWCASE_VIEW = ${JSON.stringify({ center: SHOWCASE.center, zoom: SHOWCASE.zoom, width: SHOWCASE.width, height: SHOWCASE.height })} as const;

/** Style presets drawn in the area pictures. */
export const AREA_STYLE_IDS = ${JSON.stringify(AREA_PRESETS)} as const;
export type AreaStyleId = (typeof AREA_STYLE_IDS)[number];

export const AREA_IMAGES: Record<AreaStyleId, string> = {
${areaImports.map((a) => `  ${a.id}: ${a.ident},`).join('\n')}
};

/** Preset ids in the order of the editor's style picker, as rendered for the showcase. */
export const SHOWCASE_PRESETS = ${JSON.stringify(PRESETS)} as const;
export type ShowcasePresetId = (typeof SHOWCASE_PRESETS)[number]['id'];

export const SHOWCASE_IMAGES: Record<ShowcasePresetId, { full: string; thumb: string }> = {
${showcaseImports.map((a, i) => `  ${a.id}: { full: ${a.ident}, thumb: ${thumbImports[i].ident} },`).join('\n')}
};

/** Master dataset these pictures were rendered from. */
export const MAPS_SOURCE = ${JSON.stringify({ nativeMaxZoom: header.maxZoom, renderedAt: new Date().toISOString().slice(0, 10) })} as const;
`;
writeFileSync(path.join(landing, 'landing-maps.data.ts'), source);
console.log('landing-maps.data.ts written');
