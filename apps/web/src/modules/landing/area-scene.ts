import { AREA_VIEW } from './landing-maps.data';
import { makeProjector, makeTileProjector } from './geo';
import { GRID_BOX, GRID_POLYGON_TILES, GRID_ZOOM, REGION_POLYGON } from './precision.data';

/**
 * Everything the area pictures need to draw the sample selection on top of them, in the pixels of
 * the pictures themselves (AREA_VIEW.width x AREA_VIEW.height). All of it derives from the generated
 * data files: the polygon, the grid and the tile lists are the ones the real generator used.
 */

const project = makeProjector(AREA_VIEW);
const tileCorner = makeTileProjector(AREA_VIEW, GRID_ZOOM);

export type Tile = { x: number; y: number; px: number; py: number };

const [ox, oy] = tileCorner(0, 0);
const [sx] = tileCorner(1, 0);
/** Side of one zoom-12 tile in picture pixels. */
export const TILE_PX = sx - ox;

const tile = (x: number, y: number): Tile => {
  const [px, py] = tileCorner(x, y);
  return { x, y, px, py };
};

/** The sample polygon in picture pixels, as an SVG path. */
export const POLYGON_POINTS = REGION_POLYGON.map((p) => project(p));
export const POLYGON_PATH = `M${POLYGON_POINTS.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`;

/** Every tile of the polygon's bounding box at zoom 12: a 6 x 6 block. */
export const BBOX_TILES: readonly Tile[] = Array.from({ length: GRID_BOX.cols * GRID_BOX.rows }, (_, i) =>
  tile(GRID_BOX.x0 + (i % GRID_BOX.cols), GRID_BOX.y0 + Math.floor(i / GRID_BOX.cols)),
);

/** The tiles the polygon keeps at zoom 12. */
export const POLYGON_TILES: readonly Tile[] = GRID_POLYGON_TILES.map(([x, y]) => tile(x, y));

/** Bounding box of the whole grid in picture pixels. */
const [gx, gy] = tileCorner(GRID_BOX.x0, GRID_BOX.y0);
export const GRID_RECT = { x: gx, y: gy, width: GRID_BOX.cols * TILE_PX, height: GRID_BOX.rows * TILE_PX };

/** Whether `tile` is one of `tiles`. */
export const isBoxTile = (tile: Tile, tiles: readonly Tile[]) => tiles.some((o) => o.x === tile.x && o.y === tile.y);
