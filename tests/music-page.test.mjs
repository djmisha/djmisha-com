import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { load } from 'cheerio';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pagePath = path.join(root, 'dist/music/index.html');
const html = fs.readFileSync(pagePath, 'utf8');
const $ = load(html);

const title = 'The Music Behind Great Events - DJ Misha';
const description =
  'Discover how DJ Misha curates custom sets for all types of events. Dance music and versatile genre expertise that create unforgettable experiences.';
const canonicalUrl = 'https://djmisha.com/music/';
const ogImage =
  'https://djmisha.com/images/Best-San-Diego-DJ-djmisha.com-12.jpg';

const reviewIds = [
  'fb39dea6',
  '6f388345',
  '4f8d5396',
  'daa439c6',
  'e099315f',
  '36e3f3bf',
  'cd3a0979',
  '94fe245a',
  'ef671e33',
];

function normalizeText(text) {
  return text.replace(/\s+/g, ' ').trim();
}

function schemas() {
  return $('script[type="application/ld+json"]')
    .map((_, el) => JSON.parse($(el).text()))
    .get()
    .flat();
}

function headingWords(text) {
  return new Set(
    normalizeText(text)
      .toLowerCase()
      .replace(/[^a-z0-9\s']/g, ' ')
      .split(/\s+/)
      .filter(Boolean),
  );
}

describe('music page', () => {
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

  it('uses the landing layout, default footer, and contact form', () => {
    expect($('body').hasClass('landing')).toBe(true);
    expect($('#sidebar')).toHaveLength(0);
    expect($('#footer')).toHaveLength(1);
    expect($('#footer').hasClass('trust-footer')).toBe(false);
    expect($('.trust-footer')).toHaveLength(0);
    expect($('#mscf-modal')).toHaveLength(1);
    expect($('#mscf-trigger-btn')).toHaveLength(0);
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
      '#intro',
      'nav',
      '#every-event-is-a-custom-experience',
      '#the-music-dj-misha-plays',
      '#listen-to-dj-mishas-music',
      '#how-dj-misha-curates-a-set',
      '#working-with-clients-on-music',
      '#executing-the-music-on-event-day',
      '#six',
      '#what-does-a-dj-actually-do',
      '#how-people-experience-music-at-events',
      '#how-music-sets-the-tone-and-vibe',
      'cta',
    ]);
  });

  it('renders the specified hero, heading hierarchy, and section nav', () => {
    expect($('.hero-section')).toHaveLength(1);
    expect($('.hero-section').attr('aria-label')).toBe(
      'DJ Misha mixing on a controller at an evening event',
    );
    expect($('.hero-section').attr('style')).toContain(
      '/images/music/hero.webp',
    );
    expect($('.hero-section').attr('style')).toContain(
      'background-position: center',
    );
    expect($('.hero-headline p').text()).toBe(
      'The Right Music, For Your Event, At Every Moment',
    );
    expect($('h1')).toHaveLength(1);
    expect($('.hero-title h1').text()).toBe('The Music Behind Great Events');
    expect($('.hero-scroll-indicator').attr('href')).toBe('#intro');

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
      'Custom Experience #every-event-is-a-custom-experience',
      'Music Styles #the-music-dj-misha-plays',
      'Listen #listen-to-dj-mishas-music',
      'Curating a Set #how-dj-misha-curates-a-set',
      'Working With Clients #working-with-clients-on-music',
      'Event Day #executing-the-music-on-event-day',
      'What a DJ Does #what-does-a-dj-actually-do',
      'Shared Experience #how-people-experience-music-at-events',
      'Tone and Vibe #how-music-sets-the-tone-and-vibe',
    ]);

    for (const href of $('main a[href^="#"]')
      .map((_, link) => $(link).attr('href'))
      .get()) {
      if (href.startsWith('#homepage-review-detail-')) continue;
      expect($(`main ${href}`)).toHaveLength(1);
    }
  });

  it('alternates section backgrounds without adjacent clashes', () => {
    expect(
      $('#every-event-is-a-custom-experience').hasClass('section--alt'),
    ).toBe(false);
    expect($('#the-music-dj-misha-plays').hasClass('section--alt')).toBe(true);
    expect($('#listen-to-dj-mishas-music').hasClass('section--alt')).toBe(
      false,
    );
    expect($('#how-dj-misha-curates-a-set').hasClass('section--alt')).toBe(
      true,
    );
    expect(
      $('#how-dj-misha-curates-a-set').hasClass('image-text-split--reverse'),
    ).toBe(true);
    expect($('#working-with-clients-on-music').hasClass('section--alt')).toBe(
      false,
    );
    expect(
      $('#executing-the-music-on-event-day').hasClass('section--alt'),
    ).toBe(true);
    expect($('#six').hasClass('section--alt')).toBe(false);
    expect($('#what-does-a-dj-actually-do').hasClass('section--alt')).toBe(
      true,
    );
    expect(
      $('#what-does-a-dj-actually-do').hasClass('image-text-split--reverse'),
    ).toBe(true);
    expect(
      $('#how-people-experience-music-at-events').hasClass('section--alt'),
    ).toBe(false);
    expect(
      $('#how-music-sets-the-tone-and-vibe').hasClass('section--alt'),
    ).toBe(true);
  });

  it('keeps eyebrows free of words repeated from each section heading', () => {
    const sections = [
      [
        '#the-music-dj-misha-plays',
        'what he spins',
        'The Music DJ Misha Plays',
      ],
      [
        '#listen-to-dj-mishas-music',
        'hear the sound',
        'Listen to DJ Misha’s Music',
      ],
      ['#six', 'from the dance floor', 'What Clients Say About the Music'],
    ];

    for (const [selector, eyebrow, heading] of sections) {
      expect($(selector).find('.section-heading__eyebrow').text()).toBe(
        eyebrow,
      );
      expect(normalizeText($(selector).find('h2').first().text())).toBe(
        heading,
      );
      const overlap = [...headingWords(eyebrow)].filter((word) =>
        headingWords(heading).has(word),
      );
      if (selector === '#six') {
        expect(overlap).toEqual(['the']);
      } else {
        expect(overlap).toEqual([]);
      }
    }
  });

  it('keeps verbatim intro, custom-experience, and destination-wedding tracking', () => {
    expect(normalizeText($('#intro p').first().text())).toContain(
      'Music is the heartbeat of every great event',
    );
    expect(normalizeText($('#intro').text())).toContain(
      'The Right Music, For Your Crowd, At Every Moment',
    );

    expect($('#every-event-is-a-custom-experience h2').text()).toBe(
      'Every Event is a Custom Experience',
    );
    expect($('#every-event-is-a-custom-experience img').attr('src')).toBe(
      '/images/music/dj-misha-outdoor-festival.webp',
    );
    expect($('#every-event-is-a-custom-experience figcaption').text()).toBe(
      'DJ Misha playing at Uncorked Wine Festival',
    );
    expect($('#every-event-is-a-custom-experience p')).toHaveLength(3);
    expect(
      normalizeText($('#every-event-is-a-custom-experience').text()),
    ).toContain('your guests will feel the difference');

    const destination = $(
      '#every-event-is-a-custom-experience a[href="/services/destination-wedding-dj/"]',
    );
    expect(destination.text()).toBe('destination wedding');
    expect(destination.attr('data-track-event')).toBe('internal_link_click');
    expect(destination.attr('data-track-location')).toBe('body');
    expect(destination.attr('data-track-label')).toBe('to_destination');
  });

  it('renders the six music-style cards with verbatim bullet copy', () => {
    expect(
      $('#the-music-dj-misha-plays').hasClass('feature-grid--horizontal'),
    ).toBe(true);
    expect(
      normalizeText($('#the-music-dj-misha-plays .feature-grid__intro').text()),
    ).toContain('DJ Misha specializes in modern dance music');
    expect(
      normalizeText($('#the-music-dj-misha-plays .feature-grid__intro').text()),
    ).toContain('DJ Misha’s roots are in house music');
    expect(
      $('#the-music-dj-misha-plays .feature-card__title')
        .map((_, el) => $(el).text().trim())
        .get(),
    ).toEqual([
      'House Music',
      'Electronic & EDM',
      'Top 40 & Pop Dance Hits',
      '80s, 90s, 2000s & 2010s Hits',
      'Lounge & Ambient',
      'Hip-Hop & R&B',
    ]);
    expect(
      normalizeText(
        $('#the-music-dj-misha-plays .feature-card')
          .eq(1)
          .find('.feature-card__body')
          .text(),
      ),
    ).toBe(
      'high-energy festival-style tracks for moments that demand peak intensity',
    );
    expect(
      normalizeText($('#the-music-dj-misha-plays .feature-grid__intro').text()),
    ).not.toContain('The breadth of that repertoire means DJ Misha can serve any room');
    expect(
      normalizeText($('#the-music-dj-misha-plays .feature-grid__outro').text()),
    ).toBe(
      'The breadth of that repertoire means DJ Misha can serve any room — from a corporate cocktail hour to a late-night open dance floor — keeping the music fresh, authentic, and right for each unique setting.',
    );
    expect(
      $('#the-music-dj-misha-plays .feature-grid__items').next().attr('class'),
    ).toBe('feature-grid__outro');
  });

  it('renders the three listen cards with tracked outbound links', () => {
    expect(
      $('#listen-to-dj-mishas-music').hasClass('feature-grid--horizontal'),
    ).toBe(true);
    expect(
      $('#listen-to-dj-mishas-music .feature-card__title')
        .map((_, el) => $(el).text().trim())
        .get(),
    ).toEqual(['Spotify Playlists', 'SoundCloud Mixes', 'Serato DJ Playlists']);

    const outbound = [
      [
        'https://open.spotify.com/user/djmisha',
        'spotify',
        'Listen on Spotify →',
      ],
      [
        'https://soundcloud.com/djmisha',
        'soundcloud',
        'Listen to mixes on SoundCloud →',
      ],
      [
        'https://serato.com/playlists/DJ_Misha_San_Diego',
        'serato',
        'View live set track lists on Serato →',
      ],
    ];

    for (const [href, label, text] of outbound) {
      const link = $(`#listen-to-dj-mishas-music a[href="${href}"]`);
      expect(normalizeText(link.text())).toBe(text);
      expect(link.attr('data-track-event')).toBe('outbound_click');
      expect(link.attr('data-track-location')).toBe('body');
      expect(link.attr('data-track-label')).toBe(label);
    }
  });

  it('keeps curation and client copy, drops the old inline Google quotes, and uses the specified photos', () => {
    expect($('#how-dj-misha-curates-a-set img').attr('src')).toBe(
      '/images/music/dj-misha-vinyl-turntables.webp',
    );
    expect($('#how-dj-misha-curates-a-set figcaption').text()).toBe(
      'DJ Misha spinning records for Pacific Magazine',
    );
    expect($('#how-dj-misha-curates-a-set p')).toHaveLength(4);
    expect(normalizeText($('#how-dj-misha-curates-a-set').text())).toContain(
      'Curating a DJ set is not the same as making a playlist.',
    );

    expect($('#working-with-clients-on-music img').attr('src')).toBe(
      '/images/music/dj-misha-crowd-event.webp',
    );
    expect($('#working-with-clients-on-music figcaption').text()).toBe(
      'DJ Misha playing dance music at Margarita Month Festival',
    );
    expect($('#working-with-clients-on-music p')).toHaveLength(4);
    expect(normalizeText($('#working-with-clients-on-music').text())).toContain(
      'Music is personal.',
    );

    expect(html).not.toContain('Jennifer. via Google');
    expect(html).not.toContain('Quinn T. via Google');
    expect($('.testimonial')).toHaveLength(0);
  });

  it('renders event-day, philosophy, and tone sections with verbatim copy', () => {
    expect(
      $('#executing-the-music-on-event-day').hasClass('highlight-panel'),
    ).toBe(true);
    expect($('#executing-the-music-on-event-day h2').text()).toBe(
      'Executing the Music on Event Day',
    );
    expect($('#executing-the-music-on-event-day p')).toHaveLength(3);

    expect($('#what-does-a-dj-actually-do img').attr('src')).toBe(
      '/images/sax-page-mock/sax-room-0117-notv.webp',
    );
    expect($('#what-does-a-dj-actually-do p')).toHaveLength(3);

    expect(
      $('#how-people-experience-music-at-events').hasClass(
        'centered-text-block--left',
      ),
    ).toBe(true);
    expect($('#how-people-experience-music-at-events p')).toHaveLength(3);

    expect(
      $('#how-music-sets-the-tone-and-vibe').hasClass('highlight-panel'),
    ).toBe(true);
    expect($('#how-music-sets-the-tone-and-vibe p')).toHaveLength(3);
    expect(
      normalizeText($('#how-music-sets-the-tone-and-vibe').text()),
    ).toContain('That’s the power of a great DJ.');
  });

  it('renders the nine playlist photo reviews with three desktop cards', () => {
    const testimonials = $('.homepage-testimonials');
    expect(testimonials.attr('data-desktop-card-count')).toBe('3');
    expect(testimonials.find('.homepage-review-candidate')).toHaveLength(9);
    expect(
      testimonials
        .find('.homepage-review-candidate')
        .map((_, el) => $(el).attr('data-review-id'))
        .get(),
    ).toEqual(reviewIds);
    expect(testimonials.find('.homepage-review-selected')).toHaveLength(3);
    expect(
      testimonials.find('.homepage-review-candidate .homepage-review-avatar'),
    ).toHaveLength(9);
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

  it('emits the existing WebPage JSON-LD', () => {
    const webpage = schemas().find((schema) => schema['@type'] === 'WebPage');
    expect(webpage).toMatchObject({
      url: canonicalUrl,
      headline: 'Music',
      mainEntityOfPage: canonicalUrl,
    });
    expect(webpage.about).toContain(
      'Music is the heartbeat of every great event',
    );
  });
});
