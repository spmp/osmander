import { describe, it, expect } from 'vitest';
import { parseQuery } from '../../src/lib/parse.js';

describe('parseQuery', () => {
  describe('coordinate detection', () => {
    it('should detect valid coordinates', () => {
      const result = parseQuery('39.7392, -104.9903');
      expect(result.type).toBe('coordinates');
      expect(result.lat).toBe(39.7392);
      expect(result.lon).toBe(-104.9903);
    });

    it('should handle coordinates without spaces', () => {
      const result = parseQuery('39.7392,-104.9903');
      expect(result.type).toBe('coordinates');
      expect(result.lat).toBe(39.7392);
      expect(result.lon).toBe(-104.9903);
    });

    it('should handle coordinates with extra spaces', () => {
      const result = parseQuery('39.7392  ,  -104.9903');
      expect(result.type).toBe('coordinates');
      expect(result.lat).toBe(39.7392);
      expect(result.lon).toBe(-104.9903);
    });

    it('should handle negative latitude', () => {
      const result = parseQuery('-33.8688, 151.2093');
      expect(result.type).toBe('coordinates');
      expect(result.lat).toBe(-33.8688);
      expect(result.lon).toBe(151.2093);
    });

    it('should handle coordinates at boundaries', () => {
      const result = parseQuery('90, 180');
      expect(result.type).toBe('coordinates');
      expect(result.lat).toBe(90);
      expect(result.lon).toBe(180);
    });

    it('should handle zero coordinates', () => {
      const result = parseQuery('0, 0');
      expect(result.type).toBe('coordinates');
      expect(result.lat).toBe(0);
      expect(result.lon).toBe(0);
    });
  });

  describe('text detection', () => {
    it('should detect simple text', () => {
      const result = parseQuery('Denver Airport');
      expect(result.type).toBe('text');
      expect(result.text).toBe('Denver Airport');
    });

    it('should detect complex address', () => {
      const text = '1600 Pennsylvania Avenue NW, Washington, DC';
      const result = parseQuery(text);
      expect(result.type).toBe('text');
      expect(result.text).toBe(text);
    });

    it('should trim whitespace from text', () => {
      const result = parseQuery('  Denver Airport  ');
      expect(result.type).toBe('text');
      expect(result.text).toBe('Denver Airport');
    });
  });

  describe('invalid coordinates', () => {
    it('should treat invalid latitude as text', () => {
      const result = parseQuery('91, 100'); // lat > 90
      expect(result.type).toBe('text');
    });

    it('should treat invalid longitude as text', () => {
      const result = parseQuery('45, 181'); // lon > 180
      expect(result.type).toBe('text');
    });

    it('should treat out of range latitude as text', () => {
      const result = parseQuery('-91, 0'); // lat < -90
      expect(result.type).toBe('text');
    });

    it('should treat out of range longitude as text', () => {
      const result = parseQuery('0, -181'); // lon < -180
      expect(result.type).toBe('text');
    });

    it('should handle single number as text', () => {
      const result = parseQuery('12345');
      expect(result.type).toBe('text');
      expect(result.text).toBe('12345');
    });

    it('should handle three numbers as text', () => {
      const result = parseQuery('1, 2, 3');
      expect(result.type).toBe('text');
      expect(result.text).toBe('1, 2, 3');
    });
  });

  describe('edge cases', () => {
    it('should handle empty string', () => {
      const result = parseQuery('');
      expect(result.type).toBe('text');
      expect(result.text).toBe('');
    });

    it('should handle only whitespace', () => {
      const result = parseQuery('   ');
      expect(result.type).toBe('text');
      expect(result.text).toBe('');
    });

    it('should handle text that looks like coords but has letters', () => {
      const result = parseQuery('39.7392N, 104.9903W');
      expect(result.type).toBe('text');
    });

    it('should handle very long decimal precision', () => {
      const result = parseQuery('39.739236123456789, -104.990251987654321');
      expect(result.type).toBe('coordinates');
      expect(result.lat).toBe(39.739236123456789);
      expect(result.lon).toBe(-104.990251987654321);
    });
  });
});