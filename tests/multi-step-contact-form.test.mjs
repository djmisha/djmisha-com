// @vitest-environment jsdom

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { JSDOM } from 'jsdom';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const componentSource = fs.readFileSync(
  path.join(root, 'src/components/MultiStepContactForm.astro'),
  'utf8',
);

const formMarkup = `
  <meta name="recaptcha-site-key" content="">
  <button id="mscf-trigger-btn" type="button">Get a Quote</button>
  <div id="mscf-modal" aria-hidden="true" data-event-type="" data-format="">
    <div class="mscf-backdrop"></div>
    <div id="mscf-modal-body">
      <button id="mscf-back-btn" type="button"><span class="mscf-back-label">Close</span></button>
      <div id="mscf-progress-fill"></div>
      <span id="mscf-step-label"></span>
      ${[1, 2, 3, 4, 5]
        .map(
          (step) => `<span class="mscf-step-dot" data-step="${step}"></span>`,
        )
        .join('')}
      <form id="mscf-form" novalidate>
        <div class="mscf-step" data-step="1">
          <input id="mscf-input-name" name="name">
          <span id="mscf-error-name"></span>
          <input id="mscf-input-email" name="email">
          <span id="mscf-error-email"></span>
          <input id="mscf-input-phone" name="phone">
          <span id="mscf-error-phone"></span>
        </div>
        <div class="mscf-step" data-step="2" hidden>
          <div id="mscf-field-event_type">
            <label class="mscf-pill"><input type="radio" name="event_type" value="wedding"><span>Wedding</span></label>
            <label class="mscf-pill"><input type="radio" name="event_type" value="corporate"><span>Corporate</span></label>
            <label class="mscf-pill"><input type="radio" name="event_type" value="private"><span>Private</span></label>
            <label class="mscf-pill"><input type="radio" name="event_type" value="destination"><span>Destination</span></label>
            <span id="mscf-error-event_type"></span>
          </div>
          <input id="mscf-input-venue" name="venue">
          <input id="mscf-input-date_time" name="date_time">
          <span id="mscf-error-date_time"></span>
          <input id="mscf-input-attendance" name="attendance" type="range" min="25" max="250" value="100">
          <div id="mscf-slider-bubble"></div>
        </div>
        <div class="mscf-step" data-step="3" hidden>
          <input type="checkbox" name="vibes[]" value="Chill">
          <input type="checkbox" name="vibes[]" value="Epic">
          <span id="mscf-error-vibes"></span>
        </div>
        <div class="mscf-step" data-step="4" hidden>
          <div id="mscf-wedding-step4" hidden>
            <label class="mscf-service-card"><input type="radio" name="mscf-wedding-package" value="essentials" checked>Essentials</label>
            <label class="mscf-service-card"><input type="radio" name="mscf-wedding-package" value="signature">Signature</label>
            <label class="mscf-service-card"><input type="radio" name="mscf-wedding-package" value="luxury">Luxury</label>
            <div id="mscf-wedding-addons">
              <label class="mscf-pill mscf-chip"><input type="checkbox" name="mscf-wedding-addon" value="ceremony-sound"><span>Ceremony & cocktail sound</span></label>
              <label class="mscf-pill mscf-chip"><input type="checkbox" name="mscf-wedding-addon" value="live-saxophone"><span>Live Saxophone</span></label>
              <label class="mscf-pill mscf-chip"><input type="checkbox" name="mscf-wedding-addon" value="club-sound"><span>Club Sound with subs</span></label>
              <label class="mscf-pill mscf-chip"><input type="checkbox" name="mscf-wedding-addon" value="uplighting"><span>Architectural Uplighting</span></label>
            </div>
          </div>
          <div id="mscf-modular-step4">
          <label class="mscf-service-card"><input type="radio" name="mscf-format" value="custom-dj" checked><span class="mscf-service-price" id="mscf-price-custom-dj">From $2,500</span></label>
          <label class="mscf-service-card"><input type="radio" name="mscf-format" value="dj-sax"><span class="mscf-service-price">$4,000 – $5,000</span></label>
          <label class="mscf-service-card"><input type="radio" name="mscf-format" value="vinyl"><span class="mscf-service-price">From $2,500</span></label>
          <div id="mscf-sound-row" class="mscf-pill-row mscf-sound-row mscf-sound-n3">
            <label class="mscf-pill"><input type="radio" name="mscf-sound" value="essential"><span>Essential</span></label>
            <label class="mscf-pill"><input type="radio" name="mscf-sound" value="club" checked><span>Club</span></label>
            <label class="mscf-pill"><input type="radio" name="mscf-sound" value="concert"><span>Concert</span></label>
            <label class="mscf-pill mscf-sound-venue" id="mscf-sound-venue" hidden><input type="radio" name="mscf-sound" value="venue"><span>Venue provides sound</span></label>
          </div>
          <label class="mscf-pill"><input type="radio" name="mscf-lighting" value="none" checked><span>None</span></label>
          <label class="mscf-pill"><input type="radio" name="mscf-lighting" value="dance-floor"><span>Dance Floor</span></label>
          <label class="mscf-pill"><input type="radio" name="mscf-lighting" value="club"><span>Club</span></label>
          <label class="mscf-pill"><input type="radio" name="mscf-lighting" value="concert"><span>Concert</span></label>
          <label class="mscf-pill mscf-chip"><input type="checkbox" name="mscf-uplighting" value="yes"><span>Add Architectural Uplighting</span></label>
          </div>
          <span id="mscf-error-service"></span>
        </div>
        <div class="mscf-step" data-step="5" hidden>
          <button type="button" id="mscf-recap-edit">Edit</button>
          <p id="mscf-recap-text" class="mscf-recap-text"></p>
          <textarea id="mscf-input-message" name="message" aria-required="false"></textarea>
          <span id="mscf-error-message"></span>
          <div id="mscf-error-banner"></div>
        </div>
        <input id="mscf-input-website" name="website">
        <button id="mscf-next-btn" type="button" disabled>Next</button>
        <button id="mscf-submit-btn" type="button" disabled>Submit</button>
      </form>
    </div>
  </div>
`;

let dom;

function dispatch(element, type) {
  element.dispatchEvent(new dom.window.Event(type, { bubbles: true }));
}

function bindGlobals() {
  const win = dom.window;
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    writable: true,
    value: win,
  });
  globalThis.document = win.document;
  globalThis.sessionStorage = win.sessionStorage;
  globalThis.location = win.location;
  globalThis.fetch = (...args) => win.fetch(...args);
}

const flyoutMarkup = `
  <div class="lets-chat">
    <a
      href="/contact/"
      class="show-form"
      rel="nofollow"
      aria-label="Contact: Book Your Date, Let's Connect"
      data-track-event="cta_click"
      data-track-location="flyout"
      data-track-label="flyout_book_your_date"
    >Book Your Date</a>
  </div>
`;

async function setup({
  savedState,
  hostname = 'localhost',
  pathname = '/contact/',
  search = '',
  eventType = '',
  format = '',
  siteKey = '',
  withFlyout = false,
} = {}) {
  const markup = formMarkup
    .replace('data-event-type=""', `data-event-type="${eventType}"`)
    .replace('data-format=""', `data-format="${format}"`)
    .replace(
      'name="recaptcha-site-key" content=""',
      `name="recaptcha-site-key" content="${siteKey}"`,
    );
  const flyout = withFlyout ? flyoutMarkup : '';
  dom = new JSDOM(`<body>${markup}${flyout}</body>`, {
    url: `http://${hostname}${pathname}${search}`,
    pretendToBeVisual: true,
  });
  dom.window.fetch = () =>
    Promise.reject(new Error('fetch mock not configured'));

  if (savedState) {
    dom.window.sessionStorage.setItem('mscf_state', JSON.stringify(savedState));
  }

  bindGlobals();
  vi.resetModules();
  await import('../src/scripts/multi-step-contact-form.js');
  if (dom.window.document.readyState === 'loading') {
    dom.window.document.dispatchEvent(
      new dom.window.Event('DOMContentLoaded', { bubbles: true }),
    );
  }

  return { window: dom.window };
}

