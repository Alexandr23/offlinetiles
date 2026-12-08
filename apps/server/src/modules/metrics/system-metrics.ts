import fs from 'node:fs/promises';
import os from 'node:os';
import type { ServerMetrics } from '@map-exporter/contracts';

interface CpuSample {
  idle: number;
  total: number;
}

function readCpuSample(): CpuSample {
  let idle = 0;
  let total = 0;
  for (const cpu of os.cpus()) {
    const t = cpu.times;
    idle += t.idle;
    total += t.user + t.nice + t.sys + t.idle + t.irq;
  }
  return { idle, total };
}

function utilizationSince(prev: CpuSample, next: CpuSample): number | null {
  const idleDelta = next.idle - prev.idle;
  const totalDelta = next.total - prev.total;
  if (totalDelta <= 0) return null;
  return Math.min(1, Math.max(0, 1 - idleDelta / totalDelta));
}

async function readDisk(path: string): Promise<ServerMetrics['disk']> {
  try {
    const s = await fs.statfs(path);
    const block = Number(s.bsize);
    const totalBytes = Number(s.blocks) * block;
    const freeBytes = Number(s.bavail) * block;
    if (!Number.isFinite(totalBytes) || totalBytes <= 0) return null;
    const usedBytes = Math.max(0, totalBytes - freeBytes);
    return {
      path,
      totalBytes,
      freeBytes,
      usedBytes,
      usedRatio: usedBytes / totalBytes,
    };
  } catch {
    return null;
  }
}

function safeUptime(): number {
  try {
    return os.uptime();
  } catch {
    return 0;
  }
}

function safeLoadAverage(): [number, number, number] {
  try {
    return os.loadavg() as [number, number, number];
  } catch {
    return [0, 0, 0];
  }
}

/**
 * Cheap host metrics for the admin overview. Keeps a previous CPU sample so
 * utilization is a real delta (first call primes and re-samples after ~200ms).
 */
export class SystemMetrics {
  private prevCpu: CpuSample | null = null;
  private priming: Promise<void> | null = null;

  constructor(private readonly diskPath: string) {}

  async collect(): Promise<ServerMetrics> {
    if (!this.prevCpu) {
      this.priming ??= (async () => {
        this.prevCpu = readCpuSample();
        await new Promise((r) => setTimeout(r, 200));
      })();
      await this.priming;
      this.priming = null;
    }

    const nextCpu = readCpuSample();
    const utilization = this.prevCpu ? utilizationSince(this.prevCpu, nextCpu) : null;
    this.prevCpu = nextCpu;

    const cpus = os.cpus();
    const totalBytes = os.totalmem();
    const freeBytes = os.freemem();
    const usedBytes = Math.max(0, totalBytes - freeBytes);
    const mem = process.memoryUsage();

    return {
      collectedAt: new Date().toISOString(),
      cpu: {
        cores: cpus.length || os.availableParallelism(),
        model: cpus[0]?.model?.trim() || null,
        utilization,
        loadAverage: safeLoadAverage(),
      },
      memory: {
        totalBytes,
        freeBytes,
        usedBytes,
        usedRatio: totalBytes > 0 ? usedBytes / totalBytes : 0,
      },
      disk: await readDisk(this.diskPath),
      process: {
        uptimeSec: process.uptime(),
        rssBytes: mem.rss,
        heapUsedBytes: mem.heapUsed,
        heapTotalBytes: mem.heapTotal,
      },
      host: {
        hostname: os.hostname(),
        platform: os.platform(),
        arch: os.arch(),
        uptimeSec: safeUptime(),
      },
    };
  }
}
