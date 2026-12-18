import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { load } from 'cheerio';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(root, 'dist');
const videoOrigin = 'https://images.grooverooster.com';
const layoutPages = [
  'index.html',
  'about/index.html',
  'dj-saxophone/index.html',
];

function walk(dir) {
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...walk(fullPath));
    else files.push(fullPath);
  }
  return files;
}

describe('Cloudflare R2 video host', () => {
  it('preconnects shared layouts to the R2 video origin', () => {
    for (const page of layoutPages) {
      const $ = load(fs.readFileSync(path.join(distDir, page), 'utf8'));
      const preconnects = $('link[rel="preconnect"]')
        .map((_, element) => $(element).attr('href'))
        .get();

      expect(preconnects, page).toEqual([videoOrigin]);

      const hints = $(
        'link[rel="preconnect"], link[rel="dns-prefetch"], link[rel="preload"]',
      )
        .map((_, element) => $(element).attr('href') || '')
        .get();

      for (const href of hints) {
        expect(href, page).not.toMatch(
          /^https:\/\/(www\.)?grooverooster\.com\/?$/,
        );
      }
    }
  });

  it('ships homepage videos from the R2 videos prefix', () => {
    const built = walk(distDir)
      .filter((file) => /\.(html|js|mjs|css)$/.test(file))
      .map((file) => fs.readFileSync(file, 'utf8'))
      .join('\n');

    expect(built).toContain(`${videoOrigin}/videos/`);
    expect(built).toContain(`${videoOrigin}/videos/wedding-dj.mp4`);
    expect(built).not.toContain('grooverooster.com/images/djmisha/');
    expect(built).not.toMatch(/https:\/\/(www\.)?grooverooster\.com/);
  });
});
