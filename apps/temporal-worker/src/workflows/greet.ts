import { proxyActivities } from '@temporalio/workflow';
import type * as activities from '../activities/greet';
import type { GreetInput } from '@repo/schemas';

const { greet } = proxyActivities<typeof activities>({
  startToCloseTimeout: '1 minute',
  retry: {
    maximumAttempts: 3,
    initialInterval: '1s',
    backoffCoefficient: 2,
  },
});

export async function greetWorkflow(input: GreetInput): Promise<string> {
  return await greet(input.name);
}
