// src/scripts/analytics-tracking.js — imported once in BaseLayout.astro
const pageService = ((path) => {
  if (path === '/') return 'home';
  if (path.startsWith('/dj-saxophone')) return 'sax';
  if (path.includes('wedding-dj-in-san-diego')) return 'wedding';
  if (path.includes('corporate-event-dj')) return 'corporate';
  if (path.includes('party-birthday-dj')) return 'party';
  if (path.includes('destination-wedding')) return 'destination_wedding';
  if (path.includes('vinyl-dj')) return 'vinyl';
  if (path.startsWith('/services')) return 'services_hub';
  if (path.startsWith('/blog')) return 'blog';
  return path.split('/')[1] || 'other';
})(location.pathname);

const ORIGIN_KEY = 'djm_cta_origin';

export function send(name, params = {}) {
  if (typeof window.gtag !== 'function') return; // localhost/previews: GA not loaded
  window.gtag('event', name, {
    page_service: pageService,
    transport_type: 'beacon',
    ...params,
  });
}

export function readOrigin() {
  try {
    return JSON.parse(sessionStorage.getItem(ORIGIN_KEY) || '{}') || {};
  } catch {
    return {};
  }
}

function rememberOrigin(el) {
  try {
    sessionStorage.setItem(
      ORIGIN_KEY,
      JSON.stringify({
        origin_page: location.pathname,
        origin_location: el.dataset.trackLocation || 'unknown',
        origin_label: el.dataset.trackLabel || 'unknown',
      }),
    );
  } catch {}
}

function onActivate(e) {
  const start =
    e.target instanceof Element ? e.target : e.target?.parentElement;
  const el = start?.closest('[data-track-event]');
  if (!el) return;
  const href = el.getAttribute('href') || '';
  const opensForm =
    el.hasAttribute('data-mscf-open') || el.id === 'mscf-trigger-btn';
  send(el.dataset.trackEvent, {
    link_location: el.dataset.trackLocation || 'unknown',
    link_label: el.dataset.trackLabel || 'unknown',
    link_target:
      el.dataset.trackTarget || (opensForm ? 'form_modal' : href || ''),
    link_text: (el.getAttribute('aria-label') || el.textContent || '')
      .trim()
      .replace(/\s+/g, ' ')
      .slice(0, 60),
  });
  if (
    el.dataset.trackEvent === 'cta_click' ||
    opensForm ||
    href === '/contact/'
  ) {
    rememberOrigin(el);
  }
}

// capture phase so it still fires if another handler stops propagation
document.addEventListener('click', onActivate, true);
// optional: middle-click / open in new tab
document.addEventListener(
  'auxclick',
  (e) => {
    if (e.button === 1) onActivate(e);
  },
  true,
);

window.djmTrack = send;
window.djmReadOrigin = readOrigin;
