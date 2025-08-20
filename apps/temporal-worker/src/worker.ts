import { NativeConnection, Worker } from '@temporalio/worker';
import { config } from '@repo/config';
import { logger } from '@repo/logger';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import * as activities from './activities';

async function run() {
  const connection = await NativeConnection.connect({
    address: config.temporal.address,
  });
  const taskQueue = process.env.TEMPORAL_TASK_QUEUE || 'default';
  const namespace = process.env.TEMPORAL_NAMESPACE || 'default';

  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const workflowsPath = path.join(__dirname, 'workflows');
  const worker = await Worker.create({
    connection,
    workflowsPath,
    activities,
    taskQueue,
    namespace,
    maxConcurrentActivityTaskExecutions: 50,
    maxConcurrentWorkflowTaskExecutions: 50,
  });
  logger.info({ taskQueue, namespace }, 'Temporal worker starting');

  // Graceful shutdown on signals
  async function shutdown(signal: string) {
    try {
      logger.info({ signal }, 'Shutting down Temporal worker');
      await worker.shutdown();
      await connection.close();
    } catch (err) {
      logger.error({ err }, 'Error during worker shutdown');
    } finally {
      process.exit(0);
    }
  }
  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));

  await worker.run();
}

run().catch((err) => {
  logger.error({ err }, 'Worker failed');
  process.exit(1);
});
