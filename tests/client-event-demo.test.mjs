/** @vitest-environment jsdom */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { demoPayload, parseDemoMode } from '../src/scripts/client-event/demo.js';
import { renderEvent } from '../src/scripts/client-event/render.js';

function mountFixture() {
  document.body.innerHTML = `
    <div data-ce-page>
      <article data-ce-pass hidden>
        <span data-ce-eyebrow></span>
        <span data-ce-updated hidden></span>
        <h1 data-ce-event-name></h1>
        <p data-ce-subtitle hidden></p>
        <dd data-ce-date></dd>
        <dd data-ce-venue></dd>
        <dd data-ce-guests></dd>
        <dd data-ce-coverage></dd>
        <section data-ce-vision hidden>
          <p data-ce-vision-copy></p>
          <div data-ce-pills></div>
        </section>
        <template data-ce-pill-template><span class="ce-pill"></span></template>
        <span data-ce-spec-heading></span>
        <div data-ce-spec-groups></div>
        <template data-ce-spec-group-template>
          <div class="ce-grp"><h3 data-ce-group-heading></h3><ul data-ce-group-list></ul></div>
        </template>
        <template data-ce-spec-item-template><li></li></template>
        <p data-ce-custom-note hidden></p>
        <div data-ce-drawer-groups></div>
        <template data-ce-drawer-group-template>
          <div class="ce-grp"><h4 data-ce-group-heading></h4><ul data-ce-group-list></ul></div>
        </template>
        <template data-ce-drawer-item-template><li></li></template>
        <span data-ce-drawer-toggle-label></span>
        <div data-ce-investment></div>
        <p data-ce-retainer></p>
        <button data-ce-primary></button>
        <div data-ce-confirmed hidden><p data-ce-confirmed-copy></p></div>
        <button data-ce-secondary></button>
        <form data-ce-note hidden>
          <textarea data-ce-note-input></textarea>
        </form>
        <button data-ce-note-submit></button>
        <p data-ce-note-sent hidden></p>
        <div data-ce-phase2 hidden></div>
      </article>
      <div data-ce-preview hidden></div>
      <p data-ce-missing hidden></p>
    </div>
  `;
  return document.querySelector('[data-ce-page]');
}

describe('client event demo rendering', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    document.title = '';
  });

  it('renders proposal, confirmed, booked, and preview demo states', () => {
    const rootEl = mountFixture();
    renderEvent(rootEl, demoPayload(parseDemoMode('?demo=proposal')));

    expect(rootEl.querySelector('[data-ce-primary]').hidden).toBe(false);
    expect(rootEl.querySelector('[data-ce-retainer]').hidden).toBe(false);
    expect(rootEl.querySelector('[data-ce-event-name]').textContent).toContain(
      'Maya',
    );
    expect(rootEl.querySelector('.ce-amp').textContent).toBe('&');
    expect(rootEl.querySelector('[data-ce-spec-heading]').textContent).toBe(
      "WHAT'S INCLUDED",
    );
    expect(rootEl.querySelector('[data-ce-secondary]').textContent).toBe(
      'Have a question or want a change?',
    );
    expect(
      [...rootEl.querySelectorAll('[data-ce-spec-groups] h3')].map(
        (node) => node.textContent,
      ),
    ).toContain('Lighting & DJ Booth');

    renderEvent(rootEl, demoPayload(parseDemoMode('?demo=confirmed')));
    expect(rootEl.querySelector('[data-ce-primary]').hidden).toBe(true);
    expect(rootEl.querySelector('[data-ce-retainer]').hidden).toBe(false);
    expect(rootEl.querySelector('[data-ce-confirmed]').hidden).toBe(false);
    expect(rootEl.querySelector('[data-ce-secondary]').textContent).toBe(
      'Have a question?',
    );
    expect(rootEl.querySelector('[data-ce-note-input]').placeholder).toBe(
      'What can we help with?',
    );

    renderEvent(rootEl, demoPayload(parseDemoMode('?demo=booked')));
    expect(rootEl.querySelector('[data-ce-eyebrow]').textContent).toBe(
      'RESERVED · DJ MISHA',
    );
    expect(rootEl.querySelector('[data-ce-primary]').hidden).toBe(true);
    expect(rootEl.querySelector('[data-ce-retainer]').hidden).toBe(true);
    expect(rootEl.querySelector('[data-ce-phase2]').hidden).toBe(false);

    renderEvent(rootEl, demoPayload(parseDemoMode('?demo=completed')));
    expect(rootEl.querySelector('[data-ce-primary]').hidden).toBe(true);
    expect(rootEl.querySelector('[data-ce-retainer]').hidden).toBe(true);
    expect(rootEl.querySelector('[data-ce-secondary]').hidden).toBe(true);

    renderEvent(rootEl, demoPayload(parseDemoMode('?demo=proposal&preview=1')));
    expect(rootEl.querySelector('[data-ce-preview]').hidden).toBe(false);
    expect(rootEl.querySelector('[data-ce-preview]').textContent).toContain(
      'Preview Mode',
    );
  });

  it('hides the Confirm button immediately after clicking it in proposal demo mode', async () => {
    const rootEl = mountFixture();
    window.history.replaceState({}, '', '/client/event/?demo=proposal');
    window.matchMedia = vi.fn().mockReturnValue({ matches: true });

    const { bootClientEvent } = await import(
      '../src/scripts/client-event/app.js'
    );
    await bootClientEvent(document);

    const primary = rootEl.querySelector('[data-ce-primary]');
    expect(primary.hidden).toBe(false);
    primary.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await vi.waitFor(() => {
      expect(primary.hidden).toBe(true);
      expect(rootEl.querySelector('[data-ce-confirmed]').hidden).toBe(false);
    });
  });
});
