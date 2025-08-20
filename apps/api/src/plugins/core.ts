import type { FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import sensible from '@fastify/sensible';
import rateLimit from '@fastify/rate-limit';

export async function registerCorePlugins(app: FastifyInstance) {
  const corsOrigin = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(',').map((s) => s.trim())
    : process.env.NODE_ENV === 'development'
      ? true
      : false;
  await app.register(cors, { origin: corsOrigin });
  await app.register(helmet, { global: true });
  await app.register(sensible);
  await app.register(rateLimit, {
    max: Number(process.env.RATE_LIMIT_MAX || 100),
    timeWindow: process.env.RATE_LIMIT_WINDOW || '1 minute',
  });
}
