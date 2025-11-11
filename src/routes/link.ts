/**
 * Link generation endpoint
 */

import type { FastifyPluginAsync } from 'fastify';
import type { Geocoder, GeoResult, LinkResult } from '../lib/types.js';
import { parseQuery } from '../lib/parse.js';
import { buildLink } from '../lib/links.js';
import { buildHtmlPicker } from '../lib/html.js';
import {
  sanitizeQuery,
  validateProvider,
  validateMode,
  validateZoom,
  validateDecimals
} from '../utils/validation.js';
import { ValidationError, UpstreamError } from '../lib/errors.js';

interface LinkQuerystring {
  q: string;
  provider?: string;
  mode?: string;
  zoom?: string;
  decimals?: string;
}

export const linkRoute: FastifyPluginAsync<{
  geocoder: Geocoder;
  countrycodes: string;
}> = async (fastify, opts) => {
  const { geocoder, countrycodes } = opts;

  fastify.get<{ Querystring: LinkQuerystring }>('/link', async (request, reply) => {
    try {
      const { q, provider: providerParam, mode: modeParam, zoom: zoomParam, decimals: decimalsParam } = request.query;

      if (!q) {
        return reply.code(400).send({ error: 'missing_q', message: 'Query parameter "q" is required' });
      }

      const sanitized = sanitizeQuery(q);
      const provider = validateProvider(providerParam);
      const mode = validateMode(modeParam);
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

        try {
          geoResults = await geocoder.search(parsed.text!, options);
        } catch (geocodeError) {
          // Convert any geocoding errors to UpstreamError
          if (geocodeError instanceof UpstreamError) {
            throw geocodeError;
          }
          throw new UpstreamError(`Geocoding failed: ${(geocodeError as Error).message}`);
        }
      }

      // Build link results
      const linkResults: LinkResult[] = geoResults.map((result) => ({
        lat: result.lat,
        lon: result.lon,
        display_name: result.display_name,
        link: buildLink(parseFloat(result.lat), parseFloat(result.lon), provider, zoom, decimals)
      }));

      // Handle different modes
      if (mode === 'list') {
        return { results: linkResults };
      }

      if (mode === 'html') {
        reply.type('text/html; charset=utf-8');
        return buildHtmlPicker(linkResults);
      }

      // mode === 'auto'
      if (linkResults.length === 0) {
        return { results: [] };
      }

      // Check if unambiguous
      const isUnambiguous =
        linkResults.length === 1 ||
        (geoResults[0] && geoResults[0].importance >= 0.95);

      if (isUnambiguous) {
        reply.type('text/plain; charset=utf-8');
        return linkResults[0].link;
      }

      // Ambiguous
      return reply.code(409).send({
        reason: 'ambiguous',
        results: linkResults
      });
    } catch (error) {
      if (error instanceof ValidationError) {
        return reply.code(400).send({ error: 'validation_error', message: error.message });
      }
      if (error instanceof UpstreamError) {
        return reply.code(502).send({ error: 'upstream', message: error.message });
      }
      // Log unexpected errors
      fastify.log.error(error);
      return reply.code(500).send({ error: 'internal_error', message: 'An unexpected error occurred' });
    }
  });
};