import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { load } from 'cheerio';
import { YEARS_OF_EXPERIENCE } from '../src/data/config.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const weddingHref = '/services/wedding-dj-in-san-diego/';

const contactParagraphs = [
  `With ${YEARS_OF_EXPERIENCE} years behind the decks, DJ Misha brings custom DJ sets, live saxophone, and scalable sound and lighting to weddings, corporate events, and private parties across San Diego and destination venues worldwide.`,
  'Ready to check your date? Click Get Started below to share a few quick details about your event — DJ Misha will follow up promptly with availability and tailored pricing.',
];
const contactAbout = contactParagraphs.join(' ');
const contactDescription =
  'Share a few details about your wedding, party or corporate event, and DJ Misha will reply with availability and pricing.';
const contactTitle = 'Book DJ Misha - San Diego & Destination Event DJ';

const formPages = [
  'dist/contact/index.html',
  'dist/about/index.html',
  'dist/music/index.html',
  'dist/dj-saxophone/index.html',
  'dist/services/index.html',
  'dist/services/wedding-dj-in-san-diego/index.html',
  'dist/services/corporate-event-dj-in-san-diego/index.html',
  'dist/services/party-birthday-dj-in-san-diego/index.html',
  'dist/services/destination-wedding-dj/index.html',
  'dist/services/vinyl-dj-san-diego/index.html',
  'dist/blog/prices-rates-and-average-cost-for-hiring-a-dj/index.html',
];

const fallbackPages = [
  'dist/index.html',
  'dist/blog/index.html',
  'dist/blog/your-wedding-your-music-how-i-spin-a-dj-set-tailored-to-your-vision/index.html',
  'dist/blog/crafting-the-perfect-toast-dj-tips-for-a-memorable-wedding-speech/index.html',
  'dist/blog/a-guide-to-planning-for-your-wedding-with-dj-misha/index.html',
  'dist/blog/the-art-of-taking-requests-a-djs-perspective/index.html',
  'dist/blog/edm-dj-for-party-or-private-event-electronic-dance-music/index.html',
];

