import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as cheerio from 'cheerio';
import { describe, expect, it } from 'vitest';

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
    expect($('meta[property="og:image"]').attr('content')).toBe(
      'https://djmisha.com/images/Best-San-Diego-DJ-djmisha.com-12.jpg',
    );
    expect($('meta[name="twitter:image"]').attr('content')).toBe(
      'https://djmisha.com/images/Best-San-Diego-DJ-djmisha.com-12.jpg',
    );
    expect($('meta[property="og:url"]').attr('content')).toBe(
      'https://djmisha.com/wedding-planning/',
    );
    expect($('meta[property="og:type"]').attr('content')).toBe('website');
    expect($('meta[property="og:site_name"]').attr('content')).toBe('DJ Misha');
    expect($('meta[name="twitter:card"]').attr('content')).toBe(
      'summary_large_image',
    );
    expect($('meta[property="og:description"]').attr('content')).toBe(
      'A few quick questions so our creative call is all about your night.',
    );
    expect($('meta[name="twitter:description"]').attr('content')).toBe(
      'A few quick questions so our creative call is all about your night.',
    );
    expect($('meta[property="og:image:width"]')).toHaveLength(0);
    expect($('meta[property="og:image:height"]')).toHaveLength(0);
    expect($('meta[property="og:image:alt"]')).toHaveLength(0);
    expect(source).not.toContain('wedding-planning-preview.png');
  });

  it('does not keep the retired turntable preview PNG', () => {
    expect(
      fs.existsSync(
        path.join(root, 'public/images/wedding-planning-preview.png'),
      ),
    ).toBe(false);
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
