/**
 * Generates the sample datasets offered on the landing page.
 *
 * It runs the same Rust generator and raster renderer as a normal export, against the live master
 * dataset, so a sample is a true product output. Then it reads every number shown on the landing
 * page (size, zoom range, tile count, format, layers) back out of the finished MBTiles file and
 * writes them to <DATA_DIR>/samples/manifest.json. Nothing in the manifest is typed in by hand.
 *
 * Usage:  pnpm build-samples            (needs the master dataset, `pnpm build:rust`, node_modules)
 *         pnpm build-samples --force    (regenerate files that already exist)
 * Output: <DATA_DIR>/samples/<id>/<file>.mbtiles and <DATA_DIR>/samples/manifest.json
 *
 * The API serves them from /api/samples (apps/server/src/modules/samples). They are never stored
 * in git: run this on the server after `pnpm init-map`, see DEPLOYMENT.md.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import readline from 'node:readline';
import { DatabaseSync } from 'node:sqlite';
import {
  bboxToPolygon,
  geometryBounds,
  SampleManifestSchema,
  type MapLibreStyle,
  type Polygon,
  type SampleDataset,
  type TileContent,
} from '../packages/contracts/src/index.ts';
import { getConfig, REPO_ROOT } from '../apps/server/src/config/config.ts';
import { flagBool, log, parseArgs } from './lib/cli.ts';

interface SampleDefinition {
  id: string;
  content: TileContent;
  area: string;
  minZoom: number;
  maxZoom: number;
  geometry: Polygon;
  /** Raster only. */
  preset?: { file: string; name: string };
  tileSize?: 256 | 512;
}

/**
 * A polygon along the Dubai coast, from Jebel Ali past Palm Jumeirah and Dubai Marina to the Creek.
 * It is deliberately not a rectangle: the tiles outside it are left out of the file.
 */
const DUBAI_COAST: Polygon = {
  type: 'Polygon',
  coordinates: [
    [
      [54.98, 25.05],
      [55.1, 25.16],
      [55.24, 25.28],
      [55.36, 25.37],
      [55.44, 25.3],
      [55.33, 25.17],
      [55.2, 25.03],
      [55.07, 24.93],
      [54.99, 24.96],
      [54.98, 25.05],
    ],
  ],
};

const AREA = 'Dubai coast, UAE';
const ZOOMS = { minZoom: 6, maxZoom: 12 } as const;

const SAMPLES: SampleDefinition[] = [
  {
    id: 'dubai-coast-raster',
    content: 'raster',
    area: AREA,
    ...ZOOMS,
    geometry: DUBAI_COAST,
    preset: { file: 'streets.json', name: 'Streets' },
    tileSize: 512,
  },
  { id: 'dubai-coast-vector', content: 'vector', area: AREA, ...ZOOMS, geometry: DUBAI_COAST },
];

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const GZIP_MAGIC = Buffer.from([0x1f, 0x8b]);

const { flags } = parseArgs(process.argv.slice(2));
const force = flagBool(flags, 'force');
const config = getConfig();
const samplesDir = path.join(config.dataDir, 'samples');

async function readDatasetVersion(): Promise<string | null> {
  try {
    const manifest = JSON.parse(await fsp.readFile(config.datasetManifest, 'utf8')) as { version?: string };
    return manifest.version ?? null;
  } catch {
    return null;
  }
}

async function runGenerator(request: object, workDir: string): Promise<{ tiles: number; bytes: number }> {
  const requestFile = path.join(workDir, 'request.json');
  await fsp.writeFile(requestFile, JSON.stringify(request));
  const child = spawn(config.generatorBinary, ['generate', requestFile], { stdio: ['ignore', 'pipe', 'pipe'] });
  child.stderr.on('data', (chunk: Buffer) => process.stderr.write(chunk));

  let completed: { tiles: number; bytes: number } | null = null;
  let failure: string | null = null;
  const lines = readline.createInterface({ input: child.stdout });
  lines.on('line', (line) => {
    try {
      const msg = JSON.parse(line) as { type: string; tiles?: number; bytes?: number; message?: string; completed?: number; total?: number };
      if (msg.type === 'progress' && msg.completed && msg.total && msg.completed % 20 === 0) {
        log.info(`  ${msg.completed}/${msg.total} tiles`);
      }
      if (msg.type === 'completed') completed = { tiles: msg.tiles ?? 0, bytes: msg.bytes ?? 0 };
      if (msg.type === 'failed') failure = msg.message ?? 'generator failed';
    } catch {
      // not a protocol line
    }
  });
  const code = await new Promise<number | null>((resolve) => child.on('close', resolve));
  if (code !== 0 || !completed) throw new Error(failure ?? `generator exited with code ${code}`);
  return completed;
}

