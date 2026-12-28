/** @vitest-environment jsdom */
import { describe, expect, it } from 'vitest';
import { fillEventName } from '../src/scripts/client-event/dom.js';

describe('client event name rendering', () => {
  it('colors ampersands with DOM nodes and never needs innerHTML', () => {
    const el = document.createElement('h1');
    fillEventName(el, 'Maya & Daniel');
    expect(el.textContent).toBe('Maya & Daniel');
    expect(el.querySelector('.ce-amp')?.textContent).toBe('&');
    expect(el.innerHTML).toContain('ce-amp');

    fillEventName(el, 'Acme Gala');
    expect(el.textContent).toBe('Acme Gala');
    expect(el.querySelector('.ce-amp')).toBeNull();
  });
});
