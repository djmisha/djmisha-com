import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { load } from 'cheerio';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function loadPage(route) {
  return load(
    fs.readFileSync(path.join(root, 'dist', route, 'index.html'), 'utf8'),
  );
}

// One selector per icon that matches only that icon's geometry.
const iconSelectors = {
  'music-heart': 'path[d^="M32 53S11 40 11 25"]',
  turntable: 'rect[x="4"][y="12"][width="56"][height="40"]',
  speaker: 'path[d="M49 25A10 10 0 0 1 49 39M55 19A17 17 0 0 1 55 45"]',
  'record-sleeves': 'path[d="M13 20V14H41"]',
  'mirror-ball': 'path[d="M30 4V15"]',
  'headphones-head': 'path[d="M13 36A19 19 0 0 1 51 36"]',
  'champagne-toast': 'g[transform="translate(18 57) rotate(12)"]',
  'speech-note': 'path[d="M8 10H56V46H30L18 58V46H8Z"]',
  faders: 'path[d="M14 8V35M14 43V56M32 8V14M32 22V56M50 8V26M50 34V56"]',
  saxophone: 'path[d^="M22 10H29C34 10"]',
};

function iconName($, svg) {
  const matches = Object.entries(iconSelectors)
    .filter(([, selector]) => $(svg).find(selector).length > 0)
    .map(([name]) => name);
  return matches.length === 1 ? matches[0] : matches.join('+') || 'unknown';
}

function cards($, scope) {
  return $(`${scope} .feature-card`)
    .toArray()
    .map((card) => ({
      title: $(card).find('.feature-card__title').text().trim(),
      icon: iconName($, $(card).find('.feature-card__icon svg')),
      svg: $(card).find('.feature-card__icon svg'),
    }));
}

const weddingExpected = [
  ['Crafts a Personalized Music Experience', 'music-heart'],
  ['Blends Technical Skill & Artistic Talent', 'turntable'],
  ['Creates a Memorable Celebration', 'champagne-toast'],
  ['Getting to Know Your Style', 'speech-note'],
  ['Choosing the Type of Music', 'faders'],
  ['Adding Live Saxophone into the Musical Mix', 'saxophone'],
];

const vinylExpected = [
  ['A Show You Can Watch.', 'turntable'],
  ['Warm, Full Analog Sound.', 'speaker'],
  ['A Collection With a Point of View.', 'record-sleeves'],
  ['A Party That Stands Out.', 'mirror-ball'],
  ['Built to Make People Dance.', 'music-heart'],
  ['A DJ You Can Trust With the Room.', 'headphones-head'],
];

function expectApprovedStrokeStyle(svg) {
  expect(svg.attr('viewBox')).toBe('0 0 64 64');
  expect(svg.attr('stroke')).toBe('currentColor');
  expect(svg.attr('stroke-width')).toBe('2.5');
  expect(svg.attr('color')).toBeUndefined();
}

describe('wedding page card icons', () => {
  const $ = loadPage('services/wedding-dj-in-san-diego');
  const weddingCards = cards($, 'main');

  it('shows the approved icon on each of the six cards, in card order', () => {
    expect(weddingCards.map(({ title, icon }) => [title, icon])).toEqual(
      weddingExpected,
    );
  });

  it('renders all six icons at 3.2em', () => {
    for (const { svg } of weddingCards) {
      expect(svg.attr('width')).toBe('3.2em');
      expect(svg.attr('height')).toBe('3.2em');
    }
  });

  it('uses the tightened music-heart viewBox on the first wedding card', () => {
    expect(weddingCards[0].svg.attr('viewBox')).toBe('7 8.5 50 50');
  });

  it('draws the five new icons with square caps and miter joins', () => {
    for (const { icon, svg } of weddingCards.filter(
      ({ icon }) => icon !== 'music-heart',
    )) {
      expectApprovedStrokeStyle(svg);
      expect(svg.attr('stroke-linecap'), icon).toBe('square');
      expect(svg.attr('stroke-linejoin'), icon).toBe('miter');
    }
  });
});

describe('design-guide page card icons', () => {
  const $ = loadPage('design-guide');
  const designGuideCards = cards($, '#features');

  it('shows the approved W1-W3 icons on the wedding grid copy, in card order', () => {
    expect(designGuideCards.map(({ title, icon }) => [title, icon])).toEqual(
      weddingExpected.slice(0, 3),
    );
  });

  it('renders all three icons at 3.2em', () => {
    for (const { svg } of designGuideCards) {
      expect(svg.attr('width')).toBe('3.2em');
      expect(svg.attr('height')).toBe('3.2em');
    }
  });

  it('draws the two new icons with square caps and miter joins', () => {
    for (const { icon, svg } of designGuideCards.filter(
      ({ icon }) => icon !== 'music-heart',
    )) {
      expectApprovedStrokeStyle(svg);
      expect(svg.attr('stroke-linecap'), icon).toBe('square');
      expect(svg.attr('stroke-linejoin'), icon).toBe('miter');
    }
  });
});

describe('vinyl page card icons', () => {
  const $ = loadPage('services/vinyl-dj-san-diego');

  it('shows the approved icon on each "Why Hire a Vinyl DJ" card, in card order', () => {
    expect(
      cards($, '#why-hire-a-vinyl-dj').map(({ title, icon }) => [title, icon]),
    ).toEqual(vinylExpected);
  });

  it('draws the five new icons with square caps and miter joins', () => {
    for (const { icon, svg } of cards($, '#why-hire-a-vinyl-dj').filter(
      ({ icon }) => icon !== 'music-heart',
    )) {
      expectApprovedStrokeStyle(svg);
      expect(svg.attr('stroke-linecap'), icon).toBe('square');
      expect(svg.attr('stroke-linejoin'), icon).toBe('miter');
    }
  });

  it('leaves the "Events That Suit" icons alone', () => {
    const eventIcons = cards($, '#events-that-suit').map(({ icon }) => icon);

    expect(eventIcons).toHaveLength(3);
    expect(eventIcons[0]).toBe('music-heart');
    expect(eventIcons.slice(1)).toEqual(['unknown', 'unknown']);
  });
});
