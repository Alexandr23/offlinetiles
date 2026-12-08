/**
 * Build apps/web/public/data/countries.json from OSM country boundaries.
 *
 * Default source: Zaczero OSM Countries GeoJSON (admin_level=2), which aligns with
 * OpenMapTiles boundary lines. Downloaded once at build time; the baked JSON is
 * served from /data/countries.json with no runtime network calls.
 *
 *   pnpm build-countries
 *   pnpm build-countries -- --input /path/to/countries.geojson
 *   pnpm build-countries -- --tolerance 0-0001   # OSM simplification tier
 *
 * Data © OpenStreetMap contributors, ODbL 1.0.
 */
import { createGunzip } from 'node:zlib';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createReadStream, createWriteStream, existsSync } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Readable } from 'node:stream';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
/** ~11 m tolerance — close to map borders without a huge payload. */
const DEFAULT_TOLERANCE = '0-0001';
const CDN = 'https://osm-countries-geojson.monicz.dev';
const OUT = path.join(ROOT, 'apps/web/public/data/countries.json');
const CACHE_DIR = path.join(ROOT, 'scripts/data');

/** Soft cap per country — keeps coast detail without pathological rings. */
const MAX_VERTS = 12_000;
/** Schema limit in packages/contracts (MultiPolygon parts). */
const MAX_PARTS = 256;
const MAX_RINGS = 64;

type Position = [number, number];
type PolygonCoords = Position[][];
type Geometry =
  | { type: 'Polygon'; coordinates: PolygonCoords }
  | { type: 'MultiPolygon'; coordinates: PolygonCoords[] };

interface CountryRecord {
  id: string;
  name: string;
  aliases: string[];
  geometry: Geometry;
}

function roundCoord(c: number[]): Position {
  return [Math.round(c[0]! * 1e5) / 1e5, Math.round(c[1]! * 1e5) / 1e5];
}

function sqSegDist(p: Position, a: Position, b: Position): number {
  let x = a[0];
  let y = a[1];
  let dx = b[0] - x;
  let dy = b[1] - y;
  if (dx !== 0 || dy !== 0) {
    const t = ((p[0] - x) * dx + (p[1] - y) * dy) / (dx * dx + dy * dy);
    if (t > 1) {
      x = b[0];
      y = b[1];
    } else if (t > 0) {
      x += dx * t;
      y += dy * t;
    }
  }
  dx = p[0] - x;
  dy = p[1] - y;
  return dx * dx + dy * dy;
}

function simplifyRing(ring: Position[], tolerance: number): Position[] {
  if (ring.length <= 4 || tolerance <= 0) return ring.map((c) => [c[0], c[1]] as Position);

  const sqTol = tolerance * tolerance;
  const keep = new Uint8Array(ring.length);
  keep[0] = 1;
  keep[ring.length - 1] = 1;

  const douglas = (first: number, last: number) => {
    let maxSq = 0;
    let index = -1;
    const a = ring[first]!;
    const b = ring[last]!;
    for (let i = first + 1; i < last; i++) {
      const d = sqSegDist(ring[i]!, a, b);
      if (d > maxSq) {
        maxSq = d;
        index = i;
      }
    }
    if (maxSq > sqTol && index !== -1) {
      keep[index] = 1;
      douglas(first, index);
      douglas(index, last);
    }
  };
  douglas(0, ring.length - 1);

  const out: Position[] = [];
  for (let i = 0; i < ring.length; i++) if (keep[i]) out.push([ring[i]![0], ring[i]![1]]);
  const first = out[0]!;
  const last = out[out.length - 1]!;
  if (first[0] !== last[0] || first[1] !== last[1]) out.push([first[0], first[1]]);
  return out.length >= 4 ? out : ring.map((c) => [c[0], c[1]] as Position);
}

function ringAreaAbs(ring: Position[]): number {
  let a = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    a += ring[i]![0] * ring[i + 1]![1] - ring[i + 1]![0] * ring[i]![1];
  }
  return Math.abs(a / 2);
}

