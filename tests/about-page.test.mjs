import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { load } from 'cheerio';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pagePath = path.join(root, 'dist/about/index.html');
const html = fs.readFileSync(pagePath, 'utf8');
const $ = load(html);

const title = 'About DJ Misha - Professional Top Rated DJ';
const description =
  "DJ Misha's background and experience as a professional DJ. Discover his journey, musical influences, and performances that entertain audiences nationwide.";
const canonicalUrl = 'https://djmisha.com/about/';
const ogImage =
  'https://djmisha.com/images/Best-San-Diego-DJ-djmisha.com-12.jpg';

function normalizeText(text) {
  return text.replace(/\s+/g, ' ').trim();
}

function schemas() {
  return $('script[type="application/ld+json"]')
    .map((_, el) => JSON.parse($(el).text()))
    .get()
    .flat();
}

describe('about page', () => {
  it('keeps the approved title, description, canonical, Open Graph, and Twitter tags', () => {
    expect($('title').text()).toBe(title);
    expect($('meta[name="description"]').attr('content')).toBe(description);
    expect($('link[rel="canonical"]').attr('href')).toBe(canonicalUrl);

    expect($('meta[property="og:title"]').attr('content')).toBe(title);
    expect($('meta[property="og:description"]').attr('content')).toBe(
      description,
    );
    expect($('meta[property="og:url"]').attr('content')).toBe(canonicalUrl);
    expect($('meta[property="og:type"]').attr('content')).toBe('website');
    expect($('meta[property="og:image"]').attr('content')).toBe(ogImage);

    expect($('meta[name="twitter:card"]').attr('content')).toBe(
      'summary_large_image',
    );
    expect($('meta[name="twitter:title"]').attr('content')).toBe(title);
    expect($('meta[name="twitter:description"]').attr('content')).toBe(
      description,
    );
    expect($('meta[name="twitter:image"]').attr('content')).toBe(ogImage);
  });

  it('uses the landing layout, default footer, and contact form without testimonials', () => {
    expect($('body').hasClass('landing')).toBe(true);
    expect($('#sidebar')).toHaveLength(0);
    expect($('#footer')).toHaveLength(1);
    expect($('#footer').hasClass('trust-footer')).toBe(false);
    expect($('.trust-footer')).toHaveLength(0);
    expect($('#mscf-modal')).toHaveLength(1);
    expect($('#mscf-trigger-btn')).toHaveLength(0);
    expect($('.homepage-testimonials, #six, .homepage-review-candidate')).toHaveLength(
      0,
    );
  });

  it('stacks the landing sections in order', () => {
    const markers = $('main > section, main > nav')
      .map((_, el) => {
        const id = $(el).attr('id');
        if (id) return `#${id}`;
        if ($(el).hasClass('hero-section')) return 'hero';
        if ($(el).hasClass('section-nav')) return 'nav';
        if ($(el).hasClass('call-to-action')) return 'cta';
        return el.tagName;
      })
      .get();

    expect(markers).toEqual([
      'hero',
      'nav',
      '#approach',
      '#dj-sax',
      '#music-styles',
      '#vinyl',
      '#gigs',
      '#gear',
      '#career-highlights',
      'cta',
    ]);
  });

  it('renders the specified hero, heading hierarchy, and section nav', () => {
    expect($('.hero-section')).toHaveLength(1);
    expect($('.hero-section').attr('aria-label')).toBe(
      'DJ Misha performing at the Uncorked Wine Festival in San Diego',
    );
    expect($('.hero-section').attr('style')).toContain(
      '/images/about/uncorked-wine-festival-san-diego-DJ-25-X3.webp',
    );
    expect($('.hero-section').attr('style')).toContain('background-position: bottom');
    expect($('.hero-headline p').text()).toBe(
      'Music, Craft, and Dance Floor Energy',
    );
    expect($('h1')).toHaveLength(1);
    expect($('.hero-title h1').text()).toBe('About DJ Misha');
    expect($('.hero-scroll-indicator').attr('href')).toBe('#approach');

    const headings = $('main h1, main h2, main h3')
      .toArray()
      .map((heading) => Number(heading.tagName.slice(1)));
    expect(headings[0]).toBe(1);
    expect(
      headings.every(
        (level, index) => index === 0 || level <= headings[index - 1] + 1,
      ),
    ).toBe(true);

    const links = $('.section-nav a')
      .map((_, el) => `${$(el).text()} ${$(el).attr('href')}`)
      .get();
    expect(links).toEqual([
      'Approach #approach',
      'DJ + Sax #dj-sax',
      'Music Styles #music-styles',
      'Vinyl #vinyl',
      'Gigs & Gear #gigs',
      'Career Highlights #career-highlights',
    ]);

    for (const href of $('main a[href^="#"]')
      .map((_, link) => $(link).attr('href'))
      .get()) {
      expect($(`main ${href}`)).toHaveLength(1);
    }
  });

  it('alternates section backgrounds without adjacent clashes', () => {
    expect($('#approach').hasClass('section--alt')).toBe(false);
    expect($('#dj-sax').hasClass('section--alt')).toBe(true);
    expect($('#dj-sax').hasClass('image-text-split--reverse')).toBe(true);
    expect($('#music-styles').hasClass('section--alt')).toBe(false);
    expect($('#vinyl').hasClass('section--alt')).toBe(true);
    expect($('#gigs').hasClass('section--alt')).toBe(false);
    expect($('#gigs').hasClass('image-text-split--reverse')).toBe(true);
    expect($('#gear').hasClass('section--alt')).toBe(true);
    expect($('#career-highlights').hasClass('section--alt')).toBe(false);
  });

  it('keeps verbatim approach, sax, vinyl, gigs, and gear copy with tracking', () => {
    expect($('#approach h2').text()).toBe(
      'A Love for Dance Music and Approach to DJ’ing',
    );
    expect($('#approach img').attr('src')).toBe(
      '/images/corporate-event-dj/dj-misha-playing-dance-music.webp',
    );
    expect($('#approach img').attr('alt')).toBe(
      'DJ Misha playing dance music at a 40th birthday party',
    );
    expect(normalizeText($('#approach p').text())).toContain(
      'DJ Misha is a dedicated and passionate DJ, who understands the emotional power of music',
    );

    expect($('#dj-sax h2').text()).toBe('DJ and Saxophone Performance');
    expect($('#dj-sax img').attr('src')).toBe(
      '/images/sax-page-mock/sax-fireplace-0322.webp',
    );
    expect($('#dj-sax img').attr('alt')).toBe(
      'Saxophonist Jason Whitmore playing live',
    );
    const saxLink = $('#dj-sax a[href="/dj-saxophone/"]');
    expect(saxLink.text()).toBe('DJ and Saxophone');
    expect(saxLink.attr('data-track-event')).toBe('internal_link_click');
    expect(saxLink.attr('data-track-location')).toBe('body');
    expect(saxLink.attr('data-track-label')).toBe('to_sax');

    expect($('#vinyl h2').text()).toBe('Vinyl Enthusiast and Selector');
    expect($('#vinyl img').attr('src')).toBe(
      '/images/vinyl-records-page/hero-vinyl.webp',
    );
    expect($('#vinyl img').attr('alt')).toBe(
      'DJ Misha performing at a DJ booth with two turntables',
    );
    expect($('#vinyl p')).toHaveLength(2);
    const vinylLink = $('#vinyl a[href="/services/vinyl-dj-san-diego/"]');
    expect(vinylLink.text()).toBe('all-vinyl DJ set');
    expect(vinylLink.attr('data-track-event')).toBe('internal_link_click');
    expect(vinylLink.attr('data-track-location')).toBe('body');
    expect(vinylLink.attr('data-track-label')).toBe('to_vinyl');

    expect($('#gigs h2').text()).toBe('Current Day Gigs and Performances');
    expect($('#gigs img').attr('src')).toBe(
      '/images/corporate-event-dj/dj-misha-pacific-magazine.webp',
    );
    expect($('#gigs img').attr('alt')).toBe(
      'DJ Misha playing music for Pacific Magazine',
    );
    const gigsWedding = $('#gigs a[href="/services/wedding-dj-in-san-diego/"]');
    expect(gigsWedding.text()).toBe('wedding DJ');
    expect(gigsWedding.attr('data-track-label')).toBe('to_wedding');
    expect(gigsWedding.attr('rel') || '').not.toMatch(/nofollow/);

    expect($('#gear').hasClass('highlight-panel')).toBe(true);
    expect($('#gear h2').text()).toBe('Professional DJ Gear and Equipment');
    expect($('#gear p')).toHaveLength(2);
    const gearWedding = $('#gear a[href="/services/wedding-dj-in-san-diego/"]');
    expect(gearWedding.text()).toBe('wedding');
    expect(gearWedding.attr('data-track-event')).toBe('internal_link_click');
    expect(gearWedding.attr('data-track-location')).toBe('body');
    expect(gearWedding.attr('data-track-label')).toBe('to_wedding');
  });

  it('renders the six music-style cards and the tracked music page link', () => {
    expect($('#music-styles').hasClass('feature-grid--horizontal')).toBe(true);
    expect($('#music-styles .section-heading__eyebrow').text()).toBe(
      'what he spins',
    );
    expect($('#music-styles h2').text()).toBe('DJ Misha’s Music Styles');
    expect(normalizeText($('#music-styles .feature-grid__intro').text())).toBe(
      'DJ Misha blends modern dance music from track to track to keep the room moving — dive deeper on the music page.',
    );

    const musicLink = $('#music-styles a[href="/music/"]');
    expect(musicLink.text()).toBe('music page');
    expect(musicLink.attr('data-track-event')).toBe('internal_link_click');
    expect(musicLink.attr('data-track-location')).toBe('body');
    expect(musicLink.attr('data-track-label')).toBe('to_music');

    expect(
      $('#music-styles .feature-card__title')
        .map((_, el) => $(el).text().trim())
        .get(),
    ).toEqual([
      'House Music',
      'Electronic & EDM',
      'Top 40 & Dance Pop',
      '80s, 90s, 2000s & 2010s',
      'Hip-Hop & R&B',
      'Lounge, Nu-Disco, Funk & More',
    ]);
    expect(
      $('#music-styles .feature-card')
        .map((_, el) => normalizeText($(el).find('.feature-card__body').text()))
        .get(),
    ).toEqual([
      "Deep, tech, progressive, and melodic house — the rhythm-driven foundation where DJ Misha's sound started and still lives.",
      'High-energy festival-style tracks and driving drops for the peak moments of the night.',
      'Crowd-pleasing anthems and modern remixes that bridge hardcore music fans and casual listeners.',
      'Feel-good throwbacks across four decades that pull every generation onto the dance floor.',
      'Essential basslines and classics for crowds that want edge, bounce, and swagger.',
      'Groovy nu-disco, funk, downtempo, trip hop, electronica, and chillout sets for cocktail hours, dinners, and everything in between.',
    ]);
  });

  it('renders the five career highlight timeline items and the Kaskade link', () => {
    expect($('#career-highlights .section-heading__eyebrow').text()).toBe(
      'the story so far',
    );
    expect($('#career-highlights h2').text()).toBe(
      'Career Highlights and Experience',
    );
    expect(
      $('#career-highlights .timeline-item__title')
        .map((_, el) => $(el).text().trim())
        .get(),
    ).toEqual([
      'Starting Out as a DJ',
      'Nightlife and Club Experience',
      'Past Clients — Global Brands and Corporate Events',
      'Past Clients — Local Brands & Venues in San Diego',
      'Early Life Musical Influences',
    ]);
    expect(
      $('#career-highlights a[href="https://www.kaskademusic.com/"]').text(),
    ).toBe('Kaskade');
    expect(normalizeText($('#career-highlights').text())).toContain(
      'DJ Misha’s journey as a disc jockey officially began in the summer of 2001',
    );
  });

  it('pairs the Reserve Your Date CTA with the hidden-trigger contact form', () => {
    expect(normalizeText($('.call-to-action h2').text())).toBe(
      'Exceptional events deserve the right soundtrack',
    );
    expect($('.call-to-action p').text()).toBe(
      "Let's bring your musical vision to life",
    );
    expect($('.call-to-action [data-mscf-open]').text()).toBe(
      'Reserve Your Date',
    );
  });

  it('emits the existing WebPage JSON-LD and the corrected footer overview', () => {
    const webpage = schemas().find((schema) => schema['@type'] === 'WebPage');
    expect(webpage).toMatchObject({
      url: canonicalUrl,
      headline: 'About DJ Misha',
      mainEntityOfPage: canonicalUrl,
    });

    expect(normalizeText($('.footer-overview-text').text())).toBe(
      "DJ Misha brings professional experience and today's sound to create unforgettable moments at San Diego events.",
    );
    expect($('.footer-overview-text').text()).not.toContain('today`s');
  });
});
