import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as cheerio from 'cheerio';
import { describe, expect, it } from 'vitest';
import { PNG } from 'pngjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function read(rel) {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

describe('wedding planning link previews and slug routing', () => {
  it('adds absolute Open Graph and Twitter tags on the planning page', () => {
    const source = read('src/pages/wedding-planning/index.astro');
    const $ = cheerio.load(source);
    expect($('meta[property="og:title"]').attr('content')).toBe(
      'Tell DJ Misha about your wedding',
    );
    expect($('meta[name="twitter:title"]').attr('content')).toBe(
      'Tell DJ Misha about your wedding',
    );
    expect($('meta[property="og:description"]').attr('content')).toBe(
      'A few quick questions so the creative call is all about your night.',
    );
    expect($('meta[property="og:description"]').attr('content')).not.toMatch(
      /unforgettable|seamless|curated/i,
    );
    expect($('meta[property="og:image"]').attr('content')).toBe(
      'https://djmisha.com/images/wedding-planning-preview.png',
    );
    expect($('meta[name="twitter:image"]').attr('content')).toBe(
      'https://djmisha.com/images/wedding-planning-preview.png',
    );
    expect($('meta[property="og:url"]').attr('content')).toBe(
      'https://djmisha.com/wedding-planning/',
    );
    expect($('meta[property="og:type"]').attr('content')).toBe('website');
    expect($('meta[property="og:site_name"]').attr('content')).toBe('DJ Misha');
    expect($('meta[name="twitter:card"]').attr('content')).toBe(
      'summary_large_image',
    );
    expect(source).not.toContain('wedding-planning-preview.png" alt=');
    expect($('img[src*="wedding-planning-preview"]')).toHaveLength(0);
  });

  it('commits a square 1200 PNG preview rendered from the favicon', () => {
    const pngPath = path.join(
      root,
      'public/images/wedding-planning-preview.png',
    );
    const png = PNG.sync.read(fs.readFileSync(pngPath));
    expect(png.width).toBe(1200);
    expect(png.height).toBe(1200);
    expect(fs.statSync(pngPath).size).toBeLessThan(200_000);
  });

  it('rewrites only valid wedding-planning slugs and leaves assets alone', () => {
    const htaccess = read('public/.htaccess');
    expect(htaccess).toContain(
      'RewriteCond %{REQUEST_URI} ^/wedding-planning/[a-z0-9]+(?:-[a-z0-9]+)*/?$',
    );
    expect(htaccess).toContain(
      'RewriteCond %{REQUEST_URI} ^/wedding-planning/[^/]{1,40}/?$',
    );
    expect(htaccess).toContain(
      'RewriteRule ^wedding-planning/[a-z0-9-]+/?$ /wedding-planning/index.html [L]',
    );
    expect(htaccess).not.toMatch(
      /RewriteRule \^wedding-planning\/.*\[R/,
    );

    const slugRule =
      /^\/wedding-planning\/([a-z0-9]+(?:-[a-z0-9]+)*)\/?$/;
    const lengthRule = /^\/wedding-planning\/[^/]{1,40}\/?$/;
    const matches = (pathname) =>
      slugRule.test(pathname) && lengthRule.test(pathname);

    expect(matches('/wedding-planning/morgan-manini')).toBe(true);
    expect(matches('/wedding-planning/morgan-manini/')).toBe(true);
    expect(matches('/wedding-planning/madonna')).toBe(true);
    expect(matches('/wedding-planning/')).toBe(false);
    expect(matches('/wedding-planning')).toBe(false);
    expect(matches('/wedding-planning/pf.js')).toBe(false);
    expect(matches('/wedding-planning/pf.css')).toBe(false);
    expect(matches('/wedding-planning/index.html')).toBe(false);
    expect(matches('/wedding-planning/Morgan-Manini')).toBe(false);
    expect(matches('/wedding-planning/-morgan')).toBe(false);
    expect(matches(`/wedding-planning/${'a'.repeat(41)}`)).toBe(false);

    expect(read('public/_redirects')).toContain(
      '/wedding-planning/:slug  /wedding-planning/index.html  200',
    );
  });
});