function processPolygon(coords: number[][][], tol: number): PolygonCoords | null {
  const rings: Position[][] = [];
  for (const ring of coords) {
    const rounded = ring.map(roundCoord);
    const simplified = tol > 0 ? simplifyRing(rounded, tol) : rounded;
    const f = simplified[0];
    const l = simplified[simplified.length - 1];
    if (f && l && (f[0] !== l[0] || f[1] !== l[1])) simplified.push([f[0], f[1]]);
    if (simplified.length >= 4) rings.push(simplified);
  }
  if (!rings.length) return null;
  if (rings.length > MAX_RINGS) {
    const outer = rings[0]!;
    const holes = rings
      .slice(1)
      .sort((a, b) => ringAreaAbs(b) - ringAreaAbs(a))
      .slice(0, MAX_RINGS - 1);
    return [outer, ...holes];
  }
  return rings;
}

function countVerts(g: Geometry): number {
  const rings = g.type === 'Polygon' ? g.coordinates : g.coordinates.flat(1);
  return rings.reduce((n, r) => n + Math.max(0, r.length - 1), 0);
}

function processGeometry(geom: { type: string; coordinates: unknown }, tol: number): Geometry | null {
  if (geom.type === 'Polygon') {
    const p = processPolygon(geom.coordinates as number[][][], tol);
    return p ? { type: 'Polygon', coordinates: p } : null;
  }
  if (geom.type === 'MultiPolygon') {
    const parts: { coords: PolygonCoords; area: number }[] = [];
    for (const poly of geom.coordinates as number[][][][]) {
      const p = processPolygon(poly, tol);
      if (p) parts.push({ coords: p, area: ringAreaAbs(p[0] ?? []) });
    }
    parts.sort((a, b) => b.area - a.area);
    const kept = parts.slice(0, MAX_PARTS).map((p) => p.coords);
    if (!kept.length) return null;
    if (kept.length === 1) return { type: 'Polygon', coordinates: kept[0]! };
    return { type: 'MultiPolygon', coordinates: kept };
  }
  return null;
}

function parseArgs(argv: string[]) {
  let input: string | undefined;
  let tolerance = DEFAULT_TOLERANCE;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--input') input = argv[++i];
    if (argv[i] === '--tolerance') tolerance = argv[++i] ?? DEFAULT_TOLERANCE;
  }
  return { input, tolerance };
}

interface RawFeature {
  type: string;
  properties?: Record<string, unknown> | null;
  geometry?: { type: string; coordinates: unknown } | null;
}

interface RawCollection {
  type: string;
  features: RawFeature[];
}

type OsmTags = Record<string, string>;

function asTags(props: Record<string, unknown> | null | undefined): OsmTags {
  const tags = props?.tags;
  if (tags && typeof tags === 'object' && !Array.isArray(tags)) {
    const out: OsmTags = {};
    for (const [k, v] of Object.entries(tags as Record<string, unknown>)) {
      if (typeof v === 'string' && v.trim()) out[k] = v.trim();
    }
    return out;
  }
  // Allow plain GeoJSON properties (local --input).
  const out: OsmTags = {};
  for (const [k, v] of Object.entries(props ?? {})) {
    if (typeof v === 'string' && v.trim()) out[k] = v.trim();
  }
  return out;
}

function countryId(tags: OsmTags): string | null {
  const a2 = tags['ISO3166-1:alpha2'] || tags['ISO3166-1'] || tags.ISO_A2 || '';
  if (/^[A-Z]{2}$/i.test(a2)) return a2.toUpperCase();
  const a3 = tags['ISO3166-1:alpha3'] || tags.ISO_A3 || '';
  if (/^[A-Z]{3}$/i.test(a3)) return a3.toUpperCase();
  return null;
}

function countryName(tags: OsmTags): string | null {
  const name =
    tags['name:en'] ||
    tags.int_name ||
    tags['name:UN:en'] ||
    tags.NAME_EN ||
    tags.NAME ||
    tags.ADMIN ||
    tags.name ||
    '';
  return name.trim() || null;
}

const ALIAS_KEYS = [
  'name',
  'int_name',
  'official_name',
  'official_name:en',
  'alt_name',
  'alt_name:en',
  'name:en',
  'name:fr',
  'name:es',
  'name:de',
  'name:ru',
  'name:zh',
  'name:ar',
  'name:UN:en',
] as const;

function countryAliases(tags: OsmTags, name: string): string[] {
  const aliases = new Set<string>();
  for (const key of ALIAS_KEYS) {
    const v = tags[key];
    if (v && v !== name) aliases.add(v);
  }
  return [...aliases].slice(0, 12);
}

