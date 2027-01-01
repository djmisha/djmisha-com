import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { load } from 'cheerio';
import { describe, expect, it } from 'vitest';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distPage = path.join(root, 'dist/client/event/index.html');

describe('client event proposal link previews', () => {
  it('adds static Open Graph and Twitter tags while keeping noindex', () => {
    const html = fs.readFileSync(distPage, 'utf8');
    const $ = load(html);

    expect($('meta[name="robots"]').attr('content')).toBe('noindex, nofollow');
    expect($('meta[property="og:title"]').attr('content')).toBe(
      'Review your proposal from DJ Misha',
    );
    expect($('meta[name="twitter:title"]').attr('content')).toBe(
      'Review your proposal from DJ Misha',
    );
    expect($('meta[property="og:description"]').attr('content')).toBe(
      "Take a look, and approve it when you're ready to lock in your date.",
    );
    expect($('meta[name="twitter:description"]').attr('content')).toBe(
      "Take a look, and approve it when you're ready to lock in your date.",
    );
    expect($('meta[property="og:image"]').attr('content')).toBe(
      'https://djmisha.com/images/Best-San-Diego-DJ-djmisha.com-12.jpg',
    );
    expect($('meta[name="twitter:image"]').attr('content')).toBe(
      'https://djmisha.com/images/Best-San-Diego-DJ-djmisha.com-12.jpg',
    );
    expect($('meta[name="twitter:card"]').attr('content')).toBe(
      'summary_large_image',
    );
    expect($('meta[property="og:type"]').attr('content')).toBe('website');
    expect($('meta[property="og:site_name"]').attr('content')).toBe('DJ Misha');
    expect($('meta[property="og:url"]').attr('content')).toBe(
      'https://djmisha.com/client/event/',
    );
    expect($('meta[property="og:title"]')).toHaveLength(1);
    expect($('meta[name="twitter:title"]')).toHaveLength(1);
    expect($('meta[property="og:description"]')).toHaveLength(1);
    expect($('meta[name="twitter:description"]')).toHaveLength(1);
    expect($('meta[property="og:image"]')).toHaveLength(1);
    expect($('meta[name="twitter:image"]')).toHaveLength(1);
  });
});
