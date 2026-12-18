import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { load } from 'cheerio';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pagePath = path.join(
  root,
  'dist/services/party-birthday-dj-in-san-diego/index.html',
);
const html = fs.readFileSync(pagePath, 'utf8');
const $ = load(html);

const title = 'Birthday Party DJ in San Diego for Private Events - DJ Misha';
const description =
  'Birthday party DJ in San Diego for private parties, milestone birthdays and anniversaries. Professional sound system and a DJ set built around your guests.';
const canonicalUrl =
  'https://djmisha.com/services/party-birthday-dj-in-san-diego/';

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
    question: 'Can We Make a Playlist?',
    answer:
      "Yes. DJ Misha wants to know the music you and your guests love. With every booking, you get a conversation about the music before your event. You can build a playlist on Spotify and share it with DJ Misha to show your preferences. Collaborating with clients and curating the music for a DJ set is DJ Misha's favorite part of the work.",
  },
  {
    question: 'Does the DJ Take Requests?',
    answer:
      'Guests often want to talk to the DJ and ask for a song. DJ Misha is glad to hear requests and talk with your guests. He makes the final call on whether a request fits the moment, so the dance floor keeps its flow. Taking requests can pull focus from mixing, so DJ Misha encourages an early conversation about the music you love.',
  },
  {
    question: 'What Should I Budget for DJ Services?',
    answer:
      'For private parties, the starting rate for a 4-hour DJ set is $2,000. That rate includes DJ Misha playing music for the duration of the event, a professional sound system, and setup and breakdown of the equipment.',
  },
  {
    question: 'Can DJ Misha Travel to My Destination or City?',
    answer:
      'Yes. DJ Misha travels nationally and internationally to perform at your destination. Travel expenses include air, ground and meals, and he arranges a sound system through a local vendor. He also handles the travel booking, so the planning stays on his side of the table.',
  },
  {
    question: 'How Do I Book DJ Misha for My Party?',
    answer:
      'Planning a wedding or a company celebration? DJ Misha offers wedding DJ and corporate event DJ services as well. Reach out to DJ Misha on his contact page with your date and details. If he is available, a deposit secures your date. Deposits are accepted by Venmo, PayPal, credit card or cash. DJ Misha looks forward to hearing from you.',
  },
];

