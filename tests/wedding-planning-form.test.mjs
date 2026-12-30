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
}

function setup(search = '?name=Jane%20Doe', savedState) {
  dom = new JSDOM(pageHtml, {
    url: `https://djmisha.com/wedding-planning/${search}`,
    pretendToBeVisual: true,
    runScripts: 'outside-only',
  });
  dom.window.matchMedia = () => ({ matches: true });
  dom.window.scrollTo = () => {};
  if (savedState) {
    dom.window.localStorage.setItem('pf-state-v5', JSON.stringify(savedState));
  }
  bindGlobals();
  dom.window.eval(scriptSource);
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
  it('blocks visitors who arrive without a personalized name', () => {
    setup('');
    expect($('#pf-form').hidden).toBe(true);
    expect($('#pf-access').hidden).toBe(false);
    expect($('#pf-access').textContent).toContain('This form is by invitation.');
  });

  it('uses only the first name, including names joined with &', () => {
    setup('?name=Maya%26Sam');
    expect($('#pf-welcome-name').textContent).toBe('Welcome, Maya.');
    setup('?name=Maya%20%26%20Sam');
    expect($('#pf-welcome-name').textContent).toBe('Welcome, Maya.');
    setup('?name=Jane%20Doe');
    expect($('#pf-welcome-name').textContent).toBe('Welcome, Jane.');
  });

  it('reads and stores a sanitized tier from the personalized link', () => {
    setup('?name=Jane%20Doe&tier=Signature');
    expect($('input[name="tier"]').value).toBe('signature');
    expect(dom.window.location.search).toBe('');
  });

  it('reads and stores a thread reference from the personalized link', () => {
    setup('?name=Jane%20Doe&tier=Signature&ref=abcDEF1234567890_-xyz');
    expect($('input[name="ref"]').value).toBe('abcDEF1234567890_-xyz');
    expect(dom.window.location.search).toBe('');
  });

  it('ignores a malformed thread reference and still opens the form', () => {
    setup('?name=Jane%20Doe&ref=not%20valid');
    expect($('input[name="ref"]').value).toBe('');
    expect($('#pf-form').hidden).toBe(false);
  });

  it('ignores unknown tier values and still opens with a name-only link', () => {
    setup('?name=Jane%20Doe&tier=gold');
    expect($('input[name="tier"]').value).toBe('');
    expect($('#pf-form').hidden).toBe(false);
  });

  it('shows the essentials welcome line and last-step notes only', () => {
    setup('?name=Jane%20Doe&tier=essentials');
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
      "Anything you'd like me to know before we talk?",
    );
  });

  it('restores saved answers, tier, and step after the query string is cleared', () => {
    setup('?name=Jane%20Doe&tier=luxury');
    continueIfValid();
    continueIfValid();
    continueIfValid();
    continueIfValid();
    check('input[name="dancers[]"][value="mixed_generations"]');
    continueIfValid();
    expect(visibleStep().dataset.step).toBe('5');

    const saved = JSON.parse(dom.window.localStorage.getItem('pf-state-v5'));
    setup('', saved);
    expect($('#pf-form').hidden).toBe(false);
    expect($('input[name="tier"]').value).toBe('luxury');
    expect(
      $('input[name="dancers[]"][value="mixed_generations"]').checked,
    ).toBe(true);
    expect(visibleStep().dataset.step).toBe('5');
    expect($('#pf-step-label').textContent).toBe('Step 5 of 10');
  });

  it('restores the saved thread reference after the query string is cleared', () => {
    setup('?name=Jane%20Doe&ref=abcDEF1234567890_-xyz');
    continueIfValid();
    const saved = JSON.parse(dom.window.localStorage.getItem('pf-state-v5'));
    expect(saved.ref).toBe('abcDEF1234567890_-xyz');
    setup('', saved);
    expect($('input[name="ref"]').value).toBe('abcDEF1234567890_-xyz');
  });

  it('does not attach a stale saved reference to a different personalized link', () => {
    setup('?name=Jane%20Doe&ref=abcDEF1234567890_-xyz');
    continueIfValid();
    const saved = JSON.parse(dom.window.localStorage.getItem('pf-state-v5'));
    setup('?name=Jane%20Doe', saved);
    expect($('input[name="ref"]').value).toBe('');
    setup('?name=Jane%20Doe&ref=zzzzYYYY1234567890abcd', saved);
    expect($('input[name="ref"]').value).toBe('zzzzYYYY1234567890abcd');
  });

  it('requires answers on mandatory screens and lets optional screens skip blank', () => {
    setup();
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

  it('submits skip-for-now with the optional notes and the hidden tier', async () => {
    setup('?name=Jane%20Doe&tier=luxury&ref=abcDEF1234567890_-xyz');
    fillRequiredThroughCall();
    check('input[name="meeting_day"][value="skip_for_now"]');
    $('#anything_else').value = 'Please keep the first dance quiet.';

    const fetchMock = vi.fn(async (_url, options) => {
      const payload = options.body;
      expect(payload.get('name')).toBe('Jane Doe');
      expect(payload.get('tier')).toBe('luxury');
      expect(payload.get('ref')).toBe('abcDEF1234567890_-xyz');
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
    setup('?name=Jane%20Doe&tier=signature');
    fillRequiredThroughCall();
    check('input[name="meeting_day"][value="thursday"]');
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ ok: true }),
    }));
    dom.window.fetch = fetchMock;
    click('#pf-submit');
    await vi.waitFor(() => {
      expect($('#pf-success-copy').textContent).toBe(
        "I'll look through everything and text you to confirm our call.",
      );
    });
  });

  it('lets essentials submit notes without a call day', async () => {
    setup('?name=Jane%20Doe&tier=essentials');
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
    click('#pf-submit');
    await vi.waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect($('#pf-success-copy').textContent).toBe(
        "I'll look through everything and text you with the details.",
      );
    });
  });
});
