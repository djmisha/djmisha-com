import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const htaccess = fs.readFileSync(path.join(root, 'public/.htaccess'), 'utf8');
const redirects = [
  ...htaccess.matchAll(/^RedirectMatch 301 (\S+) (\S+)$/gm),
].map(([, pattern, target]) => ({
  regex: new RegExp(pattern),
  pattern,
  target,
}));

function redirectFor(pathname) {
  return redirects.find(({ regex }) => regex.test(pathname))?.target;
}

describe('legacy Apache redirects', () => {
  it('uses anchored patterns and destinations without doubled path separators', () => {
    expect(htaccess).not.toMatch(/^Redirect 301 /m);
    expect(redirects.length).toBeGreaterThan(0);

    for (const { pattern, target } of redirects) {
      expect(pattern).toMatch(/^\^\/.*\$$/);
      const targetPath = target.startsWith('https://')
        ? new URL(target).pathname
        : target;
      expect(targetPath).not.toContain('//');
    }
  });

  it('redirects existing legacy URLs with or without a trailing slash', () => {
    const cases = [
      ['/tag/house-music/', 'https://djmisha.com/'],
      ['/tag/house-music', 'https://djmisha.com/'],
      ['/photogallery/', 'https://djmisha.com/'],
      [
        '/your-wedding-your-music-how-i-spin-a-dj-set-tailored-to-your-vision/',
        'https://djmisha.com/blog/your-wedding-your-music-how-i-spin-a-dj-set-tailored-to-your-vision/',
      ],
      ['/about-dj-misha/', 'https://djmisha.com/about/'],
      [
        '/archive/wedding-dj-in-san-diego/',
        'https://djmisha.com/services/wedding-dj-in-san-diego/',
      ],
      [
        '/archive/wedding-dj-in-san-diego',
        'https://djmisha.com/services/wedding-dj-in-san-diego/',
      ],
      ['/tag/san-diego-dj-services/', 'https://djmisha.com/services/'],
    ];

    for (const [pathname, target] of cases) {
      expect(redirectFor(pathname)).toBe(target);
    }
  });

  it('redirects unmatched legacy categories, tags, and feeds to the homepage', () => {
    for (const pathname of [
      '/tag/unlisted/',
      '/category/',
      '/category/blog/',
      '/category/news/',
      '/feed/',
      '/comments/feed/',
    ]) {
      expect(redirectFor(pathname)).toBe('https://djmisha.com/');
    }
  });

  it('does not redirect arbitrary suffixes of moved pages', () => {
    expect(redirectFor('/about-dj-misha/extra')).toBeUndefined();
  });
});