function input(id, value) {
  const element = dom.window.document.getElementById(id);
  element.value = value;
  dispatch(element, 'input');
  return element;
}

function selectRadio(name, value) {
  const element = dom.window.document.querySelector(
    `input[name="${name}"][value="${value}"]`,
  );
  element.checked = true;
  dispatch(element, 'change');
  return element;
}

function fillStep1() {
  input('mscf-input-name', 'Alex Example');
  input('mscf-input-email', 'alex@example.com');
  input('mscf-input-phone', '(619) 555-1234');
}

function fillStep2({ eventType = 'wedding' } = {}) {
  if (eventType) selectRadio('event_type', eventType);
  input('mscf-input-date_time', 'June 15, 2026');
}

function sliderSet(value) {
  const slider = dom.window.document.getElementById('mscf-input-attendance');
  slider.value = String(value);
  dispatch(slider, 'input');
}

function goToStep5FromStep2() {
  const mood = dom.window.document.querySelector('input[name="vibes[]"]');
  mood.checked = true;
  dispatch(mood, 'change');
  dom.window.document.getElementById('mscf-next-btn').click();
  const format = dom.window.document.querySelector(
    'input[name="mscf-format"][value="custom-dj"]',
  );
  format.checked = true;
  dispatch(format, 'change');
  dom.window.document.getElementById('mscf-next-btn').click();
  dom.window.document.getElementById('mscf-next-btn').click();
}

function advanceTo(step) {
  for (let current = 1; current < step; current += 1) {
    if (current === 1) fillStep1();
    if (current === 2) fillStep2();
    if (current === 3) {
      const mood = dom.window.document.querySelector('input[name="vibes[]"]');
      mood.checked = true;
      dispatch(mood, 'change');
    }
    if (current === 4) {
      const format = dom.window.document.querySelector(
        'input[name="mscf-format"][value="custom-dj"]',
      );
      format.checked = true;
      dispatch(format, 'change');
    }
    dom.window.document.getElementById('mscf-next-btn').click();
  }
}

function checkedValue(name) {
  return (
    dom.window.document.querySelector(`input[name="${name}"]:checked`)?.value ||
    ''
  );
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.resetModules();
  delete globalThis.grecaptcha;
  dom?.window.close();
  dom = undefined;
});

describe('multi-step contact form validation', () => {
  it('validates contact fields with whitespace and format boundaries', async () => {
    await setup();
    fillStep1();
    expect(
      dom.window.document.getElementById('mscf-next-btn').disabled,
    ).toBe(false);
    input('mscf-input-name', ' A ');
    expect(
      dom.window.document.getElementById('mscf-next-btn').disabled,
    ).toBe(true);
  });

  it('requires event type, date/time, a mood, and a format, and allows an empty message', async () => {
    await setup();
    fillStep1();
    dom.window.document.getElementById('mscf-next-btn').click();

    expect(
      dom.window.document.getElementById('mscf-next-btn').disabled,
    ).toBe(true);
    input('mscf-input-date_time', 'June 15, 2026');
    expect(
      dom.window.document.getElementById('mscf-next-btn').disabled,
    ).toBe(true);

    const next = dom.window.document.getElementById('mscf-next-btn');
    next.disabled = false;
    next.click();
    expect(
      dom.window.document.getElementById('mscf-error-event_type').textContent,
    ).toContain('event type');
    expect(
      dom.window.document.querySelector('.mscf-step[data-step="2"]').hidden,
    ).toBe(false);

    selectRadio('event_type', 'wedding');
    expect(
      dom.window.document.getElementById('mscf-error-event_type').style.display,
    ).toBe('none');
    expect(next.disabled).toBe(false);
    next.click();
    expect(
      dom.window.document.querySelector('.mscf-step[data-step="3"]').hidden,
    ).toBe(false);

    const mood = dom.window.document.querySelector('input[name="vibes[]"]');
    mood.checked = true;
    dispatch(mood, 'change');
    next.click();
    expect(checkedValue('mscf-format')).toBe('custom-dj');
    expect(next.disabled).toBe(false);

    next.click();
    expect(
      dom.window.document.getElementById('mscf-submit-btn').disabled,
    ).toBe(false);
    expect(
      dom.window.document.getElementById('mscf-input-message').getAttribute(
        'aria-required',
      ),
    ).toBe('false');
    input('mscf-input-message', '');
    expect(
      dom.window.document.getElementById('mscf-submit-btn').disabled,
    ).toBe(false);
    expect(
      dom.window.document.getElementById('mscf-error-message').textContent,
    ).toBe('');
  });
});

describe('multi-step contact form DOM behavior', () => {
  it('opens and closes the modal and updates accessibility state', async () => {
    await setup();
    const modal = dom.window.document.getElementById('mscf-modal');
    dom.window.document.getElementById('mscf-trigger-btn').click();
    expect(modal.classList.contains('mscf-modal--open')).toBe(true);
    expect(modal.getAttribute('aria-hidden')).toBe('false');
    expect(dom.window.document.body.style.overflow).toBe('hidden');

    dom.window.document.dispatchEvent(
      new dom.window.KeyboardEvent('keydown', { key: 'Escape' }),
    );
    expect(modal.getAttribute('aria-hidden')).toBe('true');
    expect(dom.window.document.body.style.overflow).toBe('');
  });

  it('blocks invalid next navigation and advances valid steps with progress state', async () => {
    await setup();
    const next = dom.window.document.getElementById('mscf-next-btn');
    expect(next.disabled).toBe(true);

    fillStep1();
    expect(next.disabled).toBe(false);
    dispatch(next, 'click');

    expect(
      dom.window.document.querySelector('.mscf-step[data-step="1"]').hidden,
    ).toBe(true);
    expect(
      dom.window.document.querySelector('.mscf-step[data-step="2"]').hidden,
    ).toBe(false);
    expect(
      dom.window.document.getElementById('mscf-step-label').textContent,
    ).toBe('Step 2 of 5');
    expect(
      dom.window.document.getElementById('mscf-progress-fill').style.width,
    ).toBe('40%');
    expect(
      dom.window.document.querySelector(
        '[data-step="1"].mscf-step-dot--complete',
      ),
    ).not.toBeNull();
  });

  it('shows validation errors when a step is forced to validate', async () => {
    await setup();
    const next = dom.window.document.getElementById('mscf-next-btn');
    next.disabled = false;
    next.click();
    expect(
      dom.window.document.getElementById('mscf-error-name').textContent,
    ).toContain('full name');
    expect(
      dom.window.document.getElementById('mscf-error-email').style.display,
    ).toBe('block');
  });

  it('supports back navigation, backdrop close, and step-specific action buttons', async () => {
    await setup();
    fillStep1();
    dom.window.document.getElementById('mscf-next-btn').click();
    expect(
      dom.window.document.getElementById('mscf-back-btn').textContent,
    ).toContain('Back');

    dom.window.document.getElementById('mscf-back-btn').click();
    expect(
      dom.window.document.querySelector('.mscf-step[data-step="1"]').hidden,
    ).toBe(false);

    dom.window.document.getElementById('mscf-trigger-btn').click();
    const modal = dom.window.document.getElementById('mscf-modal');
    modal.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    expect(modal.getAttribute('aria-hidden')).toBe('true');
  });

  it('persists field selections and restores saved state on initialization', async () => {
    await setup();
    fillStep1();
    fillStep2();
    input('mscf-input-venue', 'The Grand Ballroom');
    const mood = dom.window.document.querySelector('input[name="vibes[]"]');
    mood.checked = true;
    dispatch(mood, 'change');
    expect(
      JSON.parse(dom.window.sessionStorage.getItem('mscf_state')),
    ).toMatchObject({
      name: 'Alex Example',
      venue: 'The Grand Ballroom',
      event_type: 'wedding',
      moods: ['Chill'],
    });

    dom.window.close();
    const restored = await setup({
      savedState: {
        step: 2,
        name: 'Saved Person',
        email: 'saved@example.com',
        phone: '619-555-1234',
        event_type: 'private',
        eventTypeManual: true,
        venue: 'Saved Venue',
        date_time: 'July 1, 2026',
        attendance: '200',
      },
    });
    restored.window.document.getElementById('mscf-trigger-btn').click();
    expect(
      restored.window.document.getElementById('mscf-input-venue').value,
    ).toBe('Saved Venue');
    expect(
      restored.window.document.getElementById('mscf-input-attendance').value,
    ).toBe('200');
    expect(
      restored.window.document.querySelector(
        'input[name="event_type"][value="private"]',
      ).checked,
    ).toBe(true);
  });

  it('updates attendance bubble and selected format-card styling', async () => {
    await setup();
    advanceTo(2);
    const slider = dom.window.document.getElementById('mscf-input-attendance');
    slider.value = '250';
    dispatch(slider, 'input');
    expect(
      dom.window.document.getElementById('mscf-slider-bubble').textContent,
    ).toBe('250+');

    advanceTo(3);
    const mood = dom.window.document.querySelector('input[name="vibes[]"]');
    mood.checked = true;
    dispatch(mood, 'change');
    dom.window.document.getElementById('mscf-next-btn').click();
    const format = dom.window.document.querySelector(
      'input[name="mscf-format"][value="vinyl"]',
    );
    format.checked = true;
    dispatch(format, 'change');
    expect(
      format
        .closest('.mscf-service-card')
        .classList.contains('mscf-service-card--selected'),
    ).toBe(true);
  });
});

