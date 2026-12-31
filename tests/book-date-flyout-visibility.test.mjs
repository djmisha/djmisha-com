import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { transformSync } from 'esbuild';
import { afterEach, describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import { load } from 'cheerio';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const flyoutSource = fs.readFileSync(
  path.join(root, 'src/components/BookDateFlyout.astro'),
  'utf8',
);
const scriptMatch = flyoutSource.match(/<script>([\s\S]*?)<\/script>/);
if (!scriptMatch) {
  throw new Error('BookDateFlyout.astro is missing its visibility script');
}
const flyoutScript = transformSync(scriptMatch[1], {
  loader: 'ts',
  format: 'iife',
}).code;

const faqPages = [
  'dist/services/wedding-dj-in-san-diego/index.html',
  'dist/services/destination-wedding-dj/index.html',
  'dist/services/corporate-event-dj-in-san-diego/index.html',
  'dist/services/party-birthday-dj-in-san-diego/index.html',
  'dist/services/vinyl-dj-san-diego/index.html',
  'dist/dj-saxophone/index.html',
  'dist/blog/prices-rates-and-average-cost-for-hiring-a-dj/index.html',
  'dist/design-guide/index.html',
];

let dom;
let scrollY = 0;
let faqDocumentTop = 2600;
let ctaDocumentTop = 4200;
let footerDocumentTop = 4700;

function rectFor(documentTop) {
  return {
    top: documentTop - scrollY,
    bottom: documentTop - scrollY + 200,
    left: 0,
    right: 100,
    width: 100,
    height: 200,
    x: 0,
    y: documentTop - scrollY,
    toJSON() {
      return {};
    },
  };
}

function flyoutEl() {
  return dom.window.document.querySelector('.lets-chat');
}

function isVisible() {
  return flyoutEl().classList.contains('fly-out');
}

function setScroll(nextY) {
  scrollY = nextY;
  Object.defineProperty(dom.window, 'scrollY', {
    configurable: true,
    get: () => scrollY,
  });
  dom.window.dispatchEvent(new dom.window.Event('scroll'));
}

function mount({ withFaq }) {
  scrollY = 0;
  faqDocumentTop = 2600;
  ctaDocumentTop = 4200;
  footerDocumentTop = 4700;
  const faq = withFaq
    ? `<section class="faq-section" data-flyout-hide-trigger>
        <button class="faq-question" type="button">Question</button>
      </section>`
    : '';
  dom = new JSDOM(
    `<body>
      <div class="lets-chat"><a class="show-form" href="/contact/">Book</a>
        <span class="flyout-photo"><img alt="" /></span>
        <svg class="hw-front"><g class="rotor"></g></svg>
      </div>
      ${faq}
      <section class="call-to-action" data-flyout-hide-trigger>CTA</section>
      <footer id="footer">Footer</footer>
    </body>`,
    { url: 'https://djmisha.com/about/', pretendToBeVisual: true },
  );

  const win = dom.window;
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    writable: true,
    value: win,
  });
  globalThis.document = win.document;
  globalThis.sessionStorage = win.sessionStorage;
  globalThis.Element = win.Element;
  globalThis.HTMLElement = win.HTMLElement;
  globalThis.KeyboardEvent = win.KeyboardEvent;
  globalThis.MouseEvent = win.MouseEvent;
  globalThis.WheelEvent = win.WheelEvent;
  Object.defineProperty(win, 'scrollY', {
    configurable: true,
    get: () => scrollY,
  });
  Object.defineProperty(win, 'innerHeight', {
    configurable: true,
    get: () => 800,
  });
  win.matchMedia = () => ({
    matches: false,
    addEventListener() {},
    addListener() {},
    removeEventListener() {},
    removeListener() {},
  });
  win.IntersectionObserver = class {
    observe() {}
    disconnect() {}
    unobserve() {}
  };
  win.HTMLElement.prototype.getBoundingClientRect = function getBoundingClientRect() {
    if (this.classList.contains('faq-section')) return rectFor(faqDocumentTop);
    if (this.hasAttribute('data-flyout-hide-trigger')) {
      return rectFor(ctaDocumentTop);
    }
    if (this.id === 'footer') return rectFor(footerDocumentTop);
    return rectFor(0);
  };
  win.document.documentElement.getBoundingClientRect = () => rectFor(0);

  win.eval(flyoutScript);
}

