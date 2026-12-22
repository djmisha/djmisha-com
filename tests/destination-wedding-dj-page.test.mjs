import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { load } from 'cheerio';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pagePath = path.join(
  root,
  'dist/services/destination-wedding-dj/index.html',
);
const html = fs.readFileSync(pagePath, 'utf8');
const $ = load(html);

const title = 'Destination Wedding DJ in the US and Worldwide - DJ Misha';
const description =
  'Destination wedding DJ in the United States and worldwide. DJ Misha brings live DJ sets and DJ and saxophone performances to any celebration.';
const canonicalUrl = 'https://djmisha.com/services/destination-wedding-dj/';
const ogImage =
  'https://djmisha.com/images/Best-San-Diego-DJ-djmisha.com-12.jpg';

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
    question: 'Do you travel anywhere in the world?',
    answer:
      'Yes. DJ Misha has performed in Hawaii, Montana, Mexico and the Caribbean and is available for celebrations worldwide. Tell him where you are headed and he will start the conversation.',
  },
  {
    question: 'How does the planning process work from a distance?',
    answer:
      'DJ Misha has a clear process that makes planning easy from a distance. Video calls, shared planning documents and regular communication keep him aligned with your vision, timeline and musical preferences. It is a collaborative and stress-free experience.',
  },
  {
    question: 'Who is responsible for booking flights and hotels?',
    answer:
      'DJ Misha can book his own travel so it aligns with his technical and travel needs, with the costs billed to you. If you have a wedding planner or are using hotel blocks, he can coordinate with them directly. He is flexible about what works best.',
  },
  {
    question: 'What happens if your flight is delayed or canceled?',
    answer:
      'This is why DJ Misha requires a two-night stay. Arriving a full day before the event builds a buffer against travel delays and ensures he is on site and ready for your big day.',
  },
  {
    question: 'Can you provide references?',
    answer:
      'Yes. DJ Misha can connect you with past clients so you can hear about their experience firsthand. You can also read more on the reviews page.',
  },
  {
    question: 'Do you have business liability insurance?',
    answer:
      'Yes, DJ Misha is fully insured. He can provide a certificate of insurance to your venue on request, giving you and your vendor team peace of mind.',
  },
];

const seoAnchorIds = [
  'meet-dj-misha',
  'Why-You-Need-a-Destination-Wedding-DJ',
  'How-Planning-Works',
  'Featured-Destination-Wedding-Client-Testimonials',
  'dj-sax',
  'How-to-Budget-for-Destination-Music',
  'Frequently-Asked-Questions',
];