describe('step 4 dynamic defaults and manual overrides', () => {
  it('updates Custom DJ Set pricing from the Step 2 event type', async () => {
    await setup();
    advanceTo(4);
    expect(
      dom.window.document.getElementById('mscf-price-custom-dj').textContent,
    ).toBe('From $2,500');

    dom.window.document.getElementById('mscf-back-btn').click();
    dom.window.document.getElementById('mscf-back-btn').click();
    selectRadio('event_type', 'private');
    expect(
      dom.window.document.getElementById('mscf-price-custom-dj').textContent,
    ).toBe('From $2,000');
    selectRadio('event_type', 'corporate');
    expect(
      dom.window.document.getElementById('mscf-price-custom-dj').textContent,
    ).toBe('From $2,500');
  });

  it('auto-selects Sound from guest count until the visitor overrides it', async () => {
    await setup();
    advanceTo(2);
    const slider = dom.window.document.getElementById('mscf-input-attendance');

    slider.value = '80';
    dispatch(slider, 'input');
    expect(checkedValue('mscf-sound')).toBe('essential');

    slider.value = '100';
    dispatch(slider, 'input');
    expect(checkedValue('mscf-sound')).toBe('club');

    slider.value = '200';
    dispatch(slider, 'input');
    expect(checkedValue('mscf-sound')).toBe('club');

    slider.value = '205';
    dispatch(slider, 'input');
    expect(checkedValue('mscf-sound')).toBe('concert');

    selectRadio('mscf-sound', 'essential');
    slider.value = '150';
    dispatch(slider, 'input');
    expect(checkedValue('mscf-sound')).toBe('essential');
  });

  it('shows Venue provides sound only for Corporate and Destination', async () => {
    await setup();
    advanceTo(2);
    selectRadio('event_type', 'wedding');
    expect(
      dom.window.document.getElementById('mscf-sound-venue').hidden,
    ).toBe(true);

    selectRadio('event_type', 'corporate');
    expect(
      dom.window.document.getElementById('mscf-sound-venue').hidden,
    ).toBe(false);
    expect(
      dom.window.document
        .getElementById('mscf-sound-row')
        .classList.contains('mscf-sound-n4'),
    ).toBe(true);

    selectRadio('event_type', 'private');
    expect(
      dom.window.document.getElementById('mscf-sound-venue').hidden,
    ).toBe(true);

    selectRadio('event_type', 'destination');
    expect(
      dom.window.document.getElementById('mscf-sound-venue').hidden,
    ).toBe(false);
  });

  it('defaults Lighting by event type and switches to None for venue sound', async () => {
    await setup();
    advanceTo(2);
    selectRadio('event_type', 'wedding');
    expect(checkedValue('mscf-lighting')).toBe('none');

    selectRadio('event_type', 'private');
    expect(checkedValue('mscf-lighting')).toBe('none');

    selectRadio('event_type', 'corporate');
    expect(checkedValue('mscf-lighting')).toBe('none');

    selectRadio('event_type', 'destination');
    expect(checkedValue('mscf-lighting')).toBe('none');

    selectRadio('mscf-sound', 'venue');
    expect(checkedValue('mscf-lighting')).toBe('none');
    const danceFloor = dom.window.document.querySelector(
      'input[name="mscf-lighting"][value="dance-floor"]',
    );
    expect(danceFloor.disabled).toBe(false);
    selectRadio('mscf-lighting', 'club');
    expect(checkedValue('mscf-lighting')).toBe('club');
  });

  it('preserves manual Sound and Lighting when Step 2 guests change', async () => {
    await setup();
    advanceTo(4);
    selectRadio('mscf-sound', 'concert');
    selectRadio('mscf-lighting', 'club');

    dom.window.document.getElementById('mscf-back-btn').click();
    dom.window.document.getElementById('mscf-back-btn').click();
    input('mscf-input-venue', 'Updated Venue');
    input('mscf-input-date_time', 'August 1, 2026');
    const slider = dom.window.document.getElementById('mscf-input-attendance');
    slider.value = '80';
    dispatch(slider, 'input');

    expect(checkedValue('mscf-sound')).toBe('concert');
    expect(checkedValue('mscf-lighting')).toBe('club');
  });

  it('resets Sound and Lighting defaults when Event Type changes', async () => {
    await setup();
    advanceTo(4);
    selectRadio('mscf-sound', 'concert');
    selectRadio('mscf-lighting', 'club');

    dom.window.document.getElementById('mscf-back-btn').click();
    dom.window.document.getElementById('mscf-back-btn').click();
    selectRadio('event_type', 'corporate');
    expect(checkedValue('mscf-sound')).toBe('club');
    expect(checkedValue('mscf-lighting')).toBe('none');
  });

  it('unchecks Architectural Uplighting whenever Event Type changes', async () => {
    await setup();
    advanceTo(4);
    const uplight = dom.window.document.querySelector(
      'input[name="mscf-uplighting"]',
    );
    uplight.checked = true;
    dispatch(uplight, 'change');
    expect(uplight.checked).toBe(true);

    dom.window.document.getElementById('mscf-back-btn').click();
    dom.window.document.getElementById('mscf-back-btn').click();
    selectRadio('event_type', 'private');
    expect(
      dom.window.document.querySelector('input[name="mscf-uplighting"]').checked,
    ).toBe(false);
  });

  it('keeps Destination guest-count Sound defaults and Venue provides sound', async () => {
    await setup();
    advanceTo(2);
    selectRadio('event_type', 'destination');
    expect(
      dom.window.document.getElementById('mscf-sound-venue').hidden,
    ).toBe(false);

    const slider = dom.window.document.getElementById('mscf-input-attendance');
    slider.value = '80';
    dispatch(slider, 'input');
    expect(checkedValue('mscf-sound')).toBe('essential');
    slider.value = '150';
    dispatch(slider, 'input');
    expect(checkedValue('mscf-sound')).toBe('club');
    slider.value = '205';
    dispatch(slider, 'input');
    expect(checkedValue('mscf-sound')).toBe('concert');
  });

  it('resets Sound when switching away from Venue provides sound', async () => {
    await setup();
    advanceTo(2);
    selectRadio('event_type', 'corporate');
    selectRadio('mscf-sound', 'venue');
    selectRadio('event_type', 'wedding');
    expect(checkedValue('mscf-sound')).toBe('club');
    expect(
      dom.window.document.getElementById('mscf-sound-venue').hidden,
    ).toBe(true);
  });

  it('toggles Architectural Uplighting', async () => {
    await setup();
    advanceTo(4);
    const uplight = dom.window.document.querySelector(
      'input[name="mscf-uplighting"]',
    );
    expect(uplight.checked).toBe(false);
    uplight.checked = true;
    dispatch(uplight, 'change');
    expect(
      uplight.closest('.mscf-chip').classList.contains('is-selected'),
    ).toBe(true);
  });
});

