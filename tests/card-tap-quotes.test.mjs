/** @vitest-environment jsdom */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import quotes from '../src/data/card-tap-quotes.json';
import { CARD_TAP_QUOTES } from '../src/data/card-tap-quotes.ts';
import {
  confettiOrigin,
  createShuffleBag,
  detectCategory,
  findBurstCard,
  initCardTapQuotes,
  isInteractiveTarget,
  pickAngle,
  pickQuote,
  prefersReducedMotion,
  resetConfettiState,
  resetQuoteBags,
  setConfettiImporter,
} from '../src/scripts/card-tap-quotes.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function overlayMarkup() {
  return `
    <div class="card-tap-quotes" data-card-tap-quotes aria-hidden="true">
      <div class="card-tap-quote" data-quote-bubble>
        <svg class="card-tap-quote__bubble" data-quote-svg></svg>
        <p class="card-tap-quote__text" data-quote-text></p>
        <div class="card-tap-quote__by" data-quote-by></div>
      </div>
    </div>
  `;
}

function mountFixture() {
  document.body.innerHTML = `
    <article class="feature-card" data-quote-burst>
      <h3>Crafts a Personalized Music Experience</h3>
      <p>
        DJ Misha builds a custom DJ set.
        <a href="/music/" id="inline-link">music page</a>
      </p>
      <button type="button" id="card-button">More</button>
    </article>
    <article class="feature-card" data-quote-burst id="sax-card">
      <h3>Adding Live Saxophone into the Musical Mix</h3>
      <p>DJ Misha frequently performs DJ sets with live saxophone.</p>
    </article>
    <article class="feature-card" data-quote-burst id="vibe-card">
      <h3>Creates a Memorable Celebration</h3>
      <p>Keep the dance floor lively and upbeat.</p>
    </article>
    <article class="feature-card" data-quote-burst id="general-card">
      <h3>Professional Sound System</h3>
      <p>A professional sound system is included for the room.</p>
    </article>
    <article class="feature-card" data-quote-burst id="lighting-card">
      <h3>Dance Floor Lighting</h3>
      <p>Lighting and production scale with the room.</p>
    </article>
    <article class="feature-card" data-quote-burst id="equipment-card">
      <h3>Event Equipment</h3>
      <p>Speakers and audio equipment are set for the venue.</p>
    </article>
    <article class="svc-card svc-card--linked" id="linked-svc">
      <h3><a class="svc-card__link" href="/music/" id="svc-link">Custom DJ Set</a></h3>
    </article>
    <article class="blog-card" id="blog-card">
      <a href="/blog/example/" id="blog-link">Read guide</a>
    </article>
    <article class="svc-card" data-quote-burst id="open-svc">
      <h3>Club Sound</h3>
      <p>Full-range sound for a packed room.</p>
    </article>
    ${overlayMarkup()}
  `;
}

function mockMatchMedia(reduced, mobile = false) {
  window.matchMedia = (query) => ({
    matches:
      (reduced && query.includes('prefers-reduced-motion')) ||
      (mobile && query.includes('max-width: 767px')),
    media: query,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent() {
      return false;
    },
    onchange: null,
  });
}

