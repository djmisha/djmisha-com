import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { load } from 'cheerio';
import { JSDOM } from 'jsdom';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(root, 'dist');
const homeHtml = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
const blogHtml = fs.readFileSync(path.join(distDir, 'blog/index.html'), 'utf8');
const $home = load(homeHtml);
const $blog = load(blogHtml);

const expectedVideos = [
  {
    title: 'Margarita Month Festival',
    href: 'https://www.youtube.com/embed/pC1JDp0rNCk',
    image: '/images/vid4.webp',
    alt: 'Festival guests dancing in purple leis at Margarita Month Festival',
    trackLabel: 'video_pC1JDp0rNCk',
  },
  {
    title: 'Banana Republic Event',
    href: 'https://www.youtube.com/embed/TJjdCK0Qq1c',
    image: '/images/vid1.webp',
    alt: 'DJ performing for a packed dance floor at a Banana Republic event',
    trackLabel: 'video_TJjdCK0Qq1c',
  },
  {
    title: 'Uncorked Wine Festival',
    href: 'https://www.youtube.com/embed/lQkUsgD0Bio',
    image: '/images/vid2.webp',
    alt: 'Guests posing in flower leis at Uncorked Wine Festival',
    trackLabel: 'video_lQkUsgD0Bio',
  },
  {
    title: 'Pacific Magazine Festival',
    href: 'https://www.youtube.com/embed/zcSpRqKdBvI',
    image: '/images/vid3.webp',
    alt: 'Guests with drinks and leis at Pacific Magazine Festival',
    trackLabel: 'video_zcSpRqKdBvI',
  },
];

function pageCss($page) {
  const linkedCss = $page('link[rel="stylesheet"]')
    .map((_, link) => $page(link).attr('href'))
    .get()
    .filter((href) => href?.startsWith('/_astro/') && href.endsWith('.css'))
    .map((href) => fs.readFileSync(path.join(distDir, href.slice(1)), 'utf8'))
    .join('');
  const inlineCss = $page('style')
    .map((_, el) => $page(el).text())
    .get()
    .join('');
  return `${linkedCss}${inlineCss}`;
}

function normalizeText(text) {
  return text.replace(/\s+/g, ' ').trim();
}

describe('BlogCard title alignment', () => {
  it('keeps homepage h4 titles flush left with zero padding', () => {
    const titles = $home('#four .blog-card h4.blog-card__title');
    expect(titles).toHaveLength(3);
    titles.each((_, el) => {
      expect($home(el).css('padding-left') || '').not.toBe('14px');
    });

    const css = pageCss($home);
    expect(css).toMatch(
      /\.blog-card(?:\[[^\]]+\])?\s+h4\.blog-card__title(?:\[[^\]]+\])?[\s\S]*?padding:\s*0/,
    );
    expect(css).toMatch(
      /\.blog-card__body(?:\[[^\]]+\])?[\s\S]*?text-align:\s*left/,
    );
    expect(css).toMatch(
      /#four(?:\.wrapper)?(?:\.special)?\s+\.blog-card\s+h4\.blog-card__title[\s\S]*?padding(?:-left)?:\s*0/,
    );
    expect(css).toMatch(
      /#four(?:\.wrapper)?(?:\.special)?\s+\.blog-card\s+h4\.blog-card__title[\s\S]*?text-align:\s*left/,
    );
    expect(css).not.toMatch(/\.blog-card__title[^{]*\{[^}]*padding:\s*14px 16px/);
  });

  it('keeps blog index h2 titles flush left with zero padding', () => {
    const titles = $blog('.blog-card h2.blog-card__title');
    expect(titles).toHaveLength(6);

    const css = pageCss($blog);
    expect(css).toMatch(
      /\.blog-card(?:\[[^\]]+\])?\s+h2\.blog-card__title(?:\[[^\]]+\])?[\s\S]*?padding:\s*0/,
    );
    expect(css).toMatch(
      /\.blog-card(?:\[[^\]]+\])?\s+h2\.blog-card__title(?:\[[^\]]+\])?[\s\S]*?text-align:\s*left/,
    );
    expect(css).toMatch(/\.blog-card__body(?:\[[^\]]+\])?[\s\S]*?text-align:\s*left/);
  });
});

