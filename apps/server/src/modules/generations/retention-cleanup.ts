import type { Logger } from '../../shared/logging/logger.js';
import type { GenerationService } from './generations.service.js';

/**
 * Periodically deletes generations whose retention window has elapsed.
 * Safe to run in both api and worker processes (deletes are idempotent).
 */
export class RetentionCleanup {
  private timer: NodeJS.Timeout | null = null;
  private running = false;

  constructor(
    private readonly generations: GenerationService,
    private readonly intervalMs: number,
    private readonly logger: Logger,
  ) {}

  start(): void {
    if (this.timer) return;
    void this.tick();
    this.timer = setInterval(() => void this.tick(), this.intervalMs);
    this.timer.unref?.();
  }

  async stop(): Promise<void> {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    // Wait out an in-flight sweep so we don't close the DB mid-delete.
    while (this.running) {
      await new Promise((r) => setTimeout(r, 50));
    }
  }

  private async tick(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      // Drain in batches in case many expired at once.
      for (let i = 0; i < 10; i++) {
        const deleted = await this.generations.purgeExpired(100);
        if (deleted < 100) break;
      }
    } catch (err) {
      this.logger.error({ err }, 'retention cleanup failed');
    } finally {
      this.running = false;
    }
  }
}
