/**
 * Map link generation utilities
 */

import type { Provider } from './types.js';

export function roundCoordinate(value: number, decimals: number): number {
  const multiplier = Math.pow(10, decimals);
  return Math.round(value * multiplier) / multiplier;
}

export function buildOsmAndLink(
  lat: number,
  lon: number,
  zoom: number,
  decimals: number
): string {
  const roundedLat = roundCoordinate(lat, decimals);
  const roundedLon = roundCoordinate(lon, decimals);

  return `https://osmand.net/map?pin=${roundedLat},${roundedLon}#${zoom}/${roundedLat}/${roundedLon}`;
}

export function buildGoogleLink(
  lat: number,
  lon: number,
  decimals: number
): string {
  const roundedLat = roundCoordinate(lat, decimals);
  const roundedLon = roundCoordinate(lon, decimals);

  return `https://www.google.com/maps/search/?api=1&query=${roundedLat},${roundedLon}`;
}

export function buildLink(
  lat: number,
  lon: number,
  provider: Provider,
  zoom: number,
  decimals: number
): string {
  if (provider === 'google') {
    return buildGoogleLink(lat, lon, decimals);
  }
  return buildOsmAndLink(lat, lon, zoom, decimals);
}