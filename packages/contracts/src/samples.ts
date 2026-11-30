import { z } from 'zod';
import { TileContentSchema } from './enums.js';
import { PolygonSchema } from './geojson.js';

/**
 * Pre-generated sample MBTiles shown on the landing page. They are produced once by
 * `pnpm build-samples` from the real master dataset, then served read-only under
 * /api/samples. Every value below is read back from the finished file, never typed in by hand.
 */
export const SampleIdSchema = z.string().regex(/^[a-z0-9][a-z0-9-]{0,47}$/);

const BoundsSchema = z.tuple([z.number(), z.number(), z.number(), z.number()]);

export const SampleDatasetSchema = z.object({
  id: SampleIdSchema,
  content: TileContentSchema,
  /** Human name of the covered place, e.g. "Dubai coast". */
  area: z.string().min(1).max(120),
  /** Style the raster tiles were rendered with; null for vector (the tiles carry no style). */
  styleName: z.string().nullable(),
  minZoom: z.number().int().min(0).max(22),
  maxZoom: z.number().int().min(0).max(22),
  /** [west, south, east, north] of the selection polygon. */
  bounds: BoundsSchema,
  /** The selection the tiles were cut to. */
  geometry: PolygonSchema,
  tileCount: z.number().int().positive(),
  bytes: z.number().int().positive(),
  /** MBTiles `format` metadata: png for raster, pbf for vector. */
  format: z.enum(['png', 'pbf']),
  /** Raster only. */
  tileSize: z.union([z.literal(256), z.literal(512)]).nullable(),
  /** Vector only: how each tile blob is compressed inside the file. */
  tileCompression: z.literal('gzip').nullable(),
  /** Vector only: layer ids of the OpenMapTiles schema found in the file. */
  vectorLayers: z.array(z.string()).nullable(),
  /** Name the browser saves the file as. */
  filename: z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._-]{0,95}\.mbtiles$/),
  /** File path relative to the samples directory. Never sent to the browser. */
  file: z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}\/[A-Za-z0-9][A-Za-z0-9._-]{0,95}\.mbtiles$/),
  generatedAt: z.string(),
  datasetVersion: z.string().nullable(),
});
export type SampleDataset = z.infer<typeof SampleDatasetSchema>;

export const SampleManifestSchema = z.object({
  version: z.literal(1),
  samples: z.array(SampleDatasetSchema).max(20),
});
export type SampleManifest = z.infer<typeof SampleManifestSchema>;

/** What GET /api/samples returns: the manifest entry without the on-disk path. */
export type PublicSample = Omit<SampleDataset, 'file'> & { downloadUrl: string };

export interface SamplesResponse {
  samples: PublicSample[];
}
