import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { load } from 'cheerio';
import { YEARS_OF_EXPERIENCE } from '../src/data/config.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pagePath = path.join(
  root,
  'dist/blog/crafting-the-perfect-toast-dj-tips-for-a-memorable-wedding-speech/index.html',
);
const html = fs.readFileSync(pagePath, 'utf8');
const $ = load(html);

const title = 'Wedding Toast & Microphone Tips - DJ Misha';
const description =
  'Practical wedding toast tips from DJ Misha: how long to speak, how to hold the microphone, what to avoid, and how to deliver a speech guests love.';
const canonicalUrl =
  'https://djmisha.com/blog/crafting-the-perfect-toast-dj-tips-for-a-memorable-wedding-speech/';
const headline =
  'Crafting the Perfect Toast: DJ Tips for a Memorable Wedding Speech';
const ogImage = 'https://djmisha.com/images/blog/wedding-toast.webp';
const datePublished = '2025-02-19T14:51:58-08:00';
const bannedWords = ['unforgettable', 'seamless', 'curated'];

function normalizeText(text) {
  return text.replace(/\s+/g, ' ').trim();
}

function schemas() {
  return $('script[type="application/ld+json"]')
    .map((_, el) => JSON.parse($(el).text()))
    .get()
    .flat();
}

