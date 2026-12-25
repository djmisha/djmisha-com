import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { load } from 'cheerio';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(
  path.join(
    root,
    'dist/blog/the-art-of-taking-requests-a-djs-perspective/index.html',
  ),
  'utf8',
);
const $ = load(html);
const socialImage = 'https://djmisha.com/images/blog/taking-requests.webp';

function schemas() {
  return $('script[type="application/ld+json"]')
    .map((_, el) => JSON.parse($(el).text()))
    .get()
    .flat();
}

describe('taking requests blog page social image', () => {
  it('uses the blog card image for OG, Twitter, and JSON-LD', () => {
    expect($('meta[property="og:image"]').attr('content')).toBe(socialImage);
    expect($('meta[name="twitter:image"]').attr('content')).toBe(socialImage);

    const article = schemas().find((schema) => schema['@type'] === 'Article');
    expect(article.image.url).toBe(socialImage);
    expect(html).not.toContain('6.18.37');
    expect(html).toContain('/images/Screenshot-2024-09-14-at-6.15.51-AM.png');
  });
});
