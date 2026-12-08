import { EXPORT_CONTAINERS, PRESET_IDS, RASTER_FORMATS, RASTER_TILE_SIZES, TILE_CONTENTS } from '@map-exporter/contracts';
import { describe, expect, it } from 'vitest';
import { PRESETS } from '../style-editor/presets';
import { FACTS, FAQ, SPEC_GROUPS } from './landing.content';
import { SHOWCASE_PRESETS } from './landing-maps.data';

/**
 * The landing copy states product facts. These tests tie them to the code that defines them, so a
 * change in the product cannot silently leave the page claiming something that is no longer true.
 */
describe('landing facts match the product', () => {
  it('lists exactly the built-in style presets', () => {
    expect(new Set(FACTS.presets.map((n) => n.toLowerCase()))).toEqual(new Set(PRESETS.map((p) => p.id)));
    expect([...SHOWCASE_PRESETS.map((p) => p.id)].sort()).toEqual([...PRESET_IDS].sort());
    for (const preset of PRESETS) expect(FACTS.presets).toContain(preset.name);
  });

  it('matches the export formats', () => {
    expect([...EXPORT_CONTAINERS]).toEqual(['mbtiles']);
    expect(FACTS.container).toBe('MBTiles');
    expect([...RASTER_FORMATS].map((f) => f.toUpperCase())).toEqual([FACTS.rasterFormat]);
    expect([...RASTER_TILE_SIZES]).toEqual([...FACTS.rasterTileSizes]);
    expect([...TILE_CONTENTS].sort()).toEqual(['raster', 'vector']);
  });

  it('keeps tile sizes and the zoom ceiling in the spec table and FAQ', () => {
    const rows = SPEC_GROUPS.flatMap((g) => g.rows);
    const sizedLead = [FACTS.defaultRasterTileSize, ...FACTS.rasterTileSizes.filter((s) => s !== FACTS.defaultRasterTileSize)];
    expect(rows.find((r) => r.label === 'Tile size')?.value).toBe(sizedLead.join(' or ') + ' px');
    expect(FAQ.items.find((f) => f.q.startsWith('Which zoom'))?.a).toContain(String(FACTS.datasetMaxZoom));
  });

  it('defaults raster tile size to the editor default', async () => {
    const { useGenerateStore } = await import('../generate/generate.store');
    expect(useGenerateStore.getState().tileSize).toBe(FACTS.defaultRasterTileSize);
    expect(FACTS.rasterTileSizes).toContain(FACTS.defaultRasterTileSize);
  });

  it('does not claim building data, which the map data does not have', () => {
    expect(FACTS.mapFeatures.join(' ')).not.toMatch(/building/i);
  });
});
