import { describe, it, expect, beforeEach, vi } from 'vitest';
import { buildApp } from '../../src/app.js';
import type { FastifyInstance } from 'fastify';

// Mock the geocoder
const mockGeocoderSearch = vi.fn();
vi.mock('../../src/services/geocoder.js', () => ({
  createGeocoder: () => ({
    search: mockGeocoderSearch
  })
}));

describe('GET /link/short', () => {
  let app: FastifyInstance;

  beforeEach(async () => {
    mockGeocoderSearch.mockClear();
    app = await buildApp();
  });

  it('should always return JSON (not plain text)', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/link/short?q=39.7392,-104.9903'
    });

    expect(response.statusCode).toBe(200);
    expect(response.headers['content-type']).toContain('application/json');

    const body = response.json();
    expect(body.results).toBeDefined();
    expect(Array.isArray(body.results)).toBe(true);
  });

  it('should return single result for coordinates', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/link/short?q=39.7392,-104.9903'
    });

    expect(response.statusCode).toBe(200);

    const body = response.json();
    expect(body.results).toHaveLength(1);
    expect(body.results[0].lat).toBe('39.7392');
    expect(body.results[0].lon).toBe('-104.9903');
    expect(body.results[0].link).toBeDefined();
  });

  it('should return 200 (not 409) for ambiguous results', async () => {
    mockGeocoderSearch.mockResolvedValueOnce([
      {
        lat: '39.8617',
        lon: '-104.6732',
        display_name: 'Denver International Airport',
        importance: 0.78,
        osm_id: '123',
        osm_type: 'way'
      },
      {
        lat: '39.7392',
        lon: '-104.9903',
        display_name: 'Denver, Colorado',
        importance: 0.89,
        osm_id: '456',
        osm_type: 'relation'
      }
    ]);

    const response = await app.inject({
      method: 'GET',
      url: '/link/short?q=Denver'
    });

    // Key difference from /link: returns 200, not 409
    expect(response.statusCode).toBe(200);

    const body = response.json();
    expect(body.results).toHaveLength(2);
    expect(body.results[0].display_name).toBeDefined();
    expect(body.results[0].link).toBeDefined();
  });

  it('should respect provider parameter', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/link/short?q=39.7392,-104.9903&provider=google'
    });

    expect(response.statusCode).toBe(200);

    const body = response.json();
    expect(body.results[0].link).toContain('google.com/maps');
  });

  it('should respect zoom parameter', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/link/short?q=39.7392,-104.9903&zoom=12'
    });

    expect(response.statusCode).toBe(200);

    const body = response.json();
    expect(body.results[0].link).toContain('#12/');
  });

  it('should ignore mode parameter (always list)', async () => {
    mockGeocoderSearch.mockResolvedValueOnce([
      {
        lat: '39.7392',
        lon: '-104.9903',
        display_name: 'Denver',
        importance: 0.99,
        osm_id: '123',
        osm_type: 'relation'
      }
    ]);

    // Even with mode=auto, should return JSON list
    const response = await app.inject({
      method: 'GET',
      url: '/link/short?q=Denver&mode=auto'
    });

    expect(response.statusCode).toBe(200);
    expect(response.headers['content-type']).toContain('application/json');

    const body = response.json();
    expect(body.results).toBeDefined();
  });

  it('should handle empty results', async () => {
    mockGeocoderSearch.mockResolvedValueOnce([]);

    const response = await app.inject({
      method: 'GET',
      url: '/link/short?q=NonexistentPlace'
    });

    expect(response.statusCode).toBe(200);

    const body = response.json();
    expect(body.results).toEqual([]);
  });

  describe('iOS Shortcuts use case', () => {
    it('should be parseable by simple dictionary access', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/link/short?q=39.7392,-104.9903'
      });

      const body = response.json();

      // Shortcuts can do: Get Dictionary Value "results" -> Get First Item -> Get Dictionary Value "link"
      expect(body.results).toBeDefined();
      expect(body.results[0]).toBeDefined();
      expect(body.results[0].link).toBeDefined();
      expect(typeof body.results[0].link).toBe('string');
    });

    it('should include display_name for Choose from List action', async () => {
      mockGeocoderSearch.mockResolvedValueOnce([
        {
          lat: '39.8617',
          lon: '-104.6732',
          display_name: 'Denver International Airport',
          importance: 0.78,
          osm_id: '123',
          osm_type: 'way'
        },
        {
          lat: '39.7392',
          lon: '-104.9903',
          display_name: 'Denver, Colorado',
          importance: 0.89,
          osm_id: '456',
          osm_type: 'relation'
        }
      ]);

      const response = await app.inject({
        method: 'GET',
        url: '/link/short?q=Denver'
      });

      const body = response.json();

      // Each result should have display_name for the picker
      body.results.forEach((result: any) => {
        expect(result.display_name).toBeDefined();
        expect(typeof result.display_name).toBe('string');
        expect(result.display_name.length).toBeGreaterThan(0);
      });
    });
  });
});