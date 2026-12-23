// @vitest-environment jsdom

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { load } from 'cheerio';
import '../src/scripts/analytics-tracking.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function page(relativePath) {
  return load(fs.readFileSync(path.join(root, 'dist', relativePath), 'utf8'));
}

const trackedPages = [
  'index.html',
  'contact/index.html',
  'services/index.html',
  'services/wedding-dj-in-san-diego/index.html',
  'services/corporate-event-dj-in-san-diego/index.html',
  'services/party-birthday-dj-in-san-diego/index.html',
  'services/vinyl-dj-san-diego/index.html',
  'services/destination-wedding-dj/index.html',
  'dj-saxophone/index.html',
  'music/index.html',
  'reviews/index.html',
  'thank-you/index.html',
];

describe('analytics tracker runtime', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    sessionStorage.clear();
    delete window.gtag;
  });

  it('does nothing and throws nothing when window.gtag is not a function', () => {
    document.body.innerHTML =
      '<a id="link" href="/contact/" data-track-event="cta_click" data-track-location="header" data-track-label="nav_contact">Contact</a>';
    expect(typeof window.djmTrack).toBe('function');
    expect(() => document.getElementById('link').click()).not.toThrow();
  });

  it('sends the event name and link params for a tracked element and its child', () => {
    const gtag = vi.fn();
    window.gtag = gtag;
    document.body.innerHTML =
      '<a id="link" href="/services/" data-track-event="nav_click" data-track-location="header" data-track-label="nav_services" aria-label="DJ Services"><span id="inner">DJ Services</span></a>';

    document.getElementById('inner').click();

    expect(gtag).toHaveBeenCalledTimes(1);
    const [command, name, params] = gtag.mock.calls[0];
    expect(command).toBe('event');
    expect(name).toBe('nav_click');
    expect(params).toMatchObject({
      page_service: 'home',
      transport_type: 'beacon',
      link_location: 'header',
      link_label: 'nav_services',
      link_target: '/services/',
      link_text: 'DJ Services',
    });
  });

  it('reports form_modal for data-mscf-open and stores the CTA origin', () => {
    const gtag = vi.fn();
    window.gtag = gtag;
    document.body.innerHTML =
      '<button id="open" data-mscf-open data-track-event="cta_click" data-track-location="cta_band" data-track-label="reserve_your_date">Reserve Your Date</button>';

    document.getElementById('open').click();

    expect(gtag).toHaveBeenCalledTimes(1);
    expect(gtag.mock.calls[0][2]).toMatchObject({
      link_target: 'form_modal',
      link_location: 'cta_band',
      link_label: 'reserve_your_date',
    });
    expect(
      JSON.parse(sessionStorage.getItem('djm_cta_origin') || '{}'),
    ).toMatchObject({
      origin_location: 'cta_band',
      origin_label: 'reserve_your_date',
    });
  });

  it('sends nothing for untracked elements', () => {
    const gtag = vi.fn();
    window.gtag = gtag;
    document.body.innerHTML = '<a id="plain" href="/about/">About</a>';
    document.getElementById('plain').click();
    expect(gtag).not.toHaveBeenCalled();
  });
});

