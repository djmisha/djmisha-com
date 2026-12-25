import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { load } from 'cheerio';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(root, 'dist');
const html = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
const $ = load(html);

function normalizeText(text) {
  return text.replace(/\s+/g, ' ').trim();
}

function htmlFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const filePath = path.join(dir, entry.name);
    if (entry.isDirectory()) return htmlFiles(filePath);
    return entry.isFile() && entry.name.endsWith('.html') ? [filePath] : [];
  });
}

function pageCss() {
  const linkedCss = $('link[rel="stylesheet"]')
    .map((_, link) => $(link).attr('href'))
    .get()
    .filter((href) => href?.startsWith('/_astro/') && href.endsWith('.css'))
    .map((href) => fs.readFileSync(path.join(distDir, href.slice(1)), 'utf8'))
    .join('');
  const inlineCss = $('style')
    .map((_, el) => $(el).text())
    .get()
    .join('');
  return `${linkedCss}${inlineCss}`;
}

describe('homepage visual eyebrows', () => {
  it('adds TAILORED SOUND above the services h2 and keeps heading copy verbatim', () => {
    const section = $('#services');
    const headingWrap = section.find('.section-heading').first();
    const heading = section.find('h2').first();

    expect(normalizeText(headingWrap.find('.section-heading__eyebrow').text())).toBe(
      'TAILORED SOUND',
    );
    expect(heading).toHaveLength(1);
    expect(heading.prop('tagName')).toBe('H2');
    expect(section.find('h3.section-heading__title')).toHaveLength(0);
    expect(
      normalizeText(heading.clone().children().remove().end().text()),
    ).toBe('Professional DJ Services');
    expect(normalizeText(heading.find('.services-subhead').text())).toBe(
      'for Weddings, Corporate Events & Private Parties',
    );
    expect(headingWrap.find('hr.section-heading__rule')).toHaveLength(1);
    expect(heading.next('hr.section-heading__rule')).toHaveLength(1);
  });

  it('adds IN ACTION above Watch Videos and keeps the heading as h3', () => {
    const heading = $('#four h3')
      .filter((_, el) => normalizeText($(el).text()) === 'Watch Videos')
      .first();
    const wrap = heading.closest('.section-heading');

    expect(heading).toHaveLength(1);
    expect(heading.prop('tagName')).toBe('H3');
    expect($('#four h2').filter((_, el) => normalizeText($(el).text()) === 'Watch Videos')).toHaveLength(
      0,
    );
    expect(normalizeText(wrap.find('.section-heading__eyebrow').text())).toBe(
      'IN ACTION',
    );
    expect(wrap.find('hr.section-heading__rule')).toHaveLength(1);
    expect(heading.next('hr.section-heading__rule')).toHaveLength(1);
  });

  it('adds GUIDES & INSIGHTS above the blog strip and keeps the heading as h3', () => {
    const heading = $('#four h3')
      .filter(
        (_, el) =>
          normalizeText($(el).text()) === "Latest From DJ Misha's Blog",
      )
      .first();
    const wrap = heading.closest('.section-heading');

    expect(heading).toHaveLength(1);
    expect(heading.prop('tagName')).toBe('H3');
    expect(
      $('#four h2').filter(
        (_, el) =>
          normalizeText($(el).text()) === "Latest From DJ Misha's Blog",
      ),
    ).toHaveLength(0);
    expect(normalizeText(wrap.find('.section-heading__eyebrow').text())).toBe(
      'GUIDES & INSIGHTS',
    );
    expect(wrap.find('hr.section-heading__rule')).toHaveLength(1);
    expect(heading.next('hr.section-heading__rule')).toHaveLength(1);
  });

  it('matches the shared eyebrow typography and 4em by 3px accent rule', () => {
    const css = pageCss();
    expect(css).toMatch(
      /\.section-heading__eyebrow(?:\[[^\]]+\])?\{[^}]*font-size:\s*0?\.8rem/,
    );
    expect(css).toMatch(
      /\.section-heading__eyebrow(?:\[[^\]]+\])?\{[^}]*font-weight:\s*500/,
    );
    expect(css).toMatch(
      /\.section-heading__eyebrow(?:\[[^\]]+\])?\{[^}]*letter-spacing:\s*0?\.18em/,
    );
    expect(css).toMatch(
      /\.section-heading__eyebrow(?:\[[^\]]+\])?\{[^}]*text-transform:\s*uppercase/,
    );
    expect(css).toMatch(
      /\.section-heading__eyebrow(?:\[[^\]]+\])?\{[^}]*color:\s*(?:var\(--color-accent\)|#ff2d8a)/,
    );
    expect(css).toMatch(
      /\.section-heading__rule(?:\[[^\]]+\])?\{[^}]*width:\s*4em/,
    );
    expect(css).toMatch(
      /\.section-heading__rule(?:\[[^\]]+\])?\{[^}]*height:\s*3px/,
    );
    expect(css).toMatch(
      /\.section-heading__rule(?:\[[^\]]+\])?\{[^}]*background:\s*(?:var\(--color-accent\)|#ff2d8a)/,
    );
  });
});

describe('Footer HTML comments', () => {
  it('leaves zero <!-- Footer comments in built HTML', () => {
    const files = htmlFiles(distDir);
    expect(files.length).toBeGreaterThan(0);

    const leftovers = files.flatMap((filePath) => {
      const contents = fs.readFileSync(filePath, 'utf8');
      return /<!--\s*Footer/.test(contents)
        ? [path.relative(distDir, filePath)]
        : [];
    });

    expect(leftovers).toEqual([]);
  });
});
