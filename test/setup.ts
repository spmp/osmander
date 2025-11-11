import { beforeAll, afterAll, afterEach } from 'vitest';

// Global test setup
beforeAll(() => {
  // Set test environment variables
  process.env.NODE_ENV = 'test';
  process.env.UA = 'osmander-test/1.0 (+https://github.com/test/osmander)';
  process.env.HOST = '127.0.0.1';
  process.env.PORT = '8001';
  process.env.COUNTRYCODES = '';
  process.env.RATE_LIMIT_PER_SECOND = '100';
  process.env.CACHE_MAX_SIZE = '100';
});

afterAll(() => {
  // Cleanup if needed
});

afterEach(() => {
  // Reset any per-test state if needed
});