describe('wedding mode step 4', () => {
  it('shows Essentials add-ons and hides them for Signature and Luxury', async () => {
    await setup();
    advanceTo(4);
    selectRadio('event_type', 'wedding');
    expect(
      dom.window.document.getElementById('mscf-wedding-step4').hidden,
    ).toBe(false);
    expect(
      dom.window.document.getElementById('mscf-modular-step4').hidden,
    ).toBe(true);
    expect(checkedValue('mscf-wedding-package')).toBe('essentials');
    expect(
      dom.window.document.getElementById('mscf-wedding-addons').hidden,
    ).toBe(false);

    const sax = dom.window.document.querySelector(
      'input[name="mscf-wedding-addon"][value="live-saxophone"]',
    );
    sax.checked = true;
    dispatch(sax, 'change');

    selectRadio('mscf-wedding-package', 'signature');
    expect(
      dom.window.document.getElementById('mscf-wedding-addons').hidden,
    ).toBe(true);
    expect(sax.checked).toBe(false);

    sax.checked = true;
    dispatch(sax, 'change');
    selectRadio('mscf-wedding-package', 'luxury');
    expect(
      dom.window.document.getElementById('mscf-wedding-addons').hidden,
    ).toBe(true);
    expect(
      dom.window.document.querySelector(
        'input[name="mscf-wedding-addon"][value="live-saxophone"]',
      ).checked,
    ).toBe(false);
  });

  it('defaults Essentials under 150 guests and Signature at 150 until a manual pick', async () => {
    await setup();
    advanceTo(2);
    selectRadio('event_type', 'wedding');
    const slider = dom.window.document.getElementById('mscf-input-attendance');

    slider.value = '149';
    dispatch(slider, 'input');
    expect(checkedValue('mscf-wedding-package')).toBe('essentials');

    slider.value = '150';
    dispatch(slider, 'input');
    expect(checkedValue('mscf-wedding-package')).toBe('signature');

    selectRadio('mscf-wedding-package', 'luxury');
    slider.value = '80';
    dispatch(slider, 'input');
    expect(checkedValue('mscf-wedding-package')).toBe('luxury');
  });

  it('validates the Wedding package and omits modular fields and cleared add-ons from the payload', async () => {
    await setup();
    fillStep1();
    advanceTo(4);
    expect(checkedValue('mscf-wedding-package')).toBe('essentials');
    expect(dom.window.document.getElementById('mscf-next-btn').disabled).toBe(
      false,
    );

    const addon = dom.window.document.querySelector(
      'input[name="mscf-wedding-addon"][value="live-saxophone"]',
    );
    addon.checked = true;
    dispatch(addon, 'change');
    selectRadio('mscf-wedding-package', 'signature');
    expect(addon.checked).toBe(false);
    dom.window.document.getElementById('mscf-next-btn').click();
    expect(
      dom.window.document.getElementById('mscf-recap-text').textContent,
    ).toBe('Wedding · 100 guests · Signature');
    expect(
      dom.window.document.getElementById('mscf-recap-text').textContent,
    ).not.toMatch(/From \$/);

    const fetchMock = vi.fn().mockResolvedValue({
      status: 422,
      text: () =>
        Promise.resolve(
          JSON.stringify({ success: false, message: 'Try again' }),
        ),
    });
    dom.window.fetch = fetchMock;
    globalThis.fetch = fetchMock;
    const submit = dom.window.document.getElementById('mscf-submit-btn');
    submit.disabled = false;
    submit.click();
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledOnce());
    const body = fetchMock.mock.calls[0][1].body;
    expect(body).toContain('wedding_package=signature');
    expect(body).not.toContain('wedding_addons');
    expect(body).not.toContain('format=');
    expect(body).not.toContain('sound=');
    expect(body).not.toContain('lighting=');
    expect(body).not.toContain('uplighting=');
  });

  it('restores modular Step 4 after leaving Wedding and clears wedding add-ons', async () => {
    await setup();
    advanceTo(4);
    selectRadio('event_type', 'wedding');
    const addon = dom.window.document.querySelector(
      'input[name="mscf-wedding-addon"][value="club-sound"]',
    );
    addon.checked = true;
    dispatch(addon, 'change');

    selectRadio('event_type', 'corporate');
    expect(
      dom.window.document.getElementById('mscf-wedding-step4').hidden,
    ).toBe(true);
    expect(
      dom.window.document.getElementById('mscf-modular-step4').hidden,
    ).toBe(false);
    expect(checkedValue('mscf-format')).toBe('custom-dj');
    expect(checkedValue('mscf-lighting')).toBe('none');

    selectRadio('event_type', 'wedding');
    expect(checkedValue('mscf-wedding-package')).toBe('essentials');
    expect(addon.checked).toBe(false);
  });
});

describe('page-aware preselection', () => {
  it('applies eventType and format props and still lets the visitor edit them', async () => {
    await setup({ eventType: 'private', format: 'vinyl' });
    expect(checkedValue('event_type')).toBe('private');
    expect(checkedValue('mscf-format')).toBe('vinyl');
    expect(
      dom.window.document.getElementById('mscf-price-custom-dj').textContent,
    ).toBe('From $2,000');

    selectRadio('event_type', 'wedding');
    selectRadio('mscf-format', 'custom-dj');
    expect(checkedValue('event_type')).toBe('wedding');
    expect(checkedValue('mscf-format')).toBe('custom-dj');
  });

  it('parses /contact/ query params, including the eventType alias', async () => {
    await setup({ search: '?event=corporate&format=dj-sax' });
    expect(checkedValue('event_type')).toBe('corporate');
    expect(checkedValue('mscf-format')).toBe('dj-sax');
    expect(
      dom.window.document.getElementById('mscf-sound-venue').hidden,
    ).toBe(false);
    expect(checkedValue('mscf-lighting')).toBe('none');

    await setup({ search: '?eventType=destination&format=custom-dj' });
    expect(checkedValue('event_type')).toBe('destination');
    expect(checkedValue('mscf-lighting')).toBe('none');
  });

  it('clears a stale Sax or Vinyl format on pages that do not specify a format', async () => {
    await setup({
      savedState: {
        format: 'dj-sax',
        formatManual: false,
        event_type: 'wedding',
      },
    });
    expect(checkedValue('mscf-format')).toBe('custom-dj');

    await setup({
      format: 'vinyl',
      savedState: {
        format: 'dj-sax',
        formatManual: false,
      },
    });
    expect(checkedValue('mscf-format')).toBe('vinyl');

    await setup({
      search: '?format=dj-sax',
      savedState: {
        format: 'vinyl',
        formatManual: false,
      },
    });
    expect(checkedValue('mscf-format')).toBe('dj-sax');
  });
});

