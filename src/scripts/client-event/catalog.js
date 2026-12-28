import catalog from '../../data/client-event-catalog.json';

export const CLIENT_EVENT_CATALOG = catalog;

const PERFORMANCE_FORMATS = Object.keys(catalog.performance_format.formats);
const SOUND_TIERS = Object.keys(catalog.sound.tiers);
const WIRELESS_MICS = Object.keys(catalog.sound.wireless_mics);
const AUDIO_ZONES = Object.keys(catalog.sound.audio_zones);
const LIGHTING_TIERS = Object.keys(
  catalog.lighting_and_dj_booth.lighting_tiers,
);
const BOOTH_TIERS = Object.keys(catalog.lighting_and_dj_booth.booth_tiers);
const STATUSES = Object.keys(catalog.status_labels);
const CEREMONY_COVERAGE = ['full', 'reception_only', 'none'];

function asBool(value) {
  return value === true || value === 1 || value === '1' || value === 'true';
}

function asKey(value, allowed) {
  if (value == null || value === '' || value === false) return null;
  const key = String(value);
  return allowed.includes(key) ? key : null;
}

function asOverride(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
}

export function normalizeSpecConfig(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  const ceremonyCoverage =
    asKey(source.ceremony_coverage, CEREMONY_COVERAGE) ||
    (asBool(source.include_ceremony_drawer) ? 'full' : 'none');

  return {
    performance_format:
      asKey(source.performance_format, PERFORMANCE_FORMATS) || 'custom_dj',
    include_sax: asBool(source.include_sax),
    include_mc: asBool(source.include_mc),
    sound_tier: asKey(source.sound_tier, SOUND_TIERS),
    sound_override: asOverride(source.sound_override),
    wireless_mics: asKey(source.wireless_mics, WIRELESS_MICS),
    audio_zone: asKey(source.audio_zone, AUDIO_ZONES),
    lighting_tier: asKey(source.lighting_tier, LIGHTING_TIERS),
    lighting_override: asOverride(source.lighting_override),
    include_uplighting: asBool(source.include_uplighting),
    booth_tier: asKey(source.booth_tier, BOOTH_TIERS),
    include_planning_coordination: asBool(source.include_planning_coordination),
    include_coi: asBool(source.include_coi),
    include_early_arrival_backup: asBool(source.include_early_arrival_backup),
    is_wedding: asBool(source.is_wedding),
    ceremony_coverage: ceremonyCoverage,
    custom_note: asOverride(source.custom_note),
  };
}

export function statusLabels(status) {
  const key = STATUSES.includes(status) ? status : 'proposal';
  return catalog.status_labels[key];
}

export function lightingHeading(spec) {
  const hasLighting = Boolean(spec.lighting_tier) || spec.include_uplighting;
  const hasBooth = Boolean(spec.booth_tier);
  if (hasLighting && hasBooth) {
    return catalog.lighting_and_dj_booth.headings.both;
  }
  if (hasLighting) return catalog.lighting_and_dj_booth.headings.lighting_only;
  if (hasBooth) return catalog.lighting_and_dj_booth.headings.booth_only;
  return null;
}

export function resolveSoundLine(spec) {
  if (!spec.sound_tier) return null;
  if (spec.sound_tier === 'concert' && spec.sound_override) {
    return spec.sound_override;
  }
  return catalog.sound.tiers[spec.sound_tier];
}

export function resolveLightingLine(spec) {
  if (!spec.lighting_tier) return null;
  if (spec.lighting_tier === 'concert' && spec.lighting_override) {
    return spec.lighting_override;
  }
  return catalog.lighting_and_dj_booth.lighting_tiers[spec.lighting_tier];
}

