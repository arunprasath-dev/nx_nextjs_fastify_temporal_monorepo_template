import type { FastifyInstance } from 'fastify';

export default async function routesHealth(app: FastifyInstance) {
  app.get('/health', async () => ({ status: 'ok' }));
}
