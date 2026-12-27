import {
  ANGLE_PRESETS,
  CARD_TAP_QUOTES,
  EMOJI_POOLS,
} from '../data/card-tap-quotes.ts';

const INTERACTIVE_SELECTOR =
  'a, button, input, select, textarea, label, summary, [role="button"], [role="link"]';
const CARD_SELECTOR =
  '[data-quote-burst], .feature-card, .package-card, .svc-card:not(.svc-card--linked)';
const LINKED_CARD_SELECTOR =
  '.svc-card--linked, .blog-card, .service-card, .review-card, .mscf-service-card';
const TAP_PULSE_MS = 600;
const QUOTE_DELAY_MS = 40;
const QUOTE_FLIGHT_MS = 2500;
const CONFETTI_DESKTOP_EMOJI_SIZE = 95;
const CONFETTI_MOBILE_EMOJI_SIZE = 190;
const CONFETTI_WAVES = [
  { delay: 0, count: 30 },
  { delay: 220, count: 25 },
  { delay: 440, count: 20 },
];
const VIEWPORT_PAD = 12;
const TAIL_HEIGHT = 19;
const SVG_NS = 'http://www.w3.org/2000/svg';

const SAX_KEYWORDS = [
  'saxophone',
  'saxophonist',
  'jason whitmore',
  'brian pierini',
  'live sax',
  ' sax',
  'sax ',
];
const MUSIC_KEYWORDS = [
  'playlist',
  'song choice',
  'song choices',
  'music selection',
  'genre',
  'house music',
  'electronic',
  'edm',
  'hip-hop',
  'hip hop',
  'soundcloud',
  'spotify',
  'serato',
  'mixes',
  'curat',
  'music',
];
const VIBE_KEYWORDS = [
  'dance floor',
  'dancefloor',
  'vibe',
  'packed',
  'energy',
  'party',
  'celebration',
  'dance',
];
const SOUND_KEYWORDS = [
  'sound system',
  'sound',
  'lighting',
  'acoustics',
  'equipment',
  'speaker',
  'audio',
  'production',
  'fog machine',
];

let confettiInstance = null;
let confettiLoader = null;
let importConfetti = () => import('js-confetti');
let activeController = null;
const quoteBags = new Map();

export function setConfettiImporter(importer) {
  importConfetti = importer;
  confettiInstance = null;
  confettiLoader = null;
}

export function resetConfettiState() {
  confettiInstance = null;
  confettiLoader = null;
  importConfetti = () => import('js-confetti');
}

export function resetQuoteBags() {
  quoteBags.clear();
}

export function getConfettiInstance() {
  return confettiInstance;
}

