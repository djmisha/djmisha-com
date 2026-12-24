import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { load } from 'cheerio';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function loadPage(relativePath) {
  return load(fs.readFileSync(path.join(root, 'dist', relativePath), 'utf8'));
}

function normalizeText(text) {
  return text.replace(/\s+/g, ' ').trim();
}

function schemas($) {
  return $('script[type="application/ld+json"]')
    .map((_, el) => JSON.parse($(el).text()))
    .get()
    .flat();
}

const weddingTitle = 'San Diego Wedding DJ - Ceremony to Dance Floor - DJ Misha';
const weddingDescription =
  'San Diego wedding DJ for your ceremony, cocktail hour and dance floor. Packages start at $2,500 for a 4-hour reception. Check your date with DJ Misha.';
const weddingUrl = 'https://djmisha.com/services/wedding-dj-in-san-diego/';
const weddingIntroAbout =
  "Think about the most fun wedding you've attended. What do you remember? There's a good chance your time on the dance floor stands out. The music was pumping, the atmosphere was electric, and every track hit at the right moment. That's the kind of experience DJ Misha creates. The music is one of the most important parts of the reception. With DJ Misha, it's not just about playing track after track. You get a custom DJ set built for you that shapes the atmosphere of the night and keeps your dance floor alive. Your wedding is about you. The music should match your vision.";

describe('Phase 1 homepage service card links', () => {
  const $ = loadPage('index.html');

  it('uses followed text links with the approved anchors and arrows', () => {
    const cards = [
      [
        '/services/wedding-dj-in-san-diego/',
        'San Diego Wedding DJ',
        'Wedding DJ',
      ],
      [
        '/services/corporate-event-dj-in-san-diego/',
        'San Diego Corporate Event DJ',
        'Corporate DJ',
      ],
      [
        '/services/party-birthday-dj-in-san-diego/',
        'Birthday Party DJ',
        'Private Party DJ',
      ],
    ];

    expect($('#services .service-card h3').map((_, el) => $(el).text()).get()).toEqual(
      cards.map(([, , heading]) => heading),
    );
    expect($('#services').text()).not.toMatch(/Learn More/);

    cards.forEach(([href, label]) => {
      const link = $(`#services a.service-card-link[href="${href}"]`);
      expect(link).toHaveLength(1);
      expect(link.hasClass('button')).toBe(false);
      expect(link.attr('rel') || '').not.toMatch(/nofollow/);
      expect(link.attr('aria-label')).toBeUndefined();
      expect(link.find('span').first().text()).toBe(label);
      expect(link.find('span[aria-hidden="true"]').text()).toBe('→');
      expect(normalizeText(link.text())).toBe(`${label} →`);
    });
  });

  it('keeps the Tools of the DJ services button followed', () => {
    const link = $('#two a.button[href="/services/"]');
    expect(link).toHaveLength(1);
    expect(link.text().trim()).toBe('View All Services');
    expect(link.attr('aria-label')).toBeUndefined();
    expect(link.attr('rel') || '').not.toMatch(/nofollow/);
  });
});

describe('Phase 1 pricing blog wedding anchor', () => {
  it('links San Diego wedding DJ to the wedding page', () => {
    const $ = loadPage(
      'blog/prices-rates-and-average-cost-for-hiring-a-dj/index.html',
    );
    const link = $('main a[href="/services/wedding-dj-in-san-diego/"]');
    expect(link).toHaveLength(1);
    expect(normalizeText(link.text())).toBe('San Diego wedding DJ');
    expect(link.attr('rel') || '').not.toMatch(/nofollow/);
    expect($('main').text()).not.toMatch(/San Diego wedding DJ pricing/);
  });
});

