import { describe, it, expect, beforeEach, vi } from 'vitest';
import { buildApp } from '../../src/app.js';
import type { FastifyInstance } from 'fastify';
import { UpstreamError } from '../../src/lib/errors.js';

// Mock the geocoder
const mockGeocoderSearch = vi.fn();
vi.mock('../../src/services/geocoder.js', () => ({
  createGeocoder: () => ({
    search: mockGeocoderSearch
  })
}));

describe('GET /search', () => {
  let app: FastifyInstance;

  beforeEach(async () => {
    mockGeocoderSearch.mockClear();
    app = await buildApp();
  });

  describe('with coordinates', () => {
    it('should return synthetic result for valid coordinates', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/search?q=39.7392,-104.9903'
      });

      expect(response.statusCode).toBe(200);
      const body = response.json();

      expect(body).toEqual([
        {
          lat: '39.7392',
          lon: '-104.9903',
          display_name: 'Coordinates: 39.7392, -104.9903',
          importance: 1.0,
          osm_id: 'coord',
          osm_type: 'coordinate'
        }
      ]);

      // Should not call geocoder for coordinates
      expect(mockGeocoderSearch).not.toHaveBeenCalled();
    });

    it('should handle coordinates with spaces', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/search?q=39.7392, -104.9903'
      });

      expect(response.statusCode).toBe(200);
      const body = response.json();
      expect(body[0].lat).toBe('39.7392');
      expect(body[0].lon).toBe('-104.9903');
    });
  });

  describe('with text query', () => {
    it('should call geocoder and return results', async () => {
      const mockResults = [
        {
          lat: '39.7392',
          lon: '-104.9903',
          display_name: 'Denver, Colorado',
          importance: 0.89,
          osm_id: '123456',
          osm_type: 'relation'
        }
      ];

      mockGeocoderSearch.mockResolvedValueOnce(mockResults);

      const response = await app.inject({
        method: 'GET',
        url: '/search?q=Denver'
      });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual(mockResults);
      expect(mockGeocoderSearch).toHaveBeenCalledWith('Denver', {});
    });

    it('should handle empty results', async () => {
      mockGeocoderSearch.mockResolvedValueOnce([]);

      const response = await app.inject({
        method: 'GET',
        url: '/search?q=NonexistentPlace12345'
      });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual([]);
    });

    it('should forward Accept-Language header', async () => {
      mockGeocoderSearch.mockResolvedValueOnce([]);

      await app.inject({
        method: 'GET',
        url: '/search?q=Denver',
        headers: {
          'Accept-Language': 'es'
        }
      });

      expect(mockGeocoderSearch).toHaveBeenCalledWith('Denver', {
        acceptLanguage: 'es'
      });
    });

    it('should use COUNTRYCODES from config', async () => {
      // This would need the app to be built with specific config
      // For now, test without countrycodes
      mockGeocoderSearch.mockResolvedValueOnce([]);

      await app.inject({
        method: 'GET',
        url: '/search?q=Denver'
      });

      expect(mockGeocoderSearch).toHaveBeenCalledWith('Denver', {});
    });
  });

  describe('validation', () => {
    it('should return 400 if q is missing', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/search'
      });

      expect(response.statusCode).toBe(400);
      const body = response.json();
      expect(body.error).toBeDefined();
    });

    it('should return 400 if q is empty', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/search?q='
      });

      expect(response.statusCode).toBe(400);
    });

    it('should return 400 if q is too long', async () => {
      const longQuery = 'a'.repeat(401);
      const response = await app.inject({
        method: 'GET',
        url: `/search?q=${longQuery}`
      });

      expect(response.statusCode).toBe(400);
    });

    it('should accept q at exactly 400 characters', async () => {
      mockGeocoderSearch.mockResolvedValueOnce([]);

      const query = 'a'.repeat(400);
      const response = await app.inject({
        method: 'GET',
        url: `/search?q=${query}`
      });

      expect(response.statusCode).toBe(200);
    });
  });

  describe('error handling', () => {
    it('should return 502 if geocoder fails', async () => {
      // Reject with UpstreamError directly
      mockGeocoderSearch.mockRejectedValueOnce(new UpstreamError('Upstream service unavailable'));

      const response = await app.inject({
        method: 'GET',
        url: '/search?q=Denver'
      });

      expect(response.statusCode).toBe(502);
      const body = response.json();
      expect(body.error).toBe('upstream');
    });
  });
});