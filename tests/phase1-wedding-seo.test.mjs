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
      'The Timeline of Your Wedding Day Music',
      'Our Wedding DJ Service Package',
      'Tailored to your celebration',
      'San Diego Wedding DJ FAQs',
      'Exceptional events deserve the right soundtrack',
    ]);
    expect(
      [
        'intro',
        'why-choose-dj-misha-for-your-wedding',
        'how-the-music-is-chosen-for-your-wedding',
        'the-timeline-of-your-wedding-day-music',
        'our-wedding-dj-service-package',
        'cost-of-our-dj-services',
        'frequently-asked-questions-about-wedding-djs',
      ].every((id) => $(`#${id}`).length === 1),
    ).toBe(true);
  });

  it('follows the body About link and leaves the flyout nofollow', () => {
    const about = $('#intro a[href="/about/"]');
    const flyout = $('.lets-chat a.show-form[href="/contact/"]');

    expect(about).toHaveLength(1);
    expect(normalizeText(about.text())).toBe('DJ Misha');
    expect(about.attr('rel') || '').not.toMatch(/nofollow/);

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
    expect($('main').text()).not.toMatch(/spinning dance records/);
  });

  it('publishes synced WebPage.about, Service, and BreadcrumbList JSON-LD', () => {
    const all = schemas($);
    const webPage = all.find((schema) => schema['@type'] === 'WebPage');
    const service = all.find((schema) => schema['@type'] === 'Service');
    const breadcrumbs = all.find(
      (schema) => schema['@type'] === 'BreadcrumbList',
    );

    expect(webPage.about).toBe(weddingDescription);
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
});
