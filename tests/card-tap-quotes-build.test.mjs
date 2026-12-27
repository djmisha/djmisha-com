import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { load } from 'cheerio';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function readPage(route) {
  return fs.readFileSync(path.join(root, 'dist', route), 'utf8');
}

describe('card-tap quote burst markup', () => {
  it('marks FeatureCards as quote-burst targets and ships the overlay', () => {
    const pages = [
      'services/wedding-dj-in-san-diego/index.html',
      'music/index.html',
      'services/vinyl-dj-san-diego/index.html',
      'services/corporate-event-dj-in-san-diego/index.html',
      'services/party-birthday-dj-in-san-diego/index.html',
      'services/destination-wedding-dj/index.html',
    ];

    for (const route of pages) {
      const $ = load(readPage(route));
      expect($('[data-card-tap-quotes][aria-hidden="true"]'), route).toHaveLength(
        1,
      );
      expect($('.feature-card[data-quote-burst]').length, route).toBeGreaterThan(
        0,
      );
      expect($('.feature-card').length, route).toBe(
        $('.feature-card[data-quote-burst]').length,
      );
    }
  });

  it('leaves linked service and blog cards out of the burst target set', () => {
    const services = load(readPage('services/index.html'));
    expect(services('.svc-card--linked[data-quote-burst]')).toHaveLength(0);
    expect(services('.svc-card:not(.svc-card--linked)[data-quote-burst]').length)
      .toBeGreaterThan(0);

    const blog = load(readPage('blog/index.html'));
    expect(blog('.blog-card[data-quote-burst]')).toHaveLength(0);
  });
});
