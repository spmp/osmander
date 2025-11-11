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

describe('GET /link', () => {
  let app: FastifyInstance;

  beforeEach(async () => {
    mockGeocoderSearch.mockClear();
    app = await buildApp();
  });

  describe('mode=auto with coordinates', () => {
    it('should return link directly for coordinates', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/link?q=39.7392,-104.9903'
      });

      expect(response.statusCode).toBe(200);
      expect(response.headers['content-type']).toContain('text/plain');
      expect(response.body).toBe(
        'https://osmand.net/map?pin=39.7392,-104.9903#17/39.7392/-104.9903'
      );

      // Should not call geocoder
      expect(mockGeocoderSearch).not.toHaveBeenCalled();
    });

    it('should use Google Maps when provider=google', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/link?q=39.7392,-104.9903&provider=google'
      });

      expect(response.statusCode).toBe(200);
      expect(response.body).toBe(
        'https://www.google.com/maps/search/?api=1&query=39.7392,-104.9903'
      );
    });

    it('should respect zoom parameter', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/link?q=39.7392,-104.9903&zoom=15'
      });

      expect(response.statusCode).toBe(200);
      expect(response.body).toContain('#15/');
    });

    it('should respect decimals parameter', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/link?q=39.739236,-104.990251&decimals=4'
      });

      expect(response.statusCode).toBe(200);
      expect(response.body).toContain('39.7392,-104.9903');
    });
  });

  describe('mode=auto with single unambiguous result', () => {
    it('should return link directly for single result', async () => {
      mockGeocoderSearch.mockResolvedValueOnce([
        {
          lat: '39.7392',
          lon: '-104.9903',
          display_name: 'Denver, Colorado',
          importance: 0.89,
          osm_id: '123456',
          osm_type: 'relation'
        }
      ]);

      const response = await app.inject({
        method: 'GET',
        url: '/link?q=Denver'
      });

      expect(response.statusCode).toBe(200);
      expect(response.headers['content-type']).toContain('text/plain');
      expect(response.body).toBe(
        'https://osmand.net/map?pin=39.7392,-104.9903#17/39.7392/-104.9903'
      );
    });

    it('should return link directly for high importance result', async () => {
      mockGeocoderSearch.mockResolvedValueOnce([
        {
          lat: '39.7392',
          lon: '-104.9903',
          display_name: 'Denver, Colorado',
          importance: 0.96,
          osm_id: '123456',
          osm_type: 'relation'
        },
        {
          lat: '40.0',
          lon: '-105.0',
          display_name: 'Denver, Other State',
          importance: 0.3,
          osm_id: '789',
          osm_type: 'node'
        }
      ]);

      const response = await app.inject({
        method: 'GET',
        url: '/link?q=Denver'
      });

      expect(response.statusCode).toBe(200);
      expect(response.body).toContain('39.7392,-104.9903');
    });
  });

  describe('mode=auto with ambiguous results', () => {
    it('should return 409 with list for ambiguous results', async () => {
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
        url: '/link?q=Denver'
      });

      expect(response.statusCode).toBe(409);
      expect(response.headers['content-type']).toContain('application/json');

      const body = response.json();
      expect(body.reason).toBe('ambiguous');
      expect(body.results).toHaveLength(2);
      expect(body.results[0]).toHaveProperty('lat');
      expect(body.results[0]).toHaveProperty('lon');
      expect(body.results[0]).toHaveProperty('display_name');
      expect(body.results[0]).toHaveProperty('link');
      expect(body.results[0].link).toContain('osmand.net');
    });
  });

  describe('mode=list', () => {
    it('should always return JSON list', async () => {
      mockGeocoderSearch.mockResolvedValueOnce([
        {
          lat: '39.7392',
          lon: '-104.9903',
          display_name: 'Denver, Colorado',
          importance: 0.99,
          osm_id: '123456',
          osm_type: 'relation'
        }
      ]);

      const response = await app.inject({
        method: 'GET',
        url: '/link?q=Denver&mode=list'
      });

      expect(response.statusCode).toBe(200);
      expect(response.headers['content-type']).toContain('application/json');

      const body = response.json();
      expect(body.results).toHaveLength(1);
      expect(body.results[0].link).toBeDefined();
    });

    it('should return empty list for no results', async () => {
      mockGeocoderSearch.mockResolvedValueOnce([]);

      const response = await app.inject({
        method: 'GET',
        url: '/link?q=NonexistentPlace&mode=list'
      });

      expect(response.statusCode).toBe(200);
      const body = response.json();
      expect(body.results).toEqual([]);
    });
  });

  describe('mode=html', () => {
    it('should return HTML picker', async () => {
      mockGeocoderSearch.mockResolvedValueOnce([
        {
          lat: '39.7392',
          lon: '-104.9903',
          display_name: 'Denver, Colorado',
          importance: 0.89,
          osm_id: '123456',
          osm_type: 'relation'
        }
      ]);

      const response = await app.inject({
        method: 'GET',
        url: '/link?q=Denver&mode=html'
      });

      expect(response.statusCode).toBe(200);
      expect(response.headers['content-type']).toContain('text/html');
      expect(response.body).toContain('<!DOCTYPE html>');
      expect(response.body).toContain('Choose Location');
      expect(response.body).toContain('Denver, Colorado');
      expect(response.body).toContain('href="https://osmand.net');
    });
  });

  describe('validation', () => {
    it('should return 400 for missing q', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/link'
      });

      expect(response.statusCode).toBe(400);
    });

    it('should return 400 for invalid provider', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/link?q=Denver&provider=bing'
      });

      expect(response.statusCode).toBe(400);
    });

    it('should return 400 for invalid mode', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/link?q=Denver&mode=json'
      });

      expect(response.statusCode).toBe(400);
    });

    it('should return 400 for invalid zoom', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/link?q=39.7392,-104.9903&zoom=25'
      });

      expect(response.statusCode).toBe(400);
    });

    it('should return 400 for invalid decimals', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/link?q=39.7392,-104.9903&decimals=15'
      });

      expect(response.statusCode).toBe(400);
    });
  });

  describe('error handling', () => {
    it('should return 502 if geocoder fails', async () => {
      mockGeocoderSearch.mockRejectedValueOnce(new Error('Upstream error'));

      const response = await app.inject({
        method: 'GET',
        url: '/link?q=Denver'
      });

      expect(response.statusCode).toBe(502);
    });
  });
});