export function resolveSpecGroups(rawSpec) {
  const spec = normalizeSpecConfig(rawSpec);
  const groups = [];

  const performanceItems = [
    catalog.performance_format.formats[spec.performance_format],
  ];
  if (spec.include_sax) {
    performanceItems.push(catalog.performance_format.addons.include_sax);
  }
  if (spec.include_mc) {
    performanceItems.push(catalog.performance_format.addons.include_mc);
  }
  groups.push({
    heading: catalog.performance_format.heading,
    items: performanceItems,
  });

  const soundItems = [];
  const soundLine = resolveSoundLine(spec);
  if (soundLine) soundItems.push(soundLine);
  if (spec.wireless_mics) {
    soundItems.push(catalog.sound.wireless_mics[spec.wireless_mics]);
  }
  if (spec.audio_zone) {
    soundItems.push(catalog.sound.audio_zones[spec.audio_zone]);
  }
  if (soundItems.length > 0) {
    groups.push({ heading: catalog.sound.heading, items: soundItems });
  }

  const lightingTitle = lightingHeading(spec);
  if (lightingTitle) {
    const lightingItems = [];
    const lightingLine = resolveLightingLine(spec);
    if (lightingLine) lightingItems.push(lightingLine);
    if (spec.include_uplighting) {
      lightingItems.push(catalog.lighting_and_dj_booth.uplighting);
    }
    if (spec.booth_tier) {
      lightingItems.push(
        catalog.lighting_and_dj_booth.booth_tiers[spec.booth_tier],
      );
    }
    groups.push({ heading: lightingTitle, items: lightingItems });
  }

  const planningItems = [];
  if (spec.include_planning_coordination) {
    planningItems.push(
      catalog.planning_and_logistics.items.include_planning_coordination,
    );
  }
  if (spec.include_coi) {
    planningItems.push(catalog.planning_and_logistics.items.include_coi);
  }
  if (spec.include_early_arrival_backup) {
    planningItems.push(
      catalog.planning_and_logistics.items.include_early_arrival_backup,
    );
  }
  if (planningItems.length > 0) {
    groups.push({
      heading: catalog.planning_and_logistics.heading,
      items: planningItems,
    });
  }

  return { spec, groups, customNote: spec.custom_note };
}

export function resolveDrawerGroups(rawSpec) {
  const spec = normalizeSpecConfig(rawSpec);
  const groups = [];
  const drawer = catalog.drawer.groups;

  groups.push({
    heading: drawer.planning_coordination.heading,
    items: [...drawer.planning_coordination.items],
  });

  if (spec.is_wedding && spec.ceremony_coverage !== 'none') {
    if (spec.ceremony_coverage === 'reception_only') {
      groups.push({
        heading: drawer.ceremony_dinner.heading_reception_only,
        items: [drawer.ceremony_dinner.toast_item],
      });
    } else {
      groups.push({
        heading: drawer.ceremony_dinner.heading_full,
        items: [
          ...drawer.ceremony_dinner.ceremony_items,
          drawer.ceremony_dinner.toast_item,
        ],
      });
    }
  }

  const venueItems = [];
  if (spec.sound_tier === 'venue_provided') {
    venueItems.push(drawer.venue_readiness.venue_av_integration);
  } else {
    venueItems.push(drawer.venue_readiness.speaker_placement);
  }
  if (spec.lighting_tier || spec.include_uplighting) {
    venueItems.push(drawer.venue_readiness.lighting_design);
  }
  if (spec.include_coi) venueItems.push(drawer.venue_readiness.coi);
  if (spec.include_early_arrival_backup) {
    venueItems.push(drawer.venue_readiness.early_arrival_backup);
  }
  if (venueItems.length > 0) {
    groups.push({
      heading: drawer.venue_readiness.heading,
      items: venueItems,
    });
  }

  return groups;
}

export function formatInvestment(amount) {
  const value = Number(amount);
  if (!Number.isFinite(value)) return '';
  return `$${Math.round(value).toLocaleString('en-US')}`;
}

export function interpolate(template, values) {
  return String(template).replace(/\{([a-z0-9_]+)\}/gi, (_, key) =>
    values[key] == null ? '' : String(values[key]),
  );
}

export function formatUpdatedStamp(iso) {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const formatted = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'America/Los_Angeles',
  }).format(date);
  return `Updated ${formatted}`;
}

export function formatRelativeTime(iso, now = Date.now()) {
  if (!iso) return 'never';
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return 'never';
  const deltaSec = Math.max(0, Math.round((now - then) / 1000));
  if (deltaSec < 60) return 'just now';
  const minutes = Math.round(deltaSec / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 48) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return `${days}d ago`;
}

export function retainerLines(retainerNote) {
  const override = asOverride(retainerNote);
  if (override) {
    return override
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean);
  }
  return [catalog.ui.retainer_line_1, catalog.ui.retainer_line_2];
}
