import {
  CARD_TAP_QUOTES,
  EMOJI_POOLS,
  MOTION_PRESETS,
} from '../data/card-tap-quotes.ts';

const INTERACTIVE_SELECTOR =
  'a, button, input, select, textarea, label, summary, [role="button"], [role="link"]';
const CARD_SELECTOR =
  '[data-quote-burst], .feature-card, .package-card, .svc-card:not(.svc-card--linked)';
const LINKED_CARD_SELECTOR =
  '.svc-card--linked, .blog-card, .service-card, .review-card, .mscf-service-card';
const TAP_PULSE_MS = 600;
const QUOTE_DELAY_MS = 40;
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

let confettiInstance = null;
let confettiLoader = null;
let importConfetti = () => import('js-confetti');
let activeController = null;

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

export function getConfettiInstance() {
  return confettiInstance;
}

export function prefersReducedMotion(win = window) {
  if (typeof win.matchMedia !== 'function') return false;
  return win.matchMedia('(prefers-reduced-motion: reduce)').matches;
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

export function pickQuote(category, previousId, random = Math.random) {
  const pool = category
    ? CARD_TAP_QUOTES.filter((quote) => quote.category === category)
    : CARD_TAP_QUOTES;
  return pickFrom(pool.length ? pool : CARD_TAP_QUOTES, previousId, random);
}

export function pickMotion(previousId, random = Math.random) {
  return pickFrom([...MOTION_PRESETS], previousId, random);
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

function confettiSettings(win = window) {
  const mobile = win.innerWidth <= 736;
  return {
    emojiSize: mobile ? 22 : 28,
    confettiNumber: mobile ? 16 : 24,
  };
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
  let lastMotionId = null;
  let pulseTimer = 0;
  let showTimer = 0;
  let hideTimer = 0;
  let tappedCard = null;
  let confettiCalls = 0;

  function clearTimers() {
    win.clearTimeout(pulseTimer);
    win.clearTimeout(showTimer);
    win.clearTimeout(hideTimer);
  }

  function clearPulse() {
    if (tappedCard) tappedCard.classList.remove('is-tapped');
    tappedCard = null;
  }

  function hideQuote() {
    quoteEl.classList.remove(
      'is-active',
      'is-reduced',
      ...MOTION_PRESETS.map((preset) => `motion-${preset}`),
    );
    quoteEl.style.opacity = '';
  }

  async function fireConfetti(category) {
    if (prefersReducedMotion(win)) return;
    const instance = await loadConfetti();
    if (!instance || prefersReducedMotion(win)) return;
    confettiCalls += 1;
    const settings = confettiSettings(win);
    instance.addConfetti({
      emojis: emojiPoolFor(category || 'general'),
      emojiSize: settings.emojiSize,
      confettiNumber: settings.confettiNumber,
    });
  }

  function showQuote(card) {
    const reduced = prefersReducedMotion(win);
    const category = detectCategory(card, win.location?.pathname || '');
    const quote = pickQuote(category, lastQuoteId, random);
    const motion = reduced ? 'reduced' : pickMotion(lastMotionId, random);

    lastQuoteId = quote.id;
    if (!reduced) lastMotionId = motion;

    textEl.textContent = `“${quote.text}”`;
    byEl.textContent = `— ${quote.attribution}`;
    hideQuote();
    quoteEl.classList.add('is-active');
    positionQuote(card, quoteEl, win);
    drawBubble(quoteEl, svgEl);

    if (reduced) {
      quoteEl.classList.add('is-reduced');
      hideTimer = win.setTimeout(() => hideQuote(), 2100);
      return;
    }

    quoteEl.classList.add(`motion-${motion}`);
    hideTimer = win.setTimeout(() => hideQuote(), 2600);
  }

  function onCardActivate(card) {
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
        lastMotionId,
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
