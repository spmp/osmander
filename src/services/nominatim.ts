/**
 * Nominatim geocoding service implementation
 */

import type { Geocoder, GeoResult, SearchOptions } from '../lib/types.js';
import { UpstreamError } from '../lib/errors.js';

const NOMINATIM_BASE_URL = 'https://nominatim.openstreetmap.org';

interface NominatimResponse {
  lat: string;
  lon: string;
  display_name: string;
  importance?: number;
  osm_id?: string | number;
  osm_type?: string;
}

export class NominatimGeocoder implements Geocoder {
  constructor(private userAgent: string) {}

  async search(query: string, options: SearchOptions = {}): Promise<GeoResult[]> {
    const params = new URLSearchParams({
      q: query,
      format: 'json',
      limit: '5'
    });

    if (options.countrycodes) {
      params.set('countrycodes', options.countrycodes);
    }

    const url = `${NOMINATIM_BASE_URL}/search?${params.toString()}`;

    const headers: Record<string, string> = {
      'User-Agent': this.userAgent
    };

    if (options.acceptLanguage) {
      headers['Accept-Language'] = options.acceptLanguage;
    }

    try {
      const response = await fetch(url, { headers });

      if (!response.ok) {
        throw new UpstreamError(
          `Nominatim returned ${response.status}: ${response.statusText}`
        );
      }

      const data = await response.json() as NominatimResponse[];

      // Transform Nominatim response to our format
      return data.map((item) => ({
        lat: item.lat,
        lon: item.lon,
        display_name: item.display_name,
        importance: item.importance || 0,
        osm_id: String(item.osm_id || ''),
        osm_type: item.osm_type || 'unknown'
      }));
    } catch (error) {
      if (error instanceof UpstreamError) {
        throw error;
      }
      throw new UpstreamError(`Failed to geocode: ${(error as Error).message}`);
    }
  }
}