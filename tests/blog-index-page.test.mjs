import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { load } from 'cheerio';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const blogPostsSource = fs.readFileSync(
  path.join(root, 'src/data/blog-posts.ts'),
  'utf8',
);
const pagePath = path.join(root, 'dist/blog/index.html');
const html = fs.readFileSync(pagePath, 'utf8');
const $ = load(html);
const homeHtml = fs.readFileSync(path.join(root, 'dist/index.html'), 'utf8');
const $home = load(homeHtml);

const title = "DJ Misha's Blog - Wedding & Event Music Guides";
const description =
  'Wedding music guides, DJ pricing breakdowns, song request advice, and event planning tips from DJ Misha for weddings, parties, and events.';
const canonicalUrl = 'https://djmisha.com/blog/';
const ogImage = 'https://djmisha.com/images/blog/wedding-your-music.webp';
const bannedWords = ['unforgettable', 'seamless', 'curated'];

const expectedPosts = [
  {
    title: 'San Diego Wedding & Event DJ Pricing Guide',
    slug: 'prices-rates-and-average-cost-for-hiring-a-dj',
    image: '/images/blog/dj-pricing-guide.webp',
    imageWidth: 1200,
    imageHeight: 800,
    category: 'PRICING',
  },
  {
    title:
      'Your Wedding, Your Music: How I Spin a DJ Set Tailored to Your Vision',
    slug: 'your-wedding-your-music-how-i-spin-a-dj-set-tailored-to-your-vision',
    image: '/images/blog/wedding-your-music.webp',
    imageWidth: 1200,
    imageHeight: 800,
    category: 'WEDDINGS',
  },
  {
    title: 'A Guide to Planning for Your Wedding with DJ Misha',
    slug: 'a-guide-to-planning-for-your-wedding-with-dj-misha',
    image: '/images/blog/wedding-planning.webp',
    imageWidth: 1200,
    imageHeight: 800,
    category: 'WEDDINGS',
  },
  {
    title: 'The Art of Taking Requests: A DJ\u2019s Perspective',
    slug: 'the-art-of-taking-requests-a-djs-perspective',
    image: '/images/blog/taking-requests.webp',
    imageWidth: 1200,
    imageHeight: 800,
    category: 'MUSIC',
  },
  {
    title: 'Crafting the Perfect Toast: DJ Tips for a Memorable Wedding Speech',
    slug: 'crafting-the-perfect-toast-dj-tips-for-a-memorable-wedding-speech',
    image: '/images/blog/wedding-toast.webp',
    imageWidth: 999,
    imageHeight: 666,
    category: 'WEDDINGS',
  },
  {
    title:
      'DJ Misha Rocks the Party: A Night of Electronic Dance Music and House Music in San Diego',
    slug: 'edm-dj-for-party-or-private-event-electronic-dance-music',
    image: '/images/blog/edm-party.webp',
    imageWidth: 1200,
    imageHeight: 800,
    category: 'PARTY',
  },
];

function normalizeText(text) {
  return text.replace(/\s+/g, ' ').trim();
}

function schemas($page) {
  return $page('script[type="application/ld+json"]')
    .map((_, el) => JSON.parse($page(el).text()))
    .get()
    .flat();
}

function pageCss($page) {
  const linkedCss = $page('link[rel="stylesheet"]')
    .map((_, link) => $page(link).attr('href'))
    .get()
    .filter((href) => href?.startsWith('/_astro/') && href.endsWith('.css'))
    .map((href) =>
      fs.readFileSync(path.join(root, 'dist', href.slice(1)), 'utf8'),
    )
    .join('');
  const inlineCss = $page('style')
    .map((_, el) => $page(el).text())
    .get()
    .join('');
  return `${linkedCss}${inlineCss}`;
}

function webpSize(filePath) {
  const buffer = fs.readFileSync(filePath);
  const fourcc = buffer.toString('ascii', 12, 16);
  if (fourcc === 'VP8 ') {
    return {
      width: buffer.readUInt16LE(26) & 0x3fff,
      height: buffer.readUInt16LE(28) & 0x3fff,
    };
  }
  if (fourcc === 'VP8L') {
    const bits = buffer.readUInt32LE(21);
    return {
      width: (bits & 0x3fff) + 1,
      height: ((bits >> 14) & 0x3fff) + 1,
    };
  }
  if (fourcc === 'VP8X') {
    return {
      width: 1 + (buffer[24] | (buffer[25] << 8) | (buffer[26] << 16)),
      height: 1 + (buffer[27] | (buffer[28] << 8) | (buffer[29] << 16)),
    };
  }
  throw new Error(`unsupported webp chunk ${fourcc} in ${filePath}`);
}