describe('Phase 1 wedding DJ page technical fixes', () => {
  const $ = loadPage('services/wedding-dj-in-san-diego/index.html');

  it('keeps title, description, H1, H2s, and section ids unchanged', () => {
    expect($('title').text()).toBe(weddingTitle);
    expect($('meta[name="description"]').attr('content')).toBe(
      weddingDescription,
    );
    expect($('h1').text()).toBe('Wedding DJ in San Diego');
    expect(
      $(
        'main h2.section-heading__title, main h2.svc-section-heading__title, main .call-to-action h2',
      )
        .map((_, el) => normalizeText($(el).text()))
        .get(),
    ).toEqual([
      'Why Choose DJ Misha for Your Wedding',
      'Testimonials for DJ Misha',
      'How the Music Is Chosen for Your Wedding',
      'Wedding DJ Service Package',
      'Tailored to your celebration',
      'The Timeline of Your Wedding Day Music',
      'San Diego Wedding DJ FAQs',
      'Exceptional events deserve the right soundtrack',
    ]);
    expect(
      [
        'intro',
        'why-choose-dj-misha-for-your-wedding',
        'testimonials-for-dj-misha',
        'how-the-music-is-chosen-for-your-wedding',
        'our-wedding-dj-service-package',
        'cost-of-our-dj-services',
        'the-timeline-of-your-wedding-day-music',
        'frequently-asked-questions-about-wedding-djs',
      ].every((id) => $(`#${id}`).length === 1),
    ).toBe(true);
    expect(
      $('.section-nav__link')
        .toArray()
        .map((el) => [normalizeText($(el).text()), $(el).attr('href')]),
    ).toEqual([
      ['Why DJ Misha', '#why-choose-dj-misha-for-your-wedding'],
      ['Your Music', '#how-the-music-is-chosen-for-your-wedding'],
      ["What's Included", '#our-wedding-dj-service-package'],
      ['Packages', '#cost-of-our-dj-services'],
      ['Timeline', '#the-timeline-of-your-wedding-day-music'],
      ['FAQs', '#frequently-asked-questions-about-wedding-djs'],
    ]);
  });

  it('follows the body About link and leaves the flyout nofollow', () => {
    const about = $('#intro a[href="/about/"]');
    const flyout = $('.lets-chat a.show-form[href="/contact/"]');

    expect(about).toHaveLength(1);
    expect(normalizeText(about.text())).toBe('DJ Misha');
    expect(about.attr('rel') || '').not.toMatch(/nofollow/);
    expect(normalizeText($('#intro').text())).toContain(
      'You get a custom DJ set built for you',
    );
    expect(
      $(
        '#intro a[href="/blog/your-wedding-your-music-how-i-spin-a-dj-set-tailored-to-your-vision/"]',
      ).text(),
    ).toBe('custom DJ set built for you');

    expect($('.call-to-action a[href="/contact/"]')).toHaveLength(0);
    expect($('.call-to-action h2').text()).toBe(
      'Exceptional events deserve the right soundtrack',
    );
    expect($('.call-to-action p').text()).toBe(
      "Let's bring your musical vision to life",
    );

    expect(flyout).toHaveLength(1);
    expect(flyout.attr('rel')).toMatch(/nofollow/);
  });

  it('syncs social titles and the wedding photo alt and caption', () => {
    expect($('meta[property="og:title"]').attr('content')).toBe(weddingTitle);
    expect($('meta[name="twitter:title"]').attr('content')).toBe(weddingTitle);
    expect($('#why-choose-dj-misha-for-your-wedding img').attr('alt')).toBe(
      'DJ Misha performing at a wedding',
    );
    expect(
      $('#why-choose-dj-misha-for-your-wedding figcaption').text().trim(),
    ).toBe('DJ Misha performing at a wedding');
    expect($('#how-the-music-is-chosen-for-your-wedding img').attr('alt')).toBe(
      'Couple dancing together at their San Diego wedding reception',
    );
    expect(
      $('#how-the-music-is-chosen-for-your-wedding figcaption'),
    ).toHaveLength(0);
    expect($('#our-wedding-dj-service-package img').attr('alt')).toBe(
      'Wedding couple entering their reception with arms raised',
    );
    expect($('#our-wedding-dj-service-package figcaption')).toHaveLength(0);
    expect($('#the-timeline-of-your-wedding-day-music img').attr('alt')).toBe(
      'Bride lifted on a packed wedding dance floor with pink uplighting',
    );
    expect($('#the-timeline-of-your-wedding-day-music figcaption')).toHaveLength(
      0,
    );
    expect($('main').text()).not.toMatch(/spinning dance records/);
  });

  it('publishes synced WebPage.about, Service, and BreadcrumbList JSON-LD', () => {
    const all = schemas($);
    const webPage = all.find((schema) => schema['@type'] === 'WebPage');
    const service = all.find((schema) => schema['@type'] === 'Service');
    const breadcrumbs = all.find(
      (schema) => schema['@type'] === 'BreadcrumbList',
    );

    expect(webPage.about).toBe(weddingIntroAbout);
    expect(webPage.about).not.toMatch(/…|\.\.\./);
    expect(webPage.about).not.toMatch(/Perfect Soundtrack/);

    expect(service).toMatchObject({
      '@id': `${weddingUrl}#service`,
      name: 'Wedding DJ in San Diego',
      serviceType: 'Wedding DJ',
      url: weddingUrl,
      provider: { '@id': '#LocalBusiness' },
      areaServed: [
        { '@type': 'City', name: 'San Diego' },
        { '@type': 'AdministrativeArea', name: 'San Diego County' },
      ],
    });
    expect(service).not.toHaveProperty('aggregateRating');
    expect(service).not.toHaveProperty('review');
    expect(JSON.stringify(service)).not.toMatch(/AggregateRating|Review/);

    expect(
      breadcrumbs.itemListElement.map((item) => [
        item.position,
        item.name,
        item.item,
      ]),
    ).toEqual([
      [1, 'Home', 'https://djmisha.com/'],
      [2, 'DJ Services', 'https://djmisha.com/services/'],
      [3, 'Wedding DJ', weddingUrl],
    ]);
  });

  it('publishes eight FAQPage entries with real apostrophes and matching questions', () => {
    const faq = schemas($).find((schema) => schema['@type'] === 'FAQPage');
    const questions = $('.faq-question-text')
      .map((_, el) => normalizeText($(el).text()))
      .get();

    expect(faq.mainEntity).toHaveLength(8);
    expect(questions).toEqual(faq.mainEntity.map((item) => item.name));
    expect(JSON.stringify(faq)).not.toMatch(/&apos;/);
    expect(faq.mainEntity.map((item) => item.name)).toEqual([
      'Can we see examples of the music you play at weddings?',
      'What does the booking process look like?',
      'What does the planning process look like?',
      'How do you handle our must-play and do-not-play lists?',
      'Can a Wedding DJ Take Song Requests?',
      'What Questions Should I Ask My Wedding DJ?',
      'How Many Hours Does a DJ Play at a Wedding?',
      'Does DJ Misha Perform at Destination Weddings?',
    ]);
    expect(faq.mainEntity[0].acceptedAnswer.text).toContain(
      "DJ Misha's Spotify profile",
    );
    expect(faq.mainEntity[5].acceptedAnswer.text).toContain(
      'hiring a wedding DJ',
    );
  });

  it('keeps required internal links followed and uses the wedding photo review pool', () => {
    const requiredLinks = [
      ['#intro a[href="/about/"]', 'DJ Misha'],
      [
        '#intro a[href="/blog/your-wedding-your-music-how-i-spin-a-dj-set-tailored-to-your-vision/"]',
        'custom DJ set built for you',
      ],
      [
        'main a[href="/services/destination-wedding-dj/"]',
        'destination wedding',
      ],
      ['#how-the-music-is-chosen-for-your-wedding a[href="/music/"]', 'music page'],
      ['main a[href="/dj-saxophone/"]', 'DJ and saxophone'],
    ];

    requiredLinks.forEach(([selector, label]) => {
      const links = $(selector);
      expect(links.length).toBeGreaterThan(0);
      expect(normalizeText(links.first().text())).toBe(label);
      links.each((_, el) => {
        expect($(el).attr('rel') || '').not.toMatch(/nofollow/);
      });
    });
    expect(
      $('#frequently-asked-questions-about-wedding-djs a[href="/services/destination-wedding-dj/"]'),
    ).toHaveLength(1);

    const testimonials = $('#testimonials-for-dj-misha');
    expect(testimonials).toHaveLength(1);
    expect(testimonials.attr('data-desktop-card-count')).toBe('6');
    expect($('.testimonial-quote')).toHaveLength(0);
    expect($('main').text()).not.toMatch(/seamless|unforgettable/i);

    const reviewIds = testimonials
      .find('.homepage-review-candidate')
      .map((_, el) => $(el).attr('data-review-id'))
      .get();
    expect(reviewIds).toEqual([
      '4f8d5396',
      'fb39dea6',
      '3d9e2594',
      'ef4a5e47',
      '6bb6dbf4',
      'e099315f',
      'a6f06f92',
      'cd3a0979',
      '94fe245a',
      'ef671e33',
    ]);
    expect(reviewIds).not.toContain('6714707f');
    expect(reviewIds).not.toContain('944b38ad');
    expect(
      $('#our-wedding-dj-service-package li')
        .map((_, el) => normalizeText($(el).text()))
        .get(),
    ).toEqual([
      'Direct music planning and full timeline review',
      'Vendor coordination with your planner and venue',
      'Arrival 2 hours before music starts for soundcheck and setup',
      'Professional MC duties for introductions, toasts, and key moments',
      'Backup equipment on site for every event',
    ]);
  });
});
