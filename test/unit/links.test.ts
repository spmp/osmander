import { describe, it, expect } from 'vitest';
import { buildOsmAndLink, buildGoogleLink, roundCoordinate } from '../../src/lib/links.js';

describe('roundCoordinate', () => {
  it('should round to specified decimals', () => {
    expect(roundCoordinate(39.739236123, 6)).toBe(39.739236);
    expect(roundCoordinate(39.739236123, 4)).toBe(39.7392);
    expect(roundCoordinate(39.739236123, 2)).toBe(39.74);
  });

  it('should handle negative numbers', () => {
    expect(roundCoordinate(-104.990251, 6)).toBe(-104.990251);
    expect(roundCoordinate(-104.990251, 4)).toBe(-104.9903);
  });

  it('should handle zero', () => {
    expect(roundCoordinate(0, 6)).toBe(0);
    expect(roundCoordinate(0.0000001, 6)).toBe(0);
  });

  it('should handle 1 decimal place', () => {
    expect(roundCoordinate(39.739236, 1)).toBe(39.7);
  });

  it('should handle 10 decimal places', () => {
    expect(roundCoordinate(39.123456789012345, 10)).toBe(39.1234567890);
  });
});

describe('buildOsmAndLink', () => {
  it('should build basic OsmAnd link', () => {
    const link = buildOsmAndLink(39.7392, -104.9903, 17, 6);
    expect(link).toBe('https://osmand.net/map?pin=39.7392,-104.9903#17/39.7392/-104.9903');
  });

  it('should respect zoom parameter', () => {
    const link = buildOsmAndLink(39.7392, -104.9903, 15, 6);
    expect(link).toBe('https://osmand.net/map?pin=39.7392,-104.9903#15/39.7392/-104.9903');
  });

  it('should respect decimals parameter', () => {
    const link = buildOsmAndLink(39.739236, -104.990251, 17, 4);
    expect(link).toBe('https://osmand.net/map?pin=39.7392,-104.9903#17/39.7392/-104.9903');
  });

  it('should handle negative coordinates', () => {
    const link = buildOsmAndLink(-33.8688, 151.2093, 17, 6);
    expect(link).toBe('https://osmand.net/map?pin=-33.8688,151.2093#17/-33.8688/151.2093');
  });

  it('should handle zero coordinates', () => {
    const link = buildOsmAndLink(0, 0, 17, 6);
    expect(link).toBe('https://osmand.net/map?pin=0,0#17/0/0');
  });

  it('should handle high zoom level', () => {
    const link = buildOsmAndLink(39.7392, -104.9903, 20, 6);
    expect(link).toBe('https://osmand.net/map?pin=39.7392,-104.9903#20/39.7392/-104.9903');
  });

  it('should handle low zoom level', () => {
    const link = buildOsmAndLink(39.7392, -104.9903, 5, 6);
    expect(link).toBe('https://osmand.net/map?pin=39.7392,-104.9903#5/39.7392/-104.9903');
  });

  it('should handle 2 decimal places', () => {
    const link = buildOsmAndLink(39.739236, -104.990251, 17, 2);
    expect(link).toBe('https://osmand.net/map?pin=39.74,-104.99#17/39.74/-104.99');
  });

  it('should handle 8 decimal places', () => {
    const link = buildOsmAndLink(39.73923678, -104.99025123, 17, 8);
    expect(link).toBe('https://osmand.net/map?pin=39.73923678,-104.99025123#17/39.73923678/-104.99025123');
  });
});

describe('buildGoogleLink', () => {
  it('should build basic Google Maps link', () => {
    const link = buildGoogleLink(39.7392, -104.9903, 6);
    expect(link).toBe('https://www.google.com/maps/search/?api=1&query=39.7392,-104.9903');
  });

  it('should respect decimals parameter', () => {
    const link = buildGoogleLink(39.739236, -104.990251, 4);
    expect(link).toBe('https://www.google.com/maps/search/?api=1&query=39.7392,-104.9903');
  });

  it('should handle negative coordinates', () => {
    const link = buildGoogleLink(-33.8688, 151.2093, 6);
    expect(link).toBe('https://www.google.com/maps/search/?api=1&query=-33.8688,151.2093');
  });

  it('should handle zero coordinates', () => {
    const link = buildGoogleLink(0, 0, 6);
    expect(link).toBe('https://www.google.com/maps/search/?api=1&query=0,0');
  });

  it('should handle 2 decimal places', () => {
    const link = buildGoogleLink(39.739236, -104.990251, 2);
    expect(link).toBe('https://www.google.com/maps/search/?api=1&query=39.74,-104.99');
  });

  it('should handle 8 decimal places', () => {
    const link = buildGoogleLink(39.73923678, -104.99025123, 8);
    expect(link).toBe('https://www.google.com/maps/search/?api=1&query=39.73923678,-104.99025123');
  });
});