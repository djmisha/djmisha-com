// @vitest-environment jsdom

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import { afterEach, describe, expect, it, vi } from 'vitest';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pageHtml = fs.readFileSync(
  path.join(root, 'src/pages/wedding-planning/index.astro'),
  'utf8',
);
const scriptSource = fs.readFileSync(
  path.join(root, 'public/wedding-planning/pf.js'),
  'utf8',
);

let dom;

function bindGlobals() {
  const win = dom.window;
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    writable: true,
    value: win,
  });
  globalThis.document = win.document;
  globalThis.localStorage = win.localStorage;
  globalThis.FormData = win.FormData;
  globalThis.URLSearchParams = win.URLSearchParams;
  globalThis.fetch = win.fetch;
}

function defaultLookup(slug) {
  if (slug === 'jane-doe') return { name: 'Jane Doe', tier: '' };
  if (slug === 'jane-doe-signature') {
    return { name: 'Jane Doe', tier: 'signature' };
  }
  if (slug === 'maya-sam') return { name: 'Maya & Sam', tier: '' };
  if (slug === 'jane-doe-luxury') return { name: 'Jane Doe', tier: 'luxury' };
  if (slug === 'jane-doe-essentials') {
    return { name: 'Jane Doe', tier: 'essentials' };
  }
  return { name: '', tier: '' };
}

async function setup(
  pathName = '/jane-doe',
  savedState,
  lookup = defaultLookup,
) {
  const url = pathName.startsWith('http')
    ? pathName
    : `https://djmisha.com/wedding-planning${pathName === '/' ? '/' : pathName}`;
  dom = new JSDOM(pageHtml, {
    url,
    pretendToBeVisual: true,
    runScripts: 'outside-only',
  });
  dom.window.matchMedia = () => ({ matches: true });
  dom.window.scrollTo = () => {};
  if (savedState) {
    dom.window.localStorage.setItem('pf-state-v6', JSON.stringify(savedState));
  }
  const fetchMock = vi.fn(async (input, options) => {
    const href = String(input);
    if (href.includes('wedding-planning-lookup.php')) {
      const slug = new URL(href, 'https://djmisha.com').searchParams.get(
        'slug',
      );
      const payload =
        typeof lookup === 'function' ? lookup(slug) : lookup || {};
      return {
        ok: true,
        json: async () => payload,
      };
    }
    if (typeof options?.body?.get === 'function') {
      return {
        ok: true,
        json: async () => ({ ok: true }),
      };
    }
    return {
      ok: true,
      json: async () => ({ ok: true }),
    };
  });
  dom.window.fetch = fetchMock;
  bindGlobals();
  globalThis.fetch = fetchMock;
  dom.window.eval(scriptSource);
  await vi.waitFor(() => {
    expect(
      dom.window.document.documentElement.getAttribute('data-pf-ready'),
    ).toBe('1');
  });
  return dom.window;
}

function $(selector) {
  return dom.window.document.querySelector(selector);
}

function $all(selector) {
  return Array.from(dom.window.document.querySelectorAll(selector));
}

function click(selector) {
  $(selector).click();
}

function check(selector) {
  const input = $(selector);
  input.checked = true;
  input.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
}

function visibleStep() {
  return $all('.pf-step').find((step) => !step.hidden);
}

function continueIfValid() {
  click('#pf-next');
}

function fillRequiredThroughCall() {
  continueIfValid(); // welcome -> genres
  continueIfValid(); // skip genres
  continueIfValid(); // skip favorites
  continueIfValid(); // skip stay-away
  check('input[name="dancers[]"][value="friends_my_age"]');
  continueIfValid();
  check('input[name="parts_of_day[]"][value="reception"]');
  continueIfValid();
  continueIfValid(); // timeline defaults
  check('input[name="key_moments[]"][value="bouquet_garter"]');
  continueIfValid();
  check('input[name="mc_style"][value="light_professional"]');
  continueIfValid();
  check('input[name="coordinator"][value="diy"]');
  continueIfValid();
}

afterEach(() => {
  vi.restoreAllMocks();
  dom?.window?.localStorage?.clear();
});

