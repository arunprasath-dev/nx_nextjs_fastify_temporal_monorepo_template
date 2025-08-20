import request from 'supertest';
import { describe, it, expect } from '@jest/globals';

const base = process.env.API_BASE_URL || 'http://localhost:4000';

describe('health', () => {
  it('GET /health returns ok', async () => {
    const res = await request(base).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('status', 'ok');
  });
});
