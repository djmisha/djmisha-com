import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { load } from 'cheerio';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pagePath = path.join(root, 'dist/dj-saxophone/index.html');
const html = fs.readFileSync(pagePath, 'utf8');
const $ = load(html);

const title = 'DJ and Saxophone in San Diego for Weddings and Events';
const description =
  'DJ and saxophone for weddings, holiday parties and private events in San Diego with DJ Misha and a live saxophonist. Check your date today.';
const canonicalUrl = 'https://djmisha.com/dj-saxophone/';

function normalizeText(text) {
  return text.replace(/\s+/g, ' ').trim();
}

function schemas() {
  return $('script[type="application/ld+json"]')
    .map((_, el) => JSON.parse($(el).text()))
    .get()
    .flat();
}

const faqItems = [
  {
    question: 'How much does a DJ and saxophone player cost in San Diego?',
    answer:
      'DJ and saxophone in San Diego starts from $4,000 for a four-hour performance with DJ Misha and a live saxophonist. Your quote depends on the length of the event, the date and any travel.',
  },
  {
    question: 'How much does it cost to add a saxophonist to a DJ booking?',
    answer:
      "Live sax comes as part of DJ Misha's DJ and saxophone package, which starts from $4,000. Reach out with your date, and he'll send an exact quote.",
  },
  {
    question: 'Does the saxophonist play the whole event?',
    answer:
      "Not nonstop, and that's by design. DJ Misha plays dance music all night while the saxophonist comes in and out, adding melodies and improvising on top. The sax hits when it matters most.",
  },
  {
    question: 'Can the sax play at our ceremony or cocktail hour?',
    answer:
      "Yes. The sax can be arranged for any part of the day, including your ceremony and cocktail hour. Tell DJ Misha which moments matter most, and he'll plan the timing with you.",
  },
  {
    question: 'Can we choose which saxophonist plays?',
    answer:
      'Yes, based on availability and your vision for the vibe. Jason Whitmore, Brian Pierini and several other players each bring their own style.',
  },
  {
    question: 'Is the sax available without DJ Misha?',
    answer:
      "No. The saxophone is only offered as part of DJ Misha's DJ and saxophone performance. That's what makes it work: the DJ and the player build the night together.",
  },
  {
    question: 'What music do you play?',
    answer:
      'DJ Misha plays a mix of modern dance music, including house, EDM, pop dance, disco, and many genres in between. He reads the crowd and shapes each DJ set around the vibe of your event. Explore the music.',
  },
  {
    question: 'Can we make requests or send a do-not-play list?',
    answer:
      'Yes. Before the event, DJ Misha talks with you about your taste, your guests, your favorites and anything you never want to hear. Early planning means you can relax and enjoy the show.',
  },
  {
    question: 'What equipment do you bring, and are you insured?',
    answer:
      "DJ Misha brings professional-grade sound, DJ equipment and wireless microphones for announcements, and dance lighting can be added. He's fully insured and can provide a certificate of insurance upon request.",
  },
  {
    question: 'Do you travel outside San Diego?',
    answer:
      "Yes. DJ Misha performs throughout San Diego, Orange County and the surrounding areas, and the saxophonists travel across the US and internationally. If you need the duo to travel, he'll discuss logistics and arrange it. See more on hiring a destination wedding DJ.",
  },
  {
    question: 'How far ahead should we book?',
    answer:
      'Weddings usually book 9 to 12 months ahead, and private events 1 to 3 months ahead. June through October is peak season, so check your date early.',
  },
];

