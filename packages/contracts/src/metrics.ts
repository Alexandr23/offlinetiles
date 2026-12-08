/** Host + process snapshot for the admin dashboard. Cheap Node `os`/`fs` reads only. */
export interface ServerMetrics {
  collectedAt: string;
  cpu: {
    cores: number;
    model: string | null;
    /** 0–1 utilization since the previous sample. Null until a second sample exists. */
    utilization: number | null;
    loadAverage: [number, number, number];
  };
  memory: {
    totalBytes: number;
    freeBytes: number;
    usedBytes: number;
    usedRatio: number;
  };
  disk: {
    path: string;
    totalBytes: number;
    freeBytes: number;
    usedBytes: number;
    usedRatio: number;
  } | null;
  process: {
    uptimeSec: number;
    rssBytes: number;
    heapUsedBytes: number;
    heapTotalBytes: number;
  };
  host: {
    hostname: string;
    platform: string;
    arch: string;
    uptimeSec: number;
  };
}
