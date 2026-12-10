import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import { load } from 'cheerio';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const homepage = fs.readFileSync(path.join(root, 'dist/index.html'), 'utf8');

function runAnalyticsScripts(hostname) {
  const $ = load(homepage);
  const scripts = $('script:not([src])')
    .toArray()
    .map((script) => $(script).text())
    .filter((script) => script.includes('window.location.hostname'));
  const dom = new JSDOM('<script></script>', {
    url: `https://${hostname}/`,
    runScripts: 'outside-only',
  });

  for (const script of scripts) {
    dom.window.eval(script);
  }

  return dom;
}

describe('third-party analytics scripts', () => {
  it.each(['djmisha.com', 'www.djmisha.com'])(
    'loads analytics on %s',
    (hostname) => {
      const { window } = runAnalyticsScripts(hostname);
      const scriptUrls = [...window.document.scripts].map(
        (script) => script.src,
      );

      expect(scriptUrls).toContain(
        'https://www.googletagmanager.com/gtag/js?id=G-M975WKDBMZ',
      );
      expect(scriptUrls).toContain('https://us.i.posthog.com/static/array.js');
      expect(window.dataLayer).toHaveLength(2);
      expect(window.posthog).toBeDefined();
    },
  );

  it.each(['localhost', 'preview.djmisha.com'])(
    'does not load analytics on %s',
    (hostname) => {
      const { window } = runAnalyticsScripts(hostname);
      const scriptUrls = [...window.document.scripts].map(
        (script) => script.src,
      );

      expect(scriptUrls).not.toContain(
        'https://www.googletagmanager.com/gtag/js?id=G-M975WKDBMZ',
      );
      expect(scriptUrls).not.toContain(
        'https://us.i.posthog.com/static/array.js',
      );
      expect(window.dataLayer).toBeUndefined();
      expect(window.posthog).toBeUndefined();
    },
  );
});
