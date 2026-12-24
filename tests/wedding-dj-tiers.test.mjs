// @vitest-environment jsdom

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { JSDOM } from 'jsdom';
import { load } from 'cheerio';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const weddingHtml = fs.readFileSync(
  path.join(root, 'dist/services/wedding-dj-in-san-diego/index.html'),
  'utf8',
);

function normalizeText(text) {
  return text.replace(/\s+/g, ' ').trim();
}

describe('wedding packages built markup', () => {
  const $ = load(weddingHtml);
  const section = $('#cost-of-our-dj-services');

  it('replaces the pricing callout and keeps the existing section anchor', () => {
    expect(section).toHaveLength(1);
    expect($('.pricing-callout')).toHaveLength(0);
    expect(section.find('.svc-section-heading__eyebrow').text()).toBe(
      'Wedding Packages',
    );
    expect(section.find('.svc-section-heading__title').text()).toBe(
      'Tailored to your celebration',
    );
    expect($('#our-wedding-dj-service-package')).toHaveLength(1);
    expect(
      $('.section-nav__link[href="#cost-of-our-dj-services"]'),
    ).toHaveLength(1);
    expect($('#our-wedding-dj-service-package').next('section').attr('id')).toBe(
      'cost-of-our-dj-services',
    );
    expect($('#cost-of-our-dj-services').nextAll('section').first().attr('id')).toBe(
      'the-timeline-of-your-wedding-day-music',
    );
  });

  it('uses the shared bottom CTA and keeps the trust footer', () => {
    const cta = $('.call-to-action');
    expect(cta.find('h2').text()).toBe(
      'Exceptional events deserve the right soundtrack',
    );
    expect(cta.find('p').text()).toBe("Let's bring your musical vision to life");
    expect(cta.find('button[data-mscf-open]').text().trim()).toBe(
      'Reserve Your Date',
    );
    expect(cta.text()).not.toMatch(/Hire San Diego Wedding DJ/);
    expect($('#footer.trust-footer')).toHaveLength(1);
  });

  it('renders the three approved cards, bullets, and final CTA labels', () => {
    const cards = section.find('.wedding-packages__card');
    expect(cards).toHaveLength(3);
    expect(normalizeText(cards.eq(0).find('.wedding-packages__name').text())).toBe(
      'Essentials',
    );
    expect(cards.eq(0).find('.wedding-packages__amt').text()).toBe('$2,500');
    expect(cards.eq(1).find('.wedding-packages__badge').text()).toMatch(
      /most popular/i,
    );
    expect(cards.eq(1).find('.wedding-packages__amt').text()).toBe('$7,500');
    expect(cards.eq(2).find('.wedding-packages__amt').text()).toBe('$13,500');

    const bullets = cards
      .find('.wedding-packages__list li')
      .map((_, el) => normalizeText($(el).text()))
      .get();
    expect(bullets).toEqual([
      '4-hour reception DJ + MC',
      'Custom DJ set built for you',
      'Essential Sound + Dance Floor Lighting',
      'Full planning + timeline review',
      'Ceremony & cocktail sound add\u2011ons',
      'Full day: ceremony to last dance',
      'DJ & Saxophone',
      'Club Sound with subs',
      'Club Lighting, Uplighting & Custom facade',
      'Two-person crew, all-inclusive',
      'Everything in Signature',
      'Concert Sound scaled to room',
      'Concert Lighting + on-site tech',
      'Custom lighting cues + Illuminated facade',
      'Venue walkthrough + full crew',
    ]);
    expect(section.text()).not.toMatch(/Custom DJ set built with you/);
    expect(section.text()).not.toMatch(/Check my date|Design my night/);

    expect(
      cards
        .find('[data-mscf-tier]')
        .map((_, el) => normalizeText($(el).text()))
        .get(),
    ).toEqual(['Reserve your date', 'Reserve your date', 'Design your night']);
    expect(cards.eq(0).find('.button').hasClass('primary')).toBe(false);
    expect(cards.eq(1).find('.button').hasClass('primary')).toBe(true);
    expect(cards.eq(2).find('.button').hasClass('primary')).toBe(false);
  });

  it('includes the comparison table, screen-reader labels, and matching CTAs', () => {
    const table = section.find('.wedding-packages__table');
    expect(table.find('tbody tr').not('.wedding-packages__group')).toHaveLength(
      15,
    );
    expect(
      table
        .find('.wedding-packages__group th')
        .map((_, el) => normalizeText($(el).text()))
        .get(),
    ).toEqual(['Music & Coverage', 'Sound & Setup', 'Lighting & Crew']);
    expect(table.text()).toMatch(/Custom DJ set built for you/);
    expect(table.find('.wedding-packages__sr').text()).toMatch(/Included/);
    expect(table.find('.wedding-packages__sr').text()).toMatch(/Not included/);
    expect(
      table
        .find('.wedding-packages__cta-row [data-mscf-tier]')
        .toArray()
        .map((el) => [
          $(el).attr('data-mscf-tier'),
          normalizeText($(el).text()),
        ]),
    ).toEqual([
      ['essentials', 'Reserve your date'],
      ['signature', 'Reserve your date'],
      ['luxury', 'Design your night'],
    ]);
  });

  it('renders the mobile tablist with Signature selected by default', () => {
    const tabs = section.find('[role="tab"]');
    expect(tabs).toHaveLength(3);
    expect(section.find('[data-wedding-disclose]')).toHaveLength(1);
    expect(section.find('[role="tablist"]')).toHaveLength(1);
    expect(tabs.eq(1).attr('aria-selected')).toBe('true');
    expect(tabs.eq(0).attr('aria-selected')).toBe('false');
    expect(section.find('#wedding-packages-panel-signature').attr('hidden')).toBe(
      undefined,
    );
    expect(
      section.find('#wedding-packages-panel-essentials').attr('hidden'),
    ).toBeDefined();
    expect(
      section
        .find('[data-track-label="signature_mobile"]')
        .text()
        .trim(),
    ).toBe('Reserve your date');
    expect(
      section.find('[data-track-label="luxury_mobile"]').text().trim(),
    ).toBe('Design your night');
  });
});

