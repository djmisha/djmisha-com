import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { load } from 'cheerio';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pagePath = path.join(root, 'dist/services/index.html');
const html = fs.readFileSync(pagePath, 'utf8');
const $ = load(html);

const title = 'DJ Services';
const description =
  'Wedding, corporate and party DJ services from DJ Misha, plus DJ and live sax, vinyl sets, destination weddings, lighting and add-ons. Check your date.';
const canonicalUrl = 'https://djmisha.com/services/';
const ogTitle = 'DJ Services in San Diego, Weddings, Parties, Private Events';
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

function pageCss() {
  const linkedCss = $('link[rel="stylesheet"]')
    .map((_, link) => $(link).attr('href'))
    .get()
    .filter((href) => href?.startsWith('/_astro/') && href.endsWith('.css'))
    .map((href) =>
      fs.readFileSync(path.join(root, 'dist', href.slice(1)), 'utf8'),
    )
    .join('');
  const inlineCss = $('style')
    .map((_, el) => $(el).text())
    .get()
    .join('');
  return `${linkedCss}${inlineCss}`;
}

describe('services index page', () => {
  it('keeps the live title, description, canonical, Open Graph, and Twitter tags', () => {
    expect($('title').text()).toBe(title);
    expect($('meta[name="description"]').attr('content')).toBe(description);
    expect($('link[rel="canonical"]').attr('href')).toBe(canonicalUrl);

    expect($('meta[property="og:title"]').attr('content')).toBe(ogTitle);
    expect($('meta[property="og:description"]').attr('content')).toBe(
      description,
    );
    expect($('meta[property="og:url"]').attr('content')).toBe(canonicalUrl);
    expect($('meta[property="og:type"]').attr('content')).toBe('website');
    expect($('meta[property="og:image"]').attr('content')).toBe(ogImage);

    expect($('meta[name="twitter:card"]').attr('content')).toBe(
      'summary_large_image',
    );
    expect($('meta[name="twitter:title"]').attr('content')).toBe(ogTitle);
    expect($('meta[name="twitter:description"]').attr('content')).toBe(
      description,
    );
    expect($('meta[name="twitter:image"]').attr('content')).toBe(ogImage);
  });

  it('stays indexable and uses LandingLayout without a second H1', () => {
    expect($('meta[name="robots"]').attr('content') || '').not.toMatch(
      /noindex/i,
    );
    expect($('h1')).toHaveLength(1);
    expect(normalizeText($('h1').text())).toBe('DJ Services');
    expect($('body').hasClass('landing')).toBe(true);
    expect($('#footer').length).toBe(1);
    expect($('.call-to-action h2').text()).toBe(
      'Exceptional events deserve the right soundtrack',
    );
    expect(normalizeText($('.call-to-action p').text())).toBe(
      "Let's bring your musical vision to life",
    );
    expect($('.call-to-action [data-mscf-open]').text().trim()).toBe(
      'Reserve Your Date',
    );
  });

  it('uses the approved heading hierarchy and section copy', () => {
    expect(
      $(
        '#the-performance h2, #production h2, #events-we-play h2, .call-to-action h2',
      )
        .map((_, el) => normalizeText($(el).text()))
        .get(),
    ).toEqual([
      'The Performance',
      'Sound & Lighting Production',
      'Events DJ Misha Plays',
      'Exceptional events deserve the right soundtrack',
    ]);

    expect(
      $('h3')
        .map((_, el) => normalizeText($(el).text()))
        .get(),
    ).toEqual([
      'Custom DJ Set',
      'DJ & Saxophone',
      'Vinyl Only',
      'Essential Sound',
      'Club Sound',
      'Concert Sound',
      'Dance Floor Lighting',
      'Club Lighting',
      'Concert Lighting',
      'Architectural Uplighting',
      'Wedding DJ',
      'Corporate Event DJ',
      'Private Party & Birthday DJ',
    ]);

    expect(normalizeText($('.svc-intro__lead').text())).toBe(
      'Real dance floor craft paired with scalable event production. Pick the performance format that fits your night, then scale sound and lighting to match your room and guest count.',
    );
    expect($('#the-performance .svc-lead').text().trim()).toBe(
      'Every booking starts with the performance format.',
    );
    expect($('#production .svc-lead').text().trim()).toBe(
      'Whatever the size of your event, production scales cleanly from an intimate room to a full-scale show.',
    );
    expect($('#events-we-play .svc-lead').text().trim()).toBe(
      'Same selector craft, tailored to your timeline and crowd.',
    );
    expect($('.svc-banner--destination .svc-banner__title').prop('tagName')).toBe(
      'P',
    );
    expect(
      normalizeText($('.svc-banner--destination .svc-banner__title').text()),
    ).toBe('Based in San Diego. Available Worldwide.');
  });

  it('keeps approved card copy, bars, and destination/uplighting text', () => {
    const formatCards = $('#the-performance .svc-card.svc-card--media');
    expect(formatCards).toHaveLength(3);
    expect(normalizeText(formatCards.eq(0).find('.svc-card__copy').text())).toBe(
      'A custom DJ set built for you. Live room-reading, tight transitions, and low-key, confident MC work from first track to last call.',
    );
    expect(normalizeText(formatCards.eq(1).find('.svc-card__copy').text())).toBe(
      'Live saxophone layered right over the DJ set—stepping straight onto the dance floor to take the party to its peak.',
    );
    expect(normalizeText(formatCards.eq(2).find('.svc-card__copy').text())).toBe(
      'Real records, two turntables, mixed live by ear. Warm analog sound and genuine selector craft for music-forward events.',
    );
    expect(normalizeText(formatCards.eq(0).find('.svc-card__bar').text())).toBe(
      'DJ + MC · From $2,500',
    );
    expect(normalizeText(formatCards.eq(1).find('.svc-card__bar').text())).toBe(
      'Live Sax + DJ Fusion · From $4,500',
    );
    expect(normalizeText(formatCards.eq(2).find('.svc-card__bar').text())).toBe(
      'All-Vinyl Set · From $2,500',
    );

    expect(
      normalizeText($('#panel-sound .svc-card').eq(0).find('.svc-card__copy').text()),
    ).toBe(
      'Clean, crisp two-speaker setup built for clear speeches and a tight, punchy dance floor.',
    );
    expect(
      normalizeText($('#panel-sound .svc-card').eq(2).find('.svc-card__bar').text()),
    ).toBe('200+ guests (scaled) · From $3,500 · Custom quote');
    expect(
      normalizeText(
        $('#panel-lighting .svc-card').eq(1).find('.svc-card__copy').text(),
      ),
    ).toBe(
      'Moving effects, rich color washes, and atmospheric haze for a high-energy nightclub feel.',
    );
    expect(
      normalizeText(
        $('#panel-lighting .svc-card').eq(2).find('.svc-card__copy').text(),
      ),
    ).toBe(
      'Concert-style beam and lighting effects, haze, and an on-site lighting tech running custom cues for big moments.',
    );

    expect(html).not.toContain(
      'DJ Misha designs and coordinates custom lighting through trusted production partners',
    );
    expect(html).not.toContain(
      'Haze and beam effects depend on venue approval and ceiling height.',
    );
    expect($('#panel-lighting').text()).not.toMatch(/\$/);
    expect($('.svc-banner--uplight').text()).not.toMatch(/\$/);
    expect($('#events-we-play').text()).not.toMatch(/\$/);
    expect(
      normalizeText($('.svc-banner--uplight .svc-banner__copy').text()),
    ).toBe(
      'Warm, color-matched room uplighting for walls, columns, and ceilings—pairs with any sound or lighting tier.',
    );
    expect(
      normalizeText($('.svc-banner--uplight .svc-banner__meta').text()),
    ).toBe('Popular Add-On · Custom quote');
  });

  it('links format, destination, and event titles without nofollow or Learn More', () => {
    const contentLinks = [
      ['Custom DJ Set', '/music/'],
      ['DJ & Saxophone', '/dj-saxophone/'],
      ['Vinyl Only', '/services/vinyl-dj-san-diego/'],
      [
        'Based in San Diego. Available Worldwide.',
        '/services/destination-wedding-dj/',
      ],
      ['Wedding DJ', '/services/wedding-dj-in-san-diego/'],
      ['Corporate Event DJ', '/services/corporate-event-dj-in-san-diego/'],
      [
        'Private Party & Birthday DJ',
        '/services/party-birthday-dj-in-san-diego/',
      ],
    ];

    contentLinks.forEach(([label, href]) => {
      const link = $(`main a[href="${href}"]`).filter(
        (_, el) => normalizeText($(el).text()) === label,
      );
      expect(link.length, label).toBe(1);
      expect(link.attr('rel') || '').not.toMatch(/nofollow/);
    });

    expect($('main a[rel~="nofollow"]').length).toBe(0);
    expect($('main').text()).not.toMatch(/Learn More/);
    expect($('#panel-sound a, #panel-lighting a').length).toBe(0);
  });

  it('renders all 10 v9 SVGs inline in Performance, Sound, Lighting, and uplighting slots', () => {
    const performanceSlots = $('#the-performance .svc-card--media .svc-card__media');
    expect(performanceSlots).toHaveLength(3);
    expect($('#the-performance .svc-card__icon').length).toBe(0);
    expect($('#the-performance .svc-card__media svg')).toHaveLength(3);

    const mediaSlots = $('.svc-card--media .svc-card__media');
    expect(mediaSlots).toHaveLength(9);
    mediaSlots.each((_, slot) => {
      const svg = $(slot).find('svg');
      expect(svg).toHaveLength(1);
      expect(svg.attr('viewBox')).toBe('0 0 280 175');
      expect(svg.attr('aria-hidden')).toBe('true');
      expect(svg.attr('stroke')).toBe('currentColor');
    });

    const uplight = $('.svc-banner--uplight .svc-production-icon--uplight svg');
    expect(uplight).toHaveLength(1);
    expect(uplight.attr('viewBox')).toBe('0 0 32 32');

    const sourceIcons = [
      'custom-dj-set',
      'dj-and-sax',
      'vinyl-only',
      'essential-sound',
      'club-sound',
      'concert-sound',
      'dance-floor-lighting',
      'club-lighting',
      'concert-lighting',
      'architectural-uplighting',
    ];
    sourceIcons.forEach((name) => {
      const source = fs.readFileSync(
        path.join(root, 'src/assets/services-production', `${name}.svg`),
        'utf8',
      );
      expect(html).toContain(source.trim());
    });

    const concertSoundPath = path.join(
      root,
      'src/assets/services-production/concert-sound.svg',
    );
    expect(fs.statSync(concertSoundPath).size).toBe(9759);
    expect(html).toContain('viewBox="0 0 280 175"');
  });

  it('uses the media-card layout on Performance cards with linked titles and arrows', () => {
    const formatCards = $('#the-performance .svc-card.svc-card--media');
    expect(formatCards).toHaveLength(3);
    formatCards.each((_, card) => {
      expect($(card).find('.svc-card__media').attr('aria-hidden')).toBe('true');
      expect($(card).find('.svc-card__head .svc-card__link').length).toBe(1);
      expect($(card).find('.svc-card__arrow').text()).toContain('→');
      expect($(card).find('.svc-card__body').length).toBe(1);
      expect($(card).find('.svc-card__bar').length).toBe(1);
    });
  });

  it('server-renders both production panels with ARIA tabs and a no-JS stack', () => {
    const tablist = $('.svc-tabs[role="tablist"]');
    expect(tablist.attr('aria-label')).toBe('Sound and lighting');

    const soundTab = $('#tab-sound');
    const lightingTab = $('#tab-lighting');
    expect(soundTab.attr('role')).toBe('tab');
    expect(lightingTab.attr('role')).toBe('tab');
    expect(soundTab.attr('aria-controls')).toBe('panel-sound');
    expect(lightingTab.attr('aria-controls')).toBe('panel-lighting');
    expect(soundTab.attr('aria-selected')).toBe('true');
    expect(lightingTab.attr('aria-selected')).toBe('false');
    expect(soundTab.attr('tabindex')).toBe('0');
    expect(lightingTab.attr('tabindex')).toBe('-1');

    const soundPanel = $('#panel-sound');
    const lightingPanel = $('#panel-lighting');
    expect(soundPanel.attr('role')).toBe('tabpanel');
    expect(lightingPanel.attr('role')).toBe('tabpanel');
    expect(soundPanel.attr('aria-labelledby')).toBe('tab-sound');
    expect(lightingPanel.attr('aria-labelledby')).toBe('tab-lighting');
    expect(soundPanel.attr('hidden')).toBeUndefined();
    expect(lightingPanel.attr('hidden')).toBeUndefined();
    expect(soundPanel.find('.svc-card')).toHaveLength(3);
    expect(lightingPanel.find('.svc-card')).toHaveLength(3);
    expect(soundPanel.find('.svc-panel__label').text().trim()).toBe('Sound');
    expect(lightingPanel.find('.svc-panel__label').text().trim()).toBe(
      'Lighting',
    );

    const css = pageCss();
    expect(css).toMatch(/\.svc-tabs(?:\[[^\]]+\])?\{[^}]*display:\s*none/);
    expect(css).toMatch(
      /\.svc-toggle(?:\[[^\]]+\])?\.is-enhanced \.svc-tabs(?:\[[^\]]+\])?\{[^}]*display:\s*flex/,
    );
    expect(css).toMatch(
      /\.svc-toggle(?:\[[^\]]+\])?:not\(\.is-enhanced\) \.svc-panel(?:\[[^\]]+\])?\+\.svc-panel(?:\[[^\]]+\])?\{[^}]*margin-top:/,
    );
    expect(html).toMatch(/ArrowRight/);
    expect(html).toMatch(/ArrowLeft/);
    expect(html).toMatch(/Home/);
    expect(html).toMatch(/End/);
    expect(css).toMatch(/prefers-reduced-motion:\s*no-preference/);
    expect(css).toMatch(/prefers-reduced-motion:\s*reduce/);
  });

  it('tracks format, destination, and event cards with consistent GA4 labels', () => {
    const formatLinks = $(
      '#the-performance .svc-card.svc-card--media a.svc-card__link',
    );
    expect(formatLinks).toHaveLength(3);
    expect(
      formatLinks.toArray().map((el) => [
        $(el).attr('data-track-event'),
        $(el).attr('data-track-location'),
        $(el).attr('data-track-label'),
      ]),
    ).toEqual([
      ['service_card_click', 'services_performance', 'card_custom_dj_title'],
      ['service_card_click', 'services_performance', 'card_dj_sax_title'],
      ['service_card_click', 'services_performance', 'card_vinyl_only_title'],
    ]);

    const destination = $('.svc-banner--destination a');
    expect(destination.attr('data-track-event')).toBe('service_card_click');
    expect(destination.attr('data-track-location')).toBe('services_destination');
    expect(destination.attr('data-track-label')).toBe('destination_banner_title');

    const eventLinks = $('#events-we-play a.svc-card__link');
    expect(eventLinks).toHaveLength(3);
    eventLinks.each((_, el) => {
      expect($(el).attr('data-track-event')).toBe('service_card_click');
      expect($(el).attr('data-track-location')).toBe('services_events');
      expect($(el).attr('data-track-label')).toBe(normalizeText($(el).text()));
    });
  });

  it('publishes WebPage, BreadcrumbList, and ItemList without prices or offers', () => {
    const pageSchemas = schemas();
    const webPage = pageSchemas.find((schema) => schema['@type'] === 'WebPage');
    const breadcrumbs = pageSchemas.find(
      (schema) => schema['@type'] === 'BreadcrumbList',
    );
    const itemList = pageSchemas.find((schema) => schema['@type'] === 'ItemList');

    expect(webPage.headline).toBe('DJ Services');
    expect(webPage.url).toBe(canonicalUrl);
    expect(breadcrumbs.itemListElement).toEqual([
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: 'https://djmisha.com/',
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'DJ Services',
        item: canonicalUrl,
      },
    ]);
    expect(itemList.itemListElement).toHaveLength(7);
    expect(itemList.itemListElement.map((item) => item.name)).toEqual([
      'Custom DJ Set',
      'DJ & Saxophone',
      'Vinyl Record DJ Set',
      'Destination Wedding DJ',
      'Wedding DJ',
      'Corporate Event DJ',
      'Birthday Party DJ',
    ]);
    expect(JSON.stringify([webPage, breadcrumbs, itemList])).not.toMatch(
      /Offer|price/i,
    );
  });

  it('encodes the 3-2-1 grids, natural v5 spacing, and tablet bar insets', () => {
    const css = pageCss();
    expect(css).toMatch(
      /\.svc-grid(?:\[[^\]]+\])?\{[^}]*grid-template-columns:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\)/,
    );
    expect(css).toMatch(
      /@media screen and \(width>=737px\) and \(width<=1199px\)/,
    );
    expect(css).toMatch(
      /\.svc-grid(?:\[[^\]]+\])?\{[^}]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/,
    );
    expect(css).toMatch(/grid-column:\s*1\s*\/\s*-1/);
    expect(css).toMatch(
      /width:\s*calc\(50% - clamp\(1\.25rem,\s*2vw,\s*1\.75rem\)\s*\/\s*2\)/,
    );
    expect(css).toMatch(
      /@media screen and \(width<=736px\)/,
    );
    expect(css).toMatch(
      /\.svc-grid(?:\[[^\]]+\])?\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)/,
    );
    expect(css).toMatch(
      /padding:\s*calc\(3\.5em \+ clamp\(3rem,\s*6vw,\s*5\.5rem\)\)/,
    );
    expect(css).toMatch(/margin:\s*1\.6em auto 0/);
    expect(css).toMatch(
      /padding-top:\s*clamp\(2\.5rem,\s*5vw,\s*4\.5rem\)/,
    );
    expect(css).not.toMatch(/padding-top:\s*calc\(3\.5em \+ 1\.5rem\)/);
    expect(css).not.toMatch(/@media screen and \(width>=981px\)/);
    expect(css).toMatch(
      /@media screen and \(width>=737px\) and \(width<=820px\)/,
    );
    expect(css).toMatch(/margin-left:\s*1rem/);
    expect(css).toMatch(
      /@media screen and \(width>=737px\) and \(width<=750px\)/,
    );
    expect(css).toMatch(/margin-left:\s*\.?4rem/);
    expect(css).toMatch(
      /\.svc-production-icon--uplight(?:\[[^\]]+\])?\{[^}]*width:\s*38px/,
    );
    expect(css).toMatch(/aspect-ratio:\s*16\s*\/\s*10/);
    expect(css).toMatch(/aspect-ratio:\s*16\s*\/\s*9/);
  });
});
