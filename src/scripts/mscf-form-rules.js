/**
 * Pure helpers for MultiStepContactForm Step 2 / Step 4 rules.
 * Kept free of DOM access so unit tests can cover every branch.
 */

export const EVENT_TYPES = ['wedding', 'corporate', 'private', 'destination'];
export const FORMATS = ['custom-dj', 'dj-sax', 'vinyl'];
export const SOUND_OPTIONS = ['essential', 'club', 'concert', 'venue'];
export const LIGHTING_OPTIONS = ['none', 'dance-floor', 'club', 'concert'];

export const EVENT_TYPE_LABELS = {
  wedding: 'Wedding',
  corporate: 'Corporate',
  private: 'Private',
  destination: 'Destination',
};

export const FORMAT_LABELS = {
  'custom-dj': 'Custom DJ Set',
  'dj-sax': 'DJ & Saxophone',
  vinyl: 'Vinyl Only',
};

export const SOUND_LABELS = {
  essential: 'Essential',
  club: 'Club',
  concert: 'Concert',
  venue: 'Venue provides sound',
};

export const LIGHTING_LABELS = {
  none: 'None',
  'dance-floor': 'Dance Floor',
  club: 'Club',
  concert: 'Concert',
};

export function normalizeEventType(value) {
  const raw = String(value || '')
    .trim()
    .toLowerCase();
  if (raw === 'party' || raw === 'private-party' || raw === 'birthday') {
    return 'private';
  }
  return EVENT_TYPES.indexOf(raw) !== -1 ? raw : '';
}

export function normalizeFormat(value) {
  const raw = String(value || '')
    .trim()
    .toLowerCase();
  if (raw === 'custom' || raw === 'custom dj set' || raw === 'dj') {
    return 'custom-dj';
  }
  if (raw === 'sax' || raw === 'dj & saxophone' || raw === 'dj-saxophone') {
    return 'dj-sax';
  }
  if (raw === 'vinyl only' || raw === 'vinyl-only') {
    return 'vinyl';
  }
  return FORMATS.indexOf(raw) !== -1 ? raw : '';
}

export function customDjPrice(eventType) {
  return normalizeEventType(eventType) === 'private'
    ? 'From $2,000'
    : 'From $2,500';
}

export function formatPrice(format, eventType) {
  const normalized = normalizeFormat(format) || 'custom-dj';
  if (normalized === 'dj-sax') return '$4,000 – $5,000';
  if (normalized === 'vinyl') return 'From $2,500';
  return customDjPrice(eventType);
}

export function soundDefaultForGuests(guests) {
  const count = parseInt(guests, 10);
  if (!Number.isFinite(count) || count < 100) return 'essential';
  if (count <= 200) return 'club';
  return 'concert';
}

export function showsVenueSound(eventType) {
  const normalized = normalizeEventType(eventType);
  return normalized === 'corporate' || normalized === 'destination';
}

export function lightingDefault() {
  return 'none';
}

export function recapGuestLabel(attendance) {
  const count = parseInt(attendance, 10);
  if (!Number.isFinite(count)) return '';
  return (count >= 250 ? '250+' : String(count)) + ' guests';
}

export function recapSoundLabel(sound) {
  if (sound === 'venue') return 'Venue provides sound';
  const label = SOUND_LABELS[sound];
  return label ? label + ' Sound' : '';
}

export function recapLightingLabel(lighting) {
  const label = LIGHTING_LABELS[lighting];
  return label ? 'Lighting: ' + label : '';
}

export function buildStep5RecapTokens({
  eventType,
  attendance,
  format,
  sound,
  lighting,
  uplighting,
  weddingPackage,
  weddingAddons,
} = {}) {
  if (normalizeEventType(eventType) === 'wedding') {
    const tokens = [
      eventTypeLabel(eventType),
      recapGuestLabel(attendance),
      weddingPackageLabel(weddingPackage),
    ].filter(Boolean);

    if (normalizeWeddingTier(weddingPackage) === 'essentials') {
      normalizeWeddingAddons(weddingAddons).forEach(function (addon) {
        const label = weddingAddonLabel(addon);
        if (label) tokens.push(label);
      });
    }
    return tokens;
  }

  const tokens = [
    eventTypeLabel(eventType),
    recapGuestLabel(attendance),
    formatLabel(format) || formatLabel('custom-dj'),
    recapSoundLabel(sound),
    recapLightingLabel(lighting),
  ].filter(Boolean);

  if (uplighting) tokens.push('Uplighting');
  return tokens;
}

export function buildStep5RecapText(selection) {
  return buildStep5RecapTokens(selection).join(' · ');
}

export function parseContactQuery(search) {
  const params = new URLSearchParams(String(search || '').replace(/^\?/, ''));
  return {
    eventType: normalizeEventType(
      params.get('event') || params.get('eventType') || '',
    ),
    format: normalizeFormat(params.get('format') || ''),
  };
}