describe('blog post data', () => {
  it('lists the six posts in business-relevance order with categories and excerpts', () => {
    const slugs = [...blogPostsSource.matchAll(/slug: '([^']+)'/g)].map(
      (match) => match[1],
    );
    expect(slugs).toEqual(expectedPosts.map((post) => post.slug));

    expectedPosts.forEach((post) => {
      expect(blogPostsSource).toContain(`slug: '${post.slug}'`);
      expect(blogPostsSource).toContain(`image: '${post.image}'`);
      expect(blogPostsSource).toContain(`category: '${post.category}'`);
      expect(blogPostsSource).toContain(`imageWidth: ${post.imageWidth}`);
      expect(blogPostsSource).toContain(`imageHeight: ${post.imageHeight}`);
    });

    expect(blogPostsSource.match(/excerpt:\s*(?:\n\s*)?'[^']+'/g)).toHaveLength(
      6,
    );

    expect(blogPostsSource).not.toMatch(/\.jpg/);
    bannedWords.forEach((word) => {
      expect(blogPostsSource.toLowerCase()).not.toContain(word);
    });
  });

  it('uses six distinct retina WebP thumbnails with descriptive alt text', () => {
    const images = expectedPosts.map((post) => post.image);
    expect(new Set(images).size).toBe(6);

    expectedPosts.forEach((post) => {
      const filePath = path.join(root, 'public', post.image.slice(1));
      expect(fs.existsSync(filePath), post.image).toBe(true);
      expect(webpSize(filePath)).toEqual({
        width: post.imageWidth,
        height: post.imageHeight,
      });
      expect(post.imageWidth).toBeGreaterThanOrEqual(900);
      expect(post.imageWidth / post.imageHeight).toBeCloseTo(1.5, 2);
    });

    const alts = [
      ...blogPostsSource.matchAll(/imageAlt:\s*\n?\s*'([^']+)'/g),
    ].map((match) => match[1]);
    expect(alts).toHaveLength(6);
    alts.forEach((alt, index) => {
      expect(alt).not.toBe(expectedPosts[index].title);
      expect(alt.length).toBeGreaterThan(20);
    });
  });
});