describe('analytics tracking markup', () => {
  it('tracks the Phase 1 booking path on the homepage and contact page', () => {
    const home = page('index.html');
    expect(home('#nav a[href="/contact/"]').attr('data-track-event')).toBe(
      'cta_click',
    );
    expect(home('#nav a[href="/contact/"]').attr('data-track-label')).toBe(
      'nav_contact',
    );
    expect(home('.lets-chat a.show-form').attr('data-track-event')).toBe(
      'cta_click',
    );
    expect(home('#banner a[href="/contact/"]').attr('data-track-event')).toBe(
      'cta_click',
    );
    expect(home('#five a[href="/contact/"]').attr('data-track-event')).toBe(
      'cta_click',
    );
    expect(home('.footer-phone-number').attr('data-track-event')).toBe(
      'phone_click',
    );

    const contact = page('contact/index.html');
    expect(contact('#mscf-trigger-btn').attr('data-track-label')).toBe(
      'get_started',
    );
  });

  it('tracks services add-ons and landing-page CTAs', () => {
    const services = page('services/index.html');
    expect(
      services('[data-track-location="services_performance"]').length,
    ).toBe(3);
    expect(
      services('[data-track-location="services_events"]').length,
    ).toBe(3);

    for (const slug of [
      'services/wedding-dj-in-san-diego/index.html',
      'services/corporate-event-dj-in-san-diego/index.html',
      'services/party-birthday-dj-in-san-diego/index.html',
    ]) {
      const $ = page(slug);
      expect($('[data-mscf-open]').attr('data-track-target')).toBe(
        'form_modal',
      );
    }

    for (const slug of [
      'dj-saxophone/index.html',
      'services/vinyl-dj-san-diego/index.html',
    ]) {
      const $ = page(slug);
      expect($('.call-to-action [data-mscf-open]').attr('data-track-event')).toBe(
        'cta_click',
      );
    }
  });

  it('tracks header, footer, section nav, hero, video, trust footer, and thank-you surfaces', () => {
    for (const slug of ['index.html', 'about/index.html']) {
      const $ = page(slug);
      expect($('#nav a[data-track-event="nav_click"]').length).toBeGreaterThan(
        0,
      );
      expect(
        $('[data-track-location="header_dropdown"][data-track-event="nav_click"]')
          .length,
      ).toBe(5);
      expect(
        $('[data-track-location="footer"][data-track-event="footer_click"]')
          .length,
      ).toBe(12);
    }

    for (const slug of [
      'about/index.html',
      'dj-saxophone/index.html',
      'services/wedding-dj-in-san-diego/index.html',
      'services/corporate-event-dj-in-san-diego/index.html',
      'services/party-birthday-dj-in-san-diego/index.html',
      'services/vinyl-dj-san-diego/index.html',
    ]) {
      const $ = page(slug);
      const navLinks = $('.section-nav__link');
      expect(navLinks.length).toBeGreaterThan(0);
      navLinks.each((_, el) => {
        expect($(el).attr('data-track-event')).toBe('section_nav_click');
        expect($(el).attr('data-track-label')).toBeTruthy();
      });
    }

    for (const slug of [
      'dj-saxophone/index.html',
      'services/wedding-dj-in-san-diego/index.html',
      'services/corporate-event-dj-in-san-diego/index.html',
      'services/party-birthday-dj-in-san-diego/index.html',
      'services/vinyl-dj-san-diego/index.html',
    ]) {
      const $ = page(slug);
      expect($('[data-track-location="trust_footer"]').length).toBe(1);
    }

    for (const slug of [
      'services/wedding-dj-in-san-diego/index.html',
      'services/corporate-event-dj-in-san-diego/index.html',
      'services/party-birthday-dj-in-san-diego/index.html',
      'services/vinyl-dj-san-diego/index.html',
    ]) {
      const $ = page(slug);
      expect($('.hero-scroll-indicator').attr('data-track-label')).toBe(
        'hero_scroll',
      );
    }

    const sax = page('dj-saxophone/index.html');
    expect(sax('.video-facade').attr('data-track-event')).toBe('video_play');
    const corporate = page('services/corporate-event-dj-in-san-diego/index.html');
    expect(corporate('.video-facade').attr('data-track-event')).toBe(
      'video_play',
    );

    const thankYou = page('thank-you/index.html');
    expect(
      thankYou('[data-track-location="thank_you"]').length,
    ).toBeGreaterThan(0);
  });

  it('tracks homepage video links and serves WebP thumbnails', () => {
    const $ = page('index.html');
    const links = $('#four a[data-fancybox]');
    expect(links.length).toBe(4);
    links.each((_, el) => {
      const href = $(el).attr('href') || '';
      const id = href.match(/embed\/([^?]+)/)?.[1];
      expect(id).toBeTruthy();
      expect($(el).attr('data-track-event')).toBe('video_play');
      expect($(el).attr('data-track-location')).toBe('home_videos');
      expect($(el).attr('data-track-label')).toBe(`video_${id}`);
      expect($(el).attr('data-track-target')).toBeUndefined();
      expect($(el).find('img').attr('src')).toMatch(
        /^\/images\/vid[1-4]\.webp$/,
      );
    });
  });

  it('tracks video facades and uses sharp, non-letterboxed posters', () => {
    for (const slug of [
      'dj-saxophone/index.html',
      'services/corporate-event-dj-in-san-diego/index.html',
      'design-guide/index.html',
    ]) {
      const $ = page(slug);
      const facade = $('.video-facade');
      expect(facade.length, slug).toBeGreaterThan(0);
      facade.each((_, el) => {
        const id = $(el).attr('data-video-id');
        expect($(el).attr('data-track-event')).toBe('video_play');
        expect($(el).attr('data-track-location')).toBe('video_section');
        expect($(el).attr('data-track-label')).toBe(`video_${id}`);
        expect($(el).attr('data-track-target')).toBe(`youtube:${id}`);
      });
      expect($('iframe[src*="youtube"]').length, slug).toBe(0);
    }

    const corporate = page(
      'services/corporate-event-dj-in-san-diego/index.html',
    );
    expect(corporate('.video-facade').attr('style')).toContain(
      '/images/vid1.webp',
    );
    const sax = page('dj-saxophone/index.html');
    expect(sax('.video-facade').attr('style')).toContain('maxresdefault.jpg');
  });

  it('uses snake_case event names, never click, and no inline onclick handlers', () => {
    for (const slug of trackedPages) {
      const $ = page(slug);
      expect($('[onclick]').length, `${slug} has onclick`).toBe(0);
      $('[data-track-event]').each((_, el) => {
        const eventName = $(el).attr('data-track-event');
        expect(eventName).not.toBe('click');
        expect(eventName).toMatch(/^[a-z][a-z0-9_]*$/);
      });
    }
  });
});