async function downloadGzip(url: string, destGz: string, destJson: string): Promise<void> {
  console.log(`Downloading ${url}`);
  const res = await fetch(url);
  if (!res.ok || !res.body) throw new Error(`Download failed: ${res.status} ${res.statusText}`);
  await mkdir(path.dirname(destGz), { recursive: true });
  const tmpGz = `${destGz}.partial`;
  await pipeline(Readable.fromWeb(res.body as never), createWriteStream(tmpGz));
  await pipeline(createReadStream(tmpGz), createGunzip(), createWriteStream(destJson));
  const { rename } = await import('node:fs/promises');
  await rename(tmpGz, destGz);
}

async function loadRaw(input: string | undefined, tolerance: string): Promise<{ source: string; geojson: RawCollection }> {
  if (input) {
    const text = await readFile(input, 'utf8');
    const base = path.basename(input).replace(/\.geojson$/i, '');
    return { source: base, geojson: JSON.parse(text) as RawCollection };
  }

  const stem = `osm-countries-${tolerance}`;
  const cacheGz = path.join(CACHE_DIR, `${stem}.geojson.gz`);
  const cacheJson = path.join(CACHE_DIR, `${stem}.geojson`);

  if (!existsSync(cacheJson)) {
    const url = `${CDN}/${stem}.geojson.gz`;
    await downloadGzip(url, cacheGz, cacheJson);
  } else {
    console.log(`Using cached ${cacheJson}`);
  }

  const text = await readFile(cacheJson, 'utf8');
  return { source: stem, geojson: JSON.parse(text) as RawCollection };
}

async function main() {
  const { input, tolerance } = parseArgs(process.argv.slice(2));
  if (!/^0-\d+$/.test(tolerance) && !input) {
    throw new Error(`Invalid --tolerance "${tolerance}". Use e.g. 0-0001, 0-001, 0-01`);
  }

  const { source, geojson } = await loadRaw(input, tolerance);

  const countries: CountryRecord[] = [];
  const seen = new Set<string>();

  for (const f of geojson.features) {
    const tags = asTags(f.properties);
    const name = countryName(tags);
    const id = countryId(tags);
    if (!name || !id || !f.geometry) continue;
    // Prefer the first (usually primary) polygon when duplicates appear.
    if (seen.has(id)) continue;
    seen.add(id);

    let geom = processGeometry(f.geometry as { type: string; coordinates: unknown }, 0);
    if (!geom) continue;

    let verts = countVerts(geom);
    let tol = 0.0008;
    while (verts > MAX_VERTS && tol < 0.15) {
      geom = processGeometry(f.geometry as { type: string; coordinates: unknown }, tol);
      if (!geom) break;
      verts = countVerts(geom);
      tol *= 1.45;
    }
    if (!geom) continue;

    countries.push({
      id,
      name,
      aliases: countryAliases(tags, name),
      geometry: geom,
    });
  }

  countries.sort((a, b) => a.name.localeCompare(b.name));

  const out = {
    type: 'CountryIndex' as const,
    version: 4,
    source,
    attribution: '© OpenStreetMap contributors (ODbL)',
    countries,
  };

  await mkdir(path.dirname(OUT), { recursive: true });
  const json = JSON.stringify(out);
  await writeFile(OUT, json);

  const vs = countries.map((c) => countVerts(c.geometry)).sort((a, b) => a - b);
  const sampleNames = ['United Arab Emirates', 'Norway', 'United Kingdom', 'Greece', 'Chile', 'France'];
  const samples = Object.fromEntries(
    sampleNames.map((n) => {
      const c = countries.find((x) => x.name === n);
      if (!c) return [n, null];
      return [
        n,
        {
          id: c.id,
          verts: countVerts(c.geometry),
          parts: c.geometry.type === 'MultiPolygon' ? c.geometry.coordinates.length : 1,
        },
      ];
    }),
  );

  console.log(
    JSON.stringify(
      {
        out: OUT,
        source,
        count: countries.length,
        bytes: json.length,
        maxVerts: vs.at(-1),
        medianVerts: vs[vs.length >> 1],
        p90Verts: vs[Math.floor(vs.length * 0.9)],
        samples,
        note: 'Runtime loads only /data/countries.json (offline). Re-run this script to refresh OSM data.',
      },
      null,
      2,
    ),
  );
}

main().catch((err) => {
  console.error(err);
  process.stderr.write(`${(err as Error).stack ?? String(err)}\n`);
  process.exit(1);
});
