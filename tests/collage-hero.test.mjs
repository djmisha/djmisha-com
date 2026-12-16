import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { load } from 'cheerio';
import { JSDOM } from 'jsdom';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(
  path.join(root, 'dist/dj-saxophone/index.html'),
  'utf8',
);
const collageHeroStyles = fs.readFileSync(
  path.join(root, 'src/components/CollageHero.astro'),
  'utf8',
);
const $ = load(html);

describe('saxophone collage hero', () => {
  it('freezes the mobile hero height to its initial viewport size', () => {
    expect(collageHeroStyles).toContain(
      '--vh: var(--initial-viewport-height, 100svh);',
    );
    expect(collageHeroStyles).toContain('height: var(--vh);');
    expect(collageHeroStyles).not.toMatch(/\b\d+dvh\b/);

    const dom = new JSDOM(html, {
      runScripts: 'dangerously',
      beforeParse(window) {
        Object.defineProperty(window, 'innerHeight', {
          configurable: true,
          value: 812,
        });
      },
    });
    const hero = dom.window.document.querySelector('.collage-hero');

    expect(hero.style.getPropertyValue('--initial-viewport-height')).toBe(
      '812px',
    );

    Object.defineProperty(dom.window, 'innerHeight', {
      configurable: true,
      value: 600,
    });
    dom.window.dispatchEvent(new dom.window.Event('resize'));

    expect(hero.style.getPropertyValue('--initial-viewport-height')).toBe(
      '812px',
    );
    dom.window.close();
  });

  it('keeps the hero title anchored to a stable safe-area inset', () => {
    expect(collageHeroStyles).toContain('env(safe-area-max-inset-bottom, 0px)');
    expect(collageHeroStyles).not.toContain('env(safe-area-inset-bottom');
  });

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
    expect($('h2').first().text().replace(/\s+/g, ' ').trim()).toBe(
      'A DJ and a Live Saxophonist on the Same Dance Floor',
    );
  });

  it('serves the four cells as responsive WebP pictures with approved alt text', () => {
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
      'Live saxophonist playing at a private party',
    ]);
    expect($('.collage-hero__cell--dance-a img[loading="lazy"]')).toHaveLength(
      1,
    );
    expect(
      $('section.collage-hero .collage-hero__cell img[loading="eager"]'),
    ).toHaveLength(3);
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

  it('uses the approved SEO tags', () => {
    expect($('title').text()).toBe(
      'DJ and Saxophone in San Diego for Weddings and Events',
    );
    expect($('link[rel="canonical"]').attr('href')).toBe(
      'https://djmisha.com/dj-saxophone/',
    );
    expect($('meta[name="description"]').attr('content')).toBe(
      'DJ and saxophone for weddings, holiday parties and private events in San Diego with DJ Misha and a live saxophonist. From $4,000. Check your date today.',
    );
  });
});
