import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { load } from 'cheerio';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distPage = path.join(root, 'dist/client/event/index.html');

function read(rel) {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

describe('client event proposal page', () => {
  it('builds a noindex standalone shell with locked footer copy and fonts', () => {
    const html = fs.readFileSync(distPage, 'utf8');
    const $ = load(html);

    expect($('meta[name="robots"]').attr('content')).toBe('noindex, nofollow');
    expect($('main')).toHaveLength(1);
    expect($('[data-ce-pass]')).toHaveLength(1);
    expect($('#ce-phase2-slot[data-phase2-slot]')).toHaveLength(1);
    expect($('[data-ce-preview]')).toHaveLength(1);
    expect(html).toContain('/images/djmisha-chat.webp');
    expect(html).toContain('DJ Misha');
    expect(html).not.toContain('— DJ Misha');
    expect(html).toContain('(619) 786-2664');
    expect(html).toContain('sms:+16197862664');
    expect(html).toContain('Tap to text me');
    expect(html).toContain('Share this');
    expect($('[data-ce-primary]').text()).toBe(
      "Sounds good — let's move forward",
    );
    expect($('link[rel="preload"][href="/fonts/poppins-200-latin.woff2"]')).toHaveLength(
      1,
    );
    expect(html).toContain("font-family: 'Poppins Fallback'");
    expect(html).not.toMatch(/font-weight:\s*(500|600|700|bold)/);

    const cssHref = $('link[rel="stylesheet"][href^="/_astro/"]')
      .attr('href')
      ?.slice(1);
    const css = fs.readFileSync(path.join(root, 'dist', cssHref), 'utf8');
    expect(css).toMatch(/\[hidden\][^{]*\{[^}]*display:\s*none\s*!important/);
    expect($('meta[name="viewport"]').attr('content')).toBe(
      'width=device-width, initial-scale=1',
    );
    expect($('meta[name="viewport"]').attr('content')).not.toMatch(
      /maximum-scale|user-scalable\s*=\s*(no|0)/i,
    );
    expect(css).toMatch(
      /\.ce-note(?:\[[^\]]+\])? textarea(?:\[[^\]]+\])?\{[^}]*font-size:16px/,
    );
    expect(css).toContain('.ce-page textarea,.ce-page input,.ce-page select{font-size:16px}');
  });

  it('keeps feature scripts free of innerHTML and live PHP calls in demo mode', () => {
    const scripts = [
      'src/scripts/client-event/app.js',
      'src/scripts/client-event/render.js',
      'src/scripts/client-event/dom.js',
      'src/scripts/client-event/demo.js',
      'src/scripts/client-event/catalog.js',
      'src/scripts/client-event/confetti.js',
    ]
      .map(read)
      .join('\n');

    expect(scripts).not.toMatch(/innerHTML/);
    expect(read('src/scripts/client-event/app.js')).toContain('parseDemoMode');
    expect(read('src/scripts/client-event/app.js')).toContain(
      "if (!state.demo)",
    );
    expect(read('src/scripts/client-event/confetti.js')).toContain(
      "import('canvas-confetti')",
    );
    expect(read('src/scripts/client-event/confetti.js')).toContain(
      'disableForReducedMotion: true',
    );
    expect(read('src/data/client-event-catalog.json')).toContain('#ff2d8a');
    expect(read('src/scripts/client-event/confetti.js')).toContain(
      'CLIENT_EVENT_CATALOG.confirm_confetti.colors',
    );
  });

  it('rewrites pretty client-event URLs and keeps the PHP catalog readable', () => {
    const htaccess = read('public/.htaccess');
    expect(htaccess).toContain(
      'RewriteRule ^client/event/[a-z0-9-]+/?$ /client/event/index.html [L,E=CE_NOINDEX:1]',
    );
    expect(htaccess).toContain('CGIPassAuth On');
    expect(htaccess).toContain('RewriteCond %{HTTP:Authorization} ^(.*)');
    expect(htaccess).toContain(
      'RewriteRule ^php/admin-client-event\\.php$ - [E=HTTP_AUTHORIZATION:%1]',
    );
    expect(htaccess).toContain(
      'Header set X-Robots-Tag "noindex, nofollow" env=CE_NOINDEX',
    );
    expect(htaccess).toContain(
      'Header always set X-Robots-Tag "noindex, nofollow" env=REDIRECT_CE_NOINDEX',
    );
    expect(read('public/_redirects')).toContain(
      '/client/event/*  /client/event/index.html  200',
    );
    expect(
      fs.existsSync(path.join(root, 'php/client-event-catalog.json')),
    ).toBe(true);
  });
});