function describeFile(file: string, def: SampleDefinition): Omit<SampleDataset, 'id' | 'content' | 'area' | 'styleName' | 'geometry' | 'filename' | 'file' | 'generatedAt' | 'datasetVersion' | 'bytes'> {
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    const meta = new Map(
      (db.prepare('SELECT name, value FROM metadata').all() as Array<{ name: string; value: string }>).map((r) => [r.name, r.value]),
    );
    const count = (db.prepare('SELECT COUNT(*) AS n FROM tiles').get() as { n: number }).n;
    const zooms = db.prepare('SELECT MIN(zoom_level) AS lo, MAX(zoom_level) AS hi FROM tiles').get() as { lo: number; hi: number };
    const format = meta.get('format');
    const expectedFormat = def.content === 'raster' ? 'png' : 'pbf';
    if (format !== expectedFormat) throw new Error(`${file}: format is "${format}", expected "${expectedFormat}"`);

    // Check what is really inside the tile blobs, not only what the metadata claims.
    const sample = db.prepare('SELECT tile_data FROM tiles ORDER BY zoom_level DESC LIMIT 1').get() as { tile_data: Uint8Array };
    const head = Buffer.from(sample.tile_data).subarray(0, 8);
    if (def.content === 'raster' && !head.equals(PNG_SIGNATURE)) throw new Error(`${file}: raster tiles are not PNG`);
    if (def.content === 'vector' && !head.subarray(0, 2).equals(GZIP_MAGIC)) throw new Error(`${file}: vector tiles are not gzip-compressed`);

    let vectorLayers: string[] | null = null;
    if (def.content === 'vector') {
      const json = JSON.parse(meta.get('json') ?? '{}') as { vector_layers?: Array<{ id: string }> };
      vectorLayers = (json.vector_layers ?? []).map((l) => l.id);
    }
    const tileSize = def.content === 'raster' ? Number(meta.get('tile_size') ?? def.tileSize ?? 512) : null;
    if (tileSize !== null && tileSize !== 256 && tileSize !== 512) throw new Error(`${file}: unexpected tile size ${tileSize}`);

    return {
      minZoom: zooms.lo,
      maxZoom: zooms.hi,
      bounds: geometryBounds(def.geometry),
      tileCount: count,
      format: expectedFormat,
      tileSize: tileSize as 256 | 512 | null,
      tileCompression: def.content === 'vector' ? 'gzip' : null,
      vectorLayers,
    };
  } finally {
    db.close();
  }
}

async function generateFile(def: SampleDefinition, output: string): Promise<void> {
  const dir = path.dirname(output);
  await fsp.rm(dir, { recursive: true, force: true });
  await fsp.mkdir(dir, { recursive: true });
  const style: MapLibreStyle | null = def.preset
    ? (JSON.parse(await fsp.readFile(path.join(REPO_ROOT, 'apps/web/src/modules/style-editor/presets', def.preset.file), 'utf8')) as MapLibreStyle)
    : null;
  const isRaster = def.content === 'raster';
  const result = await runGenerator(
    {
      protocolVersion: 1,
      jobId: `sample-${def.id}`,
      source: { type: 'pmtiles', path: config.masterPmtiles },
      selection: { geometry: def.geometry, minZoom: def.minZoom, maxZoom: def.maxZoom },
      output: {
        content: def.content,
        container: 'mbtiles',
        path: output,
        rasterFormat: isRaster ? 'png' : undefined,
        tileSize: isRaster ? (def.tileSize ?? 512) : undefined,
        metadata: {
          name: `OfflineTiles sample: ${def.area}`,
          description: `${def.area} ${def.content} sample (z${def.minZoom}-${def.maxZoom})`,
          attribution: '© OpenStreetMap contributors',
        },
      },
      style: isRaster ? style : null,
      renderer: isRaster
        ? { command: config.rasterRendererCommand, fontsDir: path.join(config.assetsDir, 'fonts') }
        : undefined,
      threads: config.generatorThreads,
    },
    dir,
  );
  await fsp.rm(path.join(dir, 'request.json'), { force: true });
  log.ok(`${def.id}: ${result.tiles} tiles, ${(result.bytes / 1024).toFixed(0)} KB`);
}