describe('saxophone page body', () => {
  it('uses the approved title, meta, and canonical URL', () => {
    expect($('title').text()).toBe(title);
    expect(title).toHaveLength(53);
    expect($('meta[name="description"]').attr('content')).toBe(description);
    expect(description).toHaveLength(139);
    expect($('link[rel="canonical"]').attr('href')).toBe(canonicalUrl);
    expect($('meta[property="og:title"]').attr('content')).toBe(title);
    expect($('meta[property="og:description"]').attr('content')).toBe(
      description,
    );
    expect($('meta[property="og:url"]').attr('content')).toBe(canonicalUrl);
    expect($('meta[name="twitter:title"]').attr('content')).toBe(title);
    expect($('meta[name="twitter:description"]').attr('content')).toBe(
      description,
    );
  });

  it('keeps a single H1 and the approved heading outline', () => {
    expect($('h1')).toHaveLength(1);
    expect($('h1').text()).toBe('DJ + Saxophone');
    expect($('.collage-hero__subline').text().replace(/\s+/g, ' ').trim()).toBe(
      'Live saxophone and DJ sets for weddings and private events.',
    );

    const headings = $('h1, h2, h3')
      .map(
        (_, el) => `${el.tagName.toUpperCase()} ${normalizeText($(el).text())}`,
      )
      .get();

    expect(headings).toEqual([
      'H1 DJ + Saxophone',
      'H2 A DJ and a Live Saxophonist on the Same Dance Floor',
      'H2 See and Hear It Live',
      'H2 What Clients Say',
      'H2 How a DJ and Saxophone Set Works',
      'H2 DJ and Sax for Weddings, Company Parties and Private Events',
      'H3 Weddings',
      'H3 Company and holiday parties',
      'H3 Birthdays and private parties',
      'H2 The Experience Behind the Duo',
      'H2 How Booking Works',
      'H2 DJ and Saxophone FAQs',
      ...faqItems.map(({ question }) => `H3 ${question}`),
      'H2 Exceptional events deserve the right soundtrack',
      'H2 Tell us about yourself',
      'H2 Tell us about your event',
      'H2 Set the mood',
      'H2 Choose your service',
      'H2 Anything else we should know?',
    ]);
    expect(normalizeText($('main').text())).not.toContain(
      'Meet the Saxophonists',
    );
  });

  it('points the section nav at the section ids, with What Clients Say on #six', () => {
    const links = $('.section-nav__link')
      .toArray()
      .map((link) => [normalizeText($(link).text()), $(link).attr('href')]);

    expect(links).toEqual([
      ['Watch Live', '#see-and-hear-it-live'],
      ['Reviews', '#six'],
      ['How It Works', '#how-a-dj-and-saxophone-set-works'],
      ['Events', '#events'],
      ['The Duo', '#the-experience-behind-the-duo'],
      ['Booking', '#how-booking-works'],
      ['FAQs', '#dj-and-saxophone-faqs'],
    ]);
    expect($('#six')).toHaveLength(1);
    expect($('#six.homepage-testimonials')).toHaveLength(1);
    expect($('#intro a[href="#events"]').text()).toBe('events we play below');
    expect($('#events')).toHaveLength(1);
    expect($('#events').attr('class')).toContain('feature-grid');
    const sectionIds = [
      'intro',
      'see-and-hear-it-live',
      'six',
      'how-a-dj-and-saxophone-set-works',
      'events',
      'the-experience-behind-the-duo',
      'how-booking-works',
      'dj-and-saxophone-faqs',
    ];
    const positions = sectionIds.map((id) => html.indexOf(`id="${id}"`));
    expect(positions.every((index) => index >= 0)).toBe(true);
    expect(
      positions.every((index, i) => i === 0 || index > positions[i - 1]),
    ).toBe(true);
  });

  it('uses the approved body photo alt text on WebP images', async () => {
    const photos = [
      {
        id: 'how-a-dj-and-saxophone-set-works',
        src: '/images/sax-page-mock/sax-fireplace-0322.webp',
        alt: 'Saxophonist Jason Whitmore playing by a candlelit fireplace',
        width: 1600,
        height: 1067,
      },
      {
        id: 'the-experience-behind-the-duo',
        src: '/images/sax-page-mock/duo-decks-0122.webp',
        alt: 'DJ Misha and saxophonist Jason Whitmore behind the DJ decks',
        width: 1600,
        height: 1067,
      },
      {
        id: 'how-booking-works',
        src: '/images/sax-page-mock/sax-room-0117-notv.webp',
        alt: 'Saxophonist Jason Whitmore playing live',
        width: 1600,
        height: 1200,
      },
    ];

    for (const photo of photos) {
      const image = $(`#${photo.id} img`);
      expect(image).toHaveLength(1);
      expect(image.attr('src')).toBe(photo.src);
      expect(image.attr('alt')).toBe(photo.alt);
      expect(image.attr('src')).toMatch(/\.webp$/);
      const meta = await sharp(
        path.join(root, 'public', photo.src.slice(1)),
      ).metadata();
      expect(meta.format).toBe('webp');
      expect(meta.width).toBe(photo.width);
      expect(meta.height).toBe(photo.height);
      // Half of the 70em section is about 672 CSS px, so 1600 is above 2x.
      expect(meta.width).toBeGreaterThanOrEqual(672 * 2);
    }

    expect($('.video-facade').attr('aria-label')).toBe(
      'Play video: Jason Whitmore playing live saxophone',
    );
    expect($('.video-facade').attr('data-video-id')).toBe('Mj10etssu9E');
  });

  it('replaces the old FAQ markup with the 11 approved questions and a Service offer', () => {
    const all = schemas();
    const faq = all.find((schema) => schema['@type'] === 'FAQPage');
    const service = all.find((schema) => schema['@type'] === 'Service');
    const webPage = all.find((schema) => schema['@type'] === 'WebPage');

    expect(faq.mainEntity).toEqual(
      faqItems.map(({ question, answer }) => ({
        '@type': 'Question',
        name: question,
        acceptedAnswer: { '@type': 'Answer', text: answer },
      })),
    );
    expect(JSON.stringify(all)).not.toContain('$2,000');
    expect(JSON.stringify(all)).not.toContain('2000');

    expect(service).toMatchObject({
      '@id': `${canonicalUrl}#service`,
      name: 'DJ and saxophone in San Diego',
      serviceType: 'DJ and live saxophone entertainment',
      url: canonicalUrl,
      provider: { '@id': '#LocalBusiness' },
      offers: {
        '@type': 'Offer',
        priceCurrency: 'USD',
        priceSpecification: {
          '@type': 'PriceSpecification',
          minPrice: 4000,
          priceCurrency: 'USD',
        },
      },
    });
    expect(webPage.headline).toBe(title);
    expect(webPage.name).toBe(title);

    const questions = $('.faq-item');
    expect(questions).toHaveLength(11);
    questions.each((index, item) => {
      expect($(item).find('h3').text()).toBe(faqItems[index].question);
      expect(normalizeText($(item).find('.faq-answer').text())).toBe(
        faqItems[index].answer,
      );
    });
    expect($('.faq-item a[href="/music/"]').text()).toBe('the music');
    expect(
      $('.faq-item a[href="/services/destination-wedding-dj/"]').text(),
    ).toBe('destination wedding DJ');
  });

  it('keeps the approved links, reviews block, booking copy, and final CTA', () => {
    expect(
      $('#events a[href="/services/wedding-dj-in-san-diego/"]').text(),
    ).toBe('San Diego wedding DJ');
    expect(
      $('#events a[href="/services/corporate-event-dj-in-san-diego/"]').text(),
    ).toBe('corporate event DJ in San Diego');
    expect(
      $('#events a[href="/services/party-birthday-dj-in-san-diego/"]').text(),
    ).toBe('birthday and private party DJ');
    expect($('.pricing-callout')).toHaveLength(0);
    expect($('.timeline-section')).toHaveLength(0);
    expect($('#how-booking-works a')).toHaveLength(0);
    expect($('#how-booking-works ol')).toHaveLength(0);
    expect(normalizeText($('#how-booking-works p').text())).toBe(
      "Booking is super easy. Reach out with your event details, we'll confirm your date and put together a quote, and once you lock it in with a retainer, your date is booked. Everything can be handled online in minutes.",
    );
    expect($('.homepage-testimonials').attr('data-desktop-card-count')).toBe(
      '3',
    );
    expect($('.homepage-testimonials .section-heading__eyebrow').text()).toBe(
      'reviews',
    );
    expect($('.homepage-reviews-actions a').attr('href')).toBe('/reviews/');
    expect($('.homepage-reviews-actions a').text().trim()).toBe(
      'Read more reviews',
    );
    expect($('.homepage-review-selected')).toHaveLength(3);
    expect(normalizeText($('.call-to-action h2').text())).toBe(
      'Exceptional events deserve the right soundtrack',
    );
    expect($('.call-to-action p').text()).toBe(
      "Let's bring your musical vision to life",
    );
    expect($('.call-to-action [data-mscf-open]').text()).toBe(
      'Reserve Your Date',
    );
    expect(normalizeText($('.call-to-action').text())).not.toContain('619');
    expect($('#sidebar')).toHaveLength(0);
  });
});
