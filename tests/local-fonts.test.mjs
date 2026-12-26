import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { load } from 'cheerio';
import { getSiteCssAsset } from './helpers/site-css.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(root, 'dist');

describe('locally hosted Poppins fonts', () => {
  it('uses the local font stylesheet and preloads Poppins on both pages', () => {
    ['/index.html', '/wedding-planning/index.html'].forEach((page) => {
      const html = fs.readFileSync(path.join(distDir, page), 'utf8');
      const $ = load(html);

      expect($('link[rel="stylesheet"][href="/css/fonts.css"]')).toHaveLength(
        1,
      );
      expect(
        $(
          'link[rel="preload"][as="font"][href="/fonts/poppins-200-latin.woff2"]',
        ),
      ).toHaveLength(1);
      expect(
        $(
          'link[rel="preload"][as="font"][href="/fonts/poppins-300-latin.woff2"]',
        ),
      ).toHaveLength(1);
      expect(
        $(
          'link[rel="preload"][as="font"][href="/fonts/poppins-400-latin.woff2"]',
        ),
      ).toHaveLength(1);
      expect(
        $('link[rel="preload"][as="font"][href^="/fonts/poppins-500"]'),
      ).toHaveLength(0);
      expect($('link[href^="https://fonts."]')).toHaveLength(0);
    });
  });

  it('ships only the Poppins weights currently requested by the site', () => {
    const css = fs.readFileSync(path.join(distDir, 'css/fonts.css'), 'utf8');
    const weights = [...css.matchAll(/font-weight:\s*(\d+)/g)].map(
      (match) => match[1],
    );

    expect(new Set(weights)).toEqual(new Set(['200', '300', '400']));
    expect(css.match(/font-display:\s*swap/g)).toHaveLength(6);
    const fontUrls = [...css.matchAll(/url\('([^']+\.woff2)'\)/g)].map(
      (match) => match[1],
    );

    expect(fontUrls.length).toBeGreaterThan(0);
    fontUrls.forEach((url) => {
      expect(fs.existsSync(path.join(distDir, url.slice(1)))).toBe(true);
    });
    expect(fs.existsSync(path.join(distDir, 'fonts/OFL.txt'))).toBe(true);
    expect(
      fs.existsSync(path.join(distDir, 'fonts/poppins-500-latin.woff2')),
    ).toBe(false);
    expect(
      fs.existsSync(path.join(distDir, 'fonts/poppins-500-latin-ext.woff2')),
    ).toBe(false);
  });

  it('defines metric-matched Poppins Fallback faces and uses them in the font stack', () => {
    const fontsCss = fs.readFileSync(path.join(distDir, 'css/fonts.css'), 'utf8');
    const { css: siteCss } = getSiteCssAsset(
      path.join(distDir, 'index.html'),
      distDir,
    );
    const homeHtml = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');

    for (const css of [fontsCss, siteCss, homeHtml]) {
      expect(css).toMatch(/font-family:\s*'?Poppins Fallback'?/);
      expect(css).toMatch(
        /local\('?Helvetica Neue'?\),\s*local\('?Helvetica'?\),\s*local\('?Arial'?\)/,
      );
      expect(css).toMatch(/size-adjust:\s*107\.64%/);
      expect(css).toMatch(/ascent-override:\s*97\.55%/);
      expect(css).toMatch(/descent-override:\s*32\.52%/);
      expect(css).toMatch(/line-gap-override:\s*9\.29%/);
      expect(css).toMatch(/size-adjust:\s*106\.67%/);
      expect(css).toMatch(/ascent-override:\s*98\.43%/);
      expect(css).toMatch(/descent-override:\s*32\.81%/);
      expect(css).toMatch(/line-gap-override:\s*9\.37%/);
      expect(css).toMatch(/font-weight:\s*400/);
      expect(css).toMatch(/size-adjust:\s*95\.5%/);
      expect(css).toMatch(/ascent-override:\s*109\.95%/);
      expect(css).toMatch(/descent-override:\s*36\.65%/);
      expect(css).toMatch(/line-gap-override:\s*10\.47%/);
    }

    expect(siteCss).toMatch(
      /--font-family:\s*['"]Poppins['"],\s*['"]Poppins Fallback['"],\s*Helvetica,\s*sans-serif/,
    );
    const pfCss = fs.readFileSync(
      path.join(distDir, 'wedding-planning/pf.css'),
      'utf8',
    );
    expect(pfCss).toMatch(
      /--pf-font:\s*['"]Poppins['"],\s*['"]Poppins Fallback['"],\s*Helvetica,\s*sans-serif/,
    );
    expect(homeHtml).toContain("font-family: 'Poppins'");
    expect(homeHtml).toContain('font-display: swap');
    expect(homeHtml).toContain('/fonts/poppins-200-latin.woff2');
    expect(homeHtml).toContain('/fonts/poppins-300-latin.woff2');
    expect(homeHtml).toContain('/fonts/poppins-400-latin.woff2');
  });
});
