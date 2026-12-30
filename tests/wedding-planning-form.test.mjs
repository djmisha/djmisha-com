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
    dom.window.localStorage.setItem('pf-state-v4', JSON.stringify(savedState));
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

function pressEnter(target = document.body) {
  target.dispatchEvent(
    new dom.window.KeyboardEvent('keydown', {
      key: 'Enter',
      bubbles: true,
    }),
  );
}

function visibleStep() {
  return $all('.pf-step').find((step) => !step.hidden);
}

function continueIfValid() {
  click('#pf-next');
}

function fillRequiredThroughCall() {
  continueIfValid(); // welcome -> 1
  check('input[name="parts_of_day[]"][value="reception"]');
  continueIfValid(); // 1 -> 2
  continueIfValid(); // 2 -> 3
  check('input[name="space_type[]"][value="ballroom"]');
  continueIfValid(); // 3 -> 4
  continueIfValid(); // 4 -> 5
  check('input[name="key_moments[]"][value="first_dance"]');
  continueIfValid(); // 5 -> 6
  check('input[name="mc_style"][value="light_professional"]');
  continueIfValid(); // 6 -> 7
  check('input[name="coordinator"][value="diy"]');
  continueIfValid(); // 7 -> 8 genres optional
}

afterEach(() => {
  vi.restoreAllMocks();
  dom?.window?.localStorage?.clear();
});

describe('wedding planning 14-step form', () => {
  it('blocks visitors who arrive without a personalized name', () => {
    setup('');
    expect($('#pf-form').hidden).toBe(true);
    expect($('#pf-access').hidden).toBe(false);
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

  it('restores saved answers, tier, and step after the query string is cleared', () => {
    setup('?name=Jane%20Doe&tier=luxury');
    continueIfValid();
    check('input[name="parts_of_day[]"][value="reception"]');
    continueIfValid();
    expect(visibleStep().dataset.step).toBe('2');

    const saved = JSON.parse(dom.window.localStorage.getItem('pf-state-v4'));
    setup('', saved);
    expect($('#pf-form').hidden).toBe(false);
    expect($('input[name="tier"]').value).toBe('luxury');
    expect($('input[name="parts_of_day[]"][value="reception"]').checked).toBe(
      true,
    );
    expect(visibleStep().dataset.step).toBe('2');
    expect($('#pf-step-label').textContent).toBe('Step 2 of 14');
  });

  it('restores the saved thread reference after the query string is cleared', () => {
    setup('?name=Jane%20Doe&ref=abcDEF1234567890_-xyz');
    continueIfValid();
    const saved = JSON.parse(dom.window.localStorage.getItem('pf-state-v4'));
    expect(saved.ref).toBe('abcDEF1234567890_-xyz');
    setup('', saved);
    expect($('input[name="ref"]').value).toBe('abcDEF1234567890_-xyz');
  });

  it('does not attach a stale saved reference to a different personalized link', () => {
    setup('?name=Jane%20Doe&ref=abcDEF1234567890_-xyz');
    continueIfValid();
    const saved = JSON.parse(dom.window.localStorage.getItem('pf-state-v4'));
    setup('?name=Jane%20Doe', saved);
    expect($('input[name="ref"]').value).toBe('');
    setup('?name=Jane%20Doe&ref=zzzzYYYY1234567890abcd', saved);
    expect($('input[name="ref"]').value).toBe('zzzzYYYY1234567890abcd');
  });

  it('requires answers on mandatory screens and lets optional screens skip blank', () => {
    setup();
    expect($('#pf-step-label').textContent).toBe('Step 1 of 14');

    continueIfValid();
    expect(visibleStep().dataset.step).toBe('1');
    continueIfValid();
    expect($('[data-error-for="parts_of_day"]').textContent).toMatch(
      /at least one part/,
    );

    setup();
    fillRequiredThroughCall();
    expect(visibleStep().dataset.step).toBe('8');
    expect($('[data-error-for="music_styles"]').textContent).toBe('');
    continueIfValid();
    expect(visibleStep().dataset.step).toBe('9');

    continueIfValid(); // favorites optional
    expect(visibleStep().dataset.step).toBe('10');
    continueIfValid();
    expect($('[data-error-for="dancers"]').textContent).toMatch(/at least one/);
    check('input[name="dancers[]"][value="mixed_generations"]');
    continueIfValid();
    expect(visibleStep().dataset.step).toBe('11');

    pressEnter($('#songs_to_skip'));
    expect(visibleStep().dataset.step).toBe('11');
    continueIfValid();
    expect(visibleStep().dataset.step).toBe('12');
    continueIfValid(); // priorities optional
    expect(visibleStep().dataset.step).toBe('13');
    continueIfValid(); // burning questions optional
    expect(visibleStep().dataset.step).toBe('14');
    expect($('#pf-submit').hidden).toBe(false);
    expect($('#pf-step-label').textContent).toBe('Step 14 of 14');
    expect($('#pf-progress-fill').style.width).toBe('100%');

    click('#pf-back');
    expect(visibleStep().dataset.step).toBe('13');
    expect($('#pf-next').hidden).toBe(false);
  });

  it('submits optional blanks, skip-for-now, and the hidden tier', async () => {
    setup('?name=Jane%20Doe&tier=luxury&ref=abcDEF1234567890_-xyz');
    fillRequiredThroughCall();
    continueIfValid(); // skip genres
    continueIfValid(); // skip favorites
    check('input[name="dancers[]"][value="kids"]');
    continueIfValid();
    check('input[name="clean_lyrics"]');
    continueIfValid(); // stay-away text blank, clean lyrics checked
    continueIfValid(); // skip priorities
    continueIfValid(); // skip questions
    check('input[name="meeting_day"][value="skip_for_now"]');

    const fetchMock = vi.fn(async (_url, options) => {
      const payload = options.body;
      expect(payload.get('name')).toBe('Jane Doe');
      expect(payload.get('tier')).toBe('luxury');
      expect(payload.get('ref')).toBe('abcDEF1234567890_-xyz');
      expect(payload.getAll('music_styles[]')).toEqual([]);
      expect(payload.get('lighting[]')).toBeNull();
      expect(payload.get('songs_to_skip')).toBe('');
      expect(payload.get('clean_lyrics')).toBe('yes');
      expect(payload.get('wedding_priorities')).toBe('');
      expect(payload.get('anything_else')).toBe('');
      expect(payload.get('meeting_day')).toBe('skip_for_now');
      expect(payload.get('addons[]')).toBeNull();
      return {
        ok: true,
        json: async () => ({ ok: true }),
      };
    });
    dom.window.fetch = fetchMock;

    expect(visibleStep().dataset.step).toBe('14');
    click('#pf-submit');
    await vi.waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect($('#pf-success').hidden).toBe(false);
    });
  });
});
