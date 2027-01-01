import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as cheerio from 'cheerio';
import { describe, expect, it } from 'vitest';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function read(rel) {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

describe('wedding planning questionnaire page', () => {
  const source = read('src/pages/wedding-planning/index.astro');
  const script = read('public/wedding-planning/pf.js');
  const styles = read('public/wedding-planning/pf.css');
  const processor = read('php/process-wedding-planning.php');
  const notification = read('php/templates/wedding-planning-notification.php');
  const $ = cheerio.load(source);
  const numberedSteps = $('.pf-step')
    .map((_, el) => Number($(el).attr('data-step')))
    .get()
    .filter((step) => step > 0);
  const fieldNames = [
    ...new Set(
      $('input[name], textarea[name]')
        .map((_, el) => $(el).attr('name').replace(/\[\]$/, ''))
        .get(),
    ),
  ];

  it('renders a welcome screen plus 10 numbered steps in the new order', () => {
    expect($('.pf-step[data-step="0"]')).toHaveLength(1);
    expect(numberedSteps).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect($('#pf-step-label').text()).toBe('Step 1 of 10');
    expect(
      $('.pf-step')
        .map((_, el) => $(el).find('h2, h1').first().text().replace(/\s+/g, ' ').trim())
        .get(),
    ).toEqual([
      'Welcome.',
      'What do you want to hear on the dance floor?',
      'Who are your must-play artists?',
      "Any songs or artists you'd rather not hear?",
      'Who will be on the dance floor?',
      'Which parts of your day would you like me involved in?',
      'Roughly when does each part happen?',
      'Which moments would you like music for?',
      'How involved should I be on the mic?',
      "Who's coordinating your day?",
      "Let's talk through your night.",
    ]);
    expect(source).toContain('name="tier"');
    expect(source).toContain('name="slug"');
    expect(source).not.toContain('name="ref"');
    expect($('link[href="/wedding-planning/pf.css?v=5"]')).toHaveLength(1);
    expect($('script[src="/wedding-planning/pf.js?v=6"]')).toHaveLength(1);
  });

  it('uses the approved welcome, skip, call, invite, and success copy', () => {
    const collapsed = source.replace(/\s+/g, ' ');
    expect(source).toContain('Welcome.');
    expect(collapsed).toContain(
      'A few details about your day, so I can bring ideas for your music to our creative call.',
    );
    expect(script).toContain(
      'A few details about your day, so I can put together ideas for your music.',
    );
    expect(collapsed).toContain(
      'It takes a few minutes, and rough answers are fine.',
    );
    expect(source).toContain('Begin');
    expect(source).toContain("Who are your must-play artists?");
    expect(collapsed).toContain(
      "Already told me what you're into? Add a few favorites or paste a playlist link.",
    );
    expect(source).toContain("Any songs or artists you'd rather not hear?");
    expect(source).toContain('Mostly our friends');
    expect(source).toContain('Afterparty (after the reception)');
    expect(source).toContain('Adjust the times as needed. Estimates are fine.');
    expect(source).toContain('Bouquet or garter toss');
    expect(source).toContain('Add more details');
    expect(source).toContain('Anything else I should know?');
    expect(source).toContain('Understated');
    expect(source).toContain('High energy');
    expect(source).toContain('Your call');
    expect(source).toContain("Who's coordinating your day?");
    expect(source).toContain("We're planning it ourselves");
    expect(source).toContain('Still deciding');
    expect(source).toContain("Let's talk through your night.");
    expect(collapsed).toContain(
      "A 20-minute Creative Direction Call over video, at 2:00 PM Pacific. Which day works best? I'll confirm the date with you.",
    );
    expect(source).toContain("Anything else you'd like me to know?");
    expect(source).toContain(
      "Anything you'd like me to know before we talk?",
    );
    expect(source).toContain(
      'What matters most to you, or any questions you have.',
    );
    expect(source).toContain('Send to Misha');
    expect(source).toContain('This form is by invitation.');
    expect(collapsed).toContain(
      "Open it from the link I sent you. Can't find it?",
    );
    expect(source).toContain('sms:+16197862664');
    expect(source).toContain('Thank you.');
    expect(script).toContain(
      "I'll look through everything and text you to confirm our call.",
    );
    expect(script).toContain(
      "I'll look through everything and be in touch soon.",
    );
    expect(script).toContain(
      "I'll look through everything and text you with the details.",
    );
    expect(source).toContain('Think of something else? Text me.');
    expect($('.pf-step[data-step="0"] .pf-eyebrow')).toHaveLength(0);
    expect($('.pf-welcome-photo').attr('src')).toBe(
      '/images/djmisha-chat.webp',
    );
    expect($('.pf-welcome-photo').attr('width')).toBe('120');
    expect($('.pf-welcome-photo').attr('height')).toBe('120');
    expect(source).not.toContain('70&apos;s');
    expect(source).toContain('>70s<');
    expect(source).not.toContain('💍');
    expect(source).not.toContain('✍️');
  });

  it('drops removed screens and leftover snapshot fields', () => {
    expect(source).not.toContain('name="space_type[]"');
    expect(source).not.toContain('name="separate_sound[]"');
    expect(source).not.toContain('name="wedding_priorities"');
    expect(source).not.toContain(
      'Which of your spaces need their own sound system?',
    );
    expect(source).not.toContain(
      'Tell us about the space(s) where the music will happen.',
    );
    expect(source).not.toContain('Wedding priorities');
    expect(source).not.toContain('Any burning questions for DJ Misha?');
    expect(source).not.toContain('Google reviews');
    expect(source).not.toContain('What happens next');
    expect(processor).not.toContain('space_type');
    expect(processor).not.toContain('separate_sound');
    expect(processor).not.toContain('wedding_priorities');
    expect(notification).not.toContain('LEAD SNAPSHOT');
    expect(notification).not.toContain('Wedding Package / Tier');
    expect(notification).not.toContain('Not provided');
    expect(notification).not.toContain('(requested, not confirmed)');
    expect(notification).not.toContain('(adjusted)');
  });

  it('keeps HTML, JS, PHP, and email fields in 1-to-1 parity', () => {
    const expectedFields = [
      'name',
      'website',
      'tier',
      'slug',
      'music_styles',
      'favorite_songs',
      'songs_to_skip',
      'clean_lyrics',
      'dancers',
      'parts_of_day',
      'timeline_ceremony_start',
      'timeline_ceremony_end',
      'timeline_ceremony_touched',
      'timeline_cocktail_hour_start',
      'timeline_cocktail_hour_end',
      'timeline_cocktail_hour_touched',
      'timeline_reception_dinner_start',
      'timeline_reception_dinner_end',
      'timeline_reception_dinner_touched',
      'timeline_dance_party_start',
      'timeline_dance_party_end',
      'timeline_dance_party_touched',
      'timeline_afterparty_start',
      'timeline_afterparty_end',
      'timeline_afterparty_touched',
      'key_moments_other_enabled',
      'key_moments',
      'key_moments_other',
      'mc_style',
      'coordinator',
      'meeting_day',
      'anything_else',
    ];
    expect(fieldNames.sort()).toEqual([...expectedFields].sort());

    for (const field of expectedFields) {
      if (field === 'website') continue;
      expect(processor).toContain(`$_POST['${field}']`);
    }

    expect(notification).toContain(
      'What do you want to hear on the dance floor?',
    );
    expect(notification).toContain('Who are your must-play artists?');
    expect(notification).toContain(
      "Any songs or artists you'd rather not hear?",
    );
    expect(notification).toContain('Who will be on the dance floor?');
    expect(notification).toContain(
      'Which parts of your day would you like me involved in?',
    );
    expect(notification).toContain('Roughly when does each part happen?');
    expect(notification).toContain('Which moments would you like music for?');
    expect(notification).toContain('How involved should I be on the mic?');
    expect(notification).toContain("Who's coordinating your day?");
    expect(notification).toContain('YOUR MUSIC');
    expect(notification).toContain('YOUR DAY');
    expect(notification).toContain('CREATIVE DIRECTION CALL');
    expect(notification).toContain('Creative Direction Call');
    expect(notification).not.toContain('PRIORITIES');
    expect(notification).toContain('Additional notes');
  });

  it('keeps the standalone script and stylesheet free of removed-screen logic', () => {
    expect(script).toContain("const STORAGE_KEY = 'pf-state-v6'");
    expect(script).toContain('wedding-planning-lookup.php');
    expect(script).not.toContain("params.get('name')");
    expect(script).not.toContain("params.get('tier')");
    expect(script).not.toContain("params.get('ref')");
    expect(script).not.toContain('space_type');
    expect(script).not.toContain('separate_sound');
    expect(script).not.toContain('wedding_priorities');
    expect(styles).toContain('.pf-welcome-photo');
    expect(styles).toMatch(/\.pf-welcome-photo\s*\{[^}]*border-radius:\s*50%/);
    expect(styles).not.toContain('.pf-eyebrow');
    expect(styles).not.toMatch(/\*\s*\{[^}]*border-radius/);
    expect(styles).not.toContain('.pf-budget-');
  });
});
