import { describe, it, expect } from 'vitest';
import { buildApp } from '../../src/app.js';

describe('GET /health', () => {
  it('should return 200 with ok: true', async () => {
    const app = await buildApp();

    const response = await app.inject({
      method: 'GET',
      url: '/health'
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ ok: true });
  });

  it('should return JSON content type', async () => {
    const app = await buildApp();

    const response = await app.inject({
      method: 'GET',
      url: '/health'
    });

    expect(response.headers['content-type']).toContain('application/json');
  });

  it('should respond quickly without external dependencies', async () => {
    const app = await buildApp();

    const start = Date.now();
    await app.inject({
      method: 'GET',
      url: '/health'
    });
    const duration = Date.now() - start;

    // Should be very fast (< 100ms)
    expect(duration).toBeLessThan(100);
  });
});