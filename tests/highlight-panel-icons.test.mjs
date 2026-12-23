import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { load } from 'cheerio';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function loadPage(route) {
  return load(
    fs.readFileSync(path.join(root, 'dist', route, 'index.html'), 'utf8'),
  );
}

function pageCss($) {
  return $('style')
    .map((_, el) => $(el).html() || '')
    .get()
    .join('\n');
}

describe('highlight panel icons', () => {
  it.each([
    ['music', '#how-music-sets-the-tone-and-vibe'],
    ['music', '#executing-the-music-on-event-day'],
    ['about', '#gear'],
    ['design-guide', '.highlight-panel'],
  ])('renders a larger left-aligned icon on %s %s', (route, selector) => {
    const $ = loadPage(route);
    const panel = $(selector).first();
    const icon = panel.find('.highlight-panel__icon svg');

    expect(panel.hasClass('highlight-panel')).toBe(true);
    expect(icon).toHaveLength(1);
    expect(icon.attr('width')).toBe('2.25rem');
    expect(icon.attr('height')).toBe('2.25rem');
    expect(pageCss($)).toContain('width:2.25rem');
    expect(pageCss($)).toContain('flex-direction:column');
    expect(pageCss($)).toContain('width:3rem');
  });

  it('tightens the music-heart viewBox so the glyph fills more of the icon box', () => {
    const $ = loadPage('music');
    const icon = $(
      '#how-music-sets-the-tone-and-vibe .highlight-panel__icon svg',
    );

    expect(icon.attr('viewBox')).toBe('7 8.5 50 50');
    expect(icon.find('path[d^="M32 53S11 40 11 25"]').length).toBe(1);
  });
});