describe('homepage video cards', () => {
  it('renders four dark video cards with shortened titles and descriptive alts', () => {
    const cards = $home('#four .home-video-card');
    expect(cards).toHaveLength(4);
    expect($home('#four').text()).not.toContain(
      'Banana Republic Corporate Event with DJ + Saxophone',
    );
    expect($home('img[alt="play video"]')).toHaveLength(0);

    cards.each((index, card) => {
      const expected = expectedVideos[index];
      const $card = $home(card);
      const link = $card.find('a[data-fancybox]');
      const img = $card.find('img');
      const play = $card.find('.home-video-card__play');

      expect(normalizeText($card.find('.home-video-card__title').text())).toBe(
        expected.title,
      );
      expect(link).toHaveLength(1);
      expect(link.attr('href')).toBe(expected.href);
      expect(link.attr('data-track-event')).toBe('video_play');
      expect(link.attr('data-track-location')).toBe('home_videos');
      expect(link.attr('data-track-label')).toBe(expected.trackLabel);
      expect(img.attr('src')).toBe(expected.image);
      expect(img.attr('alt')).toBe(expected.alt);
      expect(img.attr('alt')).not.toBe('play video');
      expect(play).toHaveLength(1);
      expect(play.attr('aria-hidden')).toBe('true');
      expect($card.find('.home-video-card__play-btn')).toHaveLength(1);
      expect($card.find('.home-video-card__play-triangle')).toHaveLength(1);
    });

    const viewAll = $home('#four a.button[href="/blog/"]');
    expect(normalizeText(viewAll.text())).toBe('View all guides →');
    expect(viewAll.attr('rel') || '').not.toMatch(/nofollow/);
  });

  it('styles video cards like BlogCard and keeps titles single-line on desktop', () => {
    const css = pageCss($home);
    expect(css).toMatch(
      /\.home-video-card(?:\[[^\]]+\])?\{[^}]*background:\s*var\(--color-bg-secondary\)/,
    );
    expect(css).toMatch(
      /\.home-video-card(?:\[[^\]]+\])?\{[^}]*border:\s*1px solid (?:rgba\(255,\s*255,\s*255,\s*0\.1\)|#ffffff1a)/,
    );
    expect(css).toMatch(
      /\.home-video-card(?:\[[^\]]+\])?\{[^}]*border-radius:\s*0/,
    );
    expect(css).toMatch(
      /\.home-video-card(?:\[[^\]]+\])?:hover[^{]*\{[^}]*border-color:\s*#ff2d8a/,
    );
    expect(css).toMatch(
      /\.home-video-card__link(?:\[[^\]]+\])?:hover[^{]*\{[^}]*border-bottom:\s*none/,
    );
    expect(css).toMatch(
      /\.home-video-card__title(?:\[[^\]]+\])?\{[^}]*font-weight:\s*300/,
    );
    expect(css).toMatch(
      /\.home-video-card__title(?:\[[^\]]+\])?\{[^}]*padding:\s*0/,
    );
    expect(css).toMatch(
      /\.home-video-card__title(?:\[[^\]]+\])?\{[^}]*text-align:\s*left/,
    );
    expect(css).toMatch(
      /\.home-video-card__thumb(?:\[[^\]]+\])?\{[^}]*aspect-ratio:\s*16\s*\/\s*9/,
    );
    expect(css).toMatch(
      /\.home-video-card__play(?:\[[^\]]+\])?\{[^}]*align-items:\s*center/,
    );
    expect(css).toMatch(
      /\.home-video-card__play(?:\[[^\]]+\])?\{[^}]*justify-content:\s*center/,
    );
    expect(css).toMatch(
      /\.home-videos__grid(?:\[[^\]]+\])?\{[^}]*grid-template-columns:\s*repeat\(4,\s*minmax\(0,\s*1fr\)\)/,
    );
    expect(css).toMatch(
      /@media\s+screen\s+and\s+\((?:min-width:\s*737px|width\s*>=\s*737px)\)\s*\{[^}]*\.home-video-card__title[^}]*white-space:\s*nowrap/,
    );
  });

  it('hides videos 3 and 4 on mobile behind a Show more videos toggle', () => {
    const toggle = $home('#four [data-home-videos-toggle]');
    expect(toggle).toHaveLength(1);
    expect(toggle.attr('type')).toBe('button');
    expect(toggle.attr('aria-expanded')).toBe('false');
    expect(toggle.attr('aria-controls')).toBe('home-videos-more');
    expect(normalizeText(toggle.text())).toBe('Show more videos ↓');

    const extra = $home('#home-videos-more .home-video-card');
    expect(extra).toHaveLength(2);
    expect(normalizeText(extra.eq(0).find('.home-video-card__title').text())).toBe(
      'Uncorked Wine Festival',
    );
    expect(normalizeText(extra.eq(1).find('.home-video-card__title').text())).toBe(
      'Pacific Magazine Festival',
    );

    const css = pageCss($home);
    expect(css).toMatch(
      /@media\s+screen\s+and\s+\((?:max-width:\s*736px|width\s*<=\s*736px)\)[\s\S]*?\.home-videos__more(?:\[[^\]]+\])?\{display:\s*none\}/,
    );
    expect(css).toMatch(
      /\.home-videos(?:\[[^\]]+\])?\.is-expanded\s+\.home-videos__more(?:\[[^\]]+\])?\{display:\s*contents\}/,
    );
    expect(css).toMatch(
      /\.home-videos__toggle(?:\[[^\]]+\])?\{[^}]*border:\s*1px solid (?:rgba\(255,\s*255,\s*255,\s*0\.24\)|#ffffff3d)/,
    );
    expect(css).toMatch(
      /\.home-videos__toggle(?:\[[^\]]+\])?\{[^}]*border-radius:\s*0/,
    );
  });
});