describe('polished toast guide', () => {
  it('uses the approved title, 146-character description, canonical URL, and article Open Graph type', () => {
    expect($('title').text()).toBe(title);
    expect(title).toHaveLength(42);
    expect($('meta[name="description"]').attr('content')).toBe(description);
    expect(description).toHaveLength(146);
    expect($('link[rel="canonical"]').attr('href')).toBe(canonicalUrl);
    expect($('meta[property="og:title"]').attr('content')).toBe(title);
    expect($('meta[property="og:description"]').attr('content')).toBe(
      description,
    );
    expect($('meta[property="og:url"]').attr('content')).toBe(canonicalUrl);
    expect($('meta[property="og:type"]').attr('content')).toBe('article');
    expect($('meta[property="og:image"]').attr('content')).toBe(ogImage);
    expect($('meta[name="twitter:title"]').attr('content')).toBe(title);
    expect($('meta[name="twitter:image"]').attr('content')).toBe(ogImage);
    expect($('h1')).toHaveLength(1);
    expect($('h1').text()).toBe(headline);
    expect($('.hero-headline p').text()).toBe('Wedding Guide');
    expect($('#footer')).toHaveLength(1);
    expect($('#footer').hasClass('trust-footer')).toBe(false);
  });

  it('stacks the landing sections, keeps all four H2s, and keeps San Diego out of H2 and H3', () => {
    expect($('#intro')).toHaveLength(1);
    expect($('#great-toast')).toHaveLength(1);
    expect($('#toast-photo')).toHaveLength(1);
    expect($('#delivery')).toHaveLength(1);
    expect($('#microphone')).toHaveLength(1);
    expect($('#things-to-avoid')).toHaveLength(1);

    expect(normalizeText($('#intro').text())).toContain(
      `After ${YEARS_OF_EXPERIENCE} years as a San Diego wedding DJ`,
    );
    expect(
      fs.readFileSync(
        path.join(
          root,
          'src/pages/blog/crafting-the-perfect-toast-dj-tips-for-a-memorable-wedding-speech/index.astro',
        ),
        'utf8',
      ),
    ).toContain('YEARS_OF_EXPERIENCE');

    const sectionHeadings = $('main h2.section-heading__title')
      .map((_, el) => normalizeText($(el).text()))
      .get();
    expect(sectionHeadings).toEqual([
      'What Makes a Great Wedding Toast',
      'Delivery That Lands',
      'Microphone Technique (The Part Everyone Forgets)',
      'Things to Avoid',
    ]);
    expect($('#things-to-avoid h2').text()).toBe('Things to Avoid');
    expect($('#microphone h3').text()).not.toMatch(/Things to Avoid/);
    expect($('h3').filter((_, el) => $(el).text() === 'Things to Avoid')).toHaveLength(
      0,
    );

    $('h2, h3').each((_, el) => {
      expect(normalizeText($(el).text())).not.toMatch(/San Diego/);
    });

    bannedWords.forEach((word) => {
      expect($('main').text().toLowerCase()).not.toContain(word);
    });
  });

  it('publishes BlogPosting and BreadcrumbList with DJ Misha as author and full image URLs', () => {
    const all = schemas();
    const posting = all.find((schema) => schema['@type'] === 'BlogPosting');
    const breadcrumbs = all.find(
      (schema) => schema['@type'] === 'BreadcrumbList',
    );
    const organization = all.find(
      (schema) => schema['@type'] === 'Organization',
    );
    const person = all.find((schema) => schema['@type'] === 'Person');

    expect(posting).toMatchObject({
      headline,
      datePublished,
      dateModified: '2026-12-24',
      description,
      author: { '@id': '#Person', name: 'DJ Misha' },
      publisher: { '@id': '#Organization' },
    });
    expect(posting.author.name).not.toBe('admin');
    expect(JSON.stringify(posting.author)).not.toMatch(/admin/);
    expect(posting.image.url).toBe(ogImage);
    expect(posting.image.url).toMatch(/^https:\/\/djmisha\.com\//);
    expect(organization.logo.url).toMatch(/^https:\/\/djmisha\.com\//);
    expect(person['@id']).toBe('#Person');
    expect(person.name).toBe('DJ Misha');
    expect(posting.description).not.toMatch(/\[…\]|maid of…|&apos;/);
    expect(JSON.stringify(posting)).not.toMatch(/&apos;/);
    expect(all.some((schema) => schema['@type'] === 'Article')).toBe(false);

    expect(
      breadcrumbs.itemListElement.map((item) => [
        item.position,
        item.name,
        item.item,
      ]),
    ).toEqual([
      [1, 'Home', 'https://djmisha.com/'],
      [2, 'Blog', 'https://djmisha.com/blog/'],
      [3, headline, canonicalUrl],
    ]);
  });

  it('keeps the wedding DJ link followed, uses descriptive photo alt, and mounts the standard form CTA', () => {
    const weddingLink = $(
      'main a[href="/services/wedding-dj-in-san-diego/"]',
    );
    expect(weddingLink).toHaveLength(1);
    expect(normalizeText(weddingLink.text())).toBe('San Diego wedding DJ');
    expect(weddingLink.attr('rel') || '').not.toMatch(/nofollow/);

    const images = $('main img');
    expect(images.length).toBeGreaterThan(0);
    images.each((_, el) => {
      const alt = $(el).attr('alt') || '';
      expect(alt.trim().length).toBeGreaterThan(0);
    });
    expect($('#toast-photo img').attr('src')).toBe(
      '/images/blog/wedding-toast.webp',
    );
    expect($('#toast-photo img').attr('alt')).toBe(
      'Maid of honor giving a wedding toast into a microphone at the head table',
    );
    expect(html).not.toMatch(/alt=""/);

    expect($('.call-to-action h2').text()).toBe(
      'Exceptional events deserve the right soundtrack',
    );
    expect($('.call-to-action p').text()).toBe(
      "Let's bring your musical vision to life",
    );
    expect($('.call-to-action [data-mscf-open]').text().trim()).toBe(
      'Reserve Your Date',
    );
    expect($('#mscf-modal')).toHaveLength(1);
    expect($('#mscf-trigger-btn')).toHaveLength(0);

    const lastSectionIndex = html.lastIndexOf('id="things-to-avoid"');
    const ctaIndex = html.indexOf(
      'class="wrapper style2 special fade call-to-action"',
    );
    const footerIndex = html.indexOf('id="footer"');
    expect(lastSectionIndex).toBeGreaterThan(-1);
    expect(ctaIndex).toBeGreaterThan(lastSectionIndex);
    expect(footerIndex).toBeGreaterThan(ctaIndex);
  });
});
