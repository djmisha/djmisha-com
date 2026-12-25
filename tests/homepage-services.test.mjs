import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { load } from 'cheerio';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(root, 'dist');
const html = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
const $ = load(html);

function normalizeText(text) {
  return text.replace(/\s+/g, ' ').trim();
}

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

const tightenedCopy = {
  heading: 'Professional DJ Services',
  subhead: 'for Weddings, Corporate Events & Private Parties',
  intro:
    'From San Diego weddings and corporate events to milestone celebrations, DJ Misha pairs custom DJ sets with scalable sound and lighting.',
  cards: [
    [
      'Wedding DJ',
      'Custom DJ sets and professional MC direction from ceremony through last dance, backed by scalable sound, lighting, and optional live saxophone.',
    ],
    [
      'Corporate DJ',
      'Polished sound, lighting, and music direction for galas, conferences, brand activations, and holiday parties — trusted by Tiffany & Co., Salesforce, and Intel.',
    ],
    [
      'Private Party DJ',
      'High-energy custom DJ sets and clean sound setups for milestone birthdays, anniversaries, and private celebrations, built around your crowd.',
    ],
  ],
};

const specialtyLinks = [
  ['/dj-saxophone/', 'DJ & Saxophone'],
  ['/services/vinyl-dj-san-diego/', 'Vinyl Only'],
  ['/services/destination-wedding-dj/', 'Destination Weddings'],
  ['/services/', 'Explore all services'],
];

describe('homepage #services copy and specialty strip', () => {
  it('uses the tightened heading, intro, and card copy', () => {
    const heading = $('#services h2');
    expect(normalizeText(heading.clone().children().remove().end().text())).toBe(
      tightenedCopy.heading,
    );
    expect(normalizeText(heading.find('.services-subhead').text())).toBe(
      tightenedCopy.subhead,
    );
    expect(normalizeText($('#services .services-intro').text())).toBe(
      tightenedCopy.intro,
    );

    const cards = $('#services .service-card');
    expect(cards).toHaveLength(3);
    cards.each((index, card) => {
      const [title, copy] = tightenedCopy.cards[index];
      expect(normalizeText($(card).find('h3').text())).toBe(title);
      expect(normalizeText($(card).find('p').text())).toBe(copy);
    });
  });

  it('keeps the three followed service-card links unchanged', () => {
    const cardLinks = [
      ['/services/wedding-dj-in-san-diego/', 'San Diego Wedding DJ'],
      [
        '/services/corporate-event-dj-in-san-diego/',
        'San Diego Corporate Event DJ',
      ],
      ['/services/party-birthday-dj-in-san-diego/', 'Birthday Party DJ'],
    ];

    cardLinks.forEach(([href, label]) => {
      const link = $(`#services a.service-card-link[href="${href}"]`);
      expect(link).toHaveLength(1);
      expect(link.attr('rel') || '').not.toMatch(/nofollow/);
      expect(normalizeText(link.find('span').first().text())).toBe(label);
    });
  });

  it('renders a followed specialty strip directly beneath the three cards', () => {
    const strip = $('#services .services-specialty-strip');
    expect(strip).toHaveLength(1);
    expect(strip.prev().hasClass('row')).toBe(true);
    expect(normalizeText(strip.find('.services-specialty-label').text())).toBe(
      'Also available:',
    );

    const separators = strip.find('.services-specialty-sep');
    expect(separators).toHaveLength(3);
    separators.each((_, el) => {
      expect($(el).attr('aria-hidden')).toBe('true');
      expect(normalizeText($(el).text())).toBe('·');
    });

    const links = strip.find('a');
    expect(links).toHaveLength(4);
    specialtyLinks.forEach(([href, label], index) => {
      const link = links.eq(index);
      expect(link.attr('href')).toBe(href);
      expect(link.attr('rel') || '').not.toMatch(/nofollow/);
      expect(link.hasClass('button')).toBe(false);
      expect(normalizeText(link.find('span').first().text())).toBe(label);
    });

    const explore = strip.find('a[href="/services/"]');
    expect(explore.find('span[aria-hidden="true"]').text()).toBe('→');
    expect(normalizeText(explore.text())).toBe('Explore all services →');
    expect($('#services a[rel~="nofollow"]')).toHaveLength(0);
  });

  it('matches BlogCard and HomeVideoCard border and hover treatment', () => {
    const css = pageCss();
    expect(css).toMatch(
      /\.service-card(?:\[[^\]]+\])?\{[^}]*border:\s*1px solid (?:rgba\(255,\s*255,\s*255,\s*0\.1\)|#ffffff1a)/,
    );
    expect(css).toMatch(
      /\.service-card(?:\[[^\]]+\])?\{[^}]*border-radius:\s*0/,
    );
    expect(css).toMatch(
      /\.service-card(?:\[[^\]]+\])?\{[^}]*transition:\s*border-color\s+0?\.25s/,
    );
    expect(css).toMatch(
      /\.service-card(?:\[[^\]]+\])?:hover[^{]*\{[^}]*border-color:\s*(?:var\(--color-accent\)|#ff2d8a)/,
    );
    expect(css).toMatch(
      /\.service-card(?:\[[^\]]+\])?:focus-within[^{]*\{[^}]*border-color:\s*(?:var\(--color-accent\)|#ff2d8a)/,
    );
    expect(css).toMatch(
      /\.service-card-link(?:\[[^\]]+\])?:hover[^{]*span(?:\[[^\]]+\])*\[aria-hidden(?:=true|=['"]true['"])\][^{]*\{[^}]*transform:\s*translate(?:X)?\(5px\)/,
    );
  });

  it('styles the specialty strip as a quiet wrapping inline row', () => {
    const css = pageCss();
    expect(css).toMatch(
      /\.services-specialty-strip(?:\[[^\]]+\])?\{[^}]*display:\s*flex/,
    );
    expect(css).toMatch(
      /\.services-specialty-strip(?:\[[^\]]+\])?\{[^}]*flex-wrap:\s*wrap/,
    );
    expect(css).toMatch(
      /\.services-specialty-strip(?:\[[^\]]+\])?\{[^}]*justify-content:\s*center/,
    );
    expect(css).toMatch(
      /\.services-specialty-link(?:\[[^\]]+\])?(?:,[^{]+)?\{[^}]*border-bottom:\s*none/,
    );
    expect(css).toMatch(
      /\.services-specialty-link(?:\[[^\]]+\])?:hover[^{]*\{[^}]*color:\s*(?:var\(--color-accent\)|#ff2d8a)/,
    );
  });
});
