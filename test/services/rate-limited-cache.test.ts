import { describe, it, expect, beforeEach, vi } from 'vitest';
import { RateLimitedCachedGeocoder } from '../../src/services/rate-limited-cache.js';
import type { Geocoder, GeoResult } from '../../src/lib/types.js';

describe('RateLimitedCachedGeocoder', () => {
  let mockGeocoder: Geocoder;
  let rateLimitedGeocoder: RateLimitedCachedGeocoder;

  const mockResults: GeoResult[] = [
    {
      lat: '39.7392',
      lon: '-104.9903',
      display_name: 'Denver, Colorado, United States',
      importance: 0.89,
      osm_id: '123456',
      osm_type: 'relation'
    }
  ];

  beforeEach(() => {
    // Create mock geocoder
    mockGeocoder = {
      search: vi.fn().mockResolvedValue(mockResults)
    };

    // Create rate limited cached geocoder with high rate limit for testing
    rateLimitedGeocoder = new RateLimitedCachedGeocoder(
      mockGeocoder,
      100, // high rate limit
      10   // small cache for testing
    );
  });

  describe('caching', () => {
    it('should cache results and not call upstream twice', async () => {
      const query = 'Denver';

      // First call
      const result1 = await rateLimitedGeocoder.search(query);
      expect(result1).toEqual(mockResults);
      expect(mockGeocoder.search).toHaveBeenCalledTimes(1);

      // Second call (should use cache)
      const result2 = await rateLimitedGeocoder.search(query);
      expect(result2).toEqual(mockResults);
      expect(mockGeocoder.search).toHaveBeenCalledTimes(1); // Still 1
    });

    it('should cache based on query and countrycodes', async () => {
      const query = 'Denver';

      // Call with no countrycodes
      await rateLimitedGeocoder.search(query, {});
      expect(mockGeocoder.search).toHaveBeenCalledTimes(1);

      // Call with countrycodes (different cache key)
      await rateLimitedGeocoder.search(query, { countrycodes: 'US' });
      expect(mockGeocoder.search).toHaveBeenCalledTimes(2);

      // Call again with no countrycodes (use first cache)
      await rateLimitedGeocoder.search(query, {});
      expect(mockGeocoder.search).toHaveBeenCalledTimes(2); // Still 2
    });

    it('should evict old entries when cache is full', async () => {
      // Fill cache (max 10 entries)
      for (let i = 0; i < 12; i++) {
        await rateLimitedGeocoder.search(`Query${i}`);
      }

      // First two queries should be evicted
      expect(mockGeocoder.search).toHaveBeenCalledTimes(12);

      // Query0 should require new fetch
      await rateLimitedGeocoder.search('Query0');
      expect(mockGeocoder.search).toHaveBeenCalledTimes(13);

      // Query11 should still be cached
      await rateLimitedGeocoder.search('Query11');
      expect(mockGeocoder.search).toHaveBeenCalledTimes(13); // No increase
    });

    it('should handle empty results', async () => {
      const emptyGeocoder: Geocoder = {
        search: vi.fn().mockResolvedValue([])
      };

      const cached = new RateLimitedCachedGeocoder(emptyGeocoder, 100, 10);

      const result1 = await cached.search('NonexistentPlace');
      expect(result1).toEqual([]);

      const result2 = await cached.search('NonexistentPlace');
      expect(result2).toEqual([]);
      expect(emptyGeocoder.search).toHaveBeenCalledTimes(1);
    });
  });

  describe('rate limiting', () => {
    it('should allow requests within rate limit', async () => {
      const slowGeocoder = new RateLimitedCachedGeocoder(
        mockGeocoder,
        10, // 10 req/s
        100
      );

      // These should all succeed (not cached, different queries)
      await slowGeocoder.search('Query1');
      await slowGeocoder.search('Query2');
      await slowGeocoder.search('Query3');

      expect(mockGeocoder.search).toHaveBeenCalledTimes(3);
    });

    it('should delay requests exceeding rate limit', async () => {
      // Create geocoder with very low rate limit
      const verySlowGeocoder = new RateLimitedCachedGeocoder(
        mockGeocoder,
        2, // Only 2 req/s
        100
      );

      const startTime = Date.now();

      // Make 3 non-cached requests
      await verySlowGeocoder.search('Query1');
      await verySlowGeocoder.search('Query2');
      await verySlowGeocoder.search('Query3');

      const duration = Date.now() - startTime;

      // With 2 req/s limit, 3 requests should take at least 500ms
      // (first 2 immediate, third waits 500ms for next token)
      expect(duration).toBeGreaterThanOrEqual(400); // Allow some margin
      expect(mockGeocoder.search).toHaveBeenCalledTimes(3);
    });

    it('should not rate limit cached requests', async () => {
      const slowGeocoder = new RateLimitedCachedGeocoder(
        mockGeocoder,
        1, // Very slow: 1 req/s
        100
      );

      // First request (not cached)
      await slowGeocoder.search('Denver');
      expect(mockGeocoder.search).toHaveBeenCalledTimes(1);

      const startTime = Date.now();

      // 10 cached requests should be instant
      for (let i = 0; i < 10; i++) {
        await slowGeocoder.search('Denver');
      }

      const duration = Date.now() - startTime;

      // Should be very fast (all cached)
      expect(duration).toBeLessThan(100);
      expect(mockGeocoder.search).toHaveBeenCalledTimes(1); // Still only 1
    });
  });

  describe('error handling', () => {
    it('should propagate errors from upstream geocoder', async () => {
      const errorGeocoder: Geocoder = {
        search: vi.fn().mockRejectedValue(new Error('Upstream failed'))
      };

      const cached = new RateLimitedCachedGeocoder(errorGeocoder, 100, 10);

      await expect(cached.search('Denver')).rejects.toThrow('Upstream failed');
    });

    it('should not cache errors', async () => {
      let callCount = 0;
      const flakeyGeocoder: Geocoder = {
        search: vi.fn().mockImplementation(async () => {
          callCount++;
          if (callCount === 1) {
            throw new Error('First call fails');
          }
          return mockResults;
        })
      };

      const cached = new RateLimitedCachedGeocoder(flakeyGeocoder, 100, 10);

      // First call fails
      await expect(cached.search('Denver')).rejects.toThrow('First call fails');

      // Second call succeeds (not cached)
      const result = await cached.search('Denver');
      expect(result).toEqual(mockResults);
      expect(flakeyGeocoder.search).toHaveBeenCalledTimes(2);
    });
  });

  describe('options forwarding', () => {
    it('should forward language header', async () => {
      await rateLimitedGeocoder.search('Denver', {
        acceptLanguage: 'es'
      });

      expect(mockGeocoder.search).toHaveBeenCalledWith('Denver', {
        acceptLanguage: 'es'
      });
    });

    it('should forward countrycodes', async () => {
      await rateLimitedGeocoder.search('Denver', {
        countrycodes: 'US,CA'
      });

      expect(mockGeocoder.search).toHaveBeenCalledWith('Denver', {
        countrycodes: 'US,CA'
      });
    });

    it('should forward all options', async () => {
      await rateLimitedGeocoder.search('Denver', {
        acceptLanguage: 'fr',
        countrycodes: 'FR,BE'
      });

      expect(mockGeocoder.search).toHaveBeenCalledWith('Denver', {
        acceptLanguage: 'fr',
        countrycodes: 'FR,BE'
      });
    });
  });
});