import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

describe('retired archive wedding page', () => {
  it('is no longer built and 301s to the production wedding page', () => {
    expect(
      fs.existsSync(
        path.join(root, 'dist/archive/wedding-dj-in-san-diego/index.html'),
      ),
    ).toBe(false);
    expect(fs.existsSync(path.join(root, 'dist/archive'))).toBe(false);

    const htaccess = fs.readFileSync(path.join(root, 'public/.htaccess'), 'utf8');
    expect(htaccess).toContain(
      'RedirectMatch 301 ^/archive/wedding-dj-in-san-diego/?$ https://djmisha.com/services/wedding-dj-in-san-diego/',
    );

    const sitemap = fs.readFileSync(path.join(root, 'dist/sitemap.xml'), 'utf8');
    expect(sitemap).not.toContain('/archive/wedding-dj-in-san-diego/');
  });
});
