import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { getApiBaseUrl, apiFetch } from '@/lib/api';

describe('API utilities (client/JSDOM)', () => {
  const originalEnv = process.env;
  const originalWindow = (globalThis as any).window;
  const originalFetch = (globalThis as any).fetch;

  beforeEach(() => {
    // clone env so we can mutate safely
    process.env = { ...originalEnv } as NodeJS.ProcessEnv;
  });

  afterEach(() => {
    process.env = originalEnv;
    (globalThis as any).window = originalWindow;
    (globalThis as any).fetch = originalFetch;
  });

  it('returns NEXT_PUBLIC_API_BASE_URL on the client', () => {
    (globalThis as any).window = originalWindow || {};
    process.env.NEXT_PUBLIC_API_BASE_URL = 'http://localhost:4000';

    expect(getApiBaseUrl()).toBe('http://localhost:4000');
  });

  it('apiFetch builds absolute URL and calls fetch', async () => {
    (globalThis as any).window = originalWindow || {};
    process.env.NEXT_PUBLIC_API_BASE_URL = 'http://localhost:4000';
    const fetchSpy = jest.fn(async () => {
      return {
        ok: true,
        status: 200,
        json: async () => ({ ok: true }),
        text: async () => 'ok',
      } as any;
    }) as unknown as jest.Mock;
    (globalThis as any).fetch = fetchSpy as any;

    await apiFetch('/health');
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const firstCall = fetchSpy.mock.calls[0];
    expect(firstCall).toBeDefined();
    expect(String(firstCall![0])).toBe('http://localhost:4000/health');
  });

  it('apiFetch throws on non-ok responses with body text', async () => {
    (globalThis as any).window = originalWindow || {};
    process.env.NEXT_PUBLIC_API_BASE_URL = 'http://localhost:4000';
    (globalThis as any).fetch = jest.fn(async () => ({
      ok: false,
      status: 500,
      text: async () => 'boom',
    })) as any;

    await expect(apiFetch('/fail')).rejects.toThrow('API error 500: boom');
  });
});
