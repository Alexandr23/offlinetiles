import { describe, expect, it } from 'vitest';
import { lonLatToTile, makeProjector, makeTileProjector, selectTiles } from './geo';
import { AREA_VIEW } from './landing-maps.data';
import { GRID_BOX, GRID_POLYGON_TILES, GRID_ZOOM, REGION_POLYGON } from './precision.data';

const key = ([x, y]: readonly [number, number]) => `${x}/${y}`;

describe('landing geo', () => {
  it('projects lon/lat to tile coordinates', () => {
    expect(lonLatToTile([0, 0], 1)).toEqual([1, 1]);
    expect(lonLatToTile([-180, 85.0511287798], 3)[0]).toBe(0);
    const [x, y] = lonLatToTile([55.2708, 25.2048], 12);
    expect(Math.floor(x)).toBe(2676);
    expect(Math.floor(y)).toBe(1751);
  });

  it('puts the camera centre in the middle of the picture', () => {
    const project = makeProjector(AREA_VIEW);
    const [x, y] = project(AREA_VIEW.center);
    expect(x).toBeCloseTo(AREA_VIEW.width / 2, 6);
    expect(y).toBeCloseTo(AREA_VIEW.height / 2, 6);
  });

  it('places the tile block symmetrically around the picture centre', () => {
    const tile = makeTileProjector(AREA_VIEW, GRID_ZOOM);
    const [left, top] = tile(GRID_BOX.x0, GRID_BOX.y0);
    const [right, bottom] = tile(GRID_BOX.x0 + GRID_BOX.cols, GRID_BOX.y0 + GRID_BOX.rows);
    expect((left + right) / 2).toBeCloseTo(AREA_VIEW.width / 2, 3);
    expect((top + bottom) / 2).toBeCloseTo(AREA_VIEW.height / 2, 3);
  });

  it('selects exactly the tiles the real generator wrote for the sample polygon', () => {
    const { edge, inside } = selectTiles(REGION_POLYGON, GRID_ZOOM);
    const mine = new Set([...edge, ...inside].map(key));
    const real = new Set(GRID_POLYGON_TILES.map(key));
    expect(mine.size).toBe(real.size);
    for (const tile of real) expect(mine.has(tile)).toBe(true);
  });

  it('keeps every selected tile inside the bounding-box block', () => {
    for (const [x, y] of GRID_POLYGON_TILES) {
      expect(x).toBeGreaterThanOrEqual(GRID_BOX.x0);
      expect(x).toBeLessThan(GRID_BOX.x0 + GRID_BOX.cols);
      expect(y).toBeGreaterThanOrEqual(GRID_BOX.y0);
      expect(y).toBeLessThan(GRID_BOX.y0 + GRID_BOX.rows);
    }
  });
});