describe('step 5 selection recap', () => {
  function recapText() {
    return dom.window.document.getElementById('mscf-recap-text').textContent;
  }

  function recapSegments() {
    return [
      ...dom.window.document.querySelectorAll('#mscf-recap-text .mscf-recap-seg'),
    ].map((el) => el.textContent);
  }

  it('renders the standard, full-production, venue-PA, and 250+ recap states', async () => {
    await setup();
    fillStep1();
    advanceTo(5);
    expect(recapText()).toBe('Wedding · 100 guests · Essentials');
    expect(recapSegments().at(-1)).toBe('Essentials');
    expect(recapSegments().some((seg) => seg.endsWith(' · '))).toBe(true);
    expect(recapText().endsWith(' · ')).toBe(false);

    await setup();
    fillStep1();
    advanceTo(2);
    const slider = dom.window.document.getElementById('mscf-input-attendance');
    slider.value = '120';
    dispatch(slider, 'input');
    fillStep2();
    dom.window.document.getElementById('mscf-next-btn').click();
    const mood = dom.window.document.querySelector('input[name="vibes[]"]');
    mood.checked = true;
    dispatch(mood, 'change');
    dom.window.document.getElementById('mscf-next-btn').click();
    selectRadio('event_type', 'private');
    selectRadio('mscf-format', 'dj-sax');
    selectRadio('mscf-lighting', 'dance-floor');
    const uplight = dom.window.document.querySelector(
      'input[name="mscf-uplighting"]',
    );
    uplight.checked = true;
    dispatch(uplight, 'change');
    dom.window.document.getElementById('mscf-next-btn').click();
    expect(recapText()).toBe(
      'Private · 120 guests · DJ & Saxophone · Club Sound · Lighting: Dance Floor · Uplighting',
    );
    expect(recapSegments().at(-1)).toBe('Uplighting');

    await setup();
    fillStep1();
    advanceTo(2);
    selectRadio('event_type', 'corporate');
    sliderSet(120);
    selectRadio('mscf-sound', 'venue');
    fillStep2({ eventType: 'corporate' });
    goToStep5FromStep2();
    expect(recapText()).toBe(
      'Corporate · 120 guests · Custom DJ Set · Venue provides sound · Lighting: None',
    );

    await setup();
    fillStep1();
    advanceTo(2);
    sliderSet(250);
    fillStep2({ eventType: 'private' });
    goToStep5FromStep2();
    expect(recapText()).toContain('250+ guests');
  });

  it('jumps from the Edit control back to Step 4', async () => {
    await setup();
    fillStep1();
    advanceTo(5);
    dom.window.document.getElementById('mscf-recap-edit').click();
    expect(
      dom.window.document.querySelector('.mscf-step[data-step="4"]').hidden,
    ).toBe(false);
    expect(
      dom.window.document.querySelector('.mscf-step[data-step="5"]').hidden,
    ).toBe(true);
  });
});

describe('multi-step contact form submission branches', () => {
  it('posts an empty optional message on localhost and shows server errors', async () => {
    await setup();
    fillStep1();
    advanceTo(5);
    input('mscf-input-message', '');
    const fetchMock = vi.fn().mockResolvedValue({
      status: 422,
      text: () =>
        Promise.resolve(
          JSON.stringify({ success: false, message: 'Try again' }),
        ),
    });
    dom.window.fetch = fetchMock;
    globalThis.fetch = fetchMock;
    const submit = dom.window.document.getElementById('mscf-submit-btn');
    submit.disabled = false;
    submit.click();
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledOnce());

    expect(fetchMock.mock.calls[0][0]).toBe('/php/process-multistep-form.php');
    expect(fetchMock.mock.calls[0][1].method).toBe('POST');
    expect(fetchMock.mock.calls[0][1].body).toContain('name=Alex+Example');
    expect(fetchMock.mock.calls[0][1].body).toContain('event_type=wedding');
    expect(fetchMock.mock.calls[0][1].body).toContain(
      'wedding_package=essentials',
    );
    expect(fetchMock.mock.calls[0][1].body).not.toContain('format=');
    expect(fetchMock.mock.calls[0][1].body).not.toContain('sound=');
    expect(fetchMock.mock.calls[0][1].body).not.toContain('lighting=');
    expect(fetchMock.mock.calls[0][1].body).not.toContain('uplighting=');
    await vi.waitFor(() =>
      expect(
        dom.window.document.getElementById('mscf-error-banner').textContent,
      ).toContain('Try again'),
    );
  });

  it('includes Architectural Uplighting in the submission payload', async () => {
    await setup();
    fillStep1();
    advanceTo(2);
    selectRadio('event_type', 'private');
    fillStep2({ eventType: 'private' });
    dom.window.document.getElementById('mscf-next-btn').click();
    const mood = dom.window.document.querySelector('input[name="vibes[]"]');
    mood.checked = true;
    dispatch(mood, 'change');
    dom.window.document.getElementById('mscf-next-btn').click();
    const uplight = dom.window.document.querySelector(
      'input[name="mscf-uplighting"]',
    );
    uplight.checked = true;
    dispatch(uplight, 'change');
    dom.window.document.getElementById('mscf-next-btn').click();
    input('mscf-input-message', 'Please share the event details');
    const fetchMock = vi.fn().mockResolvedValue({
      status: 200,
      text: () => Promise.resolve(JSON.stringify({ success: true })),
    });
    dom.window.fetch = fetchMock;
    globalThis.fetch = fetchMock;
    const submit = dom.window.document.getElementById('mscf-submit-btn');
    submit.disabled = false;
    submit.click();
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledOnce());
    expect(fetchMock.mock.calls[0][1].body).toContain('uplighting=yes');
  });

  it('reports network failures and missing reCAPTCHA on non-local hosts', async () => {
    await setup({ hostname: 'djmisha.com' });
    fillStep1();
    advanceTo(5);
    input('mscf-input-message', 'Please share the event details');
    const submit = dom.window.document.getElementById('mscf-submit-btn');
    submit.disabled = false;
    submit.click();
    expect(
      dom.window.document.getElementById('mscf-error-banner').textContent,
    ).toContain('reCAPTCHA failed');

    await setup();
    fillStep1();
    advanceTo(5);
    input('mscf-input-message', 'Please share the event details');
    const fetchMock = vi.fn().mockRejectedValue(new Error('offline'));
    dom.window.fetch = fetchMock;
    globalThis.fetch = fetchMock;
    const localSubmit = dom.window.document.getElementById('mscf-submit-btn');
    localSubmit.disabled = false;
    localSubmit.click();
    await vi.waitFor(() =>
      expect(
        dom.window.document.getElementById('mscf-error-banner').textContent,
      ).toContain('Connection problem'),
    );
  });

  it('takes the honeypot path without sending a request', async () => {
    await setup();
    fillStep1();
    advanceTo(5);
    input('mscf-input-message', 'Please share the event details');
    input('mscf-input-website', 'automated bot');
    const fetchMock = vi.spyOn(dom.window, 'fetch');
    const submit = dom.window.document.getElementById('mscf-submit-btn');
    submit.disabled = false;
    submit.click();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('tracks generate_lead once on a successful submit with a normalized service', async () => {
    await setup();
    dom.window.djmTrack = vi.fn();
    fillStep1();
    advanceTo(5);
    input('mscf-input-message', 'Please share the event details');
    const fetchMock = vi.fn().mockResolvedValue({
      status: 200,
      text: () => Promise.resolve(JSON.stringify({ success: true })),
    });
    dom.window.fetch = fetchMock;
    globalThis.fetch = fetchMock;
    const submit = dom.window.document.getElementById('mscf-submit-btn');
    submit.disabled = false;
    submit.click();

    await vi.waitFor(() =>
      expect(
        dom.window.djmTrack.mock.calls.filter(
          ([name]) => name === 'generate_lead',
        ),
      ).toHaveLength(1),
    );
    const [, params] = dom.window.djmTrack.mock.calls.find(
      ([name]) => name === 'generate_lead',
    );
    expect(params.service_selected).toBe('wedding');
    expect(params.lead_path).toBe('contact_page');
    expect(params.origin_page).toBeDefined();
    expect(params.origin_location).toBeDefined();
    expect(params.origin_label).toBeDefined();
  });

  it('never fires generate_lead for a filled honeypot', async () => {
    await setup();
    dom.window.djmTrack = vi.fn();
    fillStep1();
    advanceTo(5);
    input('mscf-input-message', 'Please share the event details');
    input('mscf-input-website', 'automated bot');
    dom.window.fetch = vi.fn();
    const submit = dom.window.document.getElementById('mscf-submit-btn');
    submit.disabled = false;
    submit.click();
    expect(
      dom.window.djmTrack.mock.calls.filter(
        ([name]) => name === 'generate_lead',
      ),
    ).toHaveLength(0);
  });

  it('tracks form_submit_error when the server rejects a submission', async () => {
    await setup();
    dom.window.djmTrack = vi.fn();
    fillStep1();
    advanceTo(5);
    input('mscf-input-message', 'Please share the event details');
    const fetchMock = vi.fn().mockResolvedValue({
      status: 422,
      text: () =>
        Promise.resolve(
          JSON.stringify({ success: false, message: 'Try again' }),
        ),
    });
    dom.window.fetch = fetchMock;
    globalThis.fetch = fetchMock;
    const submit = dom.window.document.getElementById('mscf-submit-btn');
    submit.disabled = false;
    submit.click();
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledOnce());
    await vi.waitFor(() =>
      expect(
        dom.window.djmTrack.mock.calls.some(
          ([name, params]) =>
            name === 'form_submit_error' && params.error_type === 'server',
        ),
      ).toBe(true),
    );
  });
});

