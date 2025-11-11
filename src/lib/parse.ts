/**
 * Query parsing utilities
 */

import type { ParsedQuery } from './types.js';

// Updated regex to allow integers or decimals
const COORD_REGEX = /^(-?\d{1,3}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)$/;

export function parseQuery(query: string): ParsedQuery {
  const trimmed = query.trim();

  // Try to match coordinates
  const match = trimmed.match(COORD_REGEX);
  if (match) {
    const lat = parseFloat(match[1]);
    const lon = parseFloat(match[2]);

    // Validate coordinate ranges
    if (lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180) {
      return {
        type: 'coordinates',
        lat,
        lon
      };
    }
  }

  // Otherwise treat as text
  return {
    type: 'text',
    text: trimmed
  };
}