export function composeServiceSummary(format, eventType) {
  const normalizedFormat = normalizeFormat(format) || 'custom-dj';
  const label = FORMAT_LABELS[normalizedFormat];
  const price = formatPrice(normalizedFormat, eventType);
  return label + ' — 4 hrs (' + price + ')';
}

export function eventTypeLabel(eventType) {
  return EVENT_TYPE_LABELS[normalizeEventType(eventType)] || '';
}

export function formatLabel(format) {
  return FORMAT_LABELS[normalizeFormat(format)] || '';
}

export function soundLabel(sound) {
  return SOUND_LABELS[sound] || '';
}

export function lightingLabel(lighting) {
  return LIGHTING_LABELS[lighting] || '';
}

export function resolvePreselection({
  search,
  propEventType,
  propFormat,
} = {}) {
  const query = parseContactQuery(search);
  return {
    eventType: query.eventType || normalizeEventType(propEventType),
    format: query.format || normalizeFormat(propFormat),
  };
}

/** @type {Record<string, string>} */
const SERVICE_CONTACT_HREFS = {
  '/services/wedding-dj-in-san-diego/': '/contact/?event=wedding',
  '/services/destination-wedding-dj/': '/contact/?event=destination',
  '/services/corporate-event-dj-in-san-diego/': '/contact/?event=corporate',
  '/services/party-birthday-dj-in-san-diego/': '/contact/?event=private',
  '/services/vinyl-dj-san-diego/': '/contact/?format=vinyl',
  '/dj-saxophone/': '/contact/?format=dj-sax',
};

/** @param {string} pathname */
export function getContactHref(pathname) {
  const path = pathname.endsWith('/') ? pathname : pathname + '/';
  return Object.prototype.hasOwnProperty.call(SERVICE_CONTACT_HREFS, path)
    ? SERVICE_CONTACT_HREFS[path]
    : '/contact/';
}

export const WEDDING_TIERS = ['essentials', 'signature', 'luxury'];

export const WEDDING_TIER_PRESETS = {
  essentials: {
    eventType: 'wedding',
    format: 'custom-dj',
    sound: 'essential',
    lighting: 'dance-floor',
    uplighting: false,
  },
  signature: {
    eventType: 'wedding',
    format: 'dj-sax',
    sound: 'club',
    lighting: 'club',
    uplighting: true,
  },
  luxury: {
    eventType: 'wedding',
    format: 'dj-sax',
    sound: 'concert',
    lighting: 'concert',
    uplighting: true,
  },
};

export function normalizeWeddingTier(value) {
  const raw = String(value || '')
    .trim()
    .toLowerCase();
  return WEDDING_TIERS.indexOf(raw) !== -1 ? raw : '';
}

export function weddingTierPreset(value) {
  const tier = normalizeWeddingTier(value);
  return tier ? WEDDING_TIER_PRESETS[tier] : null;
}

export const WEDDING_PACKAGE_LABELS = {
  essentials: 'Essentials',
  signature: 'Signature',
  luxury: 'Luxury',
};

export const WEDDING_PACKAGE_PRICES = {
  essentials: 'From $2,500',
  signature: 'From $7,500',
  luxury: 'From $13,500',
};

export const WEDDING_ADDONS = [
  'ceremony-sound',
  'live-saxophone',
  'club-sound',
  'uplighting',
];

export const WEDDING_ADDON_LABELS = {
  'ceremony-sound': 'Ceremony & cocktail sound',
  'live-saxophone': 'Live Saxophone',
  'club-sound': 'Club Sound with subs',
  uplighting: 'Architectural Uplighting',
};

export function weddingPackageLabel(value) {
  return WEDDING_PACKAGE_LABELS[normalizeWeddingTier(value)] || '';
}

export function weddingPackagePrice(value) {
  return WEDDING_PACKAGE_PRICES[normalizeWeddingTier(value)] || '';
}

export function weddingAddonLabel(value) {
  return WEDDING_ADDON_LABELS[String(value || '').trim()] || '';
}

export function normalizeWeddingAddons(values) {
  const list = Array.isArray(values) ? values : [];
  return WEDDING_ADDONS.filter((addon) => list.indexOf(addon) !== -1);
}

export function weddingPackageDefaultForGuests(guests) {
  const count = parseInt(guests, 10);
  if (!Number.isFinite(count) || count < 150) return 'essentials';
  return 'signature';
}

export function composeWeddingServiceSummary(tier) {
  const normalized = normalizeWeddingTier(tier) || 'essentials';
  return (
    WEDDING_PACKAGE_LABELS[normalized] +
    ' — ' +
    WEDDING_PACKAGE_PRICES[normalized]
  );
}
