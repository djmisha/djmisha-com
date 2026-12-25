import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { load } from 'cheerio';
import { YEARS_OF_EXPERIENCE } from '../src/data/config.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pagePath = path.join(
  root,
  'dist/blog/prices-rates-and-average-cost-for-hiring-a-dj/index.html',
);
const html = fs.readFileSync(pagePath, 'utf8');
const $ = load(html);
const distDir = path.join(root, 'dist');

function pageCss() {
  const linkedCss = $('link[rel="stylesheet"]')
    .map((_, link) => $(link).attr('href'))
    .get()
    .filter((href) => href?.startsWith('/_astro/') && href.endsWith('.css'))
    .map((href) => fs.readFileSync(path.join(distDir, href.slice(1)), 'utf8'))
    .join('');
  const inlineCss = $('style')
    .map((_, el) => $(el).text())
    .get()
    .join('');
  return `${linkedCss}${inlineCss}`;
}

const title = 'San Diego Wedding & Event DJ Pricing Guide - DJ Misha';
const description =
  'What does a San Diego wedding or event DJ cost? See how packages, sound, lighting, and live sax scale from $2,000 to $13,500+ with DJ Misha.';
const canonicalUrl =
  'https://djmisha.com/blog/prices-rates-and-average-cost-for-hiring-a-dj/';
const headline = 'San Diego Wedding & Event DJ Pricing Guide';
const datePublished = '2026-05-04T00:00:00+00:00';

function normalizeText(text) {
  return text.replace(/\s+/g, ' ').trim();
}

function schemas() {
  return $('script[type="application/ld+json"]')
    .map((_, el) => JSON.parse($(el).text()))
    .get()
    .flat();
}

const faqItems = [
  {
    question: 'How much does a professional wedding DJ cost?',
    answer:
      "DJ Misha's wedding DJ packages in San Diego start at $2,500 for a 4-hour reception (Essentials), $7,500 for full-day coverage with live saxophone, Club Sound, lighting, and a two-person crew (Signature), and $13,500+ for concert-scaled sound, lighting, on-site tech, and a full production crew (Luxury).",
  },
  {
    question: 'Why do DJ quotes vary so much?',
    answer:
      'Quotes reflect the full scope behind the scenes: years of live mixing experience, hours of coverage, number of event spaces (ceremony, cocktail hour, reception), sound and lighting production scale, live musicians like saxophone, and whether a solo DJ or a full production crew is running the room.',
  },
  {
    question:
      'Can sound, lighting, and live saxophone be customized to my venue?',
    answer:
      'Yes. DJ Misha builds custom sound, lighting, and AV setups scaled to your guest count and venue layout, from clean reception setups to full Club and Concert production with Architectural Uplighting and live saxophone.',
  },
];