describe('wedding planning 10-step form', () => {
  it('blocks visitors who arrive without a personalized slug', async () => {
    await setup('/');
    expect($('#pf-form').hidden).toBe(true);
    expect($('#pf-access').hidden).toBe(false);
    expect($('#pf-access').textContent).toContain('This form is by invitation.');
  });

  it('ignores leftover query params and keeps the invitation screen', async () => {
    await setup('/?name=Jane%20Doe&tier=signature&ref=abcDEF1234567890_-xyz');
    expect($('#pf-form').hidden).toBe(true);
    expect($('#pf-access').hidden).toBe(false);
    expect($('#pf-welcome-name').textContent).toBe('Welcome.');
  });

  it('lets a path slug win over ignored query params', async () => {
    await setup(
      '/jane-doe-signature?name=Other%20Person&tier=luxury&ref=abcDEF1234567890_-xyz',
    );
    expect($('#pf-form').hidden).toBe(false);
    expect($('#pf-welcome-name').textContent).toBe('Welcome, Jane.');
    expect($('input[name="tier"]').value).toBe('signature');
    expect($('input[name="slug"]').value).toBe('jane-doe-signature');
  });

  it('shows the invitation screen for an unknown or invalid slug', async () => {
    await setup('/not-a-real-lead');
    expect($('#pf-form').hidden).toBe(true);
    expect($('#pf-access').hidden).toBe(false);

    await setup('/JaneDoe');
    expect($('#pf-form').hidden).toBe(true);
    expect($('#pf-access').hidden).toBe(false);
  });

  it('uses only the first name, including names joined with &', async () => {
    await setup('/maya-sam');
    expect($('#pf-welcome-name').textContent).toBe('Welcome, Maya.');
    await setup('/jane-doe');
    expect($('#pf-welcome-name').textContent).toBe('Welcome, Jane.');
  });

  it('reads name and tier from the slug lookup and cleans the address bar', async () => {
    await setup('/jane-doe-signature');
    expect($('input[name="tier"]').value).toBe('signature');
    expect($('input[name="slug"]').value).toBe('jane-doe-signature');
    expect(dom.window.location.pathname).toBe('/wedding-planning/');
    expect(dom.window.location.search).toBe('');
  });

  it('shows the essentials welcome line and last-step notes only', async () => {
    await setup('/jane-doe-essentials');
    expect($('#pf-welcome-lead').textContent).toContain(
      'so I can put together ideas for your music.',
    );
    expect($('#pf-welcome-lead').textContent).not.toContain('creative call');
    fillRequiredThroughCall();
    expect(visibleStep().dataset.step).toBe('10');
    expect($('[data-call-copy]').hidden).toBe(true);
    expect($('[data-call-picker]').hidden).toBe(true);
    expect($('#pf-essentials-heading').hidden).toBe(false);
    expect($('#pf-essentials-heading').textContent.replace(/\s+/g, ' ').trim()).toBe(
      "Anything else you'd like me to know?",
    );
  });

  it('restores saved answers, tier, and step after the slug is cleared', async () => {
    await setup('/jane-doe-luxury');
    continueIfValid();
    continueIfValid();
    continueIfValid();
    continueIfValid();
    check('input[name="dancers[]"][value="mixed_generations"]');
    continueIfValid();
    expect(visibleStep().dataset.step).toBe('5');

    const saved = JSON.parse(dom.window.localStorage.getItem('pf-state-v6'));
    expect(saved.slug).toBe('jane-doe-luxury');
    await setup('/', saved);
    expect($('#pf-form').hidden).toBe(false);
    expect($('input[name="tier"]').value).toBe('luxury');
    expect($('input[name="slug"]').value).toBe('jane-doe-luxury');
    expect(
      $('input[name="dancers[]"][value="mixed_generations"]').checked,
    ).toBe(true);
    expect(visibleStep().dataset.step).toBe('5');
    expect($('#pf-step-label').textContent).toBe('Step 5 of 10');
  });

  it('does not attach a stale saved slug to a different personalized link', async () => {
    await setup('/jane-doe-signature');
    continueIfValid();
    const saved = JSON.parse(dom.window.localStorage.getItem('pf-state-v6'));
    await setup('/jane-doe', saved);
    expect($('input[name="slug"]').value).toBe('jane-doe');
    expect(visibleStep().dataset.step).toBe('0');
    await setup('/jane-doe-luxury', saved);
    expect($('input[name="slug"]').value).toBe('jane-doe-luxury');
    expect($('input[name="tier"]').value).toBe('luxury');
  });

  it('requires answers on mandatory screens and lets optional screens skip blank', async () => {
    await setup();
    expect($('#pf-step-label').textContent).toBe('Step 1 of 10');
    expect($('#pf-next').textContent).toBe('Begin');

    continueIfValid();
    expect(visibleStep().dataset.step).toBe('1');
    expect($('#pf-next').textContent).toBe('Continue');
    continueIfValid();
    expect(visibleStep().dataset.step).toBe('2');
    continueIfValid();
    expect(visibleStep().dataset.step).toBe('3');
    continueIfValid();
    expect(visibleStep().dataset.step).toBe('4');
    continueIfValid();
    expect($('[data-error-for="dancers"]').textContent).toMatch(/at least one/);
    check('input[name="dancers[]"][value="kids"]');
    continueIfValid();
    continueIfValid();
    expect($('[data-error-for="parts_of_day"]').textContent).toMatch(
      /at least one part/,
    );
    check('input[name="parts_of_day[]"][value="reception"]');
    continueIfValid();
    expect(visibleStep().dataset.step).toBe('6');
    continueIfValid();
    continueIfValid();
    expect($('[data-error-for="key_moments"]').textContent).toMatch(
      /at least one key moment/,
    );
  });

  it('submits skip-for-now with the optional notes and the hidden slug', async () => {
    await setup('/jane-doe-luxury');
    fillRequiredThroughCall();
    check('input[name="meeting_day"][value="skip_for_now"]');
    $('#anything_else').value = 'Please keep the first dance quiet.';

    const fetchMock = vi.fn(async (_url, options) => {
      const payload = options.body;
      expect(payload.get('name')).toBe('Jane Doe');
      expect(payload.get('tier')).toBe('luxury');
      expect(payload.get('slug')).toBe('jane-doe-luxury');
      expect(payload.get('ref')).toBeNull();
      expect(payload.getAll('music_styles[]')).toEqual([]);
      expect(payload.get('meeting_day')).toBe('skip_for_now');
      expect(payload.get('anything_else')).toBe(
        'Please keep the first dance quiet.',
      );
      expect(payload.get('space_type[]')).toBeNull();
      expect(payload.get('wedding_priorities')).toBeNull();
      return {
        ok: true,
        json: async () => ({ ok: true }),
      };
    });
    dom.window.fetch = fetchMock;
    globalThis.fetch = fetchMock;

    expect(visibleStep().dataset.step).toBe('10');
    expect($('#pf-step-label').textContent).toBe('Step 10 of 10');
    click('#pf-submit');
    await vi.waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect($('#pf-success').hidden).toBe(false);
      expect($('#pf-success-name').textContent).toBe('Thank you, Jane.');
      expect($('#pf-success-copy').textContent).toBe(
        "I'll look through everything and be in touch soon.",
      );
    });
  });

  it('submits a signature call day and shows the confirm-call thank-you', async () => {
    await setup('/jane-doe-signature');
    fillRequiredThroughCall();
    check('input[name="meeting_day"][value="thursday"]');
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ ok: true }),
    }));
    dom.window.fetch = fetchMock;
    globalThis.fetch = fetchMock;
    click('#pf-submit');
    await vi.waitFor(() => {
      expect($('#pf-success-copy').textContent).toBe(
        "I'll look through everything and text you to confirm our call.",
      );
    });
  });

  it('lets essentials submit notes without a call day', async () => {
    await setup('/jane-doe-essentials');
    fillRequiredThroughCall();
    $('#anything_else').value = 'We care most about dinner music.';
    const fetchMock = vi.fn(async (_url, options) => {
      expect(options.body.get('tier')).toBe('essentials');
      expect(options.body.get('meeting_day')).toBeNull();
      expect(options.body.get('anything_else')).toBe(
        'We care most about dinner music.',
      );
      return {
        ok: true,
        json: async () => ({ ok: true }),
      };
    });
    dom.window.fetch = fetchMock;
    globalThis.fetch = fetchMock;
    click('#pf-submit');
    await vi.waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect($('#pf-success-copy').textContent).toBe(
        "I'll look through everything and text you with the details.",
      );
    });
  });
});
