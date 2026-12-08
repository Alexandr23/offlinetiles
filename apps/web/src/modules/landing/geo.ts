import { coverTiles, type Point } from './tile-geometry';

/**
 * Web Mercator helpers for the landing page diagrams. They use the same normalized space as the
 * generator's tile selector (rust/crates/tile-selector): the world is the unit square, (0, 0) is its
 * north-west corner, and tile (x, y) at zoom z covers [x / 2^z, (x + 1) / 2^z] and likewise for y.
 */

export type LonLat = readonly [number, number];

const MAX_LATITUDE = 85.05112877980659;

/** lon/lat to normalized Web Mercator. */
export function lonLatToNorm([lon, lat]: LonLat): Point {
  const phi = (Math.min(MAX_LATITUDE, Math.max(-MAX_LATITUDE, lat)) * Math.PI) / 180;
  const y = (1 - Math.log(Math.tan(phi) + 1 / Math.cos(phi)) / Math.PI) / 2;
  return [(lon + 180) / 360, Math.min(1, Math.max(0, y))];
}

/** lon/lat to fractional tile coordinates at zoom z. */
export function lonLatToTile(lonLat: LonLat, z: number): Point {
  const [x, y] = lonLatToNorm(lonLat);
  const n = 2 ** z;
  return [x * n, y * n];
}

/** A map camera as MapLibre defines it: centre, zoom and the size of the picture in CSS pixels. */
export interface View {
  readonly center: LonLat;
  readonly zoom: number;
  readonly width: number;
  readonly height: number;
}

/** MapLibre draws the world 512 px wide at zoom 0. */
const WORLD_PX = 512;

/** Projects lon/lat to pixels of a picture rendered with `view`. */
export function makeProjector(view: View): (lonLat: LonLat) => Point {
  const [cx, cy] = lonLatToNorm(view.center);
  const world = WORLD_PX * 2 ** view.zoom;
  return (lonLat) => {
    const [x, y] = lonLatToNorm(lonLat);
    return [(x - cx) * world + view.width / 2, (y - cy) * world + view.height / 2];
  };
}

/** Pixel position of the north-west corner of tile (x, y) at zoom z. */
export function makeTileProjector(view: View, z: number): (x: number, y: number) => Point {
  const [cx, cy] = lonLatToNorm(view.center);
  const world = WORLD_PX * 2 ** view.zoom;
  const n = 2 ** z;
  return (x, y) => [(x / n - cx) * world + view.width / 2, (y / n - cy) * world + view.height / 2];
}

export interface TileSelection {
  /** Tiles the polygon edge passes through: kept in the file. */
  edge: Array<readonly [number, number]>;
  /** Tiles wholly inside the polygon: kept in the file. */
  inside: Array<readonly [number, number]>;
}

/**
 * The tiles the generator keeps for a polygon at one zoom level: every tile that overlaps it.
 * Mirrors rust/crates/tile-selector (planar test in normalized Mercator space). `edge` tiles are the
 * ones the boundary crosses; `inside` tiles lie wholly within it. Verified against real exports in
 * landing.geo.test.ts.
 */
export function selectTiles(ring: readonly LonLat[], z: number): TileSelection {
  const tilePoints = ring.slice(0, -1).map((p) => lonLatToTile(p, z));
  const x0 = Math.floor(Math.min(...tilePoints.map((p) => p[0])));
  const y0 = Math.floor(Math.min(...tilePoints.map((p) => p[1])));
  const cols = Math.floor(Math.max(...tilePoints.map((p) => p[0]))) - x0 + 1;
  const rows = Math.floor(Math.max(...tilePoints.map((p) => p[1]))) - y0 + 1;
  const local: Point[] = tilePoints.map(([x, y]) => [x - x0, y - y0]);
  const cover = coverTiles(local, cols, rows, 1);
  const shift = ([x, y]: Point) => [x + x0, y + y0] as const;
  return { edge: cover.edge.map(shift), inside: cover.inside.map(shift) };
}