describe('multi-step contact form markup contract', () => {
  it('keeps the required script selectors and five-step structure in the Astro component', () => {
    for (const id of [
      'mscf-trigger-btn',
      'mscf-modal',
      'mscf-back-btn',
      'mscf-next-btn',
      'mscf-submit-btn',
      'mscf-input-name',
      'mscf-input-email',
      'mscf-input-phone',
      'mscf-field-event_type',
      'mscf-input-date_time',
      'mscf-input-attendance',
      'mscf-input-message',
      'mscf-input-website',
      'mscf-price-custom-dj',
    ]) {
      expect(componentSource).toContain(`id="${id}"`);
    }
    expect(componentSource.match(/class="mscf-step"/g)).toHaveLength(5);
    expect(componentSource).toContain('name="vibes[]"');
    expect(componentSource).toContain('name="event_type"');
    expect(componentSource).toContain('name="mscf-format"');
    expect(componentSource).toContain('name="mscf-sound"');
    expect(componentSource).toContain('name="mscf-lighting"');
    expect(componentSource).toContain('name="mscf-uplighting"');
    expect(componentSource).toContain('June 15, 2027');
    expect(componentSource).not.toContain('June 15, 2026');
    expect(componentSource).toContain('aria-required="false"');
    expect(componentSource).toContain('mscf-optional');
    expect(componentSource).toContain('(Optional)');
    expect(componentSource).toContain('id="mscf-recap-edit"');
    expect(componentSource).toContain('Your Choices');
    expect(componentSource.replace(/\s+/g, ' ')).toContain(
      'Rates shown are starting points based on your event details, and production upgrades are custom quoted.',
    );
    expect(componentSource).not.toContain('mscf-micro');
    expect(componentSource).not.toContain('Dance Floor · Included');
    expect(componentSource).toContain('Custom quote');
    expect(componentSource).toContain('$4,000 – $5,000');
    expect(componentSource).toContain('aria-modal="true"');
    expect(componentSource).toContain('aria-labelledby="mscf-modal-heading"');
    expect(componentSource).toContain(
      '<p id="mscf-modal-heading" class="mscf-step-heading">',
    );
    expect(componentSource).not.toMatch(/<h2[\s>]/);
    expect(componentSource).toContain('font-family: var(--font-family);');
    expect(componentSource).toContain('letter-spacing: normal;');
    expect(componentSource).toContain(
      "import '../scripts/multi-step-contact-form.js';",
    );
  });

  it('keeps wedding Step 4 add-ons and package prices aligned for mobile and desktop', () => {
    expect(componentSource).toContain('mscf-wedding-package-rows');
    expect(componentSource).toContain(
      '.mscf-wedding-package-rows .mscf-service-meta',
    );
    expect(componentSource).toContain('justify-content: flex-end');
    expect(componentSource).toContain('grid-template-columns: 1fr');
    expect(componentSource).toContain(
      'grid-template-columns: repeat(2, minmax(0, 1fr))',
    );
    expect(componentSource).toContain('gap: 0.3rem');
    expect(componentSource).toContain('text-align: left');
    expect(componentSource).toContain('#mscf-wedding-addons');
    expect(componentSource).toContain('margin-bottom: 0.55rem');
    expect(componentSource).toContain('margin-top: 1.25rem');
  });
});

