import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { load } from 'cheerio';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const pages = [
  {
    route: 'dist/services/wedding-dj-in-san-diego/index.html',
    eventType: 'wedding',
    format: '',
    contactHref: '/contact/?event=wedding',
  },
  {
    route: 'dist/services/corporate-event-dj-in-san-diego/index.html',
    eventType: 'corporate',
    format: '',
    contactHref: '/contact/?event=corporate',
  },
  {
    route: 'dist/services/party-birthday-dj-in-san-diego/index.html',
    eventType: 'private',
    format: '',
    contactHref: '/contact/?event=private',
  },
  {
    route: 'dist/services/destination-wedding-dj/index.html',
    eventType: 'destination',
    format: '',
    contactHref: '/contact/?event=destination',
  },
  {
    route: 'dist/services/vinyl-dj-san-diego/index.html',
    eventType: '',
    format: 'vinyl',
    contactHref: '/contact/?format=vinyl',
  },
  {
    route: 'dist/dj-saxophone/index.html',
    eventType: '',
    format: 'dj-sax',
    contactHref: '/contact/?format=dj-sax',
  },
  {
    route: 'dist/music/index.html',
    eventType: '',
    format: 'custom-dj',
    contactHref: '/contact/',
  },
];

describe('service page form preselection', () => {
  it.each(pages)(
    'renders MultiStepContactForm preselection on $route',
    ({ route, eventType, format, contactHref }) => {
      const html = fs.readFileSync(path.join(root, route), 'utf8');
      const $ = load(html);
      const modal = $('#mscf-modal');
      expect(modal).toHaveLength(1);
      expect(modal.attr('data-event-type') || '').toBe(eventType);
      expect(modal.attr('data-format') || '').toBe(format);

      if (eventType) {
        expect(
          $(`input[name="event_type"][value="${eventType}"]`).attr('checked'),
        ).toBeDefined();
      } else {
        expect($('input[name="event_type"]:checked')).toHaveLength(0);
      }

      const expectedFormat = format || 'custom-dj';
      expect(
        $(`input[name="mscf-format"][value="${expectedFormat}"]`).attr(
          'checked',
        ),
      ).toBeDefined();

      const headerContact = $('header#header a[data-track-label="nav_contact"]');
      expect(headerContact.attr('href')).toBe(contactHref);
      if (contactHref === '/contact/') {
        expect(headerContact.attr('data-track-target')).toBeUndefined();
      } else {
        expect(headerContact.attr('data-track-target')).toBe('/contact/');
      }

      if (route !== 'dist/music/index.html') {
        expect($('#footer.trust-footer a[href*="/contact"]')).toHaveLength(0);
        expect($('.faq-section').attr('data-flyout-hide-trigger')).toBeDefined();
      } else {
        expect(
          $('#footer a[data-track-label="footer_contact"]').attr('href'),
        ).toBe('/contact/');
      }
    },
  );

  it.each([
    'dist/about/index.html',
    'dist/services/index.html',
    'dist/blog/index.html',
    'dist/contact/index.html',
    'dist/index.html',
  ])('keeps general Contact links unchanged on %s', (route) => {
    const html = fs.readFileSync(path.join(root, route), 'utf8');
    const $ = load(html);
    expect($('header#header a[data-track-label="nav_contact"]').attr('href')).toBe(
      '/contact/',
    );
    expect(
      $('header#header a[data-track-label="nav_contact"]').attr(
        'data-track-target',
      ),
    ).toBeUndefined();
    const footerContact = $('#footer a[data-track-label="footer_contact"]');
    if (footerContact.length) {
      expect(footerContact.attr('href')).toBe('/contact/');
      expect(footerContact.attr('data-track-target')).toBeUndefined();
    }
  });

  it('leaves /contact/ event type unselected and format at Custom DJ Set', () => {
    const html = fs.readFileSync(
      path.join(root, 'dist/contact/index.html'),
      'utf8',
    );
    const $ = load(html);
    expect($('#mscf-modal').attr('data-event-type') || '').toBe('');
    expect($('input[name="event_type"]:checked')).toHaveLength(0);
    expect(
      $('input[name="mscf-format"][value="custom-dj"]').attr('checked'),
    ).toBeDefined();
    expect($('#mscf-sound-venue').attr('hidden')).toBeDefined();
    expect($('input[name="mscf-lighting"][value="none"]').attr('checked')).toBeDefined();
    expect($('#mscf-input-date_time').attr('placeholder')).toContain(
      'June 15, 2027',
    );
    expect($('#mscf-input-message').attr('aria-required')).toBe('false');
    expect($('.mscf-optional').text()).toBe('(Optional)');
    expect($('#mscf-recap-edit').attr('type')).toBe('button');
  });
});
