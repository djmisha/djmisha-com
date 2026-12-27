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

function mockMatchMedia(reduced) {
  window.matchMedia = (query) => ({
    matches: reduced && query.includes('prefers-reduced-motion'),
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

describe('card-tap quote data', () => {
  it('stores 42 categorized quotes in card-tap-quotes.json', () => {
    const fileQuotes = JSON.parse(
      fs.readFileSync(path.join(root, 'src/data/card-tap-quotes.json'), 'utf8'),
    );
    expect(fileQuotes).toHaveLength(42);
    expect(quotes).toHaveLength(42);
    expect(CARD_TAP_QUOTES).toHaveLength(42);
    expect(fileQuotes.filter((quote) => quote.category === 'music')).toHaveLength(
      12,
    );
    expect(fileQuotes.filter((quote) => quote.category === 'vibe')).toHaveLength(
      16,
    );
    expect(fileQuotes.filter((quote) => quote.category === 'sax')).toHaveLength(
      6,
    );
    expect(
      fileQuotes.filter((quote) => quote.category === 'general'),
    ).toHaveLength(8);
    for (const quote of fileQuotes) {
      expect(quote).toEqual({
        text: expect.any(String),
        author: expect.any(String),
        category: expect.stringMatching(/^(music|vibe|sax|general)$/),
      });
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
    expect(detectCategory(document.getElementById('general-card'))).toBeNull();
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
    expect(addConfetti.mock.calls[0]).toHaveLength(1);
    expect(Object.keys(addConfetti.mock.calls[0][0])).toEqual(['emojis']);
    expect(addConfetti.mock.calls[0][0].emojis).toEqual(expect.any(Array));

    await vi.advanceTimersByTimeAsync(600);
    expect(card.classList.contains('is-tapped')).toBe(false);
  });

  it('reuses one js-confetti singleton on later taps', async () => {
    const card = document.querySelector('.feature-card');
    card.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await Promise.resolve();
    await Promise.resolve();
    card.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await Promise.resolve();
    await Promise.resolve();

    expect(confettiLoads).toBe(1);
    expect(confettiInstances).toBe(1);
    expect(addConfetti).toHaveBeenCalledTimes(2);
    for (const [config] of addConfetti.mock.calls) {
      expect(Object.keys(config)).toEqual(['emojis']);
    }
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