describe('blog index page', () => {
  it('publishes the approved SEO tags, WebP social image, and canonical URL', () => {
    expect(title).toHaveLength(46);
    expect(description).toHaveLength(138);
    expect($('title').text()).toBe(title);
    expect($('meta[name="description"]').attr('content')).toBe(description);
    expect($('link[rel="canonical"]').attr('href')).toBe(canonicalUrl);
    expect($('meta[property="og:title"]').attr('content')).toBe(title);
    expect($('meta[property="og:description"]').attr('content')).toBe(
      description,
    );
    expect($('meta[property="og:image"]').attr('content')).toBe(ogImage);
    expect($('meta[name="twitter:title"]').attr('content')).toBe(title);
    expect($('meta[name="twitter:image"]').attr('content')).toBe(ogImage);
    expect(ogImage).toMatch(/\.webp$/);
    expect(ogImage).not.toContain('logo-djmisha');
    expect(html).not.toContain('unforgettable');
    expect($('h1')).toHaveLength(1);
    expect(normalizeText($('h1').text())).toBe("DJ Misha's Blog");
    expect($('.hero-headline p').text()).toBe('Guides & Stories');
    expect($('body').hasClass('landing')).toBe(true);
    expect($('#footer')).toHaveLength(1);
  });

  it('upgrades JSON-LD to CollectionPage and BreadcrumbList without banned copy', () => {
    const all = schemas($);
    const collection = all.find(
      (schema) =>
        schema['@type'] === 'CollectionPage' || schema['@type'] === 'Blog',
    );
    const breadcrumbs = all.find(
      (schema) => schema['@type'] === 'BreadcrumbList',
    );

    expect(collection).toBeDefined();
    expect(collection.description).toBe(description);
    expect(JSON.stringify(collection)).not.toContain('unforgettable');
    expect(JSON.stringify(collection)).not.toContain('&apos;');

    const listedUrls = [
      ...(collection.blogPost || []).map((post) => post.url),
      ...(collection.mainEntity?.itemListElement || []).map((item) => item.url),
      ...(collection.itemListElement || []).map((item) => item.url),
    ];
    expectedPosts.forEach((post) => {
      expect(listedUrls).toContain(`https://djmisha.com/blog/${post.slug}/`);
    });

    expect(
      breadcrumbs.itemListElement.map((item) => [
        item.position,
        item.name,
        item.item,
      ]),
    ).toEqual([
      [1, 'Home', 'https://djmisha.com/'],
      [2, 'Blog', canonicalUrl],
    ]);
  });

  it('renders six followed cards with one crawlable link, category, excerpt, and WebP image', () => {
    const cards = $('#blog-posts .blog-card');
    expect(cards).toHaveLength(6);

    cards.each((index, card) => {
      const post = expectedPosts[index];
      const $card = $(card);
      const links = $card.find('a');
      const img = $card.find('img');

      expect(links).toHaveLength(1);
      expect(links.attr('href')).toBe(`/blog/${post.slug}/`);
      expect(links.attr('rel') || '').not.toMatch(/nofollow/);
      expect(normalizeText($card.find('h2').text())).toBe(post.title);
      expect($card.find('.blog-card__category').text()).toBe(post.category);
      expect($card.find('.blog-card__excerpt').text().trim().length).toBeGreaterThan(
        20,
      );
      expect($card.find('.blog-card__cta').text()).toBe('Read guide →');
      expect($card.find('a .blog-card__cta')).toHaveLength(1);
      expect(img.attr('src')).toBe(post.image);
      expect(img.attr('src')).toMatch(/\.webp$/);
      expect(img.attr('width')).toBe(String(post.imageWidth));
      expect(img.attr('height')).toBe(String(post.imageHeight));
      expect(img.attr('alt')).toBeTruthy();
      expect(img.attr('alt')).not.toBe(post.title);
    });

    const css = pageCss($);
    expect(css).toMatch(/aspect-ratio:\s*3\s*\/\s*2/);
    expect(css).toMatch(/object-fit:\s*cover/);
    expect(css).toMatch(/font-weight:\s*300/);
    expect(css).toMatch(/border-radius:\s*0/);
  });

  it('closes with the shared form CTA', () => {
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
  });
});

describe('homepage blog strip', () => {
  it('renders the top three WebP cards and a followed View all guides link', () => {
    const cards = $home('#four .blog-card');
    expect(cards).toHaveLength(3);
    cards.each((index, card) => {
      const post = expectedPosts[index];
      const $card = $home(card);
      expect($card.find('a')).toHaveLength(1);
      expect($card.find('a').attr('href')).toBe(`/blog/${post.slug}/`);
      expect($card.find('a').attr('rel') || '').not.toMatch(/nofollow/);
      expect($card.find('img').attr('src')).toBe(post.image);
      expect($card.find('img').attr('alt')).not.toBe(post.title);
      expect(normalizeText($card.find('h4').text())).toBe(post.title);
    });

    const viewAll = $home('#four a.button[href="/blog/"]');
    expect(viewAll).toHaveLength(1);
    expect(normalizeText(viewAll.text())).toBe('View all guides →');
    expect(viewAll.attr('rel') || '').not.toMatch(/nofollow/);
  });

  it('hides the third homepage blog card at 736px and leaves services links untouched', () => {
    const css = pageCss($home);
    expect(css).toMatch(
      /@media\s+screen\s+and\s+\((?:max-width:\s*736px|width\s*<=\s*736px)\)\s*\{[\s\S]*?\.home-blog-item--desktop[\s\S]*?display:\s*none/,
    );
    expect($home('.home-blog-item--desktop')).toHaveLength(1);

    const serviceLinks = [
      ['/services/wedding-dj-in-san-diego/', 'San Diego Wedding DJ'],
      ['/services/corporate-event-dj-in-san-diego/', 'San Diego Corporate Event DJ'],
      ['/services/party-birthday-dj-in-san-diego/', 'Birthday Party DJ'],
    ];
    serviceLinks.forEach(([href, label]) => {
      const link = $home(`#services a.service-card-link[href="${href}"]`);
      expect(link).toHaveLength(1);
      expect(link.find('span').first().text()).toBe(label);
      expect(link.attr('rel') || '').not.toMatch(/nofollow/);
    });

    const servicesButton = $home('#two a.button[href="/services/"]');
    expect(servicesButton).toHaveLength(1);
    expect(servicesButton.text().trim()).toBe('View All Services');
  });
});
