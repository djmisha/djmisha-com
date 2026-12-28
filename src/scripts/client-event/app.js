import { CLIENT_EVENT_CATALOG } from './catalog.js';
import { celebrateConfirm } from './confetti.js';
import { demoPayload, parseDemoMode } from './demo.js';
import { publicEventUrl, setHidden, setText, slugFromPath } from './dom.js';
import { renderEvent, showMissing } from './render.js';

const OWNER_FLAG = 'djmisha_ce_owner';
const GET_ENDPOINT = '/php/get-client-event.php';
const CONFIRM_ENDPOINT = '/php/confirm-client-event.php';
const NOTE_ENDPOINT = '/php/note-client-event.php';

function ownerFlagSet() {
  try {
    return window.localStorage.getItem(OWNER_FLAG) === '1';
  } catch {
    return false;
  }
}

function setOwnerFlag() {
  try {
    window.localStorage.setItem(OWNER_FLAG, '1');
  } catch {
    // Ignore private-mode storage failures.
  }
}

async function fetchJson(url, options) {
  const response = await fetch(url, options);
  const data = await response.json().catch(() => null);
  if (!response.ok || !data || data.ok === false) {
    throw new Error((data && data.message) || 'Request failed');
  }
  return data;
}

function bindDrawer(root) {
  const toggle = root.querySelector('[data-ce-drawer-toggle]');
  const drawer = root.querySelector('[data-ce-drawer]');
  const label = root.querySelector('[data-ce-drawer-toggle-label]');
  if (!toggle || !drawer || !label) return;
  toggle.addEventListener('click', () => {
    const open = drawer.hidden;
    drawer.hidden = !open;
    toggle.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    setText(
      label,
      open
        ? CLIENT_EVENT_CATALOG.drawer.trigger_open
        : CLIENT_EVENT_CATALOG.drawer.trigger_closed,
    );
  });
}

function bindShare(root, slug) {
  const button = root.querySelector('[data-ce-share]');
  const label = root.querySelector('[data-ce-share-label]');
  if (!button || !label) return;
  button.addEventListener('click', async () => {
    const url = slug
      ? publicEventUrl(slug)
      : window.location.href.split('#')[0];
    const title = document.title;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (error) {
        if (error && error.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setText(label, CLIENT_EVENT_CATALOG.ui.share_copied);
      window.setTimeout(() => {
        setText(label, CLIENT_EVENT_CATALOG.ui.share_button);
      }, 1800);
    } catch {
      setText(label, CLIENT_EVENT_CATALOG.ui.share_copied);
    }
  });
}

function bindActions(root, state) {
  const primary = root.querySelector('[data-ce-primary]');
  const secondary = root.querySelector('[data-ce-secondary]');
  const note = root.querySelector('[data-ce-note]');
  const noteForm = root.querySelector('[data-ce-note-form]');

  primary?.addEventListener('click', async (event) => {
    if (state.busy) return;
    state.busy = true;
    try {
      if (!state.demo) {
        await fetchJson(CONFIRM_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            slug: state.slug,
            website: root.querySelector('[data-ce-honeypot]')?.value || '',
          }),
        });
      }
      await celebrateConfirm(event, primary);
      state.event.status = 'confirmed';
      renderEvent(root, {
        event: state.event,
        preview: state.preview,
      });
    } catch {
      // Keep the proposal actions available if confirm fails.
    } finally {
      state.busy = false;
    }
  });

  secondary?.addEventListener('click', () => {
    const open = note.hidden;
    setHidden(note, !open);
    if (open) root.querySelector('[data-ce-note-input]')?.focus();
  });

  noteForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (state.busy) return;
    const input = root.querySelector('[data-ce-note-input]');
    const text = (input?.value || '').trim();
    if (!text) return;
    state.busy = true;
    try {
      if (!state.demo) {
        await fetchJson(NOTE_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            slug: state.slug,
            note_text: text,
            website: root.querySelector('[data-ce-honeypot]')?.value || '',
          }),
        });
      }
      setHidden(note, true);
      setHidden(root.querySelector('[data-ce-note-sent]'), false);
      setText(
        root.querySelector('[data-ce-note-sent]'),
        CLIENT_EVENT_CATALOG.ui.note_sent,
      );
      if (input) input.value = '';
    } catch {
      // Leave the note box open so the client can retry.
    } finally {
      state.busy = false;
    }
  });
}

async function loadLiveEvent(slug, preview) {
  const params = new URLSearchParams({ slug });
  if (preview) params.set('preview', '1');
  else if (ownerFlagSet()) params.set('owner', '1');
  return fetchJson(`${GET_ENDPOINT}?${params.toString()}`, {
    headers: { Accept: 'application/json' },
  });
}

export async function bootClientEvent(root = document) {
  const page = root.querySelector('[data-ce-page]');
  if (!page) return;

  bindDrawer(page);
  const demo = parseDemoMode(window.location.search);
  const preview =
    new URLSearchParams(window.location.search).get('preview') === '1';
  if (preview) setOwnerFlag();

  const slug = slugFromPath(window.location.pathname);
  bindShare(page, slug || (demo ? 'maya-daniel-the-valencia-10-17-2026' : ''));

  const state = {
    demo: Boolean(demo),
    slug,
    event: null,
    preview: null,
    busy: false,
  };
  bindActions(page, state);

  try {
    let payload;
    if (demo) {
      payload = demoPayload(demo);
    } else if (!slug) {
      showMissing(page);
      return;
    } else {
      payload = await loadLiveEvent(slug, preview);
    }
    state.event = payload.event;
    state.preview = payload.preview || null;
    if (payload.event?.spec_snapshot) {
      state.event = {
        ...payload.event,
        spec_config: payload.event.spec_snapshot,
      };
    }
    renderEvent(page, {
      event: state.event,
      preview: state.preview,
    });
  } catch {
    showMissing(page);
  }
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      bootClientEvent(document);
    });
  } else {
    bootClientEvent(document);
  }
}
