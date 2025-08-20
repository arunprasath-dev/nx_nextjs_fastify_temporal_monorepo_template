import { describe, it, expect } from '@jest/globals';
import { greet } from '../greet';

describe('activities/greet', () => {
  it('greets with a valid name', async () => {
    await expect(greet('Arun')).resolves.toBe('Hello, Arun!');
  });

  it('rejects invalid names', async () => {
    await expect(greet('')).rejects.toThrow('Invalid name');
  });
});
