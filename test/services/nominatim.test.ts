import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NominatimGeocoder } from '../../src/services/nominatim.js';

// Mock fetch
const mockFetch = vi.fn();
global.fetch = mockFetch;

describe('NominatimGeocoder', () => {
  let geocoder: NominatimGeocoder;

  beforeEach(() => {
    mockFetch.mockClear();
    geocoder = new NominatimGeocoder('test-ua/1.0 (+https://test.com)');
  });

  describe('successful geocoding', () => {
    it('should make correct API request', async () => {
      const mockResponse = [
        {
          lat: '39.7392',
          lon: '-104.9903',
          display_name: 'Denver, Colorado',
          importance: 0.89,
          osm_id: '123456',
          osm_type: 'relation'
        }
      ];

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse
      });

      await geocoder.search('Denver');

      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('https://nominatim.openstreetmap.org/search'),
        expect.objectContaining({
          headers: expect.objectContaining({
            'User-Agent': 'test-ua/1.0 (+https://test.com)'
          })
        })
      );
    });

    it('should include query in URL', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => []
      });

      await geocoder.search('Denver Airport');

      const callUrl = mockFetch.mock.calls[0][0];
      // URLSearchParams uses + for spaces
      expect(callUrl).toContain('q=Denver+Airport');
    });

    it('should set format=json', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => []
      });

      await geocoder.search('Denver');

      const callUrl = mockFetch.mock.calls[0][0];
      expect(callUrl).toContain('format=json');
    });

    it('should set limit=5', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => []
      });

      await geocoder.search('Denver');

      const callUrl = mockFetch.mock.calls[0][0];
      expect(callUrl).toContain('limit=5');
    });

    it('should return parsed results', async () => {
      const mockResponse = [
        {
          lat: '39.7392',
          lon: '-104.9903',
          display_name: 'Denver, Colorado',
          importance: 0.89,
          osm_id: '123456',
          osm_type: 'relation'
        }
      ];

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse
      });

      const results = await geocoder.search('Denver');

      expect(results).toEqual([
        {
          lat: '39.7392',
          lon: '-104.9903',
          display_name: 'Denver, Colorado',
          importance: 0.89,
          osm_id: '123456',
          osm_type: 'relation'
        }
      ]);
    });

    it('should handle empty results', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => []
      });

      const results = await geocoder.search('NonexistentPlace12345');

      expect(results).toEqual([]);
    });
  });

  describe('options', () => {
    it('should include countrycodes when provided', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => []
      });

      await geocoder.search('Denver', { countrycodes: 'US,CA' });

      const callUrl = mockFetch.mock.calls[0][0];
      expect(callUrl).toContain('countrycodes=US%2CCA');
    });

    it('should forward Accept-Language header', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => []
      });

      await geocoder.search('Denver', { acceptLanguage: 'es' });

      const callHeaders = mockFetch.mock.calls[0][1].headers;
      expect(callHeaders['Accept-Language']).toBe('es');
    });

    it('should handle both options together', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => []
      });

      await geocoder.search('Denver', {
        countrycodes: 'FR',
        acceptLanguage: 'fr'
      });

      const callUrl = mockFetch.mock.calls[0][0];
      const callHeaders = mockFetch.mock.calls[0][1].headers;

      expect(callUrl).toContain('countrycodes=FR');
      expect(callHeaders['Accept-Language']).toBe('fr');
    });
  });

  describe('error handling', () => {
    it('should throw on HTTP error', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error'
      });

      await expect(geocoder.search('Denver')).rejects.toThrow();
    });

    it('should throw on network error', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      await expect(geocoder.search('Denver')).rejects.toThrow('Network error');
    });

    it('should throw on invalid JSON', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => {
          throw new Error('Invalid JSON');
        }
      });

      await expect(geocoder.search('Denver')).rejects.toThrow();
    });
  });

  describe('special characters in query', () => {
    it('should handle queries with spaces', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => []
      });

      await geocoder.search('New York City');

      const callUrl = mockFetch.mock.calls[0][0];
      // URLSearchParams uses + for spaces
      expect(callUrl).toContain('q=New+York+City');
    });

    it('should handle queries with special chars', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => []
      });

      await geocoder.search('123 Main St, Apt #5');

      const callUrl = mockFetch.mock.calls[0][0];
      // Just check that the query is properly encoded
      expect(callUrl).toContain('q=123+Main+St');
    });

    it('should handle unicode queries', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => []
      });

      await geocoder.search('Москва');

      const callUrl = mockFetch.mock.calls[0][0];
      expect(callUrl).toContain('q=');
    });
  });
});