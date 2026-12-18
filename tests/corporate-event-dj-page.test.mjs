import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { load } from 'cheerio';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pagePath = path.join(
  root,
  'dist/services/corporate-event-dj-in-san-diego/index.html',
);
const html = fs.readFileSync(pagePath, 'utf8');
const $ = load(html);

const title = 'San Diego Corporate Event DJ for Company Parties - DJ Misha';
const description =
  'San Diego corporate event DJ for company holiday parties, conferences, galas and brand launches. Pro sound, lighting, AV and live sax. Check your date.';
const canonicalUrl =
  'https://djmisha.com/services/corporate-event-dj-in-san-diego/';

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
    question: 'Do you DJ company holiday parties?',
    answer:
      "Yes. Company holiday parties are one of DJ Misha's busiest corporate bookings, from intimate executive dinners to full-company dance floors. Reach out early for November and December dates since prime Fridays and Saturdays fill fast.",
  },
  {
    question: 'Can we add live saxophone to a corporate event?',
    answer:
      'Yes. DJ Misha regularly pairs his DJ set with a live saxophonist for company holiday parties, galas, and VIP receptions. See the DJ and saxophone in San Diego page for video and details.',
  },
  {
    question:
      'Can you handle sound, lighting, and AV production for our event?',
    answer:
      'Yes. Beyond DJing, DJ Misha can build out a tailored sound system, lighting package, and audio-visual setup to match your venue and program — including Shure wireless microphones for speeches, panels, and awards, plus clean MC announcements to keep the night on schedule.',
  },
  {
    question: 'What kind of music do you play for a mixed corporate crowd?',
    answer:
      "DJ Misha reads the room and blends modern dance music, house, pop, disco, throwback favorites, and clean crowd-pleasers so every age group feels included. Before the event, he'll review your brand vibe, must-plays, and any do-not-play tracks. Explore the music to hear his style.",
  },
  {
    question:
      'Are you insured, and can you provide a certificate of insurance?',
    answer:
      'Yes. DJ Misha carries event insurance and can provide a certificate of insurance for your venue upon request.',
  },
  {
    question: 'How much does a corporate event DJ cost?',
    answer:
      'Quotes depend on your event length, date, guest count, production or AV needs, and add-ons like live saxophone or lighting. Reach out with your event details for a fast, exact quote, or read our guide on how much a DJ costs for a general breakdown.',
  },
  {
    question: 'Do you travel outside San Diego for corporate events?',
    answer:
      'Yes. DJ Misha performs across San Diego County, Orange County, and throughout the United States for conferences, retreats, and brand events.',
  },
];

