import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { load } from 'cheerio';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(path.join(root, 'dist/index.html'), 'utf8');
const $ = load(html);
const designGuideHtml = fs.readFileSync(
  path.join(root, 'dist/design-guide/index.html'),
  'utf8',
);
const designGuide = load(designGuideHtml);
const reviewsData = JSON.parse(
  fs.readFileSync(path.join(root, 'src/data/reviews.json'), 'utf8'),
);

function pageCss($page) {
  const distDir = path.join(root, 'dist');
  const linkedCss = $page('link[rel="stylesheet"]')
    .map((_, link) => $page(link).attr('href'))
    .get()
    .filter((href) => href?.startsWith('/_astro/') && href.endsWith('.css'))
    .map((href) => fs.readFileSync(path.join(distDir, href.slice(1)), 'utf8'))
    .join('');
  const inlineCss = $page('style')
    .map((_, el) => $page(el).text())
    .get()
    .join('');
  return `${linkedCss}${inlineCss}`;
}

describe('homepage testimonial row', () => {
  it('renders an initial random selection of six eligible reviews', () => {
    const candidates = $('.homepage-review-candidate');
    const selected = $('.homepage-review-selected');

    expect(candidates.length).toBeGreaterThanOrEqual(3);
    expect(selected).toHaveLength(6);

    selected.each((_, card) => {
      const id = $(card).attr('data-review-id');
      const review = reviewsData.reviews.find((item) => item.id === id);
      expect(review).toBeTruthy();
      expect(review.author).not.toBe('Colby Smith');
      if (review.profilePhoto) {
        expect(review.profilePhoto).toBeTruthy();
        expect($(card).find('.homepage-review-avatar').attr('src')).toBe(
          review.profilePhoto,
        );
      } else {
        expect(
          $(card).find('.homepage-review-avatar-fallback').length,
        ).toBeGreaterThan(0);
      }
      expect(review.text.trim().length).toBeGreaterThan(300);
      expect(new Date(`${review.date}T00:00:00`).getTime()).toBeGreaterThan(
        new Date('2024-11-19T00:00:00').getTime(),
      );
      expect($(card).find('.homepage-review-text').text()).toBe(review.text);
    });
  });

  it('keeps the homepage defaults and renders a three-card design-guide example', () => {
    const homepageTestimonials = $('.homepage-testimonials');
    expect(homepageTestimonials.attr('data-desktop-card-count')).toBe('6');
    expect(
      homepageTestimonials.find('.homepage-testimonials__header h2').text(),
    ).toBe('Top Rated DJ Services');

    expect(designGuide('.testimonial-slideshow')).toHaveLength(0);
    expect(
      fs.existsSync(path.join(root, 'src/components/TestimonialSlideshow.astro')),
    ).toBe(false);
    expect(
      fs.existsSync(path.join(root, 'src/components/CtaBanner.astro')),
    ).toBe(false);
    expect(designGuide('.cta-banner')).toHaveLength(0);
    expect(designGuide('.call-to-action')).toHaveLength(1);
    expect(designGuide('.call-to-action [data-mscf-open]')).toHaveLength(1);

    const guideTestimonials = designGuide('.homepage-testimonials');
    expect(guideTestimonials).toHaveLength(1);
    expect(guideTestimonials.attr('id')).toBe('six');
    expect(guideTestimonials.attr('data-desktop-card-count')).toBe('3');
    expect(guideTestimonials.find('.section-heading__eyebrow').text()).toBe(
      'Kind words',
    );
    expect(guideTestimonials.find('.section-heading__title').text()).toBe(
      'What Clients Say',
    );
    expect(guideTestimonials.find('.homepage-review-selected')).toHaveLength(3);
    expect(
      guideTestimonials.find('.homepage-review-mobile-first'),
    ).toHaveLength(3);
    expect(guideTestimonials.find('.homepage-review-rotate')).toHaveLength(1);
    const guideRating = guideTestimonials.find(
      '.homepage-testimonials__rating',
    );
    expect(guideRating).toHaveLength(1);
    expect(guideRating.text().replace(/\s+/g, ' ')).toContain(
      `DJ Misha is rated ${reviewsData.totalRating} out of 5 stars from ${reviewsData.totalReviews} Google reviews`,
    );
  });

  it('uses a three-card desktop grid with six cards and three on mobile', () => {
    const styles = fs.readFileSync(
      path.join(root, 'src/components/HomepageTestimonials.astro'),
      'utf8',
    );
    const compactStyles = styles.replace(/\s/g, '');

    expect(compactStyles).toContain(
      'grid-template-columns:repeat(3,minmax(0,1fr))',
    );
    expect(compactStyles).toContain('grid-template-columns:minmax(0,1fr)');
    expect(compactStyles).toContain('homepage-review-mobile-first');
    expect(compactStyles).toContain(
      'homepage-review-selected:not(.homepage-review-mobile-first)',
    );
  });

  it('matches BlogCard and HomeVideoCard border and hover treatment', () => {
    const css = pageCss($);
    expect(css).toMatch(
      /\.homepage-review-card(?:\[[^\]]+\])?\{[^}]*border:\s*1px solid (?:rgba\(255,\s*255,\s*255,\s*0\.1\)|#ffffff1a)/,
    );
    expect(css).toMatch(
      /\.homepage-review-card(?:\[[^\]]+\])?\{[^}]*border-radius:\s*0/,
    );
    expect(css).toMatch(
      /\.homepage-review-card(?:\[[^\]]+\])?\{[^}]*transition:\s*border-color\s+0?\.25s/,
    );
    expect(css).toMatch(
      /\.homepage-review-card(?:\[[^\]]+\])?:hover[^{]*\{[^}]*border-color:\s*(?:var\(--color-accent\)|#ff2d8a)/,
    );
    expect(css).toMatch(
      /\.homepage-review-card(?:\[[^\]]+\])?:focus-within[^{]*\{[^}]*border-color:\s*(?:var\(--color-accent\)|#ff2d8a)/,
    );
  });

  it('matches the reviews-page card visual classes and styles', () => {
    const cards = $('.homepage-review-selected');
    expect(cards).toHaveLength(6);

    cards.each((_, card) => {
      expect($(card).hasClass('review-card')).toBe(true);
      expect($(card).find('.review-card-header')).toHaveLength(1);
      expect($(card).find('.review-avatar')).toHaveLength(1);
      expect($(card).find('.review-meta')).toHaveLength(1);
      expect($(card).find('.review-stars')).toHaveLength(1);
      expect($(card).find('.review-text')).toHaveLength(1);
      expect($(card).find('.review-card__footer')).toHaveLength(1);
      expect($(card).find('.review-view-more')).toHaveLength(1);
    });
  });

  it('keeps full testimonials in Fancybox inline sources', () => {
    const selected = $('.homepage-review-selected');

    selected.each((_, card) => {
      const id = $(card).attr('data-review-id');
      const link = $(card).find('.homepage-review-view-more');
      const detail = $(`#homepage-review-detail-${id}`);

      expect(link.attr('href')).toBe(`#homepage-review-detail-${id}`);
      expect(link.attr('data-fancybox')).toBe('homepage-reviews');
      expect(link.attr('data-type')).toBe('inline');
      expect(detail).toHaveLength(1);
      expect(detail.find('.homepage-review-lightbox-text').text()).toBe(
        reviewsData.reviews.find((review) => review.id === id).text,
      );
    });

    expect($('script[src="/js/reviews-lightbox.js"]')).toHaveLength(0);
  });

  it('includes an interactive rotate reviews control', () => {
    const rotate = $('.homepage-review-rotate');
    expect(rotate).toHaveLength(1);
    expect(rotate.attr('type')).toBe('button');
    expect(rotate.hasClass('button')).toBe(false);
    expect(rotate.attr('aria-label')).toBe('Shuffle reviews');
    expect(rotate.find('svg')).toHaveLength(1);
    expect(rotate.find('span').text().trim()).toBe('Shuffle reviews');
  });

  it('shows a working reviews CTA and aggregate rating schema', () => {
    const cta = $('.homepage-reviews-actions a');
    expect(cta.attr('href')).toBe('/reviews/');
    expect(cta.text().trim()).toBe('Read more reviews');

    const ratingLink = $('.homepage-testimonials__rating a');
    expect(ratingLink.text()).toContain(
      `DJ Misha is rated ${reviewsData.totalRating} out of 5 stars`,
    );
    expect(ratingLink.text()).toContain(
      `from ${reviewsData.totalReviews} Google reviews`,
    );

    const schemas = $('script[type="application/ld+json"]')
      .map((_, el) => JSON.parse($(el).text()))
      .get();
    const organization = schemas.find((schema) =>
      Array.isArray(schema)
        ? schema.some((item) => item['@type'] === 'Organization')
        : schema['@type'] === 'Organization',
    );
    const organizationData = Array.isArray(organization)
      ? organization.find((item) => item['@type'] === 'Organization')
      : organization;

    expect(organizationData.aggregateRating).toEqual({
      '@type': 'AggregateRating',
      ratingValue: String(reviewsData.totalRating),
      reviewCount: String(reviewsData.totalReviews),
    });
  });
});
