/**
 * iOS Shortcuts-friendly link endpoint
 * Always returns JSON, never plain text
 */

import type { FastifyPluginAsync } from 'fastify';
import type { Geocoder, GeoResult, LinkResult } from '../lib/types.js';
import { parseQuery } from '../lib/parse.js';
import { buildLink } from '../lib/links.js';
import {
  sanitizeQuery,
  validateProvider,
  validateZoom,
  validateDecimals
} from '../utils/validation.js';
import { ValidationError, UpstreamError } from '../lib/errors.js';

interface LinkShortQuerystring {
  q: string;
  provider?: string;
  zoom?: string;
  decimals?: string;
}

export const linkShortRoute: FastifyPluginAsync<{
  geocoder: Geocoder;
  countrycodes: string;
}> = async (fastify, opts) => {
  const { geocoder, countrycodes } = opts;

  fastify.get<{ Querystring: LinkShortQuerystring }>('/link/short', async (request, reply) => {
    try {
      const { q, provider: providerParam, zoom: zoomParam, decimals: decimalsParam } = request.query;

      if (!q) {
        return reply.code(400).send({ error: 'missing_q', message: 'Query parameter "q" is required' });
      }

      const sanitized = sanitizeQuery(q);
      const provider = validateProvider(providerParam);
      const zoom = validateZoom(zoomParam);
      const decimals = validateDecimals(decimalsParam);

      if (sanitized.length === 0) {
        return reply.code(400).send({ error: 'missing_q', message: 'Query cannot be empty' });
      }

      const parsed = parseQuery(sanitized);

      let geoResults: GeoResult[];

      if (parsed.type === 'coordinates') {
        // Synthetic result for coordinates
        geoResults = [{
          lat: parsed.lat!.toString(),
          lon: parsed.lon!.toString(),
          display_name: `Coordinates: ${parsed.lat}, ${parsed.lon}`,
          importance: 1.0,
          osm_id: 'coord',
          osm_type: 'coordinate'
        }];
      } else {
        // Geocode text query
        const options: any = {};
        if (countrycodes) {
          options.countrycodes = countrycodes;
        }
        if (request.headers['accept-language']) {
          options.acceptLanguage = request.headers['accept-language'];
        }

        geoResults = await geocoder.search(parsed.text!, options);
      }

      // Build link results
      const linkResults: LinkResult[] = geoResults.map((result) => ({
        lat: result.lat,
        lon: result.lon,
        display_name: result.display_name,
        link: buildLink(parseFloat(result.lat), parseFloat(result.lon), provider, zoom, decimals)
      }));

      // Always return JSON with results array (never 409, always 200)
      return { results: linkResults };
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