let dom;

function bindGlobals() {
  const win = dom.window;
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    writable: true,
    value: win,
  });
  globalThis.document = win.document;
  globalThis.sessionStorage = win.sessionStorage;
  globalThis.location = win.location;
  globalThis.KeyboardEvent = win.KeyboardEvent;
}

function extractInteractiveMarkup() {
  const $ = load(weddingHtml);
  const section = $('#cost-of-our-dj-services').toString();
  const modal = $('#mscf-modal').toString();
  const cta = $('[data-mscf-open]:not([data-mscf-tier])')
    .toArray()
    .map((el) => $.html(el))
    .join('');
  const meta = $('meta[name="recaptcha-site-key"]').toString();
  return `${meta}${section}${cta}${modal}`;
}

async function setupPackages() {
  dom = new JSDOM(`<body>${extractInteractiveMarkup()}</body>`, {
    url: 'http://localhost/services/wedding-dj-in-san-diego/',
    pretendToBeVisual: true,
  });
  bindGlobals();
  vi.resetModules();
  await import('../src/scripts/wedding-packages.js');
  await import('../src/scripts/multi-step-contact-form.js');
  if (dom.window.document.readyState === 'loading') {
    dom.window.document.dispatchEvent(
      new dom.window.Event('DOMContentLoaded', { bubbles: true }),
    );
  }
  return dom.window.document;
}

afterEach(() => {
  if (dom) {
    dom.window.close();
    dom = undefined;
  }
});