describe('repositioned pricing guide', () => {
  it('uses the approved title, 140-character description, canonical URL, and article Open Graph type', () => {
    expect($('title').text()).toBe(title);
    expect(title).toHaveLength(53);
    expect($('meta[name="description"]').attr('content')).toBe(description);
    expect(description).toHaveLength(140);
    expect($('link[rel="canonical"]').attr('href')).toBe(canonicalUrl);
    expect($('meta[property="og:title"]').attr('content')).toBe(title);
    expect($('meta[property="og:description"]').attr('content')).toBe(
      description,
    );
    expect($('meta[property="og:url"]').attr('content')).toBe(canonicalUrl);
    expect($('meta[property="og:type"]').attr('content')).toBe('article');
    expect($('meta[name="twitter:title"]').attr('content')).toBe(title);
    expect($('h1')).toHaveLength(1);
    expect($('h1').text()).toBe(headline);
    expect($('.hero-headline p').text()).toBe('Investment Guide');
    expect($('#footer')).toHaveLength(1);
    expect($('#footer').hasClass('trust-footer')).toBe(false);
  });

  it('stacks the landing sections and keeps San Diego out of H2 and H3', () => {
    expect($('#intro')).toHaveLength(1);
    expect($('#packages')).toHaveLength(1);
    expect($('#pricing-factors-photo')).toHaveLength(1);
    expect($('#pricing-factors')).toHaveLength(1);
    expect($('#pricing-faqs')).toHaveLength(1);
    expect(normalizeText($('#intro').text())).toContain(
      'This guide breaks down San Diego wedding DJ prices and event investment from $2,000 to $13,500+',
    );
    expect($('#packages .package-card')).toHaveLength(6);
    expect(
      $('#packages .package-card__title')
        .map((_, el) => normalizeText($(el).text()))
        .get(),
    ).toEqual([
      'Essentials',
      'Signature',
      'Luxury',
      'DJ & Live Saxophone',
      'Corporate Events & Full Production',
      'Private Parties & Milestone Events',
    ]);
    expect($('#packages').text()).toContain('$4,000 to $5,000');
    expect($('main').text()).not.toMatch(/\$3,500/);
    expect($('#pricing-factors .feature-card')).toHaveLength(4);
    expect($('#pricing-factors').text()).toContain(
      `With ${YEARS_OF_EXPERIENCE} years behind the decks`,
    );

    $('h2, h3').each((_, el) => {
      expect(normalizeText($(el).text())).not.toMatch(/San Diego/);
    });
  });

  it('publishes BlogPosting, BreadcrumbList, and a three-item FAQPage with real apostrophes', () => {
    const all = schemas();
    const posting = all.find((schema) => schema['@type'] === 'BlogPosting');
    const breadcrumbs = all.find(
      (schema) => schema['@type'] === 'BreadcrumbList',
    );
    const faq = all.find((schema) => schema['@type'] === 'FAQPage');

    expect(posting).toMatchObject({
      headline,
      datePublished,
      dateModified: '2026-12-24',
      author: { '@id': '#Person' },
      publisher: { '@id': '#Organization' },
    });
    expect(
      breadcrumbs.itemListElement.map((item) => [
        item.position,
        item.name,
        item.item,
      ]),
    ).toEqual([
      [1, 'Home', 'https://djmisha.com/'],
      [2, 'Blog', 'https://djmisha.com/blog/'],
      [3, headline, canonicalUrl],
    ]);

    expect(faq.mainEntity).toHaveLength(3);
    expect(faq.mainEntity.map((item) => item.name)).toEqual(
      faqItems.map((item) => item.question),
    );
    expect(faq.mainEntity.map((item) => item.acceptedAnswer.text)).toEqual(
      faqItems.map((item) => item.answer),
    );
    expect(JSON.stringify(faq)).not.toMatch(/&apos;/);
    expect($('.faq-question-text').map((_, el) => normalizeText($(el).text())).get()).toEqual(
      faqItems.map((item) => item.question),
    );
  });

  it('keeps the required internal links followed and uses the standard form CTA', () => {
    const requiredLinks = [
      ['/services/party-birthday-dj-in-san-diego/', 'private party DJ'],
      ['/services/wedding-dj-in-san-diego/', 'San Diego wedding DJ'],
      ['/dj-saxophone/', 'DJ and live saxophone'],
      ['/services/corporate-event-dj-in-san-diego/', 'corporate event DJ'],
      ['/services/', 'DJ and production services'],
    ];

    requiredLinks.forEach(([href, label]) => {
      const links = $(`main a[href="${href}"]`);
      expect(links.length).toBeGreaterThan(0);
      expect(normalizeText(links.first().text())).toBe(label);
      links.each((_, el) => {
        expect($(el).attr('rel') || '').not.toMatch(/nofollow/);
      });
    });

    expect($('.call-to-action h2').text()).toBe(
      'Exceptional events deserve the right soundtrack',
    );
    expect($('.call-to-action p').text()).toBe(
      "Let's bring your musical vision to life",
    );
    expect($('.call-to-action [data-mscf-open]').text().trim()).toBe(
      'Reserve Your Date',
    );
    expect($('#mscf-modal')).toHaveLength(1);
    expect($('#mscf-trigger-btn')).toHaveLength(0);
    expect($('main').text()).not.toMatch(/on the contact page/);

    const lastFaqIndex = html.lastIndexOf('class="faq-item"');
    const ctaIndex = html.indexOf(
      'class="wrapper style2 special fade call-to-action"',
    );
    const footerIndex = html.indexOf('id="footer"');
    expect($('#pricing-faqs .faq-item')).toHaveLength(3);
    expect(lastFaqIndex).toBeGreaterThan(-1);
    expect(ctaIndex).toBeGreaterThan(lastFaqIndex);
    expect(footerIndex).toBeGreaterThan(ctaIndex);
    expect($('#pricing-faqs ~ .call-to-action')).toHaveLength(1);
  });

  it('shows two 3-card package rows with unified accent-hover cards', () => {
    const rows = $('#packages .package-row');
    expect(rows).toHaveLength(2);
    expect(normalizeText(rows.eq(0).find('.package-row__heading').text())).toBe(
      'Weddings — From $2,500 to $13,500+',
    );
    expect(normalizeText(rows.eq(0).find('.package-row__intro').text())).toContain(
      "On DJ Misha's San Diego wedding DJ page, packages scale across three tiers:",
    );
    expect(
      rows
        .eq(0)
        .find('.package-card')
        .toArray()
        .map((el) => [
          normalizeText($(el).find('.package-card__title').text()),
          normalizeText($(el).find('.package-card__price').text()),
        ]),
    ).toEqual([
      ['Essentials', 'From $2,500'],
      ['Signature', 'From $7,500'],
      ['Luxury', 'From $13,500'],
    ]);
    expect(normalizeText(rows.eq(0).find('.package-card').eq(0).text())).toContain(
      '4-hour reception DJ + MC, custom DJ set built for you, Essential Sound, and Dance Floor Lighting, with ceremony/cocktail sound, live saxophone, Club Sound, and Architectural Uplighting available as add-ons.',
    );
    expect(normalizeText(rows.eq(0).find('.package-card').eq(1).text())).toContain(
      'Full-day coverage from ceremony to last dance, DJ and live saxophone, Club Sound with subwoofers, Club Lighting, Architectural Uplighting, a custom DJ facade, and a two-person crew.',
    );
    expect(normalizeText(rows.eq(0).find('.package-card').eq(2).text())).toContain(
      'Concert-scaled sound and lighting tailored to the room, an on-site lighting technician running custom cues, an illuminated facade, a venue production walkthrough, and a full production crew.',
    );

    expect(normalizeText(rows.eq(1).find('.package-row__heading').text())).toBe(
      'Other Events & Live Formats',
    );
    expect(
      rows
        .eq(1)
        .find('.package-card')
        .toArray()
        .map((el) => [
          normalizeText($(el).find('.package-card__title').text()),
          normalizeText($(el).find('.package-card__price').text()),
        ]),
    ).toEqual([
      ['DJ & Live Saxophone', 'Typically $4,000 to $5,000 · 4-Hour Set'],
      ['Corporate Events & Full Production', 'Custom Quoted'],
      ['Private Parties & Milestone Events', 'From $2,000'],
    ]);
    expect(rows.eq(0).find('.package-card')).toHaveLength(3);
    expect(rows.eq(1).find('.package-card')).toHaveLength(3);
    expect($('#packages').hasClass('section--alt')).toBe(false);
    expect($('#packages .feature-card')).toHaveLength(0);

    const css = pageCss();
    expect(css).toMatch(
      /\.package-row__cards(?:\[[^\]]+\])?\{[^}]*grid-template-columns:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\)/,
    );
    expect(css).toMatch(
      /\.package-card(?:\[[^\]]+\])?\{[^}]*background:\s*var\(--color-bg-secondary\)/,
    );
    expect(css).toMatch(
      /\.package-card(?:\[[^\]]+\])?\{[^}]*border:\s*1px solid (?:rgba\(255,\s*255,\s*255,\s*0\.1\)|#ffffff1a)/,
    );
    expect(css).toMatch(
      /\.package-card(?:\[[^\]]+\])?\{[^}]*border-radius:\s*0/,
    );
    expect(css).toMatch(
      /\.package-card(?:\[[^\]]+\])?\{[^}]*transition:\s*border-color\s+0?\.25s/,
    );
    expect(css).toMatch(
      /\.package-card(?:\[[^\]]+\])?:hover[^{]*\{[^}]*border-color:\s*(?:var\(--color-accent\)|#ff2d8a)/,
    );
    expect(css).toMatch(
      /\.package-card(?:\[[^\]]+\])?:focus-within[^{]*\{[^}]*border-color:\s*(?:var\(--color-accent\)|#ff2d8a)/,
    );
    expect(css).toMatch(
      /@media(?: screen and)? \((?:max-width:\s*736px|width\s*<=\s*736px)\)/,
    );
    expect(css).toMatch(
      /@media(?: screen and)? \((?:max-width:\s*736px|width\s*<=\s*736px)\)\{[^}]*\.package-row__cards(?:\[[^\]]+\])?[^}]*grid-template-columns:\s*(?:minmax\(0,\s*1fr\)|1fr)/,
    );
  });

  it('captions the pricing photo with matching alt and visible figcaption text', () => {
    const photo = $('#pricing-factors-photo img');
    expect(photo.attr('src')).toBe(
      '/images/corporate-event-dj/dj-misha-playing-dance-music.webp',
    );
    expect(photo.attr('alt')).toBe('DJ Misha playing dance music');
    expect($('#pricing-factors-photo figcaption').text()).toBe(
      'DJ Misha playing dance music',
    );
  });
});
