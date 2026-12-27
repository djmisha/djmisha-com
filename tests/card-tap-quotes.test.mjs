/** @vitest-environment jsdom */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CARD_TAP_QUOTES } from '../src/data/card-tap-quotes.ts';
import {
  detectCategory,
  findBurstCard,
  initCardTapQuotes,
  isInteractiveTarget,
  pickMotion,
  pickQuote,
  prefersReducedMotion,
  resetConfettiState,
  setConfettiImporter,
} from '../src/scripts/card-tap-quotes.js';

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

describe('card-tap quote burst helpers', () => {
  it('treats links, buttons, and form controls as interactive', () => {
    mountFixture();
    expect(isInteractiveTarget(document.getElementById('inline-link'))).toBe(
      true,
    );
    expect(isInteractiveTarget(document.getElementById('card-button'))).toBe(
      true,
    );
    expect(
      isInteractiveTarget(document.querySelector('.feature-card p')),
    ).toBe(false);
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

  it('never repeats the previous quote or motion preset', () => {
    const first = pickQuote('music', null, () => 0);
    const second = pickQuote('music', first.id, () => 0);
    expect(second.id).not.toBe(first.id);
    expect(second.category).toBe('music');

    const motionA = pickMotion(null, () => 0);
    const motionB = pickMotion(motionA, () => 0);
    expect(motionB).not.toBe(motionA);
  });

  it('draws category pools and the full pool when unmatched', () => {
    const sax = pickQuote('sax', null, () => 0);
    const vibe = pickQuote('vibe', null, () => 0);
    const general = pickQuote('general', null, () => 0);
    const any = pickQuote(null, null, () => 0);
    expect(sax.category).toBe('sax');
    expect(vibe.category).toBe('vibe');
    expect(general.category).toBe('general');
    expect(CARD_TAP_QUOTES.some((quote) => quote.id === any.id)).toBe(true);
    expect(CARD_TAP_QUOTES).toHaveLength(25);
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
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('does not load js-confetti before the first tap', () => {
    expect(confettiLoads).toBe(0);
    expect(controller.getState().confettiLoaded).toBe(false);
  });

  it('pulses a non-linked card and shows a quote after tap', async () => {
    const card = document.querySelector('.feature-card');
    card.querySelector('p').dispatchEvent(
      new MouseEvent('click', { bubbles: true }),
    );

    expect(card.classList.contains('is-tapped')).toBe(true);

    await vi.advanceTimersByTimeAsync(40);
    const quote = document.querySelector('[data-quote-bubble]');
    expect(quote.classList.contains('is-active')).toBe(true);
    expect(document.querySelector('[data-quote-text]').textContent).toMatch(
      /^“.+”$/,
    );
    expect(document.querySelector('[data-quote-by]').textContent).toMatch(
      /^— /,
    );
    expect(document.querySelector('[data-quote-svg] path')).not.toBeNull();
    expect(
      [...quote.classList].some((name) => name.startsWith('motion-')),
    ).toBe(true);

    await Promise.resolve();
    expect(confettiLoads).toBe(1);
    expect(confettiInstances).toBe(1);
    expect(addConfetti).toHaveBeenCalledTimes(1);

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
      document.querySelector('[data-quote-bubble]').classList.contains('is-active'),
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
      document.querySelector('[data-quote-bubble]').classList.contains('is-active'),
    ).toBe(false);
    expect(confettiLoads).toBe(0);
  });

  it('replaces the active quote on rapid taps without leftover nodes', async () => {
    const card = document.querySelector('.feature-card');
    card.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await vi.advanceTimersByTimeAsync(40);
    const firstText = document.querySelector('[data-quote-text]').textContent;
    const firstMotion = [...document.querySelector('[data-quote-bubble]').classList]
      .find((name) => name.startsWith('motion-'));

    card.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await vi.advanceTimersByTimeAsync(40);

    expect(document.querySelectorAll('[data-quote-bubble]')).toHaveLength(1);
    expect(document.querySelector('[data-quote-text]').textContent).not.toBe(
      firstText,
    );
    const secondMotion = [
      ...document.querySelector('[data-quote-bubble]').classList,
    ].find((name) => name.startsWith('motion-'));
    expect(secondMotion).not.toBe(firstMotion);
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
    expect(
      [...quote.classList].some((name) => name.startsWith('motion-')),
    ).toBe(false);
    expect(confettiLoads).toBe(0);
    expect(controller.getState().confettiLoaded).toBe(false);

    await vi.advanceTimersByTimeAsync(2100);
    expect(quote.classList.contains('is-active')).toBe(false);
  });
});