async function build(def: SampleDefinition, datasetVersion: string | null): Promise<SampleDataset> {
  const filename = `offlinetiles-sample-${def.id}.mbtiles`;
  const output = path.join(samplesDir, def.id, filename);

  if (fs.existsSync(output) && !force) {
    log.info(`${def.id}: file exists, reading metadata (use --force to regenerate)`);
  } else {
    log.step(`${def.id}: generating z${def.minZoom}-${def.maxZoom} ${def.content}`);
    await generateFile(def, output);
  }

  const stat = await fsp.stat(output);
  return {
    id: def.id,
    content: def.content,
    area: def.area,
    styleName: def.preset?.name ?? null,
    geometry: def.geometry,
    filename,
    file: `${def.id}/${filename}`,
    bytes: stat.size,
    generatedAt: new Date(stat.mtimeMs).toISOString(),
    datasetVersion,
    ...describeFile(output, def),
  };
}

const PRECISION_FILE = path.join(REPO_ROOT, 'apps/web/src/modules/landing/precision.data.ts');
const GRID_ZOOM = 12;

/** Every tile in an MBTiles file as XYZ (the file stores TMS rows). */
function readTiles(file: string): Array<{ z: number; x: number; y: number }> {
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    const rows = db.prepare('SELECT zoom_level AS z, tile_column AS x, tile_row AS row FROM tiles').all() as Array<{ z: number; x: number; row: number }>;
    return rows.map((r) => ({ z: r.z, x: r.x, y: 2 ** r.z - 1 - r.row }));
  } finally {
    db.close();
  }
}

const perZoom = (tiles: Array<{ z: number }>) => {
  const counts = new Map<number, number>();
  for (const t of tiles) counts.set(t.z, (counts.get(t.z) ?? 0) + 1);
  return counts;
};

/**
 * "Map too big? Cut it." needs real numbers: the same region exported once as a plain bounding box
 * and once cut to the polygon. Both come from the real generator, so the tile counts and file sizes
 * on the page are measurements. Writes apps/web/src/modules/landing/precision.data.ts.
 */