describe('adversarial form edge cases', () => {
  it('resets a hidden Venue provides sound choice after switching to Wedding or Private', async () => {
    await setup();
    advanceTo(2);
    selectRadio('event_type', 'corporate');
    selectRadio('mscf-sound', 'venue');
    expect(checkedValue('mscf-sound')).toBe('venue');

    selectRadio('event_type', 'wedding');
    expect(checkedValue('mscf-sound')).not.toBe('venue');
    expect(checkedValue('mscf-sound')).toBe('club');
    expect(
      dom.window.document.getElementById('mscf-sound-venue').hidden,
    ).toBe(true);

    selectRadio('event_type', 'destination');
    selectRadio('mscf-sound', 'venue');
    selectRadio('event_type', 'private');
    expect(checkedValue('mscf-sound')).toBe('club');
  });

  it('updates the Step 5 recap after Edit, Back, and revised Step 4 choices', async () => {
    await setup();
    fillStep1();
    advanceTo(5);
    expect(
      dom.window.document.getElementById('mscf-recap-text').textContent,
    ).toContain('Essentials');

    dom.window.document.getElementById('mscf-recap-edit').click();
    selectRadio('event_type', 'private');
    selectRadio('mscf-format', 'vinyl');
    selectRadio('mscf-lighting', 'concert');
    dom.window.document.getElementById('mscf-next-btn').click();
    expect(
      dom.window.document.getElementById('mscf-recap-text').textContent,
    ).toBe(
      'Private · 100 guests · Vinyl Only · Club Sound · Lighting: Concert',
    );

    dom.window.document.getElementById('mscf-back-btn').click();
    expect(
      dom.window.document.querySelector('.mscf-step[data-step="4"]').hidden,
    ).toBe(false);
  });

  it('maps guest-count boundaries onto Sound and the Step 5 recap', async () => {
    await setup();
    advanceTo(2);
    const slider = dom.window.document.getElementById('mscf-input-attendance');
    for (const [value, sound] of [
      ['25', 'essential'],
      ['95', 'essential'],
      ['100', 'club'],
      ['200', 'club'],
      ['205', 'concert'],
      ['250', 'concert'],
    ]) {
      slider.value = value;
      dispatch(slider, 'input');
      expect(checkedValue('mscf-sound')).toBe(sound);
    }

    fillStep2();
    goToStep5FromStep2();
    expect(
      dom.window.document.getElementById('mscf-recap-text').textContent,
    ).toContain('250+ guests');
  });

  it('reapplies page format after a previous page left Sax selected', async () => {
    await setup({
      pathname: '/dj-saxophone/',
      format: 'dj-sax',
    });
    expect(checkedValue('mscf-format')).toBe('dj-sax');
    const saved = JSON.parse(dom.window.sessionStorage.getItem('mscf_state'));

    await setup({
      pathname: '/services/wedding-dj-in-san-diego/',
      eventType: 'wedding',
      savedState: saved,
    });
    expect(checkedValue('mscf-format')).toBe('custom-dj');
    expect(checkedValue('event_type')).toBe('wedding');
  });

  it('lets /contact/ query params override a previous manual event type', async () => {
    await setup({
      savedState: {
        event_type: 'private',
        eventTypeManual: true,
        format: 'vinyl',
        formatManual: true,
        pageKey: '/services/party-birthday-dj-in-san-diego/',
      },
    });
    expect(checkedValue('event_type')).toBe('');
    expect(checkedValue('mscf-format')).toBe('custom-dj');

    await setup({
      search: '?eventType=Corporate&format=DJ-SAX',
      savedState: {
        event_type: 'private',
        eventTypeManual: true,
        format: 'vinyl',
        formatManual: true,
        pageKey: '/contact/',
      },
    });
    expect(checkedValue('event_type')).toBe('corporate');
    expect(checkedValue('mscf-format')).toBe('dj-sax');
  });

  it('ignores invalid query params and keeps Event Type required', async () => {
    await setup({ search: '?event=unknown&format=nope' });
    expect(checkedValue('event_type')).toBe('');
    fillStep1();
    dom.window.document.getElementById('mscf-next-btn').click();
    input('mscf-input-date_time', 'June 15, 2027');
    expect(
      dom.window.document.getElementById('mscf-next-btn').disabled,
    ).toBe(true);
  });

  it('allows empty, whitespace, and short optional messages', async () => {
    await setup();
    fillStep1();
    advanceTo(5);
    for (const message of ['', '   ', 'Hi']) {
      input('mscf-input-message', message);
      expect(
        dom.window.document.getElementById('mscf-submit-btn').disabled,
      ).toBe(false);
      expect(
        dom.window.document.getElementById('mscf-error-message').textContent,
      ).toBe('');
    }
  });

  it('advances on Enter for steps 1-4 and does not native-submit the form', async () => {
    await setup();
    fillStep1();
    const form = dom.window.document.getElementById('mscf-form');
    form.dispatchEvent(
      new dom.window.Event('submit', { bubbles: true, cancelable: true }),
    );
    expect(
      dom.window.document.querySelector('.mscf-step[data-step="2"]').hidden,
    ).toBe(false);
  });

  it('locks double submit while a request is in flight and recovers after a server error', async () => {
    await setup();
    fillStep1();
    advanceTo(5);
    let resolveFetch;
    const fetchMock = vi.fn().mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveFetch = resolve;
        }),
    );
    dom.window.fetch = fetchMock;
    globalThis.fetch = fetchMock;
    const submit = dom.window.document.getElementById('mscf-submit-btn');
    submit.click();
    submit.click();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    resolveFetch({
      status: 422,
      text: () =>
        Promise.resolve(
          JSON.stringify({ success: false, message: 'Try again' }),
        ),
    });
    await vi.waitFor(() =>
      expect(
        dom.window.document.getElementById('mscf-error-banner').textContent,
      ).toContain('Try again'),
    );
    expect(submit.disabled).toBe(false);
  });
});

