/**
 * Shared type definitions
 */

export interface GeoResult {
  lat: string;
  lon: string;
  display_name: string;
  importance: number;
  osm_id: string;
  osm_type: string;
}

export interface LinkResult {
  lat: string;
  lon: string;
  display_name: string;
  link: string;
}

export interface SearchOptions {
  countrycodes?: string;
  acceptLanguage?: string;
}

export interface Geocoder {
  search(query: string, options?: SearchOptions): Promise<GeoResult[]>;
}

export type Provider = 'osmand' | 'google';
export type Mode = 'auto' | 'list' | 'html';

export interface ParsedQuery {
  type: 'coordinates' | 'text';
  lat?: number;
  lon?: number;
  text?: string;
}