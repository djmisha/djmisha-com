import { describe, expect, it } from 'vitest';
import {
  buildStep5RecapText,
  buildStep5RecapTokens,
  composeServiceSummary,
  customDjPrice,
  formatPrice,
  lightingDefault,
  normalizeEventType,
  normalizeFormat,
  parseContactQuery,
  resolvePreselection,
  getContactHref,
  showsVenueSound,
  soundDefaultForGuests,
  normalizeWeddingTier,
  weddingTierPreset,
  weddingPackageDefaultForGuests,
} from '../src/scripts/mscf-form-rules.js';

describe('mscf form rules', () => {
  it('normalizes event types and formats, including aliases', () => {
    expect(normalizeEventType('Wedding')).toBe('wedding');
    expect(normalizeEventType('party')).toBe('private');
    expect(normalizeEventType('unknown')).toBe('');
    expect(normalizeFormat('DJ & Saxophone')).toBe('dj-sax');
    expect(normalizeFormat('vinyl-only')).toBe('vinyl');
    expect(normalizeFormat('custom')).toBe('custom-dj');
    expect(normalizeFormat('nope')).toBe('');
  });

  it('switches Custom DJ Set pricing for Private and keeps other rates stable', () => {
    expect(customDjPrice('private')).toBe('From $2,000');
    expect(customDjPrice('wedding')).toBe('From $2,500');
    expect(customDjPrice('corporate')).toBe('From $2,500');
    expect(customDjPrice('destination')).toBe('From $2,500');
    expect(customDjPrice('')).toBe('From $2,500');
    expect(formatPrice('dj-sax', 'private')).toBe('$4,000 – $5,000');
    expect(formatPrice('dj-sax', 'wedding')).toBe('$4,000 – $5,000');
    expect(formatPrice('dj-sax', 'wedding')).not.toBe('$4,000');
    expect(formatPrice('vinyl', 'corporate')).toBe('From $2,500');
    expect(composeServiceSummary('custom-dj', 'private')).toBe(
      'Custom DJ Set — 4 hrs (From $2,000)',
    );
  });

  it('maps guest-count cutoffs onto Sound defaults', () => {
    expect(soundDefaultForGuests(25)).toBe('essential');
    expect(soundDefaultForGuests(99)).toBe('essential');
    expect(soundDefaultForGuests(100)).toBe('club');
    expect(soundDefaultForGuests(200)).toBe('club');
    expect(soundDefaultForGuests(201)).toBe('concert');
    expect(soundDefaultForGuests(250)).toBe('concert');
    expect(soundDefaultForGuests(25)).toBe('essential');
    expect(soundDefaultForGuests(95)).toBe('essential');
    expect(soundDefaultForGuests(205)).toBe('concert');
  });

  it('ignores invalid, empty, and mixed-case query values safely', () => {
    expect(parseContactQuery('?event=UNKNOWN&format=nope')).toEqual({
      eventType: '',
      format: '',
    });
    expect(parseContactQuery('?event=&format=')).toEqual({
      eventType: '',
      format: '',
    });
    expect(parseContactQuery('?eventType=Corporate&format=DJ-SAX')).toEqual({
      eventType: 'corporate',
      format: 'dj-sax',
    });
  });

  it('shows Venue provides sound only for Corporate and Destination', () => {
    expect(showsVenueSound('corporate')).toBe(true);
    expect(showsVenueSound('destination')).toBe(true);
    expect(showsVenueSound('wedding')).toBe(false);
    expect(showsVenueSound('private')).toBe(false);
    expect(showsVenueSound('')).toBe(false);
  });

  it('defaults Lighting to None for every event type', () => {
    expect(lightingDefault('wedding')).toBe('none');
    expect(lightingDefault('private')).toBe('none');
    expect(lightingDefault('corporate')).toBe('none');
    expect(lightingDefault('destination')).toBe('none');
    expect(lightingDefault()).toBe('none');
  });

  it('builds Step 5 recap strings for standard, full production, venue PA, and 250+ guests', () => {
    expect(
      buildStep5RecapText({
        eventType: 'wedding',
        attendance: '120',
        format: 'custom-dj',
        sound: 'club',
        lighting: 'none',
        uplighting: false,
      }),
    ).toBe('Wedding · 120 guests');

    expect(
      buildStep5RecapText({
        eventType: 'wedding',
        attendance: '120',
        weddingPackage: 'signature',
      }),
    ).toBe('Wedding · 120 guests · Signature');

    expect(
      buildStep5RecapText({
        eventType: 'corporate',
        attendance: '120',
        format: 'custom-dj',
        sound: 'venue',
        lighting: 'none',
      }),
    ).toBe(
      'Corporate · 120 guests · Custom DJ Set · Venue provides sound · Lighting: None',
    );

    expect(
      buildStep5RecapText({
        eventType: 'destination',
        attendance: '250',
        format: 'vinyl',
        sound: 'concert',
        lighting: 'club',
      }),
    ).toBe(
      'Destination · 250+ guests · Vinyl Only · Concert Sound · Lighting: Club',
    );

    const tokens = buildStep5RecapTokens({
      eventType: 'wedding',
      attendance: '120',
      format: 'custom-dj',
      sound: 'club',
      lighting: 'none',
    });
    expect(tokens).toEqual(['Wedding', '120 guests']);
    expect(tokens.join(' · ').endsWith(' · ')).toBe(false);
  });

  it('defaults wedding packages from guest count and recaps Essentials add-ons', () => {
    expect(weddingPackageDefaultForGuests(149)).toBe('essentials');
    expect(weddingPackageDefaultForGuests(150)).toBe('signature');
    expect(
      buildStep5RecapText({
        eventType: 'wedding',
        attendance: '120',
        weddingPackage: 'essentials',
        weddingAddons: ['ceremony-sound', 'live-saxophone'],
      }),
    ).toBe(
      'Wedding · 120 guests · Essentials · Ceremony & cocktail sound · Live Saxophone',
    );
    expect(
      buildStep5RecapText({
        eventType: 'wedding',
        attendance: '160',
        weddingPackage: 'luxury',
      }),
    ).toBe('Wedding · 160 guests · Luxury');
    expect(
      buildStep5RecapText({
        eventType: 'wedding',
        attendance: '160',
        weddingPackage: 'signature',
        weddingAddons: ['live-saxophone'],
      }),
    ).toBe('Wedding · 160 guests · Signature');
  });

  it('maps wedding package tiers onto Step 4 presets', () => {
    expect(normalizeWeddingTier('Signature')).toBe('signature');
    expect(normalizeWeddingTier('nope')).toBe('');
    expect(weddingTierPreset('essentials')).toEqual({
      eventType: 'wedding',
      format: 'custom-dj',
      sound: 'essential',
      lighting: 'dance-floor',
      uplighting: false,
    });
    expect(weddingTierPreset('signature')).toEqual({
      eventType: 'wedding',
      format: 'dj-sax',
      sound: 'club',
      lighting: 'club',
      uplighting: true,
    });
    expect(weddingTierPreset('luxury')).toEqual({
      eventType: 'wedding',
      format: 'dj-sax',
      sound: 'concert',
      lighting: 'concert',
      uplighting: true,
    });
  });

  it('parses /contact/ query params and prefers them over page props', () => {
    expect(parseContactQuery('?event=wedding&format=vinyl')).toEqual({
      eventType: 'wedding',
      format: 'vinyl',
    });
    expect(parseContactQuery('eventType=destination&format=dj-sax')).toEqual({
      eventType: 'destination',
      format: 'dj-sax',
    });
    expect(
      resolvePreselection({
        search: '?event=corporate',
        propEventType: 'wedding',
        propFormat: 'vinyl',
      }),
    ).toEqual({
      eventType: 'corporate',
      format: 'vinyl',
    });
  });

  it('maps service pages onto contact query links and leaves other pages unchanged', () => {
    expect(getContactHref('/services/wedding-dj-in-san-diego/')).toBe(
      '/contact/?event=wedding',
    );
    expect(getContactHref('/services/destination-wedding-dj/')).toBe(
      '/contact/?event=destination',
    );
    expect(getContactHref('/services/corporate-event-dj-in-san-diego/')).toBe(
      '/contact/?event=corporate',
    );
    expect(getContactHref('/services/party-birthday-dj-in-san-diego/')).toBe(
      '/contact/?event=private',
    );
    expect(getContactHref('/services/vinyl-dj-san-diego/')).toBe(
      '/contact/?format=vinyl',
    );
    expect(getContactHref('/dj-saxophone/')).toBe('/contact/?format=dj-sax');
    expect(getContactHref('/services/wedding-dj-in-san-diego')).toBe(
      '/contact/?event=wedding',
    );
    expect(getContactHref('/')).toBe('/contact/');
    expect(getContactHref('/about/')).toBe('/contact/');
    expect(getContactHref('/services/')).toBe('/contact/');
    expect(getContactHref('/contact/')).toBe('/contact/');
    expect(getContactHref('/music/')).toBe('/contact/');
    expect(getContactHref('/blog/')).toBe('/contact/');
  });
});