describe('party and birthday DJ page', () => {
  it('uses the approved title, 155-character description, and canonical URL', () => {
    expect($('title').text()).toBe(title);
    expect(title).toHaveLength(60);
    expect($('meta[name="description"]').attr('content')).toBe(description);
    expect(description).toHaveLength(155);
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
      '#why-dj-misha',
      '#what-the-dj-does',
      '#six',
      '#the-music',
      '#whats-included',
      '#party-dj-faqs',
      'cta',
    ]);
  });

  it('matches the corporate hero slot order', () => {
    expect($('h1')).toHaveLength(1);
    expect($('.hero-headline p').text()).toBe(
      "High-Energy DJ Set for Your Party's Dance Floor",
    );
    expect($('.hero-title h1').text()).toBe('Party & Birthday DJ in San Diego');
    expect($('.hero-scroll-indicator').attr('href')).toBe('#intro');
    expect($('.hero-section').attr('aria-label')).toBe(
      'Turntables and mixer on a DJ booth lit in blue',
    );
    expect($('.hero-section').attr('style')).toContain('/images/banner.webp');
  });

  it('keeps the surgical intro sentence and live body copy', () => {
    expect(normalizeText($('#intro p').first().text())).toContain(
      'Planning a birthday party or private event in San Diego? DJ Misha is a professional birthday party DJ for private parties and special events.',
    );
    expect($('#intro h2').text()).toBe(
      'A San Diego DJ for Private Parties and Birthdays',
    );
    expect($('#why-dj-misha h2').text()).toBe(
      'Why Hire DJ Misha for Your Party',
    );
    expect($('#what-the-dj-does').hasClass('highlight-panel')).toBe(true);
    expect($('#what-the-dj-does h2').text()).toBe(
      'What the DJ Does at Your Party',
    );
    expect($('#whats-included').hasClass('feature-grid--horizontal')).toBe(
      true,
    );
    expect($('#whats-included').hasClass('section--alt')).toBe(true);
    expect($('#whats-included h2').text()).toBe(
      "What's Included When You Book DJ Misha",
    );
    expect(
      $('#whats-included .feature-card__title')
        .map((_, el) => $(el).text().trim())
        .get(),
    ).toEqual([
      'Professional Sound System',
      'Music, Setup, and Breakdown',
      'Early Arrival and Sound Check',
    ]);
    expect($('#six .section-heading__eyebrow').text()).toBe('reviews');
    expect($('#party-dj-faqs .section-heading__eyebrow').text()).toBe('faqs');
    expect($('#party-dj-faqs .section-heading__title').text()).toBe(
      'Party DJ FAQs',
    );
    expect($('#the-music h2').text()).toBe('The Music DJ Misha Plays');
    expect($('#the-music a[href="/dj-saxophone/"]').text()).toBe(
      'DJ and saxophone',
    );
  });

  it('uses the six anchor links in order', () => {
    const links = $('.section-nav a')
      .map((_, el) => `${$(el).text()} ${$(el).attr('href')}`)
      .get();

    expect($('.section-nav').hasClass('section-nav--sticky')).toBe(false);
    expect(links).toEqual([
      'Why DJ Misha #why-dj-misha',
      'What to Expect #what-the-dj-does',
      'Reviews #six',
      'The Music #the-music',
      "What's Included #whats-included",
      'FAQs #party-dj-faqs',
    ]);
  });

  it('serves the two split photos as WebP with the approved alt text', () => {
    expect($('#why-dj-misha img').attr('src')).toBe(
      '/images/corporate-event-dj/dj-misha-pacific-magazine.webp',
    );
    expect($('#why-dj-misha img').attr('alt')).toBe(
      'DJ Misha spinning dance music at a private event',
    );
    expect($('#why-dj-misha').hasClass('image-text-split--reverse')).toBe(
      false,
    );
    expect($('#the-music img').attr('src')).toBe(
      '/images/corporate-event-dj/dj-misha-playing-dance-music.webp',
    );
    expect($('#the-music img').attr('alt')).toBe(
      'DJ Misha mixing dance music for guests at a private event',
    );
    expect($('#the-music').hasClass('image-text-split--reverse')).toBe(true);
  });

  it('renders the five live FAQs, $2,000 budget, and Reserve Your Date CTA', () => {
    const questions = $('#party-dj-faqs h3')
      .map((_, el) => normalizeText($(el).text()))
      .get();

    expect(questions).toEqual(faqItems.map((item) => item.question));
    expect($('#party-dj-faqs').text()).toContain('$2,000');
    expect($('#party-dj-faqs a[href="https://spotify.com"]').text()).toBe(
      'Spotify',
    );
    expect(
      $('#party-dj-faqs a[href="/services/wedding-dj-in-san-diego/"]').text(),
    ).toBe('wedding DJ');
    expect(
      $(
        '#party-dj-faqs a[href="/services/corporate-event-dj-in-san-diego/"]',
      ).text(),
    ).toBe('corporate event DJ');
    expect($('#party-dj-faqs a[href="/contact/"]').text()).toBe('contact page');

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
      $('#six .homepage-review-candidate')
        .map((_, el) => $(el).attr('data-review-id'))
        .get(),
    ).toEqual([
      '6f388345',
      'c83dba55',
      '3cd304b7',
      'df996c43',
      '438aab28',
      'eaa53c5d',
    ]);
    expect(
      $('#six .homepage-review-candidate .review-author')
        .map((_, el) => $(el).text().trim())
        .get(),
    ).toEqual([
      'Robert Guiles',
      'Kimmy J',
      'Brett Lentz',
      'themahongroup',
      'Jennifer Golden',
      'Gaby Picquet',
    ]);
  });

  it('publishes FAQPage, Service, and BreadcrumbList without a price or offer', () => {
    const all = schemas();
    const faq = all.find((schema) => schema['@type'] === 'FAQPage');
    const service = all.find((schema) => schema['@type'] === 'Service');
    const breadcrumbs = all.find(
      (schema) => schema['@type'] === 'BreadcrumbList',
    );

    expect(faq.mainEntity).toHaveLength(5);
    expect(
      faq.mainEntity.map((item) => [item.name, item.acceptedAnswer.text]),
    ).toEqual(faqItems.map((item) => [item.question, item.answer]));
    expect(faq.mainEntity[2].acceptedAnswer.text).toContain('$2,000');

    expect(service).toMatchObject({
      '@id': `${canonicalUrl}#service`,
      name: 'Birthday Party DJ in San Diego',
      serviceType: 'Birthday and private party DJ',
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
      [3, 'Party & Birthday DJ', canonicalUrl],
    ]);
  });
});

describe('Reserve Your Date CTA labels', () => {
  it('updates the homepage and corporate event DJ buttons', () => {
    const home = load(
      fs.readFileSync(path.join(root, 'dist/index.html'), 'utf8'),
    );
    const corporate = load(
      fs.readFileSync(
        path.join(
          root,
          'dist/services/corporate-event-dj-in-san-diego/index.html',
        ),
        'utf8',
      ),
    );

    expect(home('#five a.button.special').attr('href')).toBe('/contact/');
    expect(home('#five a.button.special').text().trim()).toBe(
      'Reserve Your Date',
    );
    expect(home('#five').html()).not.toMatch(/<\/a>\s*>/);
    expect(corporate('.call-to-action [data-mscf-open]').text()).toBe(
      'Reserve Your Date',
    );
  });
});