async function buildPrecision(samples: SampleDataset[], datasetVersion: string | null): Promise<void> {
  const polygon = DUBAI_COAST;
  const bounds = geometryBounds(polygon);
  const workDir = path.join(samplesDir, '.work');
  const totals: Record<string, unknown> = {};
  let gridPolygon: Array<[number, number]> = [];
  let gridBox: { x0: number; y0: number; cols: number; rows: number } | null = null;
  const zoomCounts: Array<{ z: number; polygon: number; bbox: number }> = [];

  try {
    for (const def of SAMPLES) {
      const sample = samples.find((s) => s.id === def.id)!;
      const boxDef: SampleDefinition = { ...def, id: `${def.id}-bbox`, geometry: bboxToPolygon(bounds) };
      const boxFile = path.join(workDir, boxDef.id, 'bbox.mbtiles');
      log.step(`${def.id}: generating the bounding-box variant for the comparison`);
      await generateFile(boxDef, boxFile);

      const cut = readTiles(path.join(samplesDir, sample.file));
      const box = readTiles(boxFile);
      const boxBytes = (await fsp.stat(boxFile)).size;
      totals[def.content] = { polygonTiles: cut.length, bboxTiles: box.length, polygonBytes: sample.bytes, bboxBytes: boxBytes };

      if (def.content === 'vector') {
        const cutCounts = perZoom(cut);
        const boxCounts = perZoom(box);
        for (let z = def.minZoom; z <= def.maxZoom; z++) zoomCounts.push({ z, polygon: cutCounts.get(z) ?? 0, bbox: boxCounts.get(z) ?? 0 });

        const grid = box.filter((t) => t.z === GRID_ZOOM);
        const xs = grid.map((t) => t.x);
        const ys = grid.map((t) => t.y);
        const x0 = Math.min(...xs);
        const y0 = Math.min(...ys);
        const cols = Math.max(...xs) - x0 + 1;
        const rows = Math.max(...ys) - y0 + 1;
        if (cols * rows !== grid.length) throw new Error('bounding-box tiles at the grid zoom do not form a full rectangle');
        gridBox = { x0, y0, cols, rows };
        gridPolygon = cut.filter((t) => t.z === GRID_ZOOM).map((t) => [t.x, t.y]);
      }
    }
  } finally {
    await fsp.rm(workDir, { recursive: true, force: true });
  }
  if (!gridBox) throw new Error('no vector sample to derive the tile grid from');

  const source = `// Generated by scripts/build-samples.ts. Do not edit.
// Measured with the real generator: the Dubai coast sample region exported as a plain bounding box
// and cut to its polygon. Tile lists are XYZ. The landing page draws from this, nothing is typed in.

/** Zoom range of the sample exports and of the totals below. */
export const PRECISION_ZOOMS = { min: ${SAMPLES[0]!.minZoom}, max: ${SAMPLES[0]!.maxZoom} } as const;

/** Zoom level of the tile grid drawn on the pictures. */
export const GRID_ZOOM = ${GRID_ZOOM};

/** [west, south, east, north] of the region. */
export const REGION_BOUNDS = ${JSON.stringify(bounds)} as const;

/** The selection polygon, as lon/lat pairs (closed ring). */
export const REGION_POLYGON = ${JSON.stringify(polygon.coordinates[0])} as const;

/** The bounding box's tiles at GRID_ZOOM: a full block starting at tile (x0, y0). */
export const GRID_BOX = ${JSON.stringify(gridBox)} as const;

/** Tiles the polygon selection keeps at GRID_ZOOM, as [x, y]. */
export const GRID_POLYGON_TILES: ReadonlyArray<readonly [number, number]> = ${JSON.stringify(gridPolygon)};

/** Tile counts per zoom level: bounding box vs polygon. */
export const TILES_PER_ZOOM: ReadonlyArray<{ z: number; polygon: number; bbox: number }> = ${JSON.stringify(zoomCounts)};

/** Whole-export tile counts and file sizes (bytes) for each kind of tile. */
export const EXPORT_TOTALS = ${JSON.stringify(totals, null, 2)} as const;

/** Master dataset version these exports were generated from. */
export const PRECISION_DATASET_VERSION = ${JSON.stringify(datasetVersion)};
`;
  await fsp.writeFile(PRECISION_FILE, source);
  log.ok(`wrote ${path.relative(REPO_ROOT, PRECISION_FILE)}`);
}

async function main(): Promise<void> {
  if (!fs.existsSync(config.masterPmtiles)) throw new Error(`Master dataset not found at ${config.masterPmtiles}. Run pnpm init-map first.`);
  if (!fs.existsSync(config.generatorBinary)) throw new Error(`Generator not found at ${config.generatorBinary}. Run pnpm build:rust.`);

  await fsp.mkdir(samplesDir, { recursive: true });
  const datasetVersion = await readDatasetVersion();
  const samples: SampleDataset[] = [];
  for (const def of SAMPLES) samples.push(await build(def, datasetVersion));

  const manifest = SampleManifestSchema.parse({ version: 1, samples });
  const file = path.join(samplesDir, 'manifest.json');
  await fsp.writeFile(`${file}.tmp`, `${JSON.stringify(manifest, null, 2)}\n`);
  await fsp.rename(`${file}.tmp`, file);
  log.ok(`wrote ${path.relative(REPO_ROOT, file)} (${samples.length} samples)`);
  await buildPrecision(samples, datasetVersion);
  for (const s of samples) log.info(`  ${s.id}: z${s.minZoom}-${s.maxZoom}, ${s.tileCount} tiles, ${(s.bytes / 1024 / 1024).toFixed(2)} MB`);
}

main().catch((err: Error) => {
  log.error(err.message);
  process.exit(1);
});