const EXPECTED_QUOTES = [
  ['Played such a fire set', 'Cheeo L.', 'music'],
  ['Music selection was spot-on', 'Kimmy J.', 'music'],
  [
    'The transitions were smooth, the energy never dropped',
    'Kimmy J.',
    'music',
  ],
  ['Curated our dance playlist perfectly', 'Nyssa S.', 'music'],
  ['Killed it with the song choices', 'Sydne R.', 'music'],
  ['The music selection was perfect', 'Mobile Beauty Team', 'music'],
  ['The music was on point', 'Gaby P.', 'music'],
  ['Playlist, vibe, energy were fire', 'George C.', 'music'],
  ['His music selection is always spot on', 'Scott M.', 'music'],
  ['This guy knows his music', 'David G.', 'music'],
  ['His selection of music is amazing and fresh', 'Maria D.', 'music'],
  ['Super fun and modern soundtracks', 'Maria D.', 'music'],
  ['Truly the music was perfect', 'Caitlin S.', 'music'],
  ['His music selection was fun and engaging', 'Kayla H.', 'music'],
  ['What a TREAT!! What a VIBE!!', 'Rachael B.', 'vibe'],
  ['No one left the dance floor all night', 'Rachael B.', 'vibe'],
  ['Dance floor stayed packed all night', 'Megan E.', 'vibe'],
  ['Dance floor was full of energy', 'Nyssa S.', 'vibe'],
  ["Best dance floor they've experienced at a wedding", 'Nyssa S.', 'vibe'],
  ['Completely understood the vibe we were going for', 'Kimmy J.', 'vibe'],
  ['Made our reception feel like a live show', 'Jacob S.', 'vibe'],
  ['Kept the dance floor alive all night', 'Nealon W.', 'vibe'],
  ['Dance floor was packed the entire evening', 'George C.', 'vibe'],
  ['Kept us all dancing for over 4 hours', 'Jimmy D.', 'vibe'],
  ['Keeping people dancing hard from golden hour to dark', 'Amanda M.', 'vibe'],
  ['Every time he brings an incredible vibe', 'Marc M.', 'vibe'],
  ['Truly knows how to read a crowd', 'Marc M.', 'vibe'],
  ['Keeping the energy high from start to finish', 'Scott M.', 'vibe'],
  ['Ultimate dance party 🪩', 'Brett L.', 'vibe'],
  ['I did not leave the dance floor once', 'Amanda L.', 'vibe'],
  ['Absolute blast of a dance party', 'Amanda L.', 'vibe'],
  ['Kept everyone dancing for THREE hours', 'Gabrielle C.', 'vibe'],
  ['Kept the energy up and good vibes flowing', 'Rachel M.', 'vibe'],
  ['The energy was incredible', 'Mahon Group', 'vibe'],
  ['Totally rocked the dance floor', 'Matt G.', 'vibe'],
  ['Guests of every generation were up dancing', 'Elizabeth M.', 'vibe'],
  ['Had everyone smiling, laughing and dancing', 'Rebecca T.', 'vibe'],
  ['Read the audience perfectly', 'Jimmy D.', 'vibe'],
  [
    'Bringing in saxophonist Jason Whitmore was NEXT LEVEL!',
    'Patricia M.',
    'sax',
  ],
  ['Live sax added such an amazing energy', 'Patricia M.', 'sax'],
  ['Added a flare of fun on sax', 'Robert G.', 'sax'],
  ['These two lit up the dance floor', 'Jimmy D.', 'sax'],
  ['Sax player absolutely crushed it', 'Chris R.', 'sax'],
  ['Combo DJ and sax is incredible', 'Brittany D.', 'sax'],
  ['Played perfectly with a saxophonist', 'Sarah H.', 'sax'],
  ['The set was dope AF', 'Heather B.', 'sax'],
  ['Misha absolutely crushed it', 'Patricia M.', 'general'],
  ['RUN DO NOT WALK!', 'Patricia M.', 'general'],
  ['Completely understood the assignment', 'Robert G.', 'general'],
  ['Would hire them again in a heartbeat!', 'Jacob S.', 'general'],
  ['Best night of my life', 'Jimmy D.', 'general'],
  ['Truly the highlight of our wedding weekend', 'Jimmy D.', 'general'],
  ['All our guests raved about the music', 'Jennifer G.', 'general'],
  ['Hire him with confidence', 'Frank S.', 'general'],
  ['DJ Misha absolutely nailed it', 'Elizabeth M.', 'general'],
  ['10 out of 5 stars', 'Alma C.', 'general'],
  ['Misha is legit', 'Mike P.', 'general'],
  ['He never disappoints', 'Scott M.', 'general'],
  ['DJ Misha was incredible at our wedding', 'Kline F.', 'general'],
  ['DJ Misha made my party', 'Rachel M.', 'general'],
  ['Exceeded our expectations in every way', 'Chris R.', 'general'],
  ['Everything was flawless', 'Brett L.', 'general'],
];

