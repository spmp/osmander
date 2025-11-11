/**
 * Rate-limited and cached geocoder wrapper
 */

import { LRUCache } from 'lru-cache';
import type { Geocoder, GeoResult, SearchOptions } from '../lib/types.js';

interface CacheKey {
  query: string;
  countrycodes?: string;
}

export class RateLimitedCachedGeocoder implements Geocoder {
  private cache: LRUCache<string, GeoResult[]>;
  private tokenBucket: number[];
  private tokensPerSecond: number;
  private lastRefill: number;

  constructor(
    private upstream: Geocoder,
    tokensPerSecond: number,
    cacheMaxSize: number
  ) {
    this.cache = new LRUCache<string, GeoResult[]>({
      max: cacheMaxSize
    });

    this.tokensPerSecond = tokensPerSecond;
    this.tokenBucket = [tokensPerSecond]; // Start with full bucket
    this.lastRefill = Date.now();
  }

  private getCacheKey(query: string, options: SearchOptions = {}): string {
    const key: CacheKey = { query };
    if (options.countrycodes) {
      key.countrycodes = options.countrycodes;
    }
    return JSON.stringify(key);
  }

  private async acquireToken(): Promise<void> {
    // Refill tokens based on time passed
    const now = Date.now();
    const timePassed = (now - this.lastRefill) / 1000; // seconds
    const tokensToAdd = timePassed * this.tokensPerSecond;

    this.tokenBucket[0] = Math.min(
      this.tokensPerSecond,
      this.tokenBucket[0] + tokensToAdd
    );
    this.lastRefill = now;

    // If we have a token, consume it
    if (this.tokenBucket[0] >= 1) {
      this.tokenBucket[0] -= 1;
      return;
    }

    // Otherwise, wait for next token
    const waitTime = (1 - this.tokenBucket[0]) / this.tokensPerSecond * 1000;
    await new Promise(resolve => setTimeout(resolve, waitTime));

    // After waiting, we should have a token
    this.tokenBucket[0] = 0;
    this.lastRefill = Date.now();
  }

  async search(query: string, options: SearchOptions = {}): Promise<GeoResult[]> {
    const cacheKey = this.getCacheKey(query, options);

    // Check cache first
    const cached = this.cache.get(cacheKey);
    if (cached !== undefined) {
      return cached;
    }

    // Acquire rate limit token
    await this.acquireToken();

    // Call upstream
    const results = await this.upstream.search(query, options);

    // Cache the results
    this.cache.set(cacheKey, results);

    return results;
  }
}