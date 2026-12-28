const DEMO_SPEC = {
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

const DEMO_EVENT = {
  slug: 'maya-daniel-the-valencia-10-17-2026',
  event_name: 'Maya & Daniel',
  event_subtitle: 'Wedding celebration',
  event_date: '2026-10-17',
  event_date_display: 'Sat, Oct 17, 2026',
  venue_display: 'The Valencia · La Jolla',
  guest_count_display: '140 guests',
  coverage_display: '4:00 PM – 11:00 PM · Full day',
  total_investment: 7500,
  retainer_note: null,
  vision_summary:
    'Sophisticated cocktails and dinner at The Valencia with live sax, building into a packed dance floor late into the night.',
  vibe_tags: ['Groovy', 'Funky', 'Epic', 'Party Rocker'],
  spec_config: DEMO_SPEC,
  updated_at: '2026-12-27T20:00:00-08:00',
  contact_name: 'Maya & Daniel',
};

export function parseDemoMode(search) {
  const params = new URLSearchParams(
    search.startsWith('?') ? search.slice(1) : search,
  );
  const demo = params.get('demo');
  if (!demo) return null;
  const status =
    demo === '1' || demo === 'proposal'
      ? 'proposal'
      : demo === 'confirmed' || demo === 'booked' || demo === 'completed'
        ? demo
        : null;
  if (!status) return null;
  return {
    status,
    preview: params.get('preview') === '1',
  };
}

export function demoPayload(mode) {
  return {
    ok: true,
    demo: true,
    event: {
      ...DEMO_EVENT,
      status: mode.status,
      spec_config: { ...DEMO_SPEC },
      vibe_tags: [...DEMO_EVENT.vibe_tags],
    },
    preview: mode.preview
      ? {
          views: 4,
          unique: 2,
          last_viewed_at: new Date(Date.now() - 12 * 60 * 1000).toISOString(),
        }
      : undefined,
  };
}

export function isDemoSearch(search) {
  return parseDemoMode(search) != null;
}
