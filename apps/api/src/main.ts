import Fastify from 'fastify';
import { logger } from '@repo/logger';
import { registerCorePlugins } from './plugins/core.js';
import routesHealth from './routes/health.js';
import routesWorkflows from './routes/workflows.js';
import { closeTemporal } from './adapters/temporal.js';

const app = Fastify({
  logger: { level: process.env.LOG_LEVEL || 'info' },
  bodyLimit: 1 * 1024 * 1024,
  trustProxy: true,
});

// Register plugins and routes
await registerCorePlugins(app);
await app.register(routesHealth);
await app.register(routesWorkflows);

const port = Number(process.env.PORT || 4000);
try {
  await app.listen({ port, host: '0.0.0.0' });
  logger.info(`API listening on http://localhost:${port}`);
} catch (err) {
  logger.error({ err }, 'Failed to start API');
  process.exitCode = 1;
}

// Graceful shutdown
async function shutdown(signal: string) {
  try {
    logger.info({ signal }, 'Shutting down API');
    await app.close();
    await closeTemporal();
  } catch (err) {
    logger.error({ err }, 'Error during shutdown');
  } finally {
    process.exit(0);
  }
}
process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