export function prefersReducedMotion(win = window) {
  if (typeof win.matchMedia !== 'function') return false;
  return win.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function confettiEmojiSize(win = window) {
  if (typeof win.matchMedia !== 'function') {
    return CONFETTI_DESKTOP_EMOJI_SIZE;
  }
  return win.matchMedia('(max-width: 767px)').matches
    ? CONFETTI_MOBILE_EMOJI_SIZE
    : CONFETTI_DESKTOP_EMOJI_SIZE;
}

export function isInteractiveTarget(target) {
  if (!(target instanceof Element)) return false;
  return Boolean(target.closest(INTERACTIVE_SELECTOR));
}

export function findBurstCard(target) {
  if (!(target instanceof Element)) return null;
  if (isInteractiveTarget(target)) return null;

  const card = target.closest(CARD_SELECTOR);
  if (!card) return null;
  if (card.closest('a, button, [role="button"]')) return null;
  if (card.matches(LINKED_CARD_SELECTOR)) return null;
  if (card.parentElement?.closest('a')) return null;
  return card;
}

function normalizeText(value) {
  return ` ${String(value || '')
    .toLowerCase()
    .replace(/\s+/g, ' ')} `;
}

function includesKeyword(haystack, keywords) {
  return keywords.some((keyword) => haystack.includes(keyword));
}

export function detectCategory(card, pathname = '') {
  const text = normalizeText(card?.textContent || '');
  if (includesKeyword(text, SAX_KEYWORDS) || /\bsax\b/.test(text)) {
    return 'sax';
  }
  if (includesKeyword(text, SOUND_KEYWORDS)) {
    return 'sound';
  }
  if (includesKeyword(text, MUSIC_KEYWORDS)) {
    return 'music';
  }
  if (includesKeyword(text, VIBE_KEYWORDS)) {
    return 'vibe';
  }

  const path = String(pathname || '').toLowerCase();
  if (path.includes('dj-saxophone') || path.includes('saxophone')) return 'sax';
  if (path.includes('/music')) return 'music';
  return null;
}

function quoteKey(quote) {
  return quote?.id || `${quote?.text}::${quote?.author}`;
}

export function fisherYatesShuffle(items, random = Math.random) {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

export function createShuffleBag(items, random = Math.random) {
  let bag = [];
  let last = null;

  function refill() {
    bag = fisherYatesShuffle(items, random);
    if (
      last &&
      bag.length > 1 &&
      quoteKey(bag[bag.length - 1]) === quoteKey(last)
    ) {
      const swapIndex = bag.findIndex(
        (item, index) =>
          index < bag.length - 1 && quoteKey(item) !== quoteKey(last),
      );
      if (swapIndex >= 0) {
        const swapped = bag[bag.length - 1];
        bag[bag.length - 1] = bag[swapIndex];
        bag[swapIndex] = swapped;
      }
    }
  }

  return {
    next() {
      if (bag.length === 0) refill();
      const item = bag.pop();
      last = item;
      return item;
    },
  };
}

function poolFor(category) {
  if (!category) return CARD_TAP_QUOTES;
  const pool = CARD_TAP_QUOTES.filter((quote) => quote.category === category);
  return pool.length ? pool : CARD_TAP_QUOTES;
}

function bagFor(category, random) {
  const key = category || 'all';
  if (!quoteBags.has(key)) {
    quoteBags.set(key, createShuffleBag(poolFor(category), random));
  }
  return quoteBags.get(key);
}

export function pickQuote(category, random = Math.random) {
  return bagFor(category, random).next();
}

function itemId(item) {
  return typeof item === 'string' ? item : item.id;
}

function pickFrom(list, previousId, random) {
  const pool =
    previousId && list.length > 1
      ? list.filter((item) => itemId(item) !== previousId)
      : list;
  const index = Math.floor(random() * pool.length);
  return pool[Math.min(index, pool.length - 1)];
}

export function pickAngle(previousId, random = Math.random) {
  return pickFrom([...ANGLE_PRESETS], previousId, random);
}

export function emojiPoolFor(category) {
  return EMOJI_POOLS[category] || EMOJI_POOLS.general;
}

export function drawBubble(quoteEl, svgEl) {
  const width = quoteEl.offsetWidth;
  const height = quoteEl.offsetHeight;
  const stroke = 1.5;
  const offset = stroke / 2;
  const tailX = 36;
  const tailW = 24;
  const tailH = 17;
  const svgHeight = height + tailH + 2;
  const x1 = tailX;
  const x2 = tailX + tailW;
  const tip = tailX + 5;
  const path = `M${offset} ${offset} H${width - offset} V${height - offset} H${x2} L${tip} ${height + tailH} L${x1} ${height - offset} H${offset} Z`;

  svgEl.setAttribute('width', String(width));
  svgEl.setAttribute('height', String(svgHeight));
  svgEl.setAttribute('viewBox', `0 0 ${width} ${svgHeight}`);
  svgEl.replaceChildren();

  const shape = document.createElementNS(SVG_NS, 'path');
  shape.setAttribute('d', path);
  shape.setAttribute('fill', '#1c1d26');
  shape.setAttribute('stroke', '#ff2d8a');
  shape.setAttribute('stroke-width', String(stroke));
  shape.setAttribute('stroke-linejoin', 'miter');
  svgEl.appendChild(shape);
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function positionQuote(card, quoteEl, win = window) {
  const rect = card.getBoundingClientRect();
  const width = quoteEl.offsetWidth;
  const height = quoteEl.offsetHeight + TAIL_HEIGHT;
  const maxLeft = Math.max(VIEWPORT_PAD, win.innerWidth - width - VIEWPORT_PAD);
  const maxTop = Math.max(
    VIEWPORT_PAD,
    win.innerHeight - height - VIEWPORT_PAD,
  );
  const left = clamp(
    rect.left + rect.width / 2 - width / 2,
    VIEWPORT_PAD,
    maxLeft,
  );
  const top = clamp(
    rect.top + rect.height / 2 - height / 2 - 8,
    VIEWPORT_PAD,
    maxTop,
  );
  quoteEl.style.left = `${left}px`;
  quoteEl.style.top = `${top}px`;
}

async function loadConfetti() {
  if (confettiInstance) return confettiInstance;
  if (!confettiLoader) {
    confettiLoader = Promise.resolve(importConfetti()).then((mod) => {
      const JSConfetti = mod.default || mod;
      confettiInstance = new JSConfetti();
      return confettiInstance;
    });
  }
  return confettiLoader;
}

export function initCardTapQuotes(options = {}) {
  const doc = options.document || document;
  const win = options.window || window;
  const random = options.random || Math.random;
  const root = doc.querySelector('[data-card-tap-quotes]');
  if (!root) return null;

  if (activeController) activeController.destroy();

  const quoteEl = root.querySelector('[data-quote-bubble]');
  const svgEl = root.querySelector('[data-quote-svg]');
  const textEl = root.querySelector('[data-quote-text]');
  const byEl = root.querySelector('[data-quote-by]');
  if (!quoteEl || !svgEl || !textEl || !byEl) return null;

  let lastQuoteId = null;
  let lastAngleId = null;
  let pulseTimer = 0;
  let showTimer = 0;
  let hideTimer = 0;
  let waveTimers = [];
  let burstId = 0;
  let tappedCard = null;
  let confettiCalls = 0;

  function clearWaveTimers() {
    for (const timerId of waveTimers) {
      win.clearTimeout(timerId);
    }
    waveTimers = [];
  }

  function clearTimers() {
    win.clearTimeout(pulseTimer);
    win.clearTimeout(showTimer);
    win.clearTimeout(hideTimer);
    clearWaveTimers();
  }

  function clearPulse() {
    if (tappedCard) tappedCard.classList.remove('is-tapped');
    tappedCard = null;
  }

  function hideQuote() {
    quoteEl.classList.remove('is-active', 'is-reduced', 'is-flying');
    quoteEl.style.opacity = '';
    delete quoteEl.dataset.quoteAngle;
  }

  async function fireConfetti(category) {
    if (prefersReducedMotion(win)) return;
    const currentBurst = burstId;
    const instance = await loadConfetti();
    if (!instance || prefersReducedMotion(win) || currentBurst !== burstId) {
      return;
    }
    const emojis = emojiPoolFor(category || 'general');
    const emojiSize = confettiEmojiSize(win);
    const fireWave = (count) => {
      if (prefersReducedMotion(win) || currentBurst !== burstId) return;
      confettiCalls += 1;
      instance.addConfetti({
        emojis,
        emojiSize,
        confettiNumber: count,
      });
    };

    clearWaveTimers();
    fireWave(CONFETTI_WAVES[0].count);
    for (const wave of CONFETTI_WAVES.slice(1)) {
      waveTimers.push(
        win.setTimeout(() => {
          fireWave(wave.count);
        }, wave.delay),
      );
    }
  }

  function showQuote(card) {
    const reduced = prefersReducedMotion(win);
    const category = detectCategory(card, win.location?.pathname || '');
    const quote = pickQuote(category, random);
    const angle = reduced ? null : pickAngle(lastAngleId, random);

    lastQuoteId = quote.id;
    if (angle) lastAngleId = angle.id;

    textEl.textContent = `“${quote.text}”`;
    byEl.textContent = `— ${quote.author}`;
    hideQuote();
    quoteEl.classList.add('is-active');
    positionQuote(card, quoteEl, win);
    drawBubble(quoteEl, svgEl);

    if (reduced) {
      quoteEl.classList.add('is-reduced');
      hideTimer = win.setTimeout(() => hideQuote(), 2100);
      return;
    }

    quoteEl.dataset.quoteAngle = angle.id;
    quoteEl.style.setProperty('--quote-rest-rot', `${angle.angle}deg`);
    quoteEl.style.setProperty('--quote-enter-x', `${angle.enterX}px`);
    quoteEl.style.setProperty('--quote-enter-y', `${angle.enterY}px`);
    quoteEl.style.setProperty('--quote-enter-rot', `${angle.enterAngle}deg`);
    quoteEl.classList.add('is-flying');
    hideTimer = win.setTimeout(() => hideQuote(), QUOTE_FLIGHT_MS);
  }

  function onCardActivate(card) {
    burstId += 1;
    clearTimers();
    hideQuote();
    clearPulse();

    tappedCard = card;
    card.classList.add('is-tapped');
    pulseTimer = win.setTimeout(() => {
      card.classList.remove('is-tapped');
      if (tappedCard === card) tappedCard = null;
    }, TAP_PULSE_MS);

    const category = detectCategory(card, win.location?.pathname || '');
    fireConfetti(category);

    showTimer = win.setTimeout(() => showQuote(card), QUOTE_DELAY_MS);
  }

  function onClick(event) {
    const card = findBurstCard(event.target);
    if (!card) return;
    onCardActivate(card);
  }

  doc.addEventListener('click', onClick);

  const controller = {
    destroy() {
      doc.removeEventListener('click', onClick);
      clearTimers();
      hideQuote();
      clearPulse();
      if (activeController === controller) activeController = null;
    },
    getState() {
      return {
        lastQuoteId,
        lastAngleId,
        confettiCalls,
        confettiLoaded: Boolean(confettiInstance),
      };
    },
  };

  activeController = controller;
  return controller;
}

function boot() {
  if (typeof document === 'undefined') return;
  if (!document.querySelector('[data-card-tap-quotes]')) return;
  initCardTapQuotes();
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
}
