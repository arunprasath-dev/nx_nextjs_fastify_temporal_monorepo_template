import type { FastifyRequest, FastifyReply } from 'fastify';

export async function assertJson(req: FastifyRequest, reply: FastifyReply) {
  const ct = req.headers['content-type'] || '';
  if (typeof ct !== 'string' || !ct.includes('application/json')) {
    return reply.status(415).send({ error: 'Unsupported Media Type' });
  }
}
