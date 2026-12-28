import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as cheerio from 'cheerio';
import { describe, expect, it } from 'vitest';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

describe('sitemap output', () => {
  it('uses 19 content URLs without ignored sitemap metadata', () => {
    const xml = fs.readFileSync(path.join(root, 'dist/sitemap.xml'), 'utf8');

    expect((xml.match(/<url>/g) ?? []).length).toBe(19);
    expect(xml).not.toContain('https://djmisha.com/sitemap/');
    expect(xml).not.toContain('/client/');
    expect(xml).not.toContain('<changefreq>');
    expect(xml).not.toContain('<priority>');

    expect(xml.match(/<lastmod><!\[CDATA\[([^\]]+)/g)?.length).toBe(19);
  });

  it('keeps the HTML sitemap available with a noindex,follow robots directive', () => {
    const html = fs.readFileSync(
      path.join(root, 'dist/sitemap/index.html'),
      'utf8',
    );
    const $ = cheerio.load(html);

    expect($('meta[name="robots"]').attr('content')).toBe('noindex,follow');
    expect($('a[href="/about/"]').length).toBeGreaterThan(0);
  });
});
