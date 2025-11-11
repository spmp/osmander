/**
 * Search endpoint - geocode and return candidates
 */

import type { FastifyPluginAsync } from 'fastify';
import type { Geocoder, GeoResult } from '../lib/types.js';
import { parseQuery } from '../lib/parse.js';
import { sanitizeQuery } from '../utils/validation.js';
import { ValidationError, UpstreamError } from '../lib/errors.js';

interface SearchQuerystring {
  q: string;
}

export const searchRoute: FastifyPluginAsync<{
  geocoder: Geocoder;
  countrycodes: string;
}> = async (fastify, opts) => {
  const { geocoder, countrycodes } = opts;

  fastify.get<{ Querystring: SearchQuerystring }>('/search', async (request, reply) => {
    try {
      const { q } = request.query;

      if (!q) {
        return reply.code(400).send({ error: 'missing_q', message: 'Query parameter "q" is required' });
      }

      const sanitized = sanitizeQuery(q);

      if (sanitized.length === 0) {
        return reply.code(400).send({ error: 'missing_q', message: 'Query cannot be empty' });
      }

      const parsed = parseQuery(sanitized);

      if (parsed.type === 'coordinates') {
        // Return synthetic result for coordinates
        const result: GeoResult = {
          lat: parsed.lat!.toString(),
          lon: parsed.lon!.toString(),
          display_name: `Coordinates: ${parsed.lat}, ${parsed.lon}`,
          importance: 1.0,
          osm_id: 'coord',
          osm_type: 'coordinate'
        };
        return [result];
      }

      // Geocode text query
      const options: any = {};
      if (countrycodes) {
        options.countrycodes = countrycodes;
      }
      if (request.headers['accept-language']) {
        options.acceptLanguage = request.headers['accept-language'];
      }

      const results = await geocoder.search(parsed.text!, options);
      return results;
    } catch (error) {
      if (error instanceof ValidationError) {
        return reply.code(400).send({ error: 'validation_error', message: error.message });
      }
      if (error instanceof UpstreamError) {
        return reply.code(502).send({ error: 'upstream', message: error.message });
      }
      throw error;
    }
  });
};