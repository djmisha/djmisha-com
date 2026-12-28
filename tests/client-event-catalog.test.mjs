import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  CLIENT_EVENT_CATALOG,
  lightingHeading,
  normalizeSpecConfig,
  resolveDrawerGroups,
  resolveSpecGroups,
  retainerLines,
  statusLabels,
} from '../src/scripts/client-event/catalog.js';
import { parseDemoMode, demoPayload } from '../src/scripts/client-event/demo.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const locked = fs.readFileSync(
  path.join(root, 'src/data/client-event-catalog.json'),
  'utf8',
);
const phpCatalog = fs.readFileSync(
  path.join(root, 'php/client-event-catalog.json'),
  'utf8',
);

const weddingSpec = {
  performance_format: 'custom_dj',
  include_sax: true,
  include_mc: true,
  sound_tier: 'club',
  wireless_mics: 'ceremony_and_toasts',
  audio_zone: 'ceremony_and_cocktail',
  lighting_tier: 'club',
  include_uplighting: true,
  booth_tier: 'custom_facade',
  include_planning_coordination: true,
  include_coi: true,
  include_early_arrival_backup: true,
  is_wedding: true,
  ceremony_coverage: 'full',
};

describe('client event locked catalog', () => {
  it('commits the locked catalog verbatim and mirrors it for PHP', () => {
    expect(phpCatalog).toBe(locked);
    expect(JSON.parse(locked).ui.footer_name).toBe('DJ Misha');
    expect(JSON.parse(locked).ui.primary_cta).toBe(
      "Sounds good — let's move forward",
    );
    expect(CLIENT_EVENT_CATALOG.lighting_and_dj_booth.headings.both).toBe(
      'Lighting & DJ Booth',
    );
  });

  it('builds dynamic lighting headings and hides the group when empty', () => {
    expect(lightingHeading(normalizeSpecConfig(weddingSpec))).toBe(
      'Lighting & DJ Booth',
    );
    expect(
      lightingHeading(
        normalizeSpecConfig({
          ...weddingSpec,
          booth_tier: null,
        }),
      ),
    ).toBe('Lighting');
    expect(
      lightingHeading(
        normalizeSpecConfig({
          ...weddingSpec,
          lighting_tier: null,
          include_uplighting: false,
        }),
      ),
    ).toBe('DJ Booth');
    expect(
      lightingHeading(
        normalizeSpecConfig({
          ...weddingSpec,
          lighting_tier: null,
          include_uplighting: false,
          booth_tier: null,
        }),
      ),
    ).toBeNull();
    expect(
      resolveSpecGroups({
        ...weddingSpec,
        lighting_tier: null,
        include_uplighting: false,
        booth_tier: null,
      }).groups.map((group) => group.heading),
    ).not.toContain('Lighting & DJ Booth');
  });

  it('gates wedding drawer copy and swaps venue-provided speaker placement', () => {
    expect(resolveDrawerGroups(weddingSpec).map((group) => group.heading)).toEqual(
      [
        'PLANNING & COORDINATION',
        'CEREMONY & DINNER EXECUTION',
        'VENUE & PRODUCTION READINESS',
      ],
    );
    expect(
      resolveDrawerGroups({
        ...weddingSpec,
        ceremony_coverage: 'reception_only',
      }).find((group) => group.heading === 'DINNER & TOASTS EXECUTION')?.items,
    ).toEqual(['Toast-giver microphone coaching']);
    expect(
      resolveDrawerGroups({
        ...weddingSpec,
        is_wedding: false,
        ceremony_coverage: 'none',
      }).map((group) => group.heading),
    ).toEqual(['PLANNING & COORDINATION', 'VENUE & PRODUCTION READINESS']);
    expect(
      resolveDrawerGroups({
        ...weddingSpec,
        sound_tier: 'venue_provided',
      }).at(-1)?.items[0],
    ).toBe('Direct AV integration & soundcheck with venue tech');
  });

  it('uses locked status labels, concert overrides, and retainer overrides', () => {
    expect(statusLabels('proposal').secondary_cta).toBe(
      'Have a question or want a change?',
    );
    expect(statusLabels('confirmed').secondary_cta).toBe('Have a question?');
    expect(statusLabels('confirmed').note_placeholder).toBe(
      'What can we help with?',
    );
    expect(statusLabels('booked').eyebrow).toBe('RESERVED · DJ MISHA');
    expect(statusLabels('booked').spec_heading).toBe('YOUR EVENT DETAILS');
    expect(
      resolveSpecGroups({
        ...weddingSpec,
        sound_tier: 'concert',
        sound_override: 'Concert Sound — line array sized to the ballroom',
      }).groups.find((group) => group.heading === 'Sound')?.items[0],
    ).toBe('Concert Sound — line array sized to the ballroom');
    expect(retainerLines('Net-30 purchase order accepted.')).toEqual([
      'Net-30 purchase order accepted.',
    ]);
    expect(retainerLines(null)).toEqual([
      '50% retainer at signing reserves your date.',
      'Dates are booked first come, first served.',
    ]);
  });

  it('parses demo modes used on Netlify previews', () => {
    expect(parseDemoMode('?demo=1')?.status).toBe('proposal');
    expect(parseDemoMode('?demo=proposal')?.status).toBe('proposal');
    expect(parseDemoMode('?demo=confirmed')?.status).toBe('confirmed');
    expect(parseDemoMode('?demo=booked')?.status).toBe('booked');
    expect(parseDemoMode('?demo=proposal&preview=1')).toEqual({
      status: 'proposal',
      preview: true,
    });
    expect(demoPayload({ status: 'proposal', preview: true }).preview.views).toBe(
      4,
    );
    expect(demoPayload({ status: 'booked', preview: false }).event.status).toBe(
      'booked',
    );
  });
});