function loadPage(relativePath) {
  return load(fs.readFileSync(path.join(root, relativePath), 'utf8'));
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

function flyoutLink($) {
  return $('.lets-chat a.show-form[href="/contact/"]');
}

describe('/contact/ copy, schema, alt, and meta', () => {
  const $ = loadPage('dist/contact/index.html');

  it('keeps title, social titles, H1, and canonical untouched', () => {
    expect($('title').text()).toBe(contactTitle);
    expect($('meta[property="og:title"]').attr('content')).toBe(contactTitle);
    expect($('meta[name="twitter:title"]').attr('content')).toBe(contactTitle);
    expect($('h1').text()).toBe('Reserve Your Date');
    expect($('link[rel="canonical"]').attr('href')).toBe(
      'https://djmisha.com/contact/',
    );
  });

  it('uses the approved 2-paragraph intro, expert alt, and meta description', () => {
    const paragraphs = $('#content > p')
      .map((_, el) => normalizeText($(el).text()))
      .get();

    expect(paragraphs).toEqual(contactParagraphs);
    expect($('#content > p').eq(1).find('strong').text()).toBe('Get Started');
    expect($('img[src="/images/expert.png"]').attr('alt')).toBe(
      'DJ Misha mixing on turntables',
    );
    expect($('meta[name="description"]').attr('content')).toBe(
      contactDescription,
    );
    expect($('body').html()).not.toContain('unforgettable');
    expect($('body').html()).not.toContain('&apos;');
  });

  it('syncs WebPage.about to the new intro without first-person copy', () => {
    const webpage = schemas($).find((entry) => entry['@type'] === 'WebPage');
    expect(webpage.about).toBe(contactAbout);
    expect(webpage.about).not.toMatch(/\b(I|I'm|I'll|me|we|our)\b/);
    expect(webpage.about).not.toContain('unforgettable');
    expect(JSON.stringify(webpage)).not.toContain('&apos;');
    expect(webpage.headline).toBe('Reserve Your Date');
  });
});

describe('Book Your Date flyout markup', () => {
  it.each(formPages)(
    'keeps the flyout link on form page %s so the modal can open in place',
    (route) => {
      const $ = loadPage(route);
      const flyout = flyoutLink($);
      expect($('#mscf-modal')).toHaveLength(1);
      expect(flyout).toHaveLength(1);
      expect(flyout.attr('rel')).toMatch(/nofollow/);
      expect(flyout.attr('data-track-location')).toBe('flyout');
      expect(flyout.attr('data-track-label')).toBe('flyout_book_your_date');
    },
  );

  it.each(fallbackPages)(
    'falls back to the /contact/ link on non-form page %s',
    (route) => {
      const $ = loadPage(route);
      const flyout = flyoutLink($);
      expect($('#mscf-modal')).toHaveLength(0);
      expect(flyout).toHaveLength(1);
      expect(flyout.attr('rel')).toMatch(/nofollow/);
    },
  );
});

describe('modal step headings', () => {
  it.each(formPages)(
    'renders step labels as paragraphs and keeps the dialog labelledby id on %s',
    (route) => {
      const $ = loadPage(route);
      const modal = $('#mscf-modal');
      expect(modal.find('h2')).toHaveLength(0);
      expect(modal.find('p.mscf-step-heading')).toHaveLength(5);
      expect(modal.find('p.mscf-step-heading#mscf-modal-heading').text()).toBe(
        'Tell us about yourself',
      );
      expect(modal.attr('aria-labelledby')).toBe('mscf-modal-heading');
    },
  );

  it('locks step-heading typography so paragraph markup matches the previous h2 look', () => {
    const source = fs.readFileSync(
      path.join(root, 'src/components/MultiStepContactForm.astro'),
      'utf8',
    );
    const headingBlock = source.match(
      /\.mscf-step-heading \{[\s\S]*?\n  \}/,
    )?.[0];

    expect(headingBlock).toContain('font-family: var(--font-family);');
    expect(headingBlock).toContain('font-size: 1.45em;');
    expect(headingBlock).toContain('font-weight: 400;');
    expect(headingBlock).toContain('color: var(--color-text-strong);');
    expect(headingBlock).toContain('line-height: 1.25;');
    expect(headingBlock).toContain('margin: 0 0 0.4em;');
    expect(headingBlock).toContain('letter-spacing: normal;');
  });
});

describe('Phase 3 wedding inbound links', () => {
  it('adds the W3 local-contrast wedding link on the destination page', () => {
    const $ = loadPage('dist/services/destination-wedding-dj/index.html');
    const link = $(`#meet-dj-misha a[href="${weddingHref}"]`);

    expect($('#meet-dj-misha h2').text()).toBe('Meet DJ Misha');
    expect(link).toHaveLength(1);
    expect(normalizeText(link.text())).toBe('wedding DJ in San Diego');
    expect(link.attr('rel') || '').not.toMatch(/nofollow/);
    expect(normalizeText($('#meet-dj-misha').text())).toContain(
      'Closer to home, couples can also book DJ Misha as a wedding DJ in San Diego.',
    );
  });

  it('upgrades W6 wedding-blog anchors and adds the planning-guide link', () => {
    const music = loadPage(
      'dist/blog/your-wedding-your-music-how-i-spin-a-dj-set-tailored-to-your-vision/index.html',
    );
    const musicLink = music(`main a[href="${weddingHref}"]`);
    expect(musicLink).toHaveLength(1);
    expect(normalizeText(musicLink.text())).toBe('wedding DJ');
    expect(musicLink.attr('rel') || '').not.toMatch(/nofollow/);
    expect(normalizeText(music('main').text())).toContain(
      'After many years as a wedding DJ',
    );

    const toast = loadPage(
      'dist/blog/crafting-the-perfect-toast-dj-tips-for-a-memorable-wedding-speech/index.html',
    );
    const toastLink = toast(`main a[href="${weddingHref}"]`);
    expect(toastLink).toHaveLength(1);
    expect(normalizeText(toastLink.text())).toBe('San Diego wedding DJ');
    expect(toastLink.attr('rel') || '').not.toMatch(/nofollow/);

    const guide = loadPage(
      'dist/blog/a-guide-to-planning-for-your-wedding-with-dj-misha/index.html',
    );
    const guideLink = guide(`main a[href="${weddingHref}"]`);
    expect(guideLink).toHaveLength(1);
    expect(normalizeText(guideLink.text())).toBe('wedding DJ in San Diego');
    expect(guideLink.attr('rel') || '').not.toMatch(/nofollow/);
    expect(normalizeText(guide('main').text())).toContain(
      'DJ Misha, a wedding DJ in San Diego, is here to help',
    );
  });

  it('upgrades the W7 About gigs anchor and leaves W4 and W5 unchanged', () => {
    const about = loadPage('dist/about/index.html');
    const gigsWedding = about(`#gigs a[href="${weddingHref}"]`);
    expect(gigsWedding.text()).toBe('wedding DJ');
    expect(gigsWedding.attr('rel') || '').not.toMatch(/nofollow/);
    expect(about('h1').text()).toBe('About DJ Misha');

    const party = loadPage(
      'dist/services/party-birthday-dj-in-san-diego/index.html',
    );
    const partyLink = party(`main a[href="${weddingHref}"]`);
    expect(partyLink).toHaveLength(1);
    expect(normalizeText(partyLink.text())).toBe('wedding DJ');

    const pricing = loadPage(
      'dist/blog/prices-rates-and-average-cost-for-hiring-a-dj/index.html',
    );
    const pricingLink = pricing(`main a[href="${weddingHref}"]`);
    expect(normalizeText(pricingLink.text())).toBe('San Diego wedding DJ');
  });
});
