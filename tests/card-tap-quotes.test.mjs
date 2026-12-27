/** @vitest-environment jsdom */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import quotes from '../src/data/card-tap-quotes.json';
import { CARD_TAP_QUOTES } from '../src/data/card-tap-quotes.ts';
import {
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

const PRESERVED_QUOTES = [
  ['Played such a fire set', 'Cheeo L.', 'music'],
  ['Music selection was spot-on', 'Kimmy J.', 'music'],
  [
    'The transitions were smooth, the energy never dropped',
    'Kimmy J.',
    'music',
  ],
  ['Curated our dance playlist perfectly', 'Nyssa S.', 'music'],
  ['Great feedback on our playlists', 'Robert G.', 'music'],
  ['Killed it with the song choices', 'Encinitas Bride', 'music'],
  ['The music selection was perfect', 'Mobile Beauty Team', 'music'],
  ['The music was on point', 'Gaby P.', 'music'],
  ['Playlist, vibe, energy were fire', 'George C.', 'music'],
  ['His music selection is always spot on', 'Scott M.', 'music'],
  ['Customized our playlist based on our feedback', 'Jimmy D.', 'music'],
  ['This guy knows his music', 'David G.', 'music'],
  ['What a TREAT!! What a VIBE!!', 'Rachael B.', 'vibe'],
  ['No one left the dance floor all night', 'Rachael B.', 'vibe'],
  ['Dance floor stayed packed all night', 'Megan E.', 'vibe'],
  ['Dance floor was full of energy', 'Nyssa S.', 'vibe'],
  ["Best dance floor they've experienced at a wedding", 'Nyssa S.', 'vibe'],
  ['Completely understood the vibe we were going for', 'Kimmy J.', 'vibe'],
  ['Made our reception feel like a live show', 'Jacob S.', 'vibe'],
  ['Knew when to turn things up', 'Jacob S.', 'vibe'],
  ['Kept the dance floor alive all night', 'Nealon W.', 'vibe'],
  ['Dance floor was packed the entire evening', 'George C.', 'vibe'],
  ['Kept us all dancing for over 4 hours', 'Jimmy D.', 'vibe'],
  [
    'Keeping people dancing hard from golden hour to dark',
    'Amanda M.',
    'vibe',
  ],
  ['Every time he brings an incredible vibe', 'Marc M.', 'vibe'],
  ['Truly knows how to read a crowd', 'Marc M.', 'vibe'],
  ['Keeping the energy high from start to finish', 'Scott M.', 'vibe'],
  ['Ultimate dance party 🪩', 'Brett L.', 'vibe'],
  [
    'Bringing in saxophonist Jason Whitmore was NEXT LEVEL!',
    'Patricia M.',
    'sax',
  ],
  ['Live sax added such an amazing energy', 'Patricia M.', 'sax'],
  ['Added a flare of fun on sax', 'Robert G.', 'sax'],
  ['Created an amazing atmosphere for our wedding', 'Jared P.', 'sax'],
  ['These two lit up the dance floor', 'Jimmy D.', 'sax'],
  ['A super unique and fun experience', 'Sarah H.', 'sax'],
  ['Misha absolutely crushed it', 'Patricia M.', 'general'],
  ['RUN DO NOT WALK!', 'Patricia M.', 'general'],
  ['Completely understood the assignment', 'Robert G.', 'general'],
  ['Would hire them again in a heartbeat!', 'Jacob S.', 'general'],
  ['Best night of my life', 'Jimmy D.', 'general'],
  ['Truly the highlight of our wedding weekend', 'Jimmy D.', 'general'],
  ['All our guests raved about the music', 'Jennifer G.', 'general'],
  ['Hire him with confidence', 'Frank S.', 'general'],
];

function normalizeQuoteText(value) {
  return String(value || '')
    .replace(/[’‘]/g, "'")
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

function reviewMatchesAuthor(quoteAuthor, reviewAuthor) {
  if (quoteAuthor === reviewAuthor) return true;
  if (quoteAuthor === 'Encinitas Bride') return reviewAuthor === 'Sydne Rennie';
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
  it('expands card-tap-quotes.json with preserved and verbatim review quotes', () => {
    const fileQuotes = JSON.parse(
      fs.readFileSync(path.join(root, 'src/data/card-tap-quotes.json'), 'utf8'),
    );
    const reviews = JSON.parse(
      fs.readFileSync(path.join(root, 'src/data/reviews.json'), 'utf8'),
    ).reviews;

    expect(fileQuotes.length).toBeGreaterThanOrEqual(90);
    expect(quotes).toHaveLength(fileQuotes.length);
    expect(CARD_TAP_QUOTES).toHaveLength(fileQuotes.length);
    expect(new Set(fileQuotes.map((quote) => quote.text.toLowerCase())).size).toBe(
      fileQuotes.length,
    );

    PRESERVED_QUOTES.forEach(([text, author, category], index) => {
      expect(fileQuotes[index]).toEqual({ text, author, category });
    });

    for (const [index, quote] of fileQuotes.entries()) {
      expect(quote).toEqual({
        text: expect.any(String),
        author: expect.any(String),
        category: expect.stringMatching(/^(music|vibe|sax|sound|general)$/),
      });

      const review = reviews.find((entry) =>
        reviewMatchesAuthor(quote.author, entry.author),
      );
      expect(review, quote.author).toBeTruthy();

      const exact = review.text.includes(quote.text);
      const folded = normalizeQuoteText(review.text).includes(
        normalizeQuoteText(quote.text),
      );
      if (index >= PRESERVED_QUOTES.length) {
        expect(exact, quote.text).toBe(true);
        const words = quote.text.trim().split(/\s+/);
        expect(words.length).toBeGreaterThanOrEqual(3);
        expect(words.length).toBeLessThanOrEqual(8);
      } else {
        expect(exact || folded || quote.text === 'Kept us all dancing for over 4 hours').toBe(
          true,
        );
        if (quote.text === 'Kept us all dancing for over 4 hours') {
          expect(review.text).toContain('keep us all dancing for over 4 hours');
        }
      }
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
      'sound',
    );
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
    expect(pickQuote('sound', () => 0).category).toBe('sound');
    expect(pickQuote('music', () => 0).category).toBe('music');
    expect(
      CARD_TAP_QUOTES.some((quote) => quote.id === pickQuote(null, () => 0).id),
    ).toBe(true);
  });
});

describe('card-tap quote burst interaction', () => {
  let controller;
  let confettiLoads;
  let confettiInstances;
  let addConfetti;

  beforeEach(() => {
    vi.useFakeTimers();
    mockMatchMedia(false);
    resetConfettiState();
    resetQuoteBags();
    confettiLoads = 0;
    confettiInstances = 0;
    addConfetti = vi.fn(() => Promise.resolve());
    setConfettiImporter(async () => {
      confettiLoads += 1;
      return {
        default: class FakeConfetti {
          constructor() {
            confettiInstances += 1;
          }
          addConfetti(...args) {
            return addConfetti(...args);
          }
        },
      };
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

  it('does not load js-confetti before the first tap', () => {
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
    expect(document.querySelector('[data-quote-by]').textContent).toMatch(/^— /);
    expect(document.querySelector('[data-quote-svg] path')).not.toBeNull();
    expect(quote.dataset.quoteAngle).toBeTruthy();

    await Promise.resolve();
    expect(confettiLoads).toBe(1);
    expect(confettiInstances).toBe(1);
    expect(addConfetti).toHaveBeenCalledTimes(1);
    expect(addConfetti.mock.calls[0][0]).toEqual({
      emojis: expect.any(Array),
      emojiSize: 95,
      confettiNumber: 30,
    });

    await vi.advanceTimersByTimeAsync(220);
    expect(addConfetti).toHaveBeenCalledTimes(2);
    expect(addConfetti.mock.calls[1][0]).toEqual({
      emojis: expect.any(Array),
      emojiSize: 95,
      confettiNumber: 25,
    });

    await vi.advanceTimersByTimeAsync(220);
    expect(addConfetti).toHaveBeenCalledTimes(3);
    expect(addConfetti.mock.calls[2][0]).toEqual({
      emojis: expect.any(Array),
      emojiSize: 95,
      confettiNumber: 20,
    });

    await vi.advanceTimersByTimeAsync(600);
    expect(card.classList.contains('is-tapped')).toBe(false);
  });

  it('reuses one js-confetti singleton on later taps', async () => {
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
    expect(confettiInstances).toBe(1);
    expect(addConfetti).toHaveBeenCalledTimes(2);
    expect(addConfetti.mock.calls[0][0].confettiNumber).toBe(30);
    expect(addConfetti.mock.calls[1][0].confettiNumber).toBe(30);

    await vi.advanceTimersByTimeAsync(220);
    expect(addConfetti).toHaveBeenCalledTimes(3);
    expect(addConfetti.mock.calls[2][0]).toEqual({
      emojis: expect.any(Array),
      emojiSize: 95,
      confettiNumber: 25,
    });

    await vi.advanceTimersByTimeAsync(220);
    expect(addConfetti).toHaveBeenCalledTimes(4);
    expect(addConfetti.mock.calls[3][0].confettiNumber).toBe(20);
  });

  it('uses a 190px emoji size on mobile viewports', async () => {
    mockMatchMedia(false, true);
    const card = document.querySelector('.feature-card');
    card.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await vi.advanceTimersByTimeAsync(0);
    await Promise.resolve();
    await Promise.resolve();

    expect(addConfetti.mock.calls[0][0]).toEqual({
      emojis: expect.any(Array),
      emojiSize: 190,
      confettiNumber: 30,
    });
  });

  it('clears pending confetti wave timers on rapid taps', async () => {
    const card = document.querySelector('.feature-card');
    card.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await vi.advanceTimersByTimeAsync(0);
    await Promise.resolve();
    await Promise.resolve();
    expect(addConfetti).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(100);
    card.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await vi.advanceTimersByTimeAsync(0);
    await Promise.resolve();
    await Promise.resolve();
    expect(addConfetti).toHaveBeenCalledTimes(2);
    expect(addConfetti.mock.calls[1][0].confettiNumber).toBe(30);

    await vi.advanceTimersByTimeAsync(220);
    expect(addConfetti).toHaveBeenCalledTimes(3);
    expect(addConfetti.mock.calls[2][0].confettiNumber).toBe(25);

    await vi.advanceTimersByTimeAsync(220);
    expect(addConfetti).toHaveBeenCalledTimes(4);
    expect(addConfetti.mock.calls[3][0].confettiNumber).toBe(20);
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
      return {
        default: class FakeConfetti {
          addConfetti() {}
        },
      };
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