describe('destination wedding DJ page', () => {
  it('keeps the existing title, description, canonical, and social tags', () => {
    expect($('title').text()).toBe(title);
    expect($('meta[name="description"]').attr('content')).toBe(description);
    expect($('link[rel="canonical"]').attr('href')).toBe(canonicalUrl);
    expect($('meta[property="og:title"]').attr('content')).toBe(title);
    expect($('meta[property="og:description"]').attr('content')).toBe(
      description,
    );
    expect($('meta[property="og:url"]').attr('content')).toBe(canonicalUrl);
    expect($('meta[property="og:image"]').attr('content')).toBe(ogImage);
    expect($('meta[property="og:type"]').attr('content')).toBe('website');
    expect($('meta[name="twitter:title"]').attr('content')).toBe(title);
    expect($('meta[name="twitter:description"]').attr('content')).toBe(
      description,
    );
    expect($('meta[name="twitter:image"]').attr('content')).toBe(ogImage);
  });

  it('uses the landing layout with a trust footer and hidden form trigger', () => {
    expect($('#sidebar')).toHaveLength(0);
    expect($('body').hasClass('landing')).toBe(true);
    expect($('#footer.trust-footer').length).toBe(1);
    expect($('#mscf-modal').length).toBe(1);
    expect($('#mscf-trigger-btn').length).toBe(0);
  });

  it('stacks the landing sections with the intro above the section nav', () => {
    const markers = $('main > section, main > nav')
      .map((_, el) => {
        const id = $(el).attr('id');
        if (id) return `#${id}`;
        if ($(el).hasClass('hero-section')) return 'hero';
        if ($(el).hasClass('section-nav')) return 'nav';
        if ($(el).hasClass('call-to-action')) return 'cta';
        return el.tagName;
      })
      .get();

    expect(markers).toEqual([
      'hero',
      '#intro',
      'nav',
      '#meet-dj-misha',
      '#Why-You-Need-a-Destination-Wedding-DJ',
      '#dj-sax',
      '#Featured-Destination-Wedding-Client-Testimonials',
      '#How-Planning-Works',
      '#tech-standard',
      '#How-to-Budget-for-Destination-Music',
      '#Frequently-Asked-Questions',
      'cta',
    ]);
  });

  it('renders one H1 in the hero and the approved headline', () => {
    expect($('h1')).toHaveLength(1);
    expect($('.hero-headline p').text()).toBe(
      'Your Wedding Soundtrack, Anywhere in the World',
    );
    expect($('.hero-title h1').text()).toBe('Destination Wedding DJ');
    expect($('.hero-scroll-indicator').attr('href')).toBe('#intro');
    expect($('.hero-section').attr('aria-label')).toBe(
      'Turntables and mixer on a DJ booth lit in blue',
    );
    expect($('.hero-section').attr('style')).toContain('/images/banner.webp');
  });

  it('uses the seven approved section nav labels and matching anchors', () => {
    const links = $('.section-nav a')
      .map((_, el) => `${$(el).text()} ${$(el).attr('href')}`)
      .get();

    expect($('.section-nav').hasClass('section-nav--sticky')).toBe(false);
    expect(links).toEqual([
      'Meet DJ Misha #meet-dj-misha',
      'Why a Destination DJ #Why-You-Need-a-Destination-Wedding-DJ',
      'DJ + Sax #dj-sax',
      'Reviews #Featured-Destination-Wedding-Client-Testimonials',
      'How Planning Works #How-Planning-Works',
      'Budget #How-to-Budget-for-Destination-Music',
      'FAQs #Frequently-Asked-Questions',
    ]);

    seoAnchorIds.forEach((id) => {
      expect($(`#${id}`).length).toBe(1);
    });
    expect($('#planning-journey')).toHaveLength(0);
    expect($('#contact')).toHaveLength(0);
  });

  it('keeps the intro, meet, planning, sax, budget, and technical copy', () => {
    expect(normalizeText($('#intro p').text())).toBe(
      'Your celebration deserves a soundtrack that fits the setting, wherever in the world it takes place. DJ Misha brings the same energy and personalized music to a destination wedding that he brings to every event, so you and your guests get a party worth the trip.',
    );

    expect($('#meet-dj-misha h2').text()).toBe('Meet DJ Misha');
    expect($('#meet-dj-misha img').attr('src')).toBe(
      '/images/corporate-event-dj/dj-misha-playing-dance-music.webp',
    );
    expect($('#meet-dj-misha img').attr('alt')).toBe(
      'DJ Misha playing dance music at a party',
    );
    expect(normalizeText($('#meet-dj-misha').text())).toContain(
      'DJ Misha is a professional DJ with a passion for building atmosphere through music.',
    );
    expect(normalizeText($('#meet-dj-misha').text())).toContain(
      'He works as a partner in shaping the sound of your celebration.',
    );

    expect($('#How-Planning-Works .section-heading__eyebrow').text()).toBe(
      'from first call to showtime',
    );
    expect($('#How-Planning-Works .section-heading__title').text()).toBe(
      'How Planning Works',
    );
    expect($('#How-Planning-Works').hasClass('section--alt')).toBe(true);
    expect(normalizeText($('#How-Planning-Works').text())).toContain(
      'Planning a wedding from afar takes care, and the music should not add to the load.',
    );
    expect(
      $('#How-Planning-Works .timeline-item__title, #How-Planning-Works h3')
        .map((_, el) => normalizeText($(el).text()))
        .get()
        .filter((text) => text.startsWith('Step ')),
    ).toEqual([
      'Step 1: Consultation and Vision:',
      'Step 2: Secure Your Date:',
      'Step 3: The Music Deep Dive:',
      'Step 4: Travel and Logistics:',
      'Step 5: The Final Sync:',
      'Step 6: Showtime:',
    ]);

    const saxLink = $('#dj-sax a[href="/dj-saxophone/"]');
    expect(saxLink.text()).toBe('DJ and saxophone');
    expect(saxLink.attr('data-track-event')).toBe('internal_link_click');
    expect(saxLink.attr('data-track-location')).toBe('body');
    expect(saxLink.attr('data-track-label')).toBe('to_sax');
    expect($('#dj-sax img').attr('src')).toBe(
      '/images/sax-page-mock/sax-fireplace-0322.webp',
    );
    expect($('#dj-sax').hasClass('image-text-split--reverse')).toBe(true);
    expect($('#dj-sax').hasClass('section--alt')).toBe(false);

    const budget = $('#How-to-Budget-for-Destination-Music');
    expect(budget.hasClass('centered-text-block')).toBe(true);
    expect(budget.find('.section-heading__eyebrow').text()).toBe('budgeting');
    expect(budget.find('.section-heading__title').text()).toBe(
      'How to Budget for Destination Music',
    );
    expect($('.checklist-section')).toHaveLength(0);
    expect(normalizeText(budget.text())).toContain(
      'Starting at $5,000 for up to 4 hours of performance.',
    );
    expect(budget.html()).toContain(
      'approximately <strong>$9,000 to $10,000+</strong>',
    );

    expect($('#tech-standard h2').text()).toBe('The Technical Standard');
    expect($('#tech-standard').hasClass('section--alt')).toBe(false);
    expect(normalizeText($('#tech-standard').text())).toContain(
      'Great music deserves great sound. DJ Misha makes sure the audio at your event is clear and full.',
    );
    expect(normalizeText($('#tech-standard').text())).toContain(
      'From the ceremony vows to the final dance track, the sound is set up to carry the room.',
    );
  });

  it('renders the approved why cards and the Flathead Lake Lodge link', () => {
    const why = $('#Why-You-Need-a-Destination-Wedding-DJ');
    const lodge = why.find('a[href="https://www.flatheadlakelodge.com/"]');

    expect(why.hasClass('feature-grid--horizontal')).toBe(true);
    expect(why.hasClass('section--alt')).toBe(true);
    expect(why.find('.section-heading__title').text()).toBe(
      'Why You Need a Destination Wedding DJ',
    );
    expect(lodge.text()).toBe('breathtaking location');
    expect(lodge.attr('target')).toBe('_blank');
    expect(lodge.attr('rel')).toBe('noopener noreferrer');
    expect(lodge.attr('data-track-event')).toBe('outbound_click');
    expect(lodge.attr('data-track-location')).toBe('body');
    expect(lodge.attr('data-track-label')).toBe('flathead_lake_lodge');
    expect(
      why
        .find('.feature-card__title')
        .map((_, el) => $(el).text().trim())
        .get(),
    ).toEqual([
      'Built Around Your Taste',
      'A Dance Floor Worth the Trip',
      'Soundtrack for the Setting',
    ]);
    expect(normalizeText(why.text())).toContain(
      'Remote venues rarely come with a DJ who already gets your vibe.',
    );
    expect(normalizeText(why.text())).toContain(
      'Great destination weddings live or die by the reception.',
    );
    expect(normalizeText(why.text())).toContain(
      'From sunset cocktails to late-night sets, the music shifts naturally with the space and the moment.',
    );
  });

  it('renders the three destination reviews on the homepage testimonials anchor', () => {
    const reviews = $('#Featured-Destination-Wedding-Client-Testimonials');

    expect(reviews.hasClass('homepage-testimonials')).toBe(true);
    expect($('.testimonial-slideshow')).toHaveLength(0);
    expect(reviews.find('.section-heading__eyebrow').text()).toBe('reviews');
    expect(reviews.find('.section-heading__title').text()).toBe(
      'Featured Destination Wedding Client Testimonials',
    );
    expect(
      reviews
        .find('.homepage-review-candidate')
        .map((_, el) => $(el).attr('data-review-id'))
        .get(),
    ).toEqual(['cd3a0979', '94fe245a', '92aa0357']);
    expect(
      reviews
        .find('.homepage-review-candidate .homepage-review-author')
        .map((_, el) => $(el).text().trim())
        .get(),
    ).toEqual(['Amanda Liew', 'Rachael Brennan', 'Amanda Morrison']);
    expect($('#six')).toHaveLength(0);
  });

  it('renders the six FAQs, the landing CTA, and drops the old gallery', () => {
    expect($('#Frequently-Asked-Questions .section-heading__eyebrow').text()).toBe(
      'good to know',
    );

    const questions = $('#Frequently-Asked-Questions h3')
      .map((_, el) => normalizeText($(el).text()))
      .get();

    expect(questions).toEqual(faqItems.map((item) => item.question));
    faqItems.forEach((item) => {
      expect(normalizeText($('#Frequently-Asked-Questions').text())).toContain(
        item.answer,
      );
    });

    expect(normalizeText($('.call-to-action h2').text())).toBe(
      'Exceptional events deserve the right soundtrack',
    );
    expect($('.call-to-action p').text()).toBe(
      "Let's bring your musical vision to life",
    );
    expect($('.call-to-action [data-mscf-open]').text()).toBe(
      'Reserve Your Date',
    );
    expect($('.call-to-action [data-mscf-open]').attr('data-track-event')).toBe(
      'cta_click',
    );

    expect($('.wp-block-gallery')).toHaveLength(0);
    expect($('.home-testi')).toHaveLength(0);
    expect(html).not.toContain('testimonial-teasers');
    expect(html).not.toContain('Inquire Now');
  });

  it('publishes the unchanged WebPage and FAQPage JSON-LD', () => {
    const all = schemas();
    const webPage = all.find((schema) => schema['@type'] === 'WebPage');
    const faq = all.find((schema) => schema['@type'] === 'FAQPage');

    expect(webPage).toMatchObject({
      url: canonicalUrl,
      headline: 'Destination Wedding DJ',
      mainEntityOfPage: canonicalUrl,
    });
    expect(faq.mainEntity).toHaveLength(6);
    expect(
      faq.mainEntity.map((item) => [item.name, item.acceptedAnswer.text]),
    ).toEqual(faqItems.map((item) => [item.question, item.answer]));
  });

  it('deletes only the two unused gallery images', () => {
    expect(
      fs.existsSync(
        path.join(root, 'public/images/Screenshot-2024-09-14-at-6.18.37-AM.jpg'),
      ),
    ).toBe(false);
    expect(
      fs.existsSync(path.join(root, 'public/images/epic-wedding-dance-party.jpg')),
    ).toBe(false);

    [
      'public/images/Screenshot-2024-09-14-at-6.15.51-AM.png',
      'public/images/Crafting-the-Perfect-Toast-DJ-Tips-for-a-Memorable-Wedding-Speech.jpg',
      'public/images/wedding-dj-toast.jpg',
      'public/images/epic-DJ-set-wedding-dance-party.jpg',
      'public/images/expert.png',
      'public/images/Screenshot-2024-09-14-at-6.18.37-AM-274x200.jpg',
      'public/images/epic-wedding-dance-party-300x200.jpg',
    ].forEach((relativePath) => {
      expect(fs.existsSync(path.join(root, relativePath))).toBe(true);
    });
  });
});
