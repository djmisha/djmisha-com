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

function setup(search = '?name=Jane%20Doe') {
  dom = new JSDOM(pageHtml, {
    url: `https://djmisha.com/wedding-planning/${search}`,
    pretendToBeVisual: true,
    runScripts: 'outside-only',
  });
  dom.window.matchMedia = () => ({ matches: true });
  dom.window.scrollTo = () => {};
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

describe('wedding planning 15-step form', () => {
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

  it('ignores unknown tier values and still opens with a name-only link', () => {
    setup('?name=Jane%20Doe&tier=gold');
    expect($('input[name="tier"]').value).toBe('');
    expect($('#pf-form').hidden).toBe(false);
  });

  it('requires answers on mandatory screens and lets optional screens skip blank', () => {
    setup();
    expect($('#pf-step-label').textContent).toBe('Step 1 of 15');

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
    expect($('[data-error-for="lighting"]').textContent).toBe('');

    pressEnter($('input[name="lighting[]"]'));
    expect(visibleStep().dataset.step).toBe('13');
    continueIfValid();
    expect(visibleStep().dataset.step).toBe('14');
    continueIfValid();
    expect(visibleStep().dataset.step).toBe('15');
    expect($('#pf-submit').hidden).toBe(false);
    expect($('#pf-step-label').textContent).toBe('Step 15 of 15');
  });

  it('submits optional blanks and the hidden tier with the form payload', async () => {
    setup('?name=Jane%20Doe&tier=luxury');
    fillRequiredThroughCall();
    continueIfValid(); // skip genres
    continueIfValid(); // skip favorites
    check('input[name="dancers[]"][value="kids"]');
    continueIfValid();
    continueIfValid(); // skip stay-away
    continueIfValid(); // skip lighting
    continueIfValid(); // skip priorities
    continueIfValid(); // skip questions
    check('input[name="meeting_day"][value="thursday"]');

    const fetchMock = vi.fn(async (_url, options) => {
      const payload = options.body;
      expect(payload.get('name')).toBe('Jane Doe');
      expect(payload.get('tier')).toBe('luxury');
      expect(payload.getAll('music_styles[]')).toEqual([]);
      expect(payload.getAll('lighting[]')).toEqual([]);
      expect(payload.get('songs_to_skip')).toBe('');
      expect(payload.get('clean_lyrics')).toBeNull();
      expect(payload.get('addons[]')).toBeNull();
      return {
        ok: true,
        json: async () => ({ ok: true }),
      };
    });
    dom.window.fetch = fetchMock;

    expect(visibleStep().dataset.step).toBe('15');
    click('#pf-submit');
    await vi.waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect($('#pf-success').hidden).toBe(false);
    });
  });
});
