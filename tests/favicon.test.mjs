import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { load } from 'cheerio';
import { PNG } from 'pngjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function md5(filePath) {
  return crypto.createHash('md5').update(fs.readFileSync(filePath)).digest('hex');
}

function pngSize(filePath) {
  const png = PNG.sync.read(fs.readFileSync(filePath));
  return { width: png.width, height: png.height };
}

describe('site-wide favicon', () => {
  it('ships the approved v6 Option 2 SVG and square PNG fallbacks', () => {
    const svgPath = path.join(root, 'public/favicon.svg');
    const svg = fs.readFileSync(svgPath);
    expect(svg.length).toBe(1163);
    expect(md5(svgPath)).toBe('c6cddcc0c1bbfe8a2bdeb75a21157cdb');
    expect(svg.toString('utf8')).toContain('viewBox="0 0 64 64"');
    expect(svg.toString('utf8')).toContain('fill="#1c1d26"');
    expect(svg.toString('utf8')).toContain('fill="#ff2d8a"');
    expect(svg.toString('utf8')).toContain('fill="#3a3d50"');
    expect(svg.toString('utf8')).toContain(
      'DJ Misha favicon v6 option 2: clean turntable, brightened disc, raised tonearm',
    );

    expect(pngSize(path.join(root, 'public/favicon-32x32.png'))).toEqual({
      width: 32,
      height: 32,
    });
    expect(pngSize(path.join(root, 'public/apple-touch-icon.png'))).toEqual({
      width: 180,
      height: 180,
    });
    expect(fs.existsSync(path.join(root, 'public/favicon.ico'))).toBe(true);
    expect(fs.existsSync(path.join(root, 'public/images/logo-djmisha-150x150.png'))).toBe(
      true,
    );
    expect(fs.existsSync(path.join(root, 'public/images/logo-djmisha-200x200.png'))).toBe(
      false,
    );
  });

  it('replaces only the BaseLayout favicon link tags', () => {
    const layout = fs.readFileSync(
      path.join(root, 'src/layouts/BaseLayout.astro'),
      'utf8',
    );
    expect(layout).toContain(
      '<link rel="icon" href="/favicon.svg" type="image/svg+xml" />',
    );
    expect(layout).toContain(
      '<link rel="icon" href="/favicon-32x32.png" type="image/png" sizes="32x32" />',
    );
    expect(layout).toContain(
      '<link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180" />',
    );
    expect(layout).not.toContain('/images/logo-djmisha-150x150.png');
    expect(layout).not.toContain('/images/logo-djmisha-200x200.png');
  });

  it('emits the new favicon links on built pages', () => {
    const html = fs.readFileSync(path.join(root, 'dist/index.html'), 'utf8');
    const $ = load(html);
    expect($('link[rel="icon"][href="/favicon.svg"]').attr('type')).toBe(
      'image/svg+xml',
    );
    expect($('link[rel="icon"][href="/favicon-32x32.png"]').attr('sizes')).toBe(
      '32x32',
    );
    expect($('link[rel="apple-touch-icon"]').attr('href')).toBe(
      '/apple-touch-icon.png',
    );
    expect(
      $('link[rel="icon"][href="/images/logo-djmisha-150x150.png"]').length,
    ).toBe(0);
    expect(
      $('link[rel="icon"][href="/images/logo-djmisha-200x200.png"]').length,
    ).toBe(0);
    expect(
      $('link[rel="apple-touch-icon"][href="/images/logo-djmisha-200x200.png"]')
        .length,
    ).toBe(0);
  });
});