describe('wedding packages disclosure and mobile tabs', () => {
  it('toggles Compare all features and Hide full comparison with aria state', async () => {
    const document = await setupPackages();
    const root = document.querySelector('[data-wedding-packages]');
    const panel = document.getElementById('wedding-packages-compare');
    const triggers = [
      ...document.querySelectorAll('[data-wedding-disclose]'),
    ];

    expect(triggers).toHaveLength(1);
    expect(panel.hasAttribute('hidden')).toBe(true);
    expect(triggers[0].getAttribute('aria-expanded')).toBe('false');
    expect(triggers[0].getAttribute('aria-controls')).toBe(
      'wedding-packages-compare',
    );
    expect(triggers[0].textContent.replace(/\s+/g, ' ').trim()).toBe(
      'Compare all features ↓',
    );

    triggers[0].click();
    expect(root.classList.contains('is-expanded')).toBe(true);
    expect(panel.hasAttribute('hidden')).toBe(false);
    expect(triggers[0].getAttribute('aria-expanded')).toBe('true');
    expect(triggers[0].textContent.replace(/\s+/g, ' ').trim()).toBe(
      'Hide full comparison ↑',
    );

    triggers[0].click();
    expect(panel.hasAttribute('hidden')).toBe(true);
    expect(triggers[0].getAttribute('aria-expanded')).toBe('false');
    expect(triggers[0].textContent.replace(/\s+/g, ' ').trim()).toBe(
      'Compare all features ↓',
    );
  });

  it('defaults the mobile switcher to Signature and switches by click or keyboard', async () => {
    const document = await setupPackages();
    const essentials = document.getElementById('wedding-packages-tab-essentials');
    const signature = document.getElementById('wedding-packages-tab-signature');
    const luxury = document.getElementById('wedding-packages-tab-luxury');
    const essentialsPanel = document.getElementById(
      'wedding-packages-panel-essentials',
    );
    const signaturePanel = document.getElementById(
      'wedding-packages-panel-signature',
    );
    const luxuryPanel = document.getElementById('wedding-packages-panel-luxury');

    expect(signature.getAttribute('aria-selected')).toBe('true');
    expect(signaturePanel.hasAttribute('hidden')).toBe(false);
    expect(essentialsPanel.hasAttribute('hidden')).toBe(true);

    essentials.click();
    expect(essentials.getAttribute('aria-selected')).toBe('true');
    expect(signature.getAttribute('aria-selected')).toBe('false');
    expect(essentialsPanel.hasAttribute('hidden')).toBe(false);
    expect(signaturePanel.hasAttribute('hidden')).toBe(true);
    expect(essentialsPanel.textContent).toMatch(/4-hr reception/);
    expect(essentialsPanel.textContent).toMatch(/Reserve your date/);

    luxury.click();
    expect(luxury.getAttribute('aria-selected')).toBe('true');
    luxury.dispatchEvent(
      new dom.window.KeyboardEvent('keydown', {
        key: 'Home',
        bubbles: true,
      }),
    );
    expect(essentials.getAttribute('aria-selected')).toBe('true');
    essentials.dispatchEvent(
      new dom.window.KeyboardEvent('keydown', {
        key: 'ArrowRight',
        bubbles: true,
      }),
    );
    expect(signature.getAttribute('aria-selected')).toBe('true');
    signature.dispatchEvent(
      new dom.window.KeyboardEvent('keydown', {
        key: 'End',
        bubbles: true,
      }),
    );
    expect(luxury.getAttribute('aria-selected')).toBe('true');
    expect(luxuryPanel.hasAttribute('hidden')).toBe(false);
    expect(luxuryPanel.textContent).toMatch(/Concert Sound scaled to room/);
    expect(luxuryPanel.textContent).toMatch(/Design your night/);
  });
});

function checkedValue(document, name) {
  return document.querySelector(`input[name="${name}"]:checked`)?.value;
}

describe('wedding tier CTAs preselect MultiStepContactForm', () => {
  const cases = [
    {
      tier: 'essentials',
      weddingPackage: 'essentials',
    },
    {
      tier: 'signature',
      weddingPackage: 'signature',
    },
    {
      tier: 'luxury',
      weddingPackage: 'luxury',
    },
  ];

  it.each(cases)(
    'opens the wedding form from $tier card, table, and mobile CTAs',
    async ({ tier, weddingPackage }) => {
      const document = await setupPackages();
      const openers = [
        ...document.querySelectorAll(`[data-mscf-tier="${tier}"]`),
      ];
      expect(openers.length).toBe(3);

      for (const opener of openers) {
        document.getElementById('mscf-back-btn').click();
        opener.click();
        expect(
          document.getElementById('mscf-modal').classList.contains(
            'mscf-modal--open',
          ),
        ).toBe(true);
        expect(checkedValue(document, 'event_type')).toBe('wedding');
        expect(checkedValue(document, 'mscf-wedding-package')).toBe(
          weddingPackage,
        );
        expect(
          document.getElementById('mscf-wedding-step4').hasAttribute('hidden'),
        ).toBe(false);
        expect(
          document.getElementById('mscf-modular-step4').hasAttribute('hidden'),
        ).toBe(true);
      }
    },
  );

  it('keeps Signature Step 4 choices after guest-count changes, then clears them for a non-tier CTA', async () => {
    const document = await setupPackages();
    document.querySelector('[data-mscf-tier="signature"]').click();

    const slider = document.getElementById('mscf-input-attendance');
    slider.value = '80';
    slider.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
    expect(checkedValue(document, 'mscf-wedding-package')).toBe('signature');

    document.getElementById('mscf-back-btn').click();
    document
      .querySelector('[data-mscf-open]:not([data-mscf-tier])')
      .click();
    expect(checkedValue(document, 'event_type')).toBe('wedding');
    expect(checkedValue(document, 'mscf-wedding-package')).toBe('essentials');
  });
});
