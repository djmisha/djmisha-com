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

  it('renders a welcome screen plus 14 numbered steps', () => {
    expect($('.pf-step[data-step="0"]')).toHaveLength(1);
    expect(numberedSteps).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14,
    ]);
    expect($('#pf-step-label').text()).toBe('Step 1 of 14');
    expect(source).toContain('name="tier"');
    expect(source).toContain('name="ref"');
    expect($('meta[name="description"]').attr('content')).not.toMatch(
      /lighting/i,
    );
  });

  it('uses the approved welcome, stay-away, call, and success copy', () => {
    expect($('.pf-step[data-step="0"]').text().replace(/\s+/g, ' ')).toContain(
      'A few quick details so our creative call is all about your night.',
    );
    expect(source).toContain(
      'It takes a few minutes, and ballpark answers are perfect.',
    );
    expect(source).toContain('Any songs or artists you&apos;d rather not hear?');
    expect(
      $('.pf-step[data-step="11"] .pf-help').text().replace(/\s+/g, ' '),
    ).toContain(
      'Specific titles or artists help most. Leave blank if nothing comes to mind',
    );
    expect(source).toContain('Clean / radio-edit lyrics only');
    expect(source).toContain('Any burning questions for DJ Misha?');
    expect(source).toContain('Creative Direction Call with DJ Misha');
    expect(source).toContain('2:00 PM Pacific');
    expect($('#pf-success').text().replace(/\s+/g, ' ')).toContain(
      "I'll review this before our call and come with tailored ideas",
    );
  });

  it('marks music genres as optional and drops removed screens', () => {
    const genres = $('.pf-step[data-step="8"]');
    expect(genres.find('.pf-help').text()).toMatch(/Optional/);
    expect(source).not.toContain('name="lighting[]"');
    expect(source).not.toContain('Which lighting services interest you?');
    expect(source).not.toContain('Dance Floor Lighting');
    expect(source).not.toContain('name="addons[]"');
    expect(source).not.toContain('Live Saxophone');
    expect(source).not.toContain('Vinyl Only');
    expect(source).not.toContain('Live guitar');
    expect(source).not.toContain('Portrait lounge');
    expect(source).not.toContain('Basic dance floor lighting');
    expect(source).not.toContain('music_involvement');
    expect(source).not.toContain('planning_style');
    expect(source).not.toContain('budget_min');
    expect(source).not.toContain('spending_mindset');
    expect(source).not.toContain('decision_stage');
    expect(source).not.toContain('contact_method');
    expect(source).not.toContain('songs_to_skip_categories');
    expect(source).not.toContain('Overplayed Wedding Classics');
    expect(source).not.toContain('Meet & Greet');
    expect(source).not.toContain(
      'What would you need to hear from us to feel 100% confident booking?',
    );
    expect(source).not.toContain(
      'We&apos;ll present a package that best fits your details.',
    );
  });

  it('keeps HTML, JS, PHP, and email fields in 1-to-1 parity', () => {
    const expectedFields = [
      'name',
      'website',
      'tier',
      'ref',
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
      'space_type',
      'space_type_other',
      'separate_sound',
      'key_moments_other_enabled',
      'key_moments',
      'key_moments_other',
      'mc_style',
      'coordinator',
      'music_styles',
      'favorite_songs',
      'dancers',
      'songs_to_skip',
      'clean_lyrics',
      'wedding_priorities',
      'anything_else',
      'meeting_day',
    ];
    expect(fieldNames.sort()).toEqual([...expectedFields].sort());

    for (const field of expectedFields) {
      if (field === 'website') continue;
      expect(processor).toContain(`$_POST['${field}']`);
    }

    expect(notification).toContain('Which parts of your day would you like us involved in?');
    expect(notification).toContain('What does your event timeline look like?');
    expect(notification).toContain(
      'Tell us about the space(s) where the music will happen.',
    );
    expect(notification).toContain(
      'Which of your spaces need their own sound system?',
    );
    expect(notification).toContain('Which key moments would you like to highlight?');
    expect(notification).toContain('What kind of MC style fits your day?');
    expect(notification).toContain(
      'Do you have a wedding planner or day-of coordinator?',
    );
    expect(notification).toContain('What do you want to hear on the dance floor?');
    expect(notification).toContain(
      'Any songs or artists that make you lose it on the dance floor?',
    );
    expect(notification).toContain('Who will be on the dance floor?');
    expect(notification).toContain("Any songs or artists you\\'d rather not hear?");
    expect(notification).toContain('Clean / radio-edit lyrics only');
    expect(notification).toContain(
      'Tell us what is most important to you on your wedding day.',
    );
    expect(notification).toContain('Any burning questions for DJ Misha?');
    expect(notification).toContain('Creative Direction Call');
    expect(notification).toContain('Wedding Package / Tier:');
  });

  it('keeps the standalone script and stylesheet free of removed-screen logic', () => {
    expect(script).toContain("const STORAGE_KEY = 'pf-state-v4'");
    expect(script).toContain("params.get('tier')");
    expect(script).toContain("params.get('ref')");
    expect(script).not.toContain('budget_min');
    expect(script).not.toContain('addons[]');
    expect(script).not.toContain('lighting[]');
    expect(script).not.toContain('music_involvement');
    expect(script).not.toContain('decision_stage');
    expect(processor).not.toContain('lighting');
    expect(notification).not.toContain('lighting');
    expect(styles).not.toContain('.pf-budget-');
    expect(styles).not.toContain('.pf-no-go-grid');
  });
});
