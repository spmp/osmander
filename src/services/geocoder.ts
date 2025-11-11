/**
 * Geocoder factory
 */

import type { Geocoder } from '../lib/types.js';
import { NominatimGeocoder } from './nominatim.js';

export function createGeocoder(type: 'nominatim', userAgent: string): Geocoder {
  if (type === 'nominatim') {
    return new NominatimGeocoder(userAgent);
  }

  throw new Error(`Unknown geocoder type: ${type}`);
}