import type { FastifyInstance } from 'fastify';
import type { SamplesResponse } from '@map-exporter/contracts';
import type { SamplesService } from './samples.service.js';

/**
 * Public, anonymous and quota-free: the samples are pre-generated files, so serving them never
 * creates a user, a generation or any load on the queue.
 */
export function registerSampleRoutes(app: FastifyInstance, samples: SamplesService): void {
  app.get('/api/samples', async (_request, reply): Promise<SamplesResponse> => {
    reply.header('Cache-Control', 'public, max-age=300');
    return { samples: await samples.list() };
  });

  app.get<{ Params: { id: string } }>('/api/samples/:id/download', async (request, reply) => {
    const { stream, size, filename } = await samples.open(request.params.id);
    reply.header('Content-Type', 'application/vnd.sqlite3');
    reply.header('Content-Length', size);
    reply.header('Content-Disposition', `attachment; filename="${filename}"`);
    reply.header('Cache-Control', 'public, max-age=3600');
    reply.header('X-Content-Type-Options', 'nosniff');
    return reply.send(stream);
  });
}
