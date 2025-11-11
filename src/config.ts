/**
 * Configuration management with validation
 */

import { z } from 'zod';

const configSchema = z.object({
  HOST: z.string().default('0.0.0.0'),
  PORT: z.coerce.number().int().positive().default(8000),
  UA: z.string().min(1).default('osmander/1.0 (+https://github.com/yourorg/osmander-api)'),
  COUNTRYCODES: z.string().default(''),
  RATE_LIMIT_PER_SECOND: z.coerce.number().positive().default(10),
  CACHE_MAX_SIZE: z.coerce.number().int().positive().default(1000)
});

export type Config = z.infer<typeof configSchema>;

export function loadConfig(): Config {
  const config = configSchema.parse({
    HOST: process.env.HOST,
    PORT: process.env.PORT,
    UA: process.env.UA,
    COUNTRYCODES: process.env.COUNTRYCODES,
    RATE_LIMIT_PER_SECOND: process.env.RATE_LIMIT_PER_SECOND,
    CACHE_MAX_SIZE: process.env.CACHE_MAX_SIZE
  });

  return config;
}