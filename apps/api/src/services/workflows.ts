import { getTemporalClient } from '../adapters/temporal.js';
import { logger } from '@repo/logger';

export async function startGreetWorkflow(input: { name: string }) {
  const client = await getTemporalClient();
  const handle = await client.workflow.start('greetWorkflow', {
    taskQueue: 'default',
    workflowId: `greet-${Date.now()}`,
    args: [input],
  });
  logger.info({ workflowId: handle.workflowId }, 'Started greet workflow');
  return { workflowId: handle.workflowId, runId: handle.firstExecutionRunId };
}