afterEach(() => {
  dom?.window.close();
  dom = undefined;
});

describe('book date flyout visibility', () => {
  it.each(faqPages)('marks the FAQ hide trigger on %s', (route) => {
    const html = fs.readFileSync(path.join(root, route), 'utf8');
    const $ = load(html);
    expect($('.faq-section[data-flyout-hide-trigger]')).toHaveLength(1);
  });

  it('hides on FAQ pages when the FAQ enters view and ignores FAQ toggles', () => {
    mount({ withFaq: true });
    expect(isVisible()).toBe(false);

    setScroll(1200);
    expect(isVisible()).toBe(false);

    setScroll(1201);
    expect(isVisible()).toBe(true);

    setScroll(1900);
    expect(isVisible()).toBe(false);

    const question = dom.window.document.querySelector('.faq-question');
    question.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    ctaDocumentTop = 3900;
    setScroll(1900);
    expect(isVisible()).toBe(false);

    setScroll(1700);
    expect(faqDocumentTop - scrollY).toBeLessThanOrEqual(800 + 150);
    expect(isVisible()).toBe(false);
  });

  it('reshows the FAQ-page flyout only after a real upward scroll past 150px', () => {
    mount({ withFaq: true });
    setScroll(1201);
    setScroll(1900);
    expect(isVisible()).toBe(false);

    dom.window.dispatchEvent(
      new dom.window.WheelEvent('wheel', { deltaY: -40, bubbles: true }),
    );
    setScroll(1600);
    expect(faqDocumentTop - scrollY).toBeGreaterThan(800 + 150);
    expect(isVisible()).toBe(true);
  });

  it('reshows after keyboard, touch, and scrollbar upward scrolling', () => {
    mount({ withFaq: true });
    setScroll(1201);
    setScroll(1900);
    expect(isVisible()).toBe(false);

    dom.window.dispatchEvent(
      new dom.window.KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }),
    );
    setScroll(1600);
    expect(isVisible()).toBe(true);

    setScroll(1900);
    expect(isVisible()).toBe(false);

    const touchStart = new dom.window.Event('touchstart', { bubbles: true });
    Object.defineProperty(touchStart, 'touches', {
      value: [{ clientY: 120 }],
    });
    const touchMove = new dom.window.Event('touchmove', { bubbles: true });
    Object.defineProperty(touchMove, 'touches', {
      value: [{ clientY: 180 }],
    });
    dom.window.dispatchEvent(touchStart);
    dom.window.dispatchEvent(touchMove);
    setScroll(1600);
    expect(isVisible()).toBe(true);

    setScroll(1900);
    expect(isVisible()).toBe(false);

    const pointerDown = new dom.window.Event('pointerdown', { bubbles: true });
    Object.defineProperty(pointerDown, 'clientX', {
      value: dom.window.document.documentElement.clientWidth,
    });
    dom.window.document.documentElement.dispatchEvent(pointerDown);
    setScroll(1600);
    expect(isVisible()).toBe(true);
  });

  it('keeps immediate show and hide on pages without FAQs', () => {
    mount({ withFaq: false });
    setScroll(1201);
    expect(isVisible()).toBe(true);

    setScroll(3500);
    expect(ctaDocumentTop - scrollY).toBeLessThan(800);
    expect(isVisible()).toBe(false);

    setScroll(3300);
    expect(ctaDocumentTop - scrollY).toBeGreaterThan(800);
    expect(isVisible()).toBe(true);
  });
});
