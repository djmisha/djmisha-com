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
  const $ = cheerio.load(source);
  const numberedSteps = $('.pf-step')
    .map((_, el) => Number($(el).attr('data-step')))
    .get()
    .filter((step) => step > 0);

  it('renders a welcome screen plus 15 numbered steps', () => {
    expect($('.pf-step[data-step="0"]')).toHaveLength(1);
    expect(numberedSteps).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15,
    ]);
    expect($('#pf-step-label').text()).toBe('Step 1 of 15');
    expect(source).toContain('name="tier"');
  });

  it('uses the approved welcome, stay-away, lighting, call, and success copy', () => {
    expect(source).toContain(
      'A few quick details so our call is all about your night.',
    );
    expect(source).toContain(
      'It takes a few minutes, and ballpark answers are perfect.',
    );
    expect(source).toContain('Any songs or artists you&apos;d rather not hear?');
    expect($('.pf-step[data-step="11"] .pf-help').text().replace(/\s+/g, ' ')).toContain(
      'Specific titles or artists help most. Leave blank if nothing comes to mind',
    );
    expect(source).toContain('Clean / radio-edit lyrics only');
    expect(source).toContain('Dance Floor Lighting');
    expect(source).toContain('Club Lighting');
    expect(source).toContain('Concert Lighting');
    expect(source).toContain('Architectural Uplighting');
    expect(
      $('.pf-step[data-step="12"] .pf-help').text().replace(/\s+/g, ' '),
    ).toContain(
      'Optional: tell me about your room. Keeping it simple? Skip ahead',
    );
    expect(source).toContain('Any burning questions for DJ Misha?');
    expect(source).toContain('Creative Direction Call with DJ Misha');
    expect(source).toContain('2:00 PM Pacific');
    expect($('#pf-success').text().replace(/\s+/g, ' ')).toContain(
      "I'll review this before our call and come with tailored ideas",
    );
  });

  it('marks music genres and lighting as optional and drops removed screens', () => {
    const genres = $('.pf-step[data-step="8"]');
    const lighting = $('.pf-step[data-step="12"]');
    expect(genres.find('.pf-help').text()).toMatch(/Optional/);
    expect(lighting.find('.pf-help').text()).toMatch(/Optional/);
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

  it('keeps the standalone script and stylesheet free of removed-screen logic', () => {
    expect(script).toContain("const STORAGE_KEY = 'pf-state-v3'");
    expect(script).toContain("params.get('tier')");
    expect(script).not.toContain('budget_min');
    expect(script).not.toContain('addons[]');
    expect(script).not.toContain('music_involvement');
    expect(script).not.toContain('decision_stage');
    expect(styles).not.toContain('.pf-budget-');
    expect(styles).not.toContain('.pf-no-go-grid');
  });
});