describe('reCAPTCHA submit hardening', () => {
  async function prepareRemoteSubmit({ siteKey = 'site-key', grecaptcha } = {}) {
    await setup({ hostname: 'djmisha.com', siteKey });
    fillStep1();
    advanceTo(5);
    if (grecaptcha) {
      globalThis.grecaptcha = grecaptcha;
      dom.window.grecaptcha = grecaptcha;
    }
    dom.window.djmTrack = vi.fn();
    const fetchMock = vi.fn().mockResolvedValue({
      status: 200,
      text: () => Promise.resolve(JSON.stringify({ success: true })),
    });
    dom.window.fetch = fetchMock;
    globalThis.fetch = fetchMock;
    return fetchMock;
  }

  function clickSubmit() {
    const submit = dom.window.document.getElementById('mscf-submit-btn');
    submit.disabled = false;
    submit.click();
    return submit;
  }

  function bannerText() {
    return dom.window.document.getElementById('mscf-error-banner').textContent;
  }

  it('shows the banner and unlocks submit when the site key is blank', async () => {
    const execute = vi.fn();
    const fetchMock = await prepareRemoteSubmit({
      siteKey: '',
      grecaptcha: { enterprise: { ready: vi.fn(), execute } },
    });
    const submit = clickSubmit();
    expect(bannerText()).toContain('reCAPTCHA failed to load');
    expect(bannerText()).toContain('If you need help, text us at');
    expect(bannerText()).toContain('(619) 786-2664');
    expect(execute).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(submit.disabled).toBe(false);
    expect(
      dom.window.djmTrack.mock.calls.some(
        ([name, params]) =>
          name === 'form_submit_error' && params.error_type === 'recaptcha',
      ),
    ).toBe(true);

    clickSubmit();
    expect(bannerText()).toContain('reCAPTCHA failed to load');
  });

  it('recovers when grecaptcha.enterprise.ready throws synchronously', async () => {
    const fetchMock = await prepareRemoteSubmit({
      grecaptcha: {
        enterprise: {
          ready() {
            throw new Error('ready failed');
          },
          execute: vi.fn(),
        },
      },
    });
    const submit = clickSubmit();
    expect(bannerText()).toContain('reCAPTCHA failed to load');
    expect(fetchMock).not.toHaveBeenCalled();
    expect(submit.disabled).toBe(false);
  });

  it('recovers when grecaptcha.enterprise.execute throws synchronously', async () => {
    const fetchMock = await prepareRemoteSubmit({
      grecaptcha: {
        enterprise: {
          ready(callback) {
            callback();
          },
          execute() {
            throw new Error('execute failed');
          },
        },
      },
    });
    const submit = clickSubmit();
    expect(bannerText()).toContain('reCAPTCHA failed to load');
    expect(fetchMock).not.toHaveBeenCalled();
    expect(submit.disabled).toBe(false);
  });

  it('times out a hung ready callback and ignores a late execute resolution', async () => {
    vi.useFakeTimers();
    let readyCallback;
    let resolveExecute;
    const fetchMock = await prepareRemoteSubmit({
      grecaptcha: {
        enterprise: {
          ready(callback) {
            readyCallback = callback;
          },
          execute() {
            return new Promise((resolve) => {
              resolveExecute = resolve;
            });
          },
        },
      },
    });
    const submit = clickSubmit();
    expect(bannerText()).not.toContain('reCAPTCHA failed to load');

    await vi.advanceTimersByTimeAsync(10000);
    expect(bannerText()).toContain('reCAPTCHA failed to load');
    expect(submit.disabled).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();

    readyCallback();
    resolveExecute?.('late-token');
    await Promise.resolve();
    expect(fetchMock).not.toHaveBeenCalled();

    clickSubmit();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('times out a hung execute promise and ignores a late token', async () => {
    vi.useFakeTimers();
    let resolveExecute;
    const fetchMock = await prepareRemoteSubmit({
      grecaptcha: {
        enterprise: {
          ready(callback) {
            callback();
          },
          execute() {
            return new Promise((resolve) => {
              resolveExecute = resolve;
            });
          },
        },
      },
    });
    const submit = clickSubmit();
    await vi.advanceTimersByTimeAsync(10000);
    expect(bannerText()).toContain('reCAPTCHA failed to load');
    expect(submit.disabled).toBe(false);

    resolveExecute('late-token');
    await Promise.resolve();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('Book Your Date flyout opener', () => {
  it('opens the in-page modal and keeps the wedding page event type', async () => {
    await setup({
      pathname: '/services/wedding-dj-in-san-diego/',
      eventType: 'wedding',
      withFlyout: true,
    });

    const flyout = dom.window.document.querySelector('.lets-chat a.show-form');
    expect(flyout.getAttribute('href')).toBe('/contact/');
    flyout.click();

    expect(flyout.hasAttribute('data-mscf-open')).toBe(true);
    expect(flyout.getAttribute('data-track-target')).toBe('form_modal');
    expect(
      dom.window.document
        .getElementById('mscf-modal')
        .classList.contains('mscf-modal--open'),
    ).toBe(true);
    expect(checkedValue('event_type')).toBe('wedding');
  });

  it('clears a leftover wedding tier preset when the flyout opens the modal', async () => {
    await setup({
      pathname: '/services/wedding-dj-in-san-diego/',
      eventType: 'wedding',
      withFlyout: true,
      savedState: {
        event_type: 'wedding',
        eventTypeManual: false,
        format: 'custom-dj',
        formatManual: false,
        weddingPackage: 'signature',
        weddingPackageManual: true,
        tierPreset: 'signature',
        pageKey: '/services/wedding-dj-in-san-diego/',
        step: 1,
      },
    });

    expect(checkedValue('mscf-wedding-package')).toBe('signature');
    dom.window.document.querySelector('.lets-chat a.show-form').click();
    expect(checkedValue('event_type')).toBe('wedding');
    expect(checkedValue('mscf-wedding-package')).toBe('essentials');
  });

  it('preserves a vinyl format preset when the flyout opens the modal', async () => {
    await setup({
      pathname: '/services/vinyl-dj-san-diego/',
      format: 'vinyl',
      withFlyout: true,
    });

    dom.window.document.querySelector('.lets-chat a.show-form').click();
    expect(
      dom.window.document
        .getElementById('mscf-modal')
        .classList.contains('mscf-modal--open'),
    ).toBe(true);
    expect(checkedValue('mscf-format')).toBe('vinyl');
  });
});

describe('page-aware contact preselection', () => {
  it('applies /contact/ query params from each service mapping', async () => {
    await setup({ search: '?event=wedding' });
    expect(checkedValue('event_type')).toBe('wedding');
    expect(checkedValue('mscf-format')).toBe('custom-dj');
    expect(checkedValue('mscf-wedding-package')).toBe('essentials');

    await setup({ search: '?event=destination' });
    expect(checkedValue('event_type')).toBe('destination');
    expect(checkedValue('mscf-format')).toBe('custom-dj');

    await setup({ search: '?event=corporate' });
    expect(checkedValue('event_type')).toBe('corporate');
    expect(checkedValue('mscf-format')).toBe('custom-dj');

    await setup({ search: '?event=private' });
    expect(checkedValue('event_type')).toBe('private');
    expect(checkedValue('mscf-format')).toBe('custom-dj');

    await setup({ search: '?format=vinyl' });
    expect(checkedValue('event_type')).toBe('');
    expect(checkedValue('mscf-format')).toBe('vinyl');

    await setup({ search: '?format=dj-sax' });
    expect(checkedValue('event_type')).toBe('');
    expect(checkedValue('mscf-format')).toBe('dj-sax');

    await setup({ search: '?event=corporate&format=dj-sax' });
    expect(checkedValue('event_type')).toBe('corporate');
    expect(checkedValue('mscf-format')).toBe('dj-sax');
  });

  it('clears a leftover wedding tier when opening /contact/ from a later page', async () => {
    await setup({
      pathname: '/services/wedding-dj-in-san-diego/',
      eventType: 'wedding',
      savedState: {
        event_type: 'wedding',
        eventTypeManual: false,
        format: 'dj-sax',
        formatManual: false,
        weddingPackage: 'signature',
        weddingPackageManual: true,
        tierPreset: 'signature',
        pageKey: '/services/wedding-dj-in-san-diego/',
        attendance: '100',
        step: 1,
      },
    });
    expect(checkedValue('mscf-wedding-package')).toBe('signature');
    const saved = JSON.parse(dom.window.sessionStorage.getItem('mscf_state'));

    await setup({
      pathname: '/about/',
      savedState: saved,
    });
    expect(checkedValue('event_type')).toBe('');
    expect(checkedValue('mscf-format')).toBe('custom-dj');

    await setup({
      pathname: '/contact/',
      search: '?event=wedding',
      savedState: saved,
    });
    expect(checkedValue('event_type')).toBe('wedding');
    expect(checkedValue('mscf-format')).toBe('custom-dj');
    expect(checkedValue('mscf-wedding-package')).toBe('essentials');
  });

  it('clears stale event type and format across vinyl, corporate, and saxophone pages', async () => {
    await setup({
      pathname: '/services/vinyl-dj-san-diego/',
      format: 'vinyl',
    });
    expect(checkedValue('mscf-format')).toBe('vinyl');
    let saved = JSON.parse(dom.window.sessionStorage.getItem('mscf_state'));

    await setup({
      pathname: '/services/corporate-event-dj-in-san-diego/',
      eventType: 'corporate',
      savedState: saved,
    });
    expect(checkedValue('event_type')).toBe('corporate');
    expect(checkedValue('mscf-format')).toBe('custom-dj');
    saved = JSON.parse(dom.window.sessionStorage.getItem('mscf_state'));

    await setup({
      pathname: '/contact/',
      search: '?format=vinyl',
      savedState: saved,
    });
    expect(checkedValue('event_type')).toBe('');
    expect(checkedValue('mscf-format')).toBe('vinyl');
    saved = JSON.parse(dom.window.sessionStorage.getItem('mscf_state'));

    await setup({
      pathname: '/contact/',
      search: '?format=dj-sax',
      savedState: saved,
    });
    expect(checkedValue('event_type')).toBe('');
    expect(checkedValue('mscf-format')).toBe('dj-sax');
  });

  it('keeps a manual event type when the form is closed and reopened on the same page', async () => {
    await setup({ pathname: '/contact/' });
    selectRadio('event_type', 'private');
    expect(checkedValue('event_type')).toBe('private');
    dom.window.document.getElementById('mscf-trigger-btn').click();
    dom.window.document.getElementById('mscf-back-btn').click();
    const saved = JSON.parse(dom.window.sessionStorage.getItem('mscf_state'));

    await setup({
      pathname: '/contact/',
      savedState: saved,
    });
    expect(checkedValue('event_type')).toBe('private');
  });

  it('reapplies preselection after a persisted pageshow from another page', async () => {
    await setup({
      pathname: '/about/',
    });
    expect(checkedValue('event_type')).toBe('');

    dom.window.sessionStorage.setItem(
      'mscf_state',
      JSON.stringify({
        event_type: 'wedding',
        eventTypeManual: false,
        format: 'dj-sax',
        formatManual: false,
        weddingPackage: 'signature',
        weddingPackageManual: true,
        tierPreset: 'signature',
        pageKey: '/services/wedding-dj-in-san-diego/',
        attendance: '100',
        step: 1,
      }),
    );

    const ignored = new dom.window.Event('pageshow');
    Object.defineProperty(ignored, 'persisted', { value: false });
    dom.window.dispatchEvent(ignored);
    expect(checkedValue('event_type')).toBe('');

    const restored = new dom.window.Event('pageshow');
    Object.defineProperty(restored, 'persisted', { value: true });
    dom.window.dispatchEvent(restored);
    expect(checkedValue('event_type')).toBe('');
    expect(checkedValue('mscf-format')).toBe('custom-dj');
  });
});