let dom;

function bindGlobals() {
  const win = dom.window;
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    writable: true,
    value: win,
  });
  globalThis.document = win.document;
}

async function setupHomeVideos() {
  const $ = load(homeHtml);
  const section = $('#four .home-videos').toString();
  dom = new JSDOM(`<body>${section}</body>`, {
    url: 'http://localhost/',
    pretendToBeVisual: true,
  });
  bindGlobals();
  vi.resetModules();
  await import('../src/scripts/home-videos.js');
  if (dom.window.document.readyState === 'loading') {
    dom.window.document.dispatchEvent(
      new dom.window.Event('DOMContentLoaded', { bubbles: true }),
    );
  }
  return dom.window.document;
}

afterEach(() => {
  if (dom) {
    dom.window.close();
    dom = undefined;
  }
});

describe('homepage video mobile disclosure', () => {
  it('expands and collapses videos 3 and 4 with aria state', async () => {
    const document = await setupHomeVideos();
    const root = document.querySelector('[data-home-videos]');
    const toggle = document.querySelector('[data-home-videos-toggle]');
    const extra = document.getElementById('home-videos-more');

    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(toggle.getAttribute('aria-controls')).toBe('home-videos-more');
    expect(toggle.textContent.replace(/\s+/g, ' ').trim()).toBe(
      'Show more videos ↓',
    );
    expect(root.classList.contains('is-expanded')).toBe(false);
    expect(extra.querySelectorAll('.home-video-card')).toHaveLength(2);

    toggle.click();
    expect(root.classList.contains('is-expanded')).toBe(true);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(toggle.textContent.replace(/\s+/g, ' ').trim()).toBe('Show fewer ↑');

    toggle.click();
    expect(root.classList.contains('is-expanded')).toBe(false);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(toggle.textContent.replace(/\s+/g, ' ').trim()).toBe(
      'Show more videos ↓',
    );
  });
});
