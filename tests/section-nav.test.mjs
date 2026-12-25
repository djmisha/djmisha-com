import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { load } from 'cheerio';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const servicePages = [
  {
    path: 'dist/services/wedding-dj-in-san-diego/index.html',
    hrefs: [
      '#why-choose-dj-misha-for-your-wedding',
      '#how-the-music-is-chosen-for-your-wedding',
      '#our-wedding-dj-service-package',
      '#cost-of-our-dj-services',
      '#the-timeline-of-your-wedding-day-music',
      '#frequently-asked-questions-about-wedding-djs',
    ],
  },
  {
    path: 'dist/services/corporate-event-dj-in-san-diego/index.html',
    hrefs: [
      '#events',
      '#watch-live',
      '#six',
      '#live-sax',
      '#sound-av',
      '#how-booking-works',
      '#corporate-event-dj-faqs',
    ],
  },
  {
    path: 'dist/services/destination-wedding-dj/index.html',
    hrefs: [
      '#meet-dj-misha',
      '#Why-You-Need-a-Destination-Wedding-DJ',
      '#dj-sax',
      '#Featured-Destination-Wedding-Client-Testimonials',
      '#How-Planning-Works',
      '#How-to-Budget-for-Destination-Music',
      '#Frequently-Asked-Questions',
    ],
  },
  {
    path: 'dist/services/party-birthday-dj-in-san-diego/index.html',
    hrefs: [
      '#why-dj-misha',
      '#what-the-dj-does',
      '#six',
      '#the-music',
      '#whats-included',
      '#party-dj-faqs',
    ],
  },
  {
    path: 'dist/services/vinyl-dj-san-diego/index.html',
    hrefs: [
      '#why-hire-a-vinyl-dj',
      '#meet-dj-misha',
      '#the-music',
      '#vinyl-only',
      '#plan-your-set',
      '#what-you-need',
      '#where-we-play',
      '#how-booking-works',
      '#frequently-asked-questions',
      '#inquire-now',
    ],
  },
];

function loadPage(relativePath) {
  const html = fs.readFileSync(path.join(root, relativePath), 'utf8');
  return { html, $: load(html) };
}

function collectCss($) {
  const linkedCss = $('link[rel="stylesheet"]')
    .map((_, link) => $(link).attr('href'))
    .get()
    .filter((href) => href?.startsWith('/_astro/') && href.endsWith('.css'))
    .map((href) => fs.readFileSync(path.join(root, 'dist', href.slice(1)), 'utf8'))
    .join('');
  const inlineCss = $('style')
    .map((_, el) => $(el).text())
    .get()
    .join('');
  return `${linkedCss}${inlineCss}`;
}

describe('section nav chips', () => {
  const wedding = loadPage(servicePages[0].path);
  const css = collectCss(wedding.$);
  const source = fs.readFileSync(
    path.join(root, 'src/components/SectionNav.astro'),
    'utf8',
  );

  it('uses sharp-cornered chips with a single-row overflow strip', () => {
    expect(css).toMatch(/border-radius:\s*0/);
    expect(css).toMatch(/flex-wrap:\s*nowrap/);
    expect(css).toMatch(/overflow-x:\s*auto/);
    expect(css).toMatch(/flex-direction:\s*row/);
    expect(source).toMatch(/border-radius:\s*0/);
    expect(source).toMatch(/flex-wrap:\s*nowrap/);
    expect(source).toMatch(/overflow-x:\s*auto/);
    expect(
      [...source.matchAll(/border-radius:\s*([^;]+);/g)].every(
        (match) => match[1].trim() === '0',
      ),
    ).toBe(true);
  });

  it('drops dotted underlines and bullet separators', () => {
    expect(source).not.toMatch(/border-bottom:\s*dotted/);
    expect(source).not.toMatch(/content:\s*['"]•['"]/);
    expect(css).not.toMatch(
      /\.section-nav__link[^{]*\{[^}]*border-bottom:\s*dotted/,
    );
    expect(css).not.toMatch(
      /\.section-nav__list li:not\(:last-child\)::after\{[^}]*content:\s*['"]•['"]/,
    );
    expect(source).toMatch(
      /border-bottom:\s*1px solid rgba\(255,\s*255,\s*255,\s*0\.16\)/,
    );
    expect(wedding.$('.section-nav').text()).not.toMatch(/•/);
  });

  it('supports reduced motion and keeps nav semantics', () => {
    expect(source).toMatch(/@media \(prefers-reduced-motion:\s*reduce\)/);
    expect(source).toMatch(/transition:\s*none/);
    expect(wedding.$('nav.section-nav').attr('aria-label')).toBe('On this page');
  });

  it.each(servicePages)(
    'preserves #id hrefs on $path',
    ({ path: pagePath, hrefs }) => {
      const { $ } = loadPage(pagePath);
      const links = $('.section-nav__link');

      expect($('nav.section-nav').attr('aria-label')).toBe('On this page');
      expect(links).toHaveLength(hrefs.length);
      expect(links.map((_, el) => $(el).attr('href')).get()).toEqual(hrefs);
      hrefs.forEach((href) => {
        expect($(href)).toHaveLength(1);
      });
    },
  );
});
