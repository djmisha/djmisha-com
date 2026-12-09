import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { load } from 'cheerio';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(
  path.join(root, 'dist/dj-saxophone/index.html'),
  'utf8',
);
const $ = load(html);

describe('saxophone collage hero', () => {
  it('replaces the page header with one collage hero and the approved copy', () => {
    expect($('section.collage-hero')).toHaveLength(1);
    expect($('section.collage-hero').attr('aria-label')).toBe('DJ + Saxophone');
    expect($('section.collage-hero').attr('class')).toBe('collage-hero');
    expect($('h1')).toHaveLength(1);
    expect($('h1').text()).toBe('DJ + Saxophone');
    expect($('.collage-hero__subline').text().replace(/\s+/g, ' ').trim()).toBe(
      'Live saxophone and DJ sets for weddings and private events.',
    );
    expect($('.collage-hero__caption').text().replace(/\s+/g, ' ').trim()).toBe(
      "Erika's 40th birthday celebration · photos by BE Studios",
    );
    expect($('.collage-hero__caption a').attr('href')).toBe(
      'https://bestudios.me',
    );
    expect($('.collage-hero__caption a').attr('target')).toBe('_blank');
    expect($('.collage-hero__caption a').attr('rel')).toBe('noopener');
    expect($('#content h2').first().text()).toContain('The Top Party DJ');
  });

  it('serves the four cells as eager WebP pictures with the approved alt text', () => {
    const alts = [
      'DJ Misha mixing at the decks in red headphones',
      'Guests dancing with their arms up at a private party',
      'Guests dancing while a saxophonist plays behind them',
      'Live saxophonist playing at a private party',
    ];
    const images = $('section.collage-hero .collage-hero__cell img');
    expect(images).toHaveLength(4);
    images.each((index, image) => {
      const el = $(image);
      expect(el.attr('alt')).toBe(alts[index]);
      expect(el.attr('loading')).toBe('eager');
      expect(el.attr('decoding')).toBe('async');
      expect(el.attr('src')).toMatch(/\.jpg$/);
      expect(el.attr('srcset')).toMatch(/\.jpg /);
      const source = el.parent().find('source[type="image/webp"]');
      expect(source.attr('srcset')).toMatch(/\.webp /);
      expect(source.attr('sizes')).toBeTruthy();
    });

    const high = images
      .filter('[fetchpriority="high"]')
      .map((_, image) => $(image).attr('alt'))
      .get();
    expect(high).toEqual([
      'DJ Misha mixing at the decks in red headphones',
      'Guests dancing with their arms up at a private party',
    ]);
    expect($('section.collage-hero img[loading="lazy"]')).toHaveLength(0);
    expect($('section.collage-hero .collage-hero__bg img')).toHaveLength(0);
    expect($('.collage-hero__cell--dance-b').attr('style')).toContain(
      '--group-w:2080',
    );
    expect($('.collage-hero__cell--sax').attr('style')).toContain(
      '--pos-mobile:50% 8%',
    );
    expect($('.collage-hero__cell--dj source').attr('sizes')).toBe(
      '(max-width: 736px) 46vw, 30vw',
    );
    expect($('.collage-hero__cell--dance-b source').attr('sizes')).toBe(
      '(max-width: 736px) 92vw, 36vw',
    );
  });

  it('keeps the existing SEO tags', () => {
    expect($('title').text()).toBe(
      'DJ and Saxophone Player Performances for Your Event - DJ Misha',
    );
    expect($('link[rel="canonical"]').attr('href')).toBe(
      'https://djmisha.com/dj-saxophone/',
    );
    expect($('meta[name="description"]').attr('content')).toBe(
      'Energetic electronic dance music performances become unforgettable when paired with a live saxophone player. Book your DJ and saxophone performance today.',
    );
  });
});
