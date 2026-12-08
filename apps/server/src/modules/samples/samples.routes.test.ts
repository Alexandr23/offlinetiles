import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { SampleDataset } from '@map-exporter/contracts';
import Fastify, { type FastifyInstance } from 'fastify';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { loadConfig } from '../../config/config.js';
import { errorHandler } from '../../shared/errors/error-handler.js';
import { registerSampleRoutes } from './samples.routes.js';
import { SamplesService } from './samples.service.js';

const RING: [number, number][] = [
  [55, 25],
  [55.1, 25],
  [55.1, 25.1],
  [55, 25.1],
  [55, 25],
];

function sample(id: string, content: 'raster' | 'vector', file: string): SampleDataset {
  const filename = `offlinetiles-sample-${id}.mbtiles`;
  return {
    id,
    content,
    area: 'Test area',
    styleName: content === 'raster' ? 'Streets' : null,
    minZoom: 6,
    maxZoom: 12,
    bounds: [55, 25, 55.1, 25.1],
    geometry: { type: 'Polygon', coordinates: [RING] },
    tileCount: 5,
    bytes: 1,
    format: content === 'raster' ? 'png' : 'pbf',
    tileSize: content === 'raster' ? 512 : null,
    tileCompression: content === 'vector' ? 'gzip' : null,
    vectorLayers: content === 'vector' ? ['water'] : null,
    filename,
    file,
    generatedAt: new Date(0).toISOString(),
    datasetVersion: null,
  };
}

describe('sample routes', () => {
  let dataDir: string;
  let app: FastifyInstance;

  const write = async (rel: string, body: string) => {
    const file = path.join(dataDir, 'samples', rel);
    await fsp.mkdir(path.dirname(file), { recursive: true });
    await fsp.writeFile(file, body);
  };
  const manifest = (samples: SampleDataset[]) => write('manifest.json', JSON.stringify({ version: 1, samples }));

  beforeEach(async () => {
    dataDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'samples-test-'));
    app = Fastify();
    app.setErrorHandler(errorHandler);
    registerSampleRoutes(app, new SamplesService(loadConfig({ DATA_DIR: dataDir, NODE_ENV: 'test' })));
    await app.ready();
  });

  afterEach(async () => {
    await app.close();
    await fsp.rm(dataDir, { recursive: true, force: true });
  });

  it('lists nothing when no samples have been generated', async () => {
    const res = await app.inject('/api/samples');
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ samples: [] });
  });

  it('lists only samples whose file exists, with the real size and no on-disk path', async () => {
    const body = 'SQLite format 3\0abcdef';
    await write('a/offlinetiles-sample-a.mbtiles', body);
    await manifest([sample('a', 'raster', 'a/offlinetiles-sample-a.mbtiles'), sample('b', 'vector', 'b/offlinetiles-sample-b.mbtiles')]);
    const res = await app.inject('/api/samples');
    const { samples } = res.json() as { samples: Array<Record<string, unknown>> };
    expect(samples.map((s) => s.id)).toEqual(['a']);
    expect(samples[0]!.bytes).toBe(Buffer.byteLength(body));
    expect(samples[0]!.downloadUrl).toBe('/api/samples/a/download');
    expect(samples[0]).not.toHaveProperty('file');
    expect(res.headers['cache-control']).toContain('public');
  });

  it('downloads a sample anonymously with the right headers', async () => {
    await write('a/offlinetiles-sample-a.mbtiles', 'hello');
    await manifest([sample('a', 'raster', 'a/offlinetiles-sample-a.mbtiles')]);
    const res = await app.inject('/api/samples/a/download');
    expect(res.statusCode).toBe(200);
    expect(res.body).toBe('hello');
    expect(res.headers['content-type']).toBe('application/vnd.sqlite3');
    expect(res.headers['content-length']).toBe('5');
    expect(res.headers['content-disposition']).toBe('attachment; filename="offlinetiles-sample-a.mbtiles"');
  });

  it('only serves ids listed in the manifest', async () => {
    await write('a/offlinetiles-sample-a.mbtiles', 'hello');
    await write('secret.mbtiles', 'private');
    await manifest([sample('a', 'raster', 'a/offlinetiles-sample-a.mbtiles')]);
    for (const id of ['secret', '..%2Fsecret', 'a%2F..%2F..%2Fsecret', 'A', '', 'exports']) {
      const res = await app.inject(`/api/samples/${id}/download`);
      expect(res.statusCode).toBe(404);
    }
  });

  it('refuses manifest paths that leave the samples directory', async () => {
    await fsp.writeFile(path.join(dataDir, 'outside.mbtiles'), 'private');
    await write(
      'manifest.json',
      JSON.stringify({ version: 1, samples: [sample('a', 'raster', '../outside.mbtiles')] }),
    );
    expect((await app.inject('/api/samples')).json()).toEqual({ samples: [] });
    expect((await app.inject('/api/samples/a/download')).statusCode).toBe(404);
  });

  it('ignores an invalid manifest instead of failing', async () => {
    await write('manifest.json', '{ not json');
    expect((await app.inject('/api/samples')).json()).toEqual({ samples: [] });
  });
});