describe('corporate event DJ page', () => {
  it('uses the approved title, 151-character description, and canonical URL', () => {
    expect($('title').text()).toBe(title);
    expect(title).toHaveLength(59);
    expect($('meta[name="description"]').attr('content')).toBe(description);
    expect(description).toHaveLength(151);
    expect(description).not.toMatch(/\$/);
    expect($('link[rel="canonical"]').attr('href')).toBe(canonicalUrl);
    expect($('meta[property="og:title"]').attr('content')).toBe(title);
    expect($('meta[property="og:description"]').attr('content')).toBe(
      description,
    );
    expect($('meta[property="og:url"]').attr('content')).toBe(canonicalUrl);
    expect($('meta[property="og:image"]').attr('content')).toMatch(/\.webp$/);
    expect($('meta[name="twitter:title"]').attr('content')).toBe(title);
    expect($('meta[name="twitter:description"]').attr('content')).toBe(
      description,
    );
  });

  it('stacks the twelve sections in order', () => {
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
      '#events',
      '#watch-live',
      '#six',
      '#live-sax',
      '#sound-av',
      '#how-booking-works',
      '#corporate-event-dj-faqs',
      'cta',
    ]);
  });

  it('matches the wedding hero slot order', () => {
    expect($('h1')).toHaveLength(1);
    expect($('.hero-headline p').text()).toBe(
      'Modern Dance Music for Your Company Event',
    );
    expect($('.hero-title h1').text()).toBe('Corporate Event DJ in San Diego');
    expect($('.hero-scroll-indicator').attr('href')).toBe('#intro');
    expect($('.hero-section').attr('aria-label')).toBe(
      'Turntables and mixer on a DJ booth lit in blue',
    );
  });

  it('uses the seven anchor links in order', () => {
    const links = $('.section-nav a')
      .map((_, el) => `${$(el).text()} ${$(el).attr('href')}`)
      .get();

    expect($('.section-nav').hasClass('section-nav--sticky')).toBe(false);
    expect(links).toEqual([
      'Events #events',
      'Watch Live #watch-live',
      'Reviews #six',
      'Live Sax #live-sax',
      'Sound & AV #sound-av',
      'Booking #how-booking-works',
      'FAQs #corporate-event-dj-faqs',
    ]);
  });

  it('plays the Banana Republic video between the event grid and reviews', () => {
    const video = $('#watch-live');
    expect(video.find('.section-heading__title').text()).toBe(
      'See DJ Misha Live',
    );
    expect(video.find('.section-heading__eyebrow').text()).toBe('in action');
    expect(video.hasClass('section--alt')).toBe(true);
    expect(video.find('.video-facade').attr('data-video-id')).toBe(
      'TJjdCK0Qq1c',
    );
    expect(video.find('.video-facade').attr('data-video-title')).toBe(
      'DJ Misha performing live for Banana Republic',
    );
  });

  it('serves the three split photos as WebP with the approved alt text', () => {
    const photos = [
      ['#live-sax', '/images/sax-page-mock/sax-fireplace-0322.webp'],
      [
        '#sound-av',
        '/images/corporate-event-dj/dj-misha-pacific-magazine.webp',
      ],
      [
        '#how-booking-works',
        '/images/corporate-event-dj/dj-misha-playing-dance-music.webp',
      ],
    ];

    photos.forEach(([selector, src]) => {
      const image = $(`${selector} img`);
      expect(image.attr('src')).toBe(src);
      expect(image.attr('src')).toMatch(/\.webp$/);
      expect(fs.existsSync(path.join(root, 'public', src))).toBe(true);
    });

    expect($('#live-sax img').attr('alt')).toBe(
      'Saxophonist Jason Whitmore playing by a candlelit fireplace',
    );
    expect($('#sound-av img').attr('alt')).toBe(
      'DJ Misha playing music for Pacific Magazine',
    );
    expect($('#sound-av').hasClass('image-text-split--reverse')).toBe(true);
    expect($('#sound-av').hasClass('section--alt')).toBe(true);
    expect($('#how-booking-works img').attr('alt')).toBe(
      'DJ Misha playing dance music',
    );
    expect($('#how-booking-works a')).toHaveLength(0);
  });

  it('renders the seven approved FAQs and the homepage closing CTA', () => {
    const questions = $('#corporate-event-dj-faqs h3')
      .map((_, el) => normalizeText($(el).text()))
      .get();

    expect(questions).toEqual(faqItems.map((item) => item.question));
    expect($('#corporate-event-dj-faqs a[href="/dj-saxophone/"]').text()).toBe(
      'DJ and saxophone in San Diego',
    );
    expect($('#corporate-event-dj-faqs a[href="/music/"]').text()).toBe(
      'the music',
    );
    expect(
      $(
        '#corporate-event-dj-faqs a[href="/blog/prices-rates-and-average-cost-for-hiring-a-dj/"]',
      ).text(),
    ).toBe('how much a DJ costs');

    expect(normalizeText($('.call-to-action h2').text())).toBe(
      'Exceptional events deserve the right soundtrack',
    );
    expect($('.call-to-action p').text()).toBe(
      "Let's bring your musical vision to life",
    );
    expect($('.call-to-action [data-mscf-open]').text()).toBe(
      'Reserve Your Date',
    );
    expect($('#mscf-modal').length).toBe(1);
    expect($('#mscf-trigger-btn').length).toBe(0);
    expect($('#footer.trust-footer').text()).toContain(
      '5 Stars from 92 Reviews',
    );
    expect(
      $('#six .homepage-review-candidate .review-author')
        .map((_, el) => $(el).text().trim())
        .get(),
    ).toEqual(['Rose Y', 'Rebecca Troyan', 'Alexandra Myers', 'Eva Hum']);
    expect(
      $('#six .homepage-review-selected .review-author')
        .map((_, el) => $(el).text().trim())
        .get(),
    ).toEqual(['Rose Y', 'Rebecca Troyan', 'Alexandra Myers']);
    expect(
      $('#events .feature-card')
        .map((_, card) => {
          const title = $(card).find('.feature-card__title').text().trim();
          const icon = $(card).find('path[d="M30 4V15"]').length
            ? 'mirror-ball'
            : $(card).find('path[d^="M31 8c2.5"]').length
              ? 'sparkle-burst'
              : $(card).find('g[transform="translate(18 57) rotate(12)"]')
                    .length
                ? 'champagne-toast'
                : $(card).find('path[d="M8 10H56V46H30L18 58V46H8Z"]').length
                  ? 'speech-note'
                  : 'other';
          return `${title} ${icon}`;
        })
        .get(),
    ).toEqual([
      'Company Holiday Parties champagne-toast',
      'Conferences & Conventions speech-note',
      'Galas & Awards Dinners mirror-ball',
      'Brand Activations & Retail Launches sparkle-burst',
    ]);
  });

  it('publishes FAQPage, Service, and BreadcrumbList without a price or offer', () => {
    const all = schemas();
    const faq = all.find((schema) => schema['@type'] === 'FAQPage');
    const service = all.find((schema) => schema['@type'] === 'Service');
    const breadcrumbs = all.find(
      (schema) => schema['@type'] === 'BreadcrumbList',
    );
    const webPage = all.find((schema) => schema['@type'] === 'WebPage');

    expect(webPage.name).toBe(title);
    expect(faq['@id']).toBe(`${canonicalUrl}#faq`);
    expect(faq.mainEntity).toHaveLength(7);
    expect(
      faq.mainEntity.map((item) => [item.name, item.acceptedAnswer.text]),
    ).toEqual(faqItems.map((item) => [item.question, item.answer]));

    expect(service).toMatchObject({
      '@id': `${canonicalUrl}#service`,
      name: 'Corporate Event DJ in San Diego',
      serviceType: 'Corporate event DJ',
      url: canonicalUrl,
      provider: { '@id': '#LocalBusiness' },
    });
    expect(service).not.toHaveProperty('offers');
    expect(service).not.toHaveProperty('price');
    expect(service).not.toHaveProperty('priceRange');
    expect(JSON.stringify(service)).not.toMatch(/\$|Offer|price/i);

    expect(
      breadcrumbs.itemListElement.map((item) => [
        item.position,
        item.name,
        item.item,
      ]),
    ).toEqual([
      [1, 'Home', 'https://djmisha.com/'],
      [2, 'DJ Services', 'https://djmisha.com/services/'],
      [3, 'Corporate Event DJ', canonicalUrl],
    ]);

    const pageSchemas = [faq, service, breadcrumbs];
    expect(JSON.stringify(pageSchemas)).not.toMatch(/\$|Offer/);
  });
});
