import { describe, it, expect } from 'vitest';
import { buildHtmlPicker } from '../../src/lib/html.js';
import type { LinkResult } from '../../src/lib/types.js';

describe('buildHtmlPicker', () => {
  it('should generate valid HTML with single result', () => {
    const results: LinkResult[] = [
      {
        lat: '39.7392',
        lon: '-104.9903',
        display_name: 'Denver, Colorado, United States',
        link: 'https://osmand.net/map?pin=39.7392,-104.9903#17/39.7392/-104.9903'
      }
    ];

    const html = buildHtmlPicker(results);

    expect(html).toContain('<!DOCTYPE html>');
    expect(html).toContain('<html');
    expect(html).toContain('<head>');
    expect(html).toContain('<title>Choose Location</title>');
    expect(html).toContain('<meta name="viewport"');
    expect(html).toContain('<style>');
    expect(html).toContain('</style>');
    expect(html).toContain('<body>');
    expect(html).toContain('<h1>Choose Location</h1>');
    expect(html).toContain('<ul>');
    expect(html).toContain('<li>');
    expect(html).toContain('Denver, Colorado, United States');
    expect(html).toContain('href="https://osmand.net/map?pin=39.7392,-104.9903#17/39.7392/-104.9903"');
    expect(html).toContain('</ul>');
    expect(html).toContain('</body>');
    expect(html).toContain('</html>');
  });

  it('should generate HTML with multiple results', () => {
    const results: LinkResult[] = [
      {
        lat: '39.8617',
        lon: '-104.6732',
        display_name: 'Denver International Airport, Colorado',
        link: 'https://osmand.net/map?pin=39.8617,-104.6732#17/39.8617/-104.6732'
      },
      {
        lat: '39.7392',
        lon: '-104.9903',
        display_name: 'Denver, Colorado, United States',
        link: 'https://osmand.net/map?pin=39.7392,-104.9903#17/39.7392/-104.9903'
      }
    ];

    const html = buildHtmlPicker(results);

    expect(html).toContain('Denver International Airport, Colorado');
    expect(html).toContain('Denver, Colorado, United States');
    expect(html).toContain('href="https://osmand.net/map?pin=39.8617,-104.6732#17/39.8617/-104.6732"');
    expect(html).toContain('href="https://osmand.net/map?pin=39.7392,-104.9903#17/39.7392/-104.9903"');

    // Should have 2 list items
    const liCount = (html.match(/<li>/g) || []).length;
    expect(liCount).toBe(2);
  });

  it('should escape HTML in display names', () => {
    const results: LinkResult[] = [
      {
        lat: '39.7392',
        lon: '-104.9903',
        display_name: 'Denver <script>alert("xss")</script>, CO',
        link: 'https://osmand.net/map?pin=39.7392,-104.9903#17/39.7392/-104.9903'
      }
    ];

    const html = buildHtmlPicker(results);

    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('&lt;/script&gt;');
  });

  it('should handle empty results array', () => {
    const results: LinkResult[] = [];
    const html = buildHtmlPicker(results);

    expect(html).toContain('<ul>');
    expect(html).toContain('</ul>');
    expect(html).not.toContain('<li>');
  });

  it('should include responsive meta tag', () => {
    const results: LinkResult[] = [
      {
        lat: '39.7392',
        lon: '-104.9903',
        display_name: 'Denver, CO',
        link: 'https://osmand.net/map'
      }
    ];

    const html = buildHtmlPicker(results);
    expect(html).toContain('width=device-width');
    expect(html).toContain('initial-scale=1');
  });

  it('should produce valid links without quotes in hrefs', () => {
    const results: LinkResult[] = [
      {
        lat: '39.7392',
        lon: '-104.9903',
        display_name: 'Test Location',
        link: 'https://osmand.net/map?pin=39.7392,-104.9903#17/39.7392/-104.9903'
      }
    ];

    const html = buildHtmlPicker(results);
    
    // Link should be properly quoted in href
    expect(html).toMatch(/href="https:\/\/osmand\.net\/map\?pin=39\.7392,-104\.9903#17\/39\.7392\/-104\.9903"/);
  });
});