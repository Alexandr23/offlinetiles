import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import {
  SampleIdSchema,
  SampleManifestSchema,
  type PublicSample,
  type SampleDataset,
} from '@map-exporter/contracts';
import type { AppConfig } from '../../config/config.js';
import { AppError } from '../../shared/errors/app-error.js';

/** How long a parsed manifest is trusted before the file is stat-ed again. */
const RECHECK_MS = 30_000;

interface Available {
  sample: SampleDataset;
  absolutePath: string;
  bytes: number;
}

/**
 * Read-only access to the pre-generated sample MBTiles (see scripts/build-samples.ts).
 *
 * Isolation from user data is by construction: samples live in their own directory, only ids listed
 * in manifest.json can be downloaded, and the path comes from the manifest, never from the request.
 * A sample whose file is missing is simply not listed, so the landing page never shows a dead link.
 */
export class SamplesService {
  private cache: { at: number; mtimeMs: number | null; items: Available[] } | null = null;

  constructor(private readonly config: AppConfig) {}

  get directory(): string {
    return path.join(this.config.dataDir, 'samples');
  }

  private async load(): Promise<Available[]> {
    const manifestFile = path.join(this.directory, 'manifest.json');
    let mtimeMs: number | null = null;
    try {
      mtimeMs = (await fsp.stat(manifestFile)).mtimeMs;
    } catch {
      this.cache = { at: Date.now(), mtimeMs: null, items: [] };
      return [];
    }
    if (this.cache && this.cache.mtimeMs === mtimeMs && Date.now() - this.cache.at < RECHECK_MS) return this.cache.items;

    const items: Available[] = [];
    try {
      const manifest = SampleManifestSchema.parse(JSON.parse(await fsp.readFile(manifestFile, 'utf8')));
      for (const sample of manifest.samples) {
        const absolutePath = this.resolve(sample.file);
        if (!absolutePath) continue;
        try {
          const stat = await fsp.stat(absolutePath);
          if (stat.isFile() && stat.size > 0) items.push({ sample, absolutePath, bytes: stat.size });
        } catch {
          // File missing: leave the sample out instead of advertising a broken download.
        }
      }
    } catch {
      // Unreadable or invalid manifest: offer no samples.
    }
    this.cache = { at: Date.now(), mtimeMs, items };
    return items;
  }

  /** Joins a manifest path under the samples directory; null when it would leave it. */
  private resolve(relative: string): string | null {
    const target = path.resolve(this.directory, relative);
    const rel = path.relative(this.directory, target);
    return rel.startsWith('..') || path.isAbsolute(rel) ? null : target;
  }

  async list(): Promise<PublicSample[]> {
    return (await this.load()).map(({ sample, bytes }) => {
      const { file: _file, ...rest } = sample;
      return { ...rest, bytes, downloadUrl: `/api/samples/${sample.id}/download` };
    });
  }

  async open(id: string): Promise<{ stream: fs.ReadStream; size: number; filename: string }> {
    const parsed = SampleIdSchema.safeParse(id);
    const found = parsed.success ? (await this.load()).find((i) => i.sample.id === parsed.data) : undefined;
    if (!found) throw AppError.notFound('Sample');
    return { stream: fs.createReadStream(found.absolutePath), size: found.bytes, filename: found.sample.filename };
  }
}
