import type { FastifyInstance } from 'fastify';
import { startGreetWorkflow } from '../services/workflows.js';
import { assertJson } from '../middlewares/assert-json.js';
import { GreetInputSchema } from '@repo/schemas';

export default async function routesWorkflows(app: FastifyInstance) {
  app.post('/workflows/greet', { preHandler: [assertJson] }, async (req, reply) => {
    const parse = GreetInputSchema.safeParse((req as any).body);
    if (!parse.success) {
      return reply.status(400).send({ error: 'Invalid payload', details: parse.error.flatten() });
    }
    const { name } = parse.data;

    const result = await startGreetWorkflow({ name });
    return result;
  });
}
