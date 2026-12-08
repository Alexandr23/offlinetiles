import { describe, expect, it } from 'vitest';
import { SystemMetrics } from './system-metrics.js';

describe('SystemMetrics', () => {
  it('returns a host snapshot with memory and cpu fields', async () => {
    const metrics = new SystemMetrics(process.cwd());
    const snap = await metrics.collect();
    expect(snap.cpu.cores).toBeGreaterThan(0);
    expect(snap.memory.totalBytes).toBeGreaterThan(0);
    expect(snap.memory.usedRatio).toBeGreaterThanOrEqual(0);
    expect(snap.memory.usedRatio).toBeLessThanOrEqual(1);
    expect(snap.process.rssBytes).toBeGreaterThan(0);
    expect(snap.host.hostname.length).toBeGreaterThan(0);
    expect(snap.disk === null || snap.disk.totalBytes > 0).toBe(true);
  });

  it('reports cpu utilization after a second sample when counters advance', async () => {
    const metrics = new SystemMetrics(process.cwd());
    await metrics.collect();
    // Busy-wait briefly so CPU times move on hosts that expose them.
    const end = Date.now() + 50;
    while (Date.now() < end) {
      Math.sqrt(Math.random());
    }
    const second = await metrics.collect();
    if (second.cpu.utilization === null) return; // some sandboxes freeze cpu.times
    expect(second.cpu.utilization).toBeGreaterThanOrEqual(0);
    expect(second.cpu.utilization).toBeLessThanOrEqual(1);
  });
});
