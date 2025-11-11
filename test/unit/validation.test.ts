import { describe, it, expect } from 'vitest';
import { sanitizeQuery, validateProvider, validateMode, validateZoom, validateDecimals } from '../../src/utils/validation.js';

describe('sanitizeQuery', () => {
  it('should trim whitespace', () => {
    expect(sanitizeQuery('  Denver  ')).toBe('Denver');
  });

  it('should handle empty string', () => {
    expect(sanitizeQuery('')).toBe('');
  });

  it('should reject queries over 400 characters', () => {
    const longQuery = 'a'.repeat(401);
    expect(() => sanitizeQuery(longQuery)).toThrow();
  });

  it('should accept queries at exactly 400 characters', () => {
    const query = 'a'.repeat(400);
    expect(sanitizeQuery(query)).toBe(query);
  });

  it('should preserve special characters', () => {
    const query = '123 Main St, Apt #5, Denver, CO 80202';
    expect(sanitizeQuery(query)).toBe(query);
  });

  it('should handle unicode characters', () => {
    const query = 'Москва, Россия';
    expect(sanitizeQuery(query)).toBe(query);
  });
});

describe('validateProvider', () => {
  it('should accept osmand', () => {
    expect(validateProvider('osmand')).toBe('osmand');
  });

  it('should accept google', () => {
    expect(validateProvider('google')).toBe('google');
  });

  it('should reject invalid provider', () => {
    expect(() => validateProvider('bing')).toThrow();
  });

  it('should handle undefined (default to osmand)', () => {
    expect(validateProvider(undefined)).toBe('osmand');
  });

  it('should reject empty string', () => {
    expect(() => validateProvider('')).toThrow();
  });

  it('should be case-sensitive', () => {
    expect(() => validateProvider('OsmAnd')).toThrow();
    expect(() => validateProvider('GOOGLE')).toThrow();
  });
});

describe('validateMode', () => {
  it('should accept auto', () => {
    expect(validateMode('auto')).toBe('auto');
  });

  it('should accept list', () => {
    expect(validateMode('list')).toBe('list');
  });

  it('should accept html', () => {
    expect(validateMode('html')).toBe('html');
  });

  it('should reject invalid mode', () => {
    expect(() => validateMode('json')).toThrow();
  });

  it('should handle undefined (default to auto)', () => {
    expect(validateMode(undefined)).toBe('auto');
  });

  it('should reject empty string', () => {
    expect(() => validateMode('')).toThrow();
  });
});

describe('validateZoom', () => {
  it('should accept valid zoom levels', () => {
    expect(validateZoom('1')).toBe(1);
    expect(validateZoom('10')).toBe(10);
    expect(validateZoom('20')).toBe(20);
  });

  it('should accept default zoom', () => {
    expect(validateZoom('17')).toBe(17);
  });

  it('should reject zoom < 1', () => {
    expect(() => validateZoom('0')).toThrow();
    expect(() => validateZoom('-5')).toThrow();
  });

  it('should reject zoom > 20', () => {
    expect(() => validateZoom('21')).toThrow();
    expect(() => validateZoom('100')).toThrow();
  });

  it('should handle undefined (default to 17)', () => {
    expect(validateZoom(undefined)).toBe(17);
  });

  it('should reject non-numeric strings', () => {
    expect(() => validateZoom('abc')).toThrow();
  });

  it('should reject decimal numbers', () => {
    expect(() => validateZoom('15.5')).toThrow();
  });
});

describe('validateDecimals', () => {
  it('should accept valid decimal values', () => {
    expect(validateDecimals('1')).toBe(1);
    expect(validateDecimals('6')).toBe(6);
    expect(validateDecimals('10')).toBe(10);
  });

  it('should accept default decimals', () => {
    expect(validateDecimals('6')).toBe(6);
  });

  it('should reject decimals < 1', () => {
    expect(() => validateDecimals('0')).toThrow();
    expect(() => validateDecimals('-1')).toThrow();
  });

  it('should reject decimals > 10', () => {
    expect(() => validateDecimals('11')).toThrow();
    expect(() => validateDecimals('50')).toThrow();
  });

  it('should handle undefined (default to 6)', () => {
    expect(validateDecimals(undefined)).toBe(6);
  });

  it('should reject non-numeric strings', () => {
    expect(() => validateDecimals('abc')).toThrow();
  });

  it('should reject decimal numbers', () => {
    expect(() => validateDecimals('6.5')).toThrow();
  });
});