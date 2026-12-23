import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { load } from 'cheerio';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pagePath = path.join(root, 'dist/services/vinyl-dj-san-diego/index.html');
const html = fs.readFileSync(pagePath, 'utf8');
const $ = load(html);
const canonicalUrl = 'https://djmisha.com/services/vinyl-dj-san-diego/';
const title = 'Vinyl DJ San Diego - Vinyl Record Only DJ Sets by DJ Misha';
const description =
  'Hire DJ Misha for a vinyl record only DJ set in San Diego. Two turntables, real records, mixed live by hand. Weddings, parties and events. Check your date.';
const reviews = JSON.parse(
  fs.readFileSync(path.join(root, 'src/data/reviews.json'), 'utf8'),
);

function normalizeText(text) {
  return text.replace(/\s+/g, ' ').trim();
}

describe('vinyl DJ service page', () => {
  it('limits horizontal grids to three columns and enlarges stacked icons', () => {
    const linkedCss = $('link[rel="stylesheet"]')
      .map((_, link) => $(link).attr('href'))
      .get()
      .filter((href) => href?.startsWith('/_astro/') && href.endsWith('.css'))
      .map((href) =>
        fs.readFileSync(path.join(root, 'dist', href.slice(1)), 'utf8'),
      )
      .join('');
    const inlineCss = $('style')
      .map((_, el) => $(el).text())
      .get()
      .join('');
    const componentCss = `${linkedCss}${inlineCss}`;

    expect(componentCss).toMatch(
      /\.feature-grid--horizontal[^{}]*\.feature-card__header\{[^}]*flex-direction:column/,
    );
    expect(componentCss).toMatch(
      /\.feature-grid--horizontal[^{}]*\.feature-card__icon svg\{[^}]*width:3em;height:3em/,
    );
    expect(componentCss).toMatch(
      /\.feature-grid--horizontal[^{}]*\.feature-grid__items[^{}]*\{[^}]*grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/,
    );
    expect(componentCss).toMatch(
      /@media \(width<=980px\)\{[^}]*\.feature-grid--horizontal[^{}]*\.feature-grid__items[^{}]*\{[^}]*grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/,
    );
    expect(componentCss).toMatch(
      /@media \(width<=736px\)\{[^}]*\.feature-grid--horizontal[^{}]*\.feature-grid__items[^{}]*\{[^}]*grid-template-columns:1fr/,
    );
  });

  it('renders the required title, description, canonical, Open Graph, and Twitter tags', () => {
    expect($('title').text()).toBe(title);
    expect(title).toHaveLength(58);
    expect($('meta[name="description"]').attr('content')).toBe(description);
    expect(description).toHaveLength(155);
    expect($('link[rel="canonical"]').attr('href')).toBe(canonicalUrl);

    expect($('meta[property="og:title"]').attr('content')).toBe(title);
    expect($('meta[property="og:description"]').attr('content')).toBe(
      description,
    );
    expect($('meta[property="og:url"]').attr('content')).toBe(canonicalUrl);
    expect($('meta[property="og:type"]').attr('content')).toBe('website');
    expect($('meta[property="og:image"]').attr('content')).toBe(
      'https://djmisha.com/images/vinyl-records-page/hero-vinyl.webp',
    );

    expect($('meta[name="twitter:card"]').attr('content')).toBe(
      'summary_large_image',
    );
    expect($('meta[name="twitter:title"]').attr('content')).toBe(title);
    expect($('meta[name="twitter:description"]').attr('content')).toBe(
      description,
    );
  });

  it('uses the landing layout, standard hero, and a continuous heading hierarchy', () => {
    expect($('body').hasClass('landing')).toBe(true);
    expect($('#sidebar')).toHaveLength(0);
    expect($('.hero-section')).toHaveLength(1);
    expect($('.hero-section').attr('aria-label')).toBe(
      'DJ Misha performing at a DJ booth with two turntables',
    );
    expect($('.hero-section').attr('style')).toContain(
      '/images/vinyl-records-page/hero-vinyl.webp',
    );
    expect($('.hero-headline').text()).toBe('Every Song, Played by Hand.');
    expect($('h1')).toHaveLength(1);
    expect($('h1').text()).toBe('Vinyl Record DJ in San Diego');

    const headings = $('main h1, main h2, main h3')
      .toArray()
      .map((heading) => Number(heading.tagName.slice(1)));
    expect(headings[0]).toBe(1);
    expect(
      headings.every(
        (level, index) => index === 0 || level <= headings[index - 1] + 1,
      ),
    ).toBe(true);

    for (const href of $('main a[href^="#"]')
      .map((_, link) => $(link).attr('href'))
      .get()) {
      expect($(`main ${href}`)).toHaveLength(1);
    }
  });

  it('emits parseable service, breadcrumb, and matching accordion FAQ structured data', () => {
    const schemas = JSON.parse($('script[type="application/ld+json"]').html());
    const service = schemas.find((schema) => schema['@type'] === 'Service');
    const breadcrumbs = schemas.find(
      (schema) => schema['@type'] === 'BreadcrumbList',
    );
    const faq = schemas.find((schema) => schema['@type'] === 'FAQPage');

    expect(service.url).toBe(canonicalUrl);
    expect(service.provider['@id']).toBe('#LocalBusiness');
    expect(breadcrumbs.itemListElement).toHaveLength(3);
    expect(breadcrumbs.itemListElement[2].item).toBe(canonicalUrl);
    expect(faq.mainEntity).toHaveLength(11);
    expect($('.faq-section .faq-item')).toHaveLength(11);

    for (const { name, acceptedAnswer } of faq.mainEntity) {
      const question = $('.faq-question-text').filter(
        (_, heading) =>
          normalizeText($(heading).text()).replace(/\?$/, '') ===
          normalizeText(name).replace(/\?$/, ''),
      );
      expect(question).toHaveLength(1);
      expect(
        question
          .closest('.faq-item')
          .find('.faq-question')
          .attr('aria-expanded'),
      ).toBe('false');
      expect(
        normalizeText(
          question.closest('.faq-item').find('.faq-answer').text(),
        ).replace('San Diego DJ services', 'DJ services'),
      ).toBe(acceptedAnswer.text);
    }
  });

  it('renders the captioned image beside the Where We Play copy', () => {
    const section = $('.image-text-split#where-we-play');
    const image = section.find('img');

    expect(section).toHaveLength(1);
    expect(image.attr('src')).toBe(
      '/images/vinyl-records-page/vinyl-dj-turntables-mixer.webp',
    );
    expect(image.attr('alt')).toBe(
      'Two turntables, a mixer and headphones viewed from above',
    );
    expect(section.find('figcaption').text()).toBe(
      'Two turntables and a mixer at a vinyl DJ performance.',
    );
    expect(section.find('h2').text()).toBe(
      'Where DJ Misha Plays: San Diego, Southern California and Destinations',
    );
    expect(section.text()).toContain(
      'DJ Misha is based in San Diego and plays across the county',
    );
    expect($('#intro').text()).toContain(
      'DJ Misha is a San Diego DJ for weddings, parties and corporate events',
    );
    expect($('.hero-section').attr('style')).toContain(
      '/images/vinyl-records-page/hero-vinyl.webp',
    );

    const meetSection = $('.image-text-split#meet-dj-misha');
    expect(meetSection.find('img').attr('src')).toBe(
      '/images/vinyl-records-page/dj-misha-at-turntables.webp',
    );
    expect(meetSection.find('img').attr('alt')).toBe(
      'DJ Misha mixing at two turntables during a vinyl DJ set',
    );
    expect(meetSection.find('h2').text()).toBe(
      'Meet DJ Misha: Vinyl Collector, Dance Music DJ',
    );
    const vinylOnlySection = $('.image-text-split#vinyl-only');
    expect(vinylOnlySection.find('img').attr('src')).toBe(
      '/images/vinyl-records-page/vinyl-record-spinning-on-turntable.webp',
    );
    expect(vinylOnlySection.find('img').attr('alt')).toBe(
      'A vinyl record spinning on a turntable at a party',
    );
    expect(vinylOnlySection.find('.image-text-split__text h2').text()).toBe(
      'What Does It Mean to Be a Vinyl-Only DJ?',
    );

    expect($('.feature-grid')).toHaveLength(2);
    expect(
      $('.feature-grid#why-hire-a-vinyl-dj').hasClass(
        'feature-grid--horizontal',
      ),
    ).toBe(true);
    expect(
      $('.feature-grid#events-that-suit').hasClass('feature-grid--horizontal'),
    ).toBe(true);
    expect($('.feature-card')).toHaveLength(9);
    expect($('.feature-card__icon svg')).toHaveLength(9);
    expect($('.checklist-section')).toHaveLength(2);
    expect($('.timeline-section .timeline-item')).toHaveLength(4);
    expect(
      $('.feature-grid#why-hire-a-vinyl-dj .section-heading__eyebrow').text(),
    ).toBe('The Vinyl Experience');
    expect($('.homepage-testimonials')).toHaveLength(1);
    expect($('.testimonial-slideshow')).toHaveLength(0);
    expect($('.homepage-testimonials').attr('data-desktop-card-count')).toBe(
      '3',
    );
    expect($('.homepage-testimonials .section-heading__eyebrow').text()).toBe(
      'Kind words',
    );
    expect($('.homepage-testimonials .section-heading__title').text()).toBe(
      'What Clients Say',
    );
    expect(
      $('.checklist-section#the-music .section-heading__eyebrow').text(),
    ).toBe('Records Across Generations');
    expect(
      $('.checklist-section#what-you-need .section-heading__eyebrow').text(),
    ).toBe('The Gear Behind the DJ Set');
    expect(
      $('.feature-grid#events-that-suit .section-heading__eyebrow').text(),
    ).toBe('A Fit for the Format');
    expect($('.timeline-section .section-heading__eyebrow').text()).toBe(
      'From Consultation to Showtime',
    );
    expect($('.faq-section .section-heading__eyebrow').text()).toBe(
      'Before You Book',
    );
    expect(normalizeText($('.call-to-action h2').text())).toBe(
      'Exceptional events deserve the right soundtrack',
    );
    expect($('.call-to-action p').text()).toBe(
      "Let's bring your musical vision to life",
    );
    expect($('.call-to-action [data-mscf-open]').text()).toBe(
      'Reserve Your Date',
    );
    const eventCards = $('#events-that-suit .feature-card');
    expect(eventCards).toHaveLength(3);
    expect(eventCards.eq(0).find('h3').text()).toBe('Weddings');
    expect(eventCards.eq(0).text()).toContain(
      'high-fidelity sound and a thoughtfully chosen record collection',
    );
    expect(
      eventCards
        .eq(0)
        .find('a[href="/services/wedding-dj-in-san-diego/"]')
        .text(),
    ).toBe('wedding DJ in San Diego');
    expect(eventCards.eq(1).find('h3').text()).toBe(
      'Business and Brand Events',
    );
    expect(eventCards.eq(1).text()).toContain(
      'a distinctive sound of their own',
    );
    expect(
      eventCards
        .eq(1)
        .find('a[href="/services/corporate-event-dj-in-san-diego/"]')
        .text(),
    ).toBe('corporate event DJ');
    expect(eventCards.eq(2).find('h3').text()).toBe('Parties and Gatherings');
    expect(eventCards.eq(2).text()).toContain(
      'Plus cocktail hours, rooftop parties and brunches.',
    );
    expect(
      eventCards
        .eq(2)
        .find('a[href="/services/party-birthday-dj-in-san-diego/"]')
        .text(),
    ).toBe('party and birthday DJ');
    const pageText = $('main').text();
    expect(pageText).toContain('Every Song, Played by Hand.');
    expect(pageText).toContain(
      'A vinyl DJ works from a collection with edges.',
    );
    expect(pageText).toContain(
      'Tell DJ Misha which of these you love, and he will build the night from the records he brings.',
    );
  });

  it('keeps the page free of prohibited copy', () => {
    expect($('main video, main iframe')).toHaveLength(0);

    const pageText = $('main').text().toLowerCase();
    expect(pageText).not.toMatch(
      /microphone|\bmic\b|modern|today.?s|current hits/,
    );
  });

  it('uses the same three dynamic homepage testimonials from reviews.json', () => {
    const selectedCards = $('.homepage-review-selected');
    expect(selectedCards).toHaveLength(3);

    const renderedReviews = selectedCards.toArray().map((card) => ({
      id: $(card).attr('data-review-id'),
      text: normalizeText($(card).find('.homepage-review-text').text()),
      author: normalizeText($(card).find('.homepage-review-author').text()),
    }));

    expect(new Set(renderedReviews.map((review) => review.id)).size).toBe(3);
    renderedReviews.forEach((rendered) => {
      const review = reviews.reviews.find((item) => item.id === rendered.id);
      expect(review).toBeTruthy();
      expect(rendered.author).toBe(review.author);
      expect(rendered.text).toBe(normalizeText(review.text));
      expect(review.text.trim().length).toBeGreaterThan(300);
    });
    expect($('.homepage-review-rotate')).toHaveLength(1);
    expect($('.homepage-testimonials__rating a').text()).toContain(
      `from ${reviews.totalReviews} Google reviews`,
    );
  });

  it('keeps the wedding page feature grids on their default vertical layout', () => {
    const weddingPage = load(
      fs.readFileSync(
        path.join(root, 'dist/services/wedding-dj-in-san-diego/index.html'),
        'utf8',
      ),
    );
    const weddingGrids = weddingPage('.feature-grid');

    expect(weddingGrids).toHaveLength(2);
    weddingGrids.each((_, grid) => {
      expect(weddingPage(grid).hasClass('feature-grid--horizontal')).toBe(
        false,
      );
    });
  });

  it('preserves spaces around the inline links in the DJ Misha and review copy', () => {
    const aboutLinksParagraph = $('main a[href="/about/"]').parent();

    expect(normalizeText(aboutLinksParagraph.text())).toBe(
      "Learn more on About DJ Misha page, read client reviews, and listen to DJ Misha's mixes.",
    );
    expect(
      normalizeText($('main a[href^="https://www.google.com"]').text()),
    ).toContain(`based on ${reviews.totalReviews} reviews`);
  });

  it('links every page-body destination and lists the route in both sitemaps and the footer', () => {
    const internalLinks = $('main a[href^="/"]')
      .map((_, link) => $(link).attr('href'))
      .get()
      .filter((href) => !href.startsWith('#'));

    for (const href of internalLinks) {
      const targetPath = path.join(
        root,
        'dist',
        href === '/' ? 'index.html' : `${href.slice(1)}index.html`,
      );
      expect(fs.existsSync(targetPath), `${href} should be generated`).toBe(
        true,
      );
    }

    expect(
      fs.readFileSync(path.join(root, 'dist/sitemap.xml'), 'utf8'),
    ).toContain(canonicalUrl);
    const sitemapPage = load(
      fs.readFileSync(path.join(root, 'dist/sitemap/index.html'), 'utf8'),
    );
    expect(
      sitemapPage('a[href="/services/vinyl-dj-san-diego/"]').length,
    ).toBeGreaterThan(0);
    expect($('footer#footer.trust-footer .ratings__text').text()).toContain(
      `from ${reviews.totalReviews} Reviews`,
    );
  });
});