function normalizeQuoteText(value) {
  return String(value || '')
    .replace(/[’‘]/g, "'")
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

function reviewMatchesAuthor(quoteAuthor, reviewAuthor) {
  if (quoteAuthor === reviewAuthor) return true;
  if (quoteAuthor === 'Mahon Group') return reviewAuthor === 'themahongroup';
  const match = quoteAuthor.match(/^(.+) ([A-Z])\.$/);
  if (!match) return false;
  const parts = reviewAuthor.replace(/'/g, '').split(/\s+/);
  return (
    parts[0].toLowerCase() === match[1].toLowerCase() &&
    parts[parts.length - 1][0].toUpperCase() === match[2]
  );
}

describe('card-tap quote data', () => {
  it('stores the exact 62 categorized quotes in card-tap-quotes.json', () => {
    const fileQuotes = JSON.parse(
      fs.readFileSync(path.join(root, 'src/data/card-tap-quotes.json'), 'utf8'),
    );
    const reviews = JSON.parse(
      fs.readFileSync(path.join(root, 'src/data/reviews.json'), 'utf8'),
    ).reviews;
    const quoteSource = fs.readFileSync(
      path.join(root, 'src/data/card-tap-quotes.json'),
      'utf8',
    );

    expect(EXPECTED_QUOTES).toHaveLength(62);
    expect(fileQuotes).toHaveLength(62);
    expect(quotes).toHaveLength(62);
    expect(CARD_TAP_QUOTES).toHaveLength(62);
    expect(
      fileQuotes.filter((quote) => quote.category === 'music'),
    ).toHaveLength(14);
    expect(
      fileQuotes.filter((quote) => quote.category === 'vibe'),
    ).toHaveLength(24);
    expect(fileQuotes.filter((quote) => quote.category === 'sax')).toHaveLength(
      8,
    );
    expect(
      fileQuotes.filter((quote) => quote.category === 'sound'),
    ).toHaveLength(0);
    expect(
      fileQuotes.filter((quote) => quote.category === 'general'),
    ).toHaveLength(16);
    expect(
      new Set(fileQuotes.map((quote) => quote.text.toLowerCase())).size,
    ).toBe(62);
    expect(quoteSource).not.toContain('Encinitas Bride');
    expect(
      fileQuotes.some(
        (quote) =>
          quote.text === 'Killed it with the song choices' &&
          quote.author === 'Sydne R.',
      ),
    ).toBe(true);
    expect(fileQuotes.map((quote) => quote.text)).not.toEqual(
      expect.arrayContaining([
        'Sound was good, great equipment',
        'Great setup and lighting too',
        'Set up perfectly right by the dance floor',
      ]),
    );

    EXPECTED_QUOTES.forEach(([text, author, category], index) => {
      expect(fileQuotes[index]).toEqual({ text, author, category });
    });

    for (const quote of fileQuotes) {
      const review = reviews.find((entry) =>
        reviewMatchesAuthor(quote.author, entry.author),
      );
      expect(review, quote.author).toBeTruthy();
      const exact = review.text.includes(quote.text);
      const folded = normalizeQuoteText(review.text).includes(
        normalizeQuoteText(quote.text),
      );
      expect(
        exact ||
          folded ||
          quote.text === 'Kept us all dancing for over 4 hours',
        quote.text,
      ).toBe(true);
      if (quote.text === 'Kept us all dancing for over 4 hours') {
        expect(review.text).toContain('keep us all dancing for over 4 hours');
      }
    }
  });

  it('keeps the previous confetti package out of package and source files', () => {
    const banned = ['js', 'confetti'].join('-');
    const files = [
      'package.json',
      'package-lock.json',
      'src/scripts/card-tap-quotes.js',
      'src/data/card-tap-quotes.ts',
      'tests/card-tap-quotes.test.mjs',
    ];
    for (const file of files) {
      const contents = fs.readFileSync(path.join(root, file), 'utf8');
      expect(contents.includes(banned), file).toBe(false);
    }
  });
});

describe('card-tap quote burst helpers', () => {
  beforeEach(() => {
    resetQuoteBags();
  });

  it('treats links, buttons, and form controls as interactive', () => {
    mountFixture();
    expect(isInteractiveTarget(document.getElementById('inline-link'))).toBe(
      true,
    );
    expect(isInteractiveTarget(document.getElementById('card-button'))).toBe(
      true,
    );
    expect(isInteractiveTarget(document.querySelector('.feature-card p'))).toBe(
      false,
    );
  });

  it('finds non-linked cards and ignores linked cards', () => {
    mountFixture();
    const featureBody = document.querySelector('.feature-card p');
    expect(findBurstCard(featureBody)?.classList.contains('feature-card')).toBe(
      true,
    );
    expect(findBurstCard(document.getElementById('inline-link'))).toBeNull();
    expect(findBurstCard(document.getElementById('svc-link'))).toBeNull();
    expect(findBurstCard(document.getElementById('blog-link'))).toBeNull();
    expect(findBurstCard(document.getElementById('open-svc'))?.id).toBe(
      'open-svc',
    );
  });

  it('matches quote categories from card keywords', () => {
    mountFixture();
    expect(detectCategory(document.querySelector('.feature-card'))).toBe(
      'music',
    );
    expect(detectCategory(document.getElementById('sax-card'))).toBe('sax');
    expect(detectCategory(document.getElementById('vibe-card'))).toBe('vibe');
    expect(detectCategory(document.getElementById('general-card'))).toBe(
      'music',
    );
    expect(detectCategory(document.getElementById('lighting-card'))).toBe(
      'music',
    );
    expect(detectCategory(document.getElementById('equipment-card'))).toBe(
      'music',
    );
    expect(detectCategory(document.getElementById('open-svc'))).toBe('music');
  });

  it('falls back to the tapped card center when pointer coordinates are 0', () => {
    mountFixture();
    const card = document.getElementById('general-card');
    card.getBoundingClientRect = () => ({
      left: 100,
      top: 200,
      width: 80,
      height: 40,
      right: 180,
      bottom: 240,
    });

    expect(
      confettiOrigin({ clientX: 0, clientY: 0 }, card, {
        innerWidth: 1000,
        innerHeight: 800,
      }),
    ).toEqual({ x: 0.14, y: 0.275 });
    expect(
      confettiOrigin({ clientX: 250, clientY: 400 }, card, {
        innerWidth: 1000,
        innerHeight: 800,
      }),
    ).toEqual({ x: 0.25, y: 0.5 });
    expect(
      confettiOrigin({ clientX: Number.NaN, clientY: 10 }, card, {
        innerWidth: 1000,
        innerHeight: 800,
      }),
    ).toEqual({ x: 0.14, y: 0.275 });
    expect(
      confettiOrigin({ clientX: -40, clientY: 2000 }, card, {
        innerWidth: 1000,
        innerHeight: 800,
      }),
    ).toEqual({ x: 0, y: 1 });
  });

  it('shows every quote in a shuffle-bag once before any repeat', () => {
    const musicQuotes = CARD_TAP_QUOTES.filter(
      (quote) => quote.category === 'music',
    );
    const bag = createShuffleBag(musicQuotes, () => 0.37);
    const firstCycle = Array.from({ length: musicQuotes.length }, () =>
      bag.next(),
    );
    expect(new Set(firstCycle.map((quote) => quote.id)).size).toBe(
      musicQuotes.length,
    );

    const secondCycle = Array.from({ length: musicQuotes.length }, () =>
      bag.next(),
    );
    expect(secondCycle[0].id).not.toBe(firstCycle[firstCycle.length - 1].id);
    expect(new Set(secondCycle.map((quote) => quote.id)).size).toBe(
      musicQuotes.length,
    );
  });

  it('never repeats the previous angle and draws category pools', () => {
    const angleA = pickAngle(null, () => 0);
    const angleB = pickAngle(angleA.id, () => 0);
    expect(angleB.id).not.toBe(angleA.id);

    expect(pickQuote('sax', () => 0).category).toBe('sax');
    expect(pickQuote('vibe', () => 0).category).toBe('vibe');
    expect(pickQuote('general', () => 0).category).toBe('general');
    expect(pickQuote('music', () => 0).category).toBe('music');
    expect(
      CARD_TAP_QUOTES.some((quote) => quote.id === pickQuote(null, () => 0).id),
    ).toBe(true);
  });
});

describe('card-tap quote burst interaction', () => {
  let controller;
  let confettiLoads;
  let confetti;

  beforeEach(() => {
    vi.useFakeTimers();
    mockMatchMedia(false);
    resetConfettiState();
    resetQuoteBags();
    confettiLoads = 0;
    confetti = vi.fn(() => Promise.resolve());
    setConfettiImporter(async () => {
      confettiLoads += 1;
      return { default: confetti };
    });
    mountFixture();
    controller = initCardTapQuotes({ random: () => 0 });
  });

  afterEach(() => {
    controller?.destroy();
    resetConfettiState();
    resetQuoteBags();
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('does not load canvas-confetti before the first tap', () => {
    expect(confettiLoads).toBe(0);
    expect(controller.getState().confettiLoaded).toBe(false);
  });

  it('pulses a non-linked card and shows a quote after tap', async () => {
    const card = document.querySelector('.feature-card');
    card
      .querySelector('p')
      .dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(card.classList.contains('is-tapped')).toBe(true);

    await vi.advanceTimersByTimeAsync(40);
    const quote = document.querySelector('[data-quote-bubble]');
    expect(quote.classList.contains('is-active')).toBe(true);
    expect(quote.classList.contains('is-flying')).toBe(true);
    expect(document.querySelector('[data-quote-text]').textContent).toMatch(
      /^“.+”$/,
    );
    expect(document.querySelector('[data-quote-by]').textContent).toMatch(
      /^— /,
    );
    expect(document.querySelector('[data-quote-svg] path')).not.toBeNull();
    expect(quote.dataset.quoteAngle).toBeTruthy();

    await Promise.resolve();
    expect(confettiLoads).toBe(1);
    expect(confetti).toHaveBeenCalledTimes(1);
    expect(confetti.mock.calls[0][0]).toEqual({
      origin: confettiOrigin({ clientX: 0, clientY: 0 }, card, window),
      colors: ['#ff2d8a', '#ffffff', '#ff7ab8', '#d4d6e2'],
      particleCount: 22,
      spread: 65,
      startVelocity: 20,
      gravity: 0.45,
      decay: 0.94,
      ticks: 140,
      scalar: 0.7,
      disableForReducedMotion: true,
      zIndex: 1000,
    });

    await vi.advanceTimersByTimeAsync(600);
    expect(card.classList.contains('is-tapped')).toBe(false);
  });

  it('reuses one canvas-confetti module on later taps', async () => {
    const card = document.querySelector('.feature-card');
    card.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await vi.advanceTimersByTimeAsync(0);
    await Promise.resolve();
    await Promise.resolve();
    card.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await vi.advanceTimersByTimeAsync(0);
    await Promise.resolve();
    await Promise.resolve();

    expect(confettiLoads).toBe(1);
    expect(confetti).toHaveBeenCalledTimes(2);
  });

  it('fires one on-brand confetti burst from the tap coordinates', async () => {
    const card = document.querySelector('.feature-card');
    card.dispatchEvent(
      new MouseEvent('click', {
        bubbles: true,
        clientX: 320,
        clientY: 180,
      }),
    );

    await vi.advanceTimersByTimeAsync(0);
    await Promise.resolve();
    await Promise.resolve();

    expect(confetti).toHaveBeenCalledTimes(1);
    expect(confetti.mock.calls[0][0].origin).toEqual({
      x: 320 / window.innerWidth,
      y: 180 / window.innerHeight,
    });
    expect(confetti.mock.calls[0][0].colors).toEqual([
      '#ff2d8a',
      '#ffffff',
      '#ff7ab8',
      '#d4d6e2',
    ]);
  });

  it('holds the pull-quote for about 1.8s across a 3000ms flight', async () => {
    const source = fs.readFileSync(
      path.join(root, 'src/components/CardTapQuotes.astro'),
      'utf8',
    );
    expect(source).toContain('animation: card-tap-quote-flight 3s both');
    expect(source).toContain('16.67%');
    expect(source).toContain('76.67%');

    const card = document.querySelector('.feature-card');
    card.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await vi.advanceTimersByTimeAsync(40);
    const quote = document.querySelector('[data-quote-bubble]');
    expect(quote.classList.contains('is-flying')).toBe(true);

    await vi.advanceTimersByTimeAsync(2999);
    expect(quote.classList.contains('is-active')).toBe(true);

    await vi.advanceTimersByTimeAsync(1);
    expect(quote.classList.contains('is-active')).toBe(false);
  });

  it('does not trigger a burst when an inline link or linked card is clicked', async () => {
    const link = document.getElementById('inline-link');
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    link.dispatchEvent(click);

    expect(click.defaultPrevented).toBe(false);
    expect(
      document.querySelector('.feature-card').classList.contains('is-tapped'),
    ).toBe(false);
    expect(
      document
        .querySelector('[data-quote-bubble]')
        .classList.contains('is-active'),
    ).toBe(false);

    document
      .getElementById('svc-link')
      .dispatchEvent(new MouseEvent('click', { bubbles: true }));
    document
      .getElementById('blog-link')
      .dispatchEvent(new MouseEvent('click', { bubbles: true }));
    document
      .getElementById('card-button')
      .dispatchEvent(new MouseEvent('click', { bubbles: true }));

    await vi.advanceTimersByTimeAsync(40);
    expect(
      document
        .querySelector('[data-quote-bubble]')
        .classList.contains('is-active'),
    ).toBe(false);
    expect(confettiLoads).toBe(0);
    expect(confetti).not.toHaveBeenCalled();
  });

  it('replaces the active quote on rapid taps without leftover nodes', async () => {
    const card = document.querySelector('.feature-card');
    card.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await vi.advanceTimersByTimeAsync(40);
    const firstText = document.querySelector('[data-quote-text]').textContent;
    const firstAngle = document.querySelector('[data-quote-bubble]').dataset
      .quoteAngle;

    card.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await vi.advanceTimersByTimeAsync(40);

    expect(document.querySelectorAll('[data-quote-bubble]')).toHaveLength(1);
    expect(document.querySelector('[data-quote-text]').textContent).not.toBe(
      firstText,
    );
    expect(
      document.querySelector('[data-quote-bubble]').dataset.quoteAngle,
    ).not.toBe(firstAngle);
  });

  it('picks a category quote that matches the tapped card', async () => {
    document
      .getElementById('sax-card')
      .dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await vi.advanceTimersByTimeAsync(40);
    const saxQuote = CARD_TAP_QUOTES.find((quote) =>
      document
        .querySelector('[data-quote-text]')
        .textContent.includes(quote.text),
    );
    expect(saxQuote?.category).toBe('sax');

    document
      .getElementById('lighting-card')
      .dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await vi.advanceTimersByTimeAsync(40);
    const lightingQuote = CARD_TAP_QUOTES.find((quote) =>
      document
        .querySelector('[data-quote-text]')
        .textContent.includes(quote.text),
    );
    expect(['music', 'vibe']).toContain(lightingQuote?.category);
  });
});

describe('card-tap quote burst reduced motion', () => {
  let controller;
  let confettiLoads;

  beforeEach(() => {
    vi.useFakeTimers();
    mockMatchMedia(true);
    resetConfettiState();
    resetQuoteBags();
    confettiLoads = 0;
    setConfettiImporter(async () => {
      confettiLoads += 1;
      return { default: () => Promise.resolve() };
    });
    mountFixture();
    controller = initCardTapQuotes({ random: () => 0 });
  });

  afterEach(() => {
    controller?.destroy();
    resetConfettiState();
    resetQuoteBags();
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('skips confetti import and uses a straight static fade', async () => {
    expect(prefersReducedMotion(window)).toBe(true);

    document
      .querySelector('.feature-card')
      .dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await vi.advanceTimersByTimeAsync(40);
    await Promise.resolve();

    const quote = document.querySelector('[data-quote-bubble]');
    expect(quote.classList.contains('is-reduced')).toBe(true);
    expect(quote.classList.contains('is-flying')).toBe(false);
    expect(confettiLoads).toBe(0);
    expect(controller.getState().confettiLoaded).toBe(false);

    await vi.advanceTimersByTimeAsync(2100);
    expect(quote.classList.contains('is-active')).toBe(false);
  });
});
