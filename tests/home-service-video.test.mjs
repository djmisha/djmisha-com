import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { load } from 'cheerio';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourcePath = path.join(root, 'src/scripts/home-service-video.js');
const source = fs.readFileSync(sourcePath, 'utf8');
const homeHtml = fs.readFileSync(path.join(root, 'dist/index.html'), 'utf8');
const $ = load(homeHtml);

function loadWeddingVideo({
  width = 375,
  withObserver = true,
  intersectingOnObserve = false,
  hasContainer = true,
  play = () => Promise.resolve(),
} = {}) {
  const container = {
    video: null,
    querySelector(selector) {
      return selector === 'video' ? this.video : null;
    },
    replaceChildren(video) {
      this.video = video;
    },
  };
  const image = {
    removed: false,
    remove() {
      this.removed = true;
    },
  };
  const observers = [];
  const createdElements = [];
  const mediaListeners = [];
  const mediaQuery = {
    matches: width <= 768,
    addEventListener(type, listener) {
      if (type === 'change') mediaListeners.push(listener);
    },
    removeEventListener(type, listener) {
      if (type === 'change') {
        const index = mediaListeners.indexOf(listener);
        if (index >= 0) mediaListeners.splice(index, 1);
      }
    },
  };

  class IntersectionObserverStub {
    constructor(callback, options) {
      this.callback = callback;
      this.options = options;
      this.disconnected = false;
      this.observed = [];
      observers.push(this);
    }

    observe(target) {
      this.observed.push(target);
      if (intersectingOnObserve) {
        this.callback([{ isIntersecting: true, target }]);
      }
    }

    disconnect() {
      this.disconnected = true;
    }
  }

  const context = {
    document: {
      querySelector(selector) {
        if (selector === '.wedding-dj-video') {
          return hasContainer ? container : null;
        }
        if (selector === '.wedding-dj-image') return image;
        return null;
      },
      createElement(tagName) {
        const element = {
          tagName,
          attributes: {},
          children: [],
          setAttribute(name, value) {
            this.attributes[name] = value;
          },
          append(child) {
            this.children.push(child);
          },
          play,
        };
        createdElements.push(element);
        return element;
      },
    },
    window: {
      matchMedia(query) {
        return query === '(max-width: 768px)' ? mediaQuery : { matches: false };
      },
    },
  };

  if (withObserver) context.IntersectionObserver = IntersectionObserverStub;
  vm.runInContext(source, vm.createContext(context));

  return {
    container,
    image,
    observers,
    createdElements,
    mediaListeners,
    mediaQuery,
  };
}

describe('homepage Wedding DJ video loading', () => {
  it('resets scroll restoration to the top only on homepage reloads', () => {
    const script = $('head script')
      .toArray()
      .map((element) => $(element).text())
      .find((text) => text.includes('navigationEntry'));
    expect(script).toBeTruthy();

    const calls = [];
    const listeners = [];
    const context = {
      window: {
        performance: { getEntriesByType: () => [{ type: 'reload' }] },
        history: { scrollRestoration: 'auto' },
        scrollTo: (...args) => calls.push(args),
        addEventListener: (...args) => listeners.push(args),
      },
    };
    vm.runInContext(script, vm.createContext(context));
    expect(context.window.history.scrollRestoration).toBe('manual');
    expect(listeners).toHaveLength(1);
    expect(listeners[0][0]).toBe('pageshow');
    expect(listeners[0][2]).toEqual({ once: true });
    listeners[0][1]();
    expect(calls).toEqual([[0, 0]]);
    expect(context.window.history.scrollRestoration).toBe('auto');

    context.window.performance.getEntriesByType = () => [{ type: 'navigate' }];
    context.window.history.scrollRestoration = 'auto';
    calls.length = 0;
    listeners.length = 0;
    vm.runInContext(script, vm.createContext({ window: context.window }));
    expect(context.window.history.scrollRestoration).toBe('auto');
    expect(calls).toHaveLength(0);
    expect(listeners).toHaveLength(0);
  });

  it('observes the card with a generous root margin and only attaches on mobile intersection', () => {
    const page = loadWeddingVideo();

    expect(page.observers).toHaveLength(1);
    expect(page.observers[0].options).toEqual({ rootMargin: '100% 0px' });
    expect(page.observers[0].observed).toEqual([page.container]);
    expect(page.container.video).toBeNull();

    page.observers[0].callback([
      { isIntersecting: false, target: page.container },
    ]);
    expect(page.container.video).toBeNull();

    page.observers[0].callback([
      { isIntersecting: true, target: page.container },
    ]);
    expect(page.observers[0].disconnected).toBe(true);
    expect(page.container.video.tagName).toBe('video');
    expect(page.image.removed).toBe(true);
  });

  it('sets iOS autoplay properties and uses the canonical video host', () => {
    const page = loadWeddingVideo({ intersectingOnObserve: true });
    const video = page.container.video;

    expect(video).toMatchObject({
      muted: true,
      defaultMuted: true,
      playsInline: true,
      autoplay: true,
      loop: true,
      poster: '/images/dj-service-wedding.jpg',
    });
    expect(video.attributes).toEqual({ muted: '', playsinline: '' });
    expect(video.children[0]).toMatchObject({
      tagName: 'source',
      src: 'https://www.grooverooster.com/images/djmisha/wedding-dj.mp4',
      type: 'video/mp4',
    });
  });

  it('keeps the poster fallback if autoplay is rejected', async () => {
    const play = () => Promise.reject(new Error('Autoplay blocked'));
    const page = loadWeddingVideo({ intersectingOnObserve: true, play });

    await Promise.resolve();
    expect(page.container.video.poster).toBe('/images/dj-service-wedding.jpg');
  });

  it('does not attach video on desktop, including at the 768px boundary', () => {
    const desktopPage = loadWeddingVideo({ width: 769 });
    const boundaryPage = loadWeddingVideo({
      width: 768,
      intersectingOnObserve: true,
    });

    desktopPage.observers[0].callback([
      { isIntersecting: true, target: desktopPage.container },
    ]);
    expect(desktopPage.container.video).toBeNull();
    expect(desktopPage.createdElements).toHaveLength(0);
    expect(boundaryPage.container.video.tagName).toBe('video');
  });

  it('attaches if the card is already near when the viewport becomes mobile', () => {
    const page = loadWeddingVideo({ width: 769 });

    page.observers[0].callback([
      { isIntersecting: true, target: page.container },
    ]);
    expect(page.container.video).toBeNull();

    page.mediaQuery.matches = true;
    page.mediaListeners[0]({ matches: true });

    expect(page.container.video.tagName).toBe('video');
    expect(page.observers[0].disconnected).toBe(true);
    expect(page.mediaListeners).toHaveLength(0);
  });

  it('loads immediately on mobile when IntersectionObserver is unavailable', () => {
    const mobilePage = loadWeddingVideo({ withObserver: false });
    const desktopPage = loadWeddingVideo({
      width: 769,
      withObserver: false,
    });

    expect(mobilePage.container.video.tagName).toBe('video');
    expect(desktopPage.container.video).toBeNull();
  });

  it('does nothing if the Wedding DJ card is absent', () => {
    const page = loadWeddingVideo({ hasContainer: false });

    expect(page.observers).toHaveLength(0);
    expect(page.createdElements).toHaveLength(0);
  });
});
