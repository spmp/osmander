/**
 * Fastify application factory
 */

import Fastify, { FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import dns from 'dns';
import { loadConfig } from './config.js';
import { createGeocoder } from './services/geocoder.js';
import { RateLimitedCachedGeocoder } from './services/rate-limited-cache.js';
import { healthRoute } from './routes/health.js';
import { searchRoute } from './routes/search.js';
import { linkRoute } from './routes/link.js';
import { linkShortRoute } from './routes/link-short.js';

// Force IPv4-first DNS resolution to avoid IPv6 timeout issues
dns.setDefaultResultOrder('ipv4first');

export async function buildApp(): Promise<FastifyInstance> {
  const config = loadConfig();

  const app = Fastify({
    logger: {
      level: process.env.NODE_ENV === 'test' ? 'silent' : 'info'
    }
  });

  // CORS
  await app.register(cors, {
    origin: '*'
  });

  // Create geocoder with rate limiting and caching
  const baseGeocoder = createGeocoder('nominatim', config.UA);
  const geocoder = new RateLimitedCachedGeocoder(
    baseGeocoder,
    config.RATE_LIMIT_PER_SECOND,
    config.CACHE_MAX_SIZE
  );

  // Register routes
  await app.register(healthRoute);
  await app.register(searchRoute, {
    geocoder,
    countrycodes: config.COUNTRYCODES
  });
  await app.register(linkRoute, {
    geocoder,
    countrycodes: config.COUNTRYCODES
  });
  await app.register(linkShortRoute, {
    geocoder,
    countrycodes: config.COUNTRYCODES
  });

  return app;
}
