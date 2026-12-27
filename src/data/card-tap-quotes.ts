export type QuoteCategory = 'music' | 'sax' | 'vibe' | 'general';

export interface PullQuote {
  id: string;
  text: string;
  attribution: string;
  category: QuoteCategory;
}

export const CARD_TAP_QUOTES: PullQuote[] = [
  {
    id: 'music-1',
    text: 'Played such a fire set',
    attribution: 'Cheeo L.',
    category: 'music',
  },
  {
    id: 'music-2',
    text: 'Music selection was spot-on',
    attribution: 'Kimmy J.',
    category: 'music',
  },
  {
    id: 'music-3',
    text: 'The transitions were smooth, the energy never dropped',
    attribution: 'Kimmy J.',
    category: 'music',
  },
  {
    id: 'music-4',
    text: 'Curated our dance playlist perfectly',
    attribution: 'Nyssa S.',
    category: 'music',
  },
  {
    id: 'music-5',
    text: 'Great feedback on our playlists',
    attribution: 'Robert G.',
    category: 'music',
  },
  {
    id: 'music-6',
    text: 'Killed it with the song choices',
    attribution: 'Encinitas Bride',
    category: 'music',
  },
  {
    id: 'music-7',
    text: 'The music selection was perfect',
    attribution: 'Mobile Beauty Team',
    category: 'music',
  },
  {
    id: 'music-8',
    text: 'The music was on point',
    attribution: 'Gaby P.',
    category: 'music',
  },
  {
    id: 'vibe-1',
    text: 'What a TREAT!! What a VIBE!!',
    attribution: 'Rachael B.',
    category: 'vibe',
  },
  {
    id: 'vibe-2',
    text: 'No one left the dance floor all night',
    attribution: 'Rachael B.',
    category: 'vibe',
  },
  {
    id: 'vibe-3',
    text: 'Dance floor stayed packed all night',
    attribution: 'Megan E.',
    category: 'vibe',
  },
  {
    id: 'vibe-4',
    text: 'Dance floor was full of energy',
    attribution: 'Nyssa S.',
    category: 'vibe',
  },
  {
    id: 'vibe-5',
    text: "Best dance floor they've experienced at a wedding",
    attribution: 'Nyssa S.',
    category: 'vibe',
  },
  {
    id: 'vibe-6',
    text: 'Completely understood the vibe we were going for',
    attribution: 'Kimmy J.',
    category: 'vibe',
  },
  {
    id: 'vibe-7',
    text: 'Made our reception feel like a live show',
    attribution: 'Jacob S.',
    category: 'vibe',
  },
  {
    id: 'vibe-8',
    text: 'Knew when to turn things up',
    attribution: 'Jacob S.',
    category: 'vibe',
  },
  {
    id: 'vibe-9',
    text: 'Kept the dance floor alive all night',
    attribution: 'Nealon W.',
    category: 'vibe',
  },
  {
    id: 'sax-1',
    text: 'Bringing in saxophonist Jason Whitmore was NEXT LEVEL!',
    attribution: 'Patricia M.',
    category: 'sax',
  },
  {
    id: 'sax-2',
    text: 'Live sax added such an amazing energy',
    attribution: 'Patricia M.',
    category: 'sax',
  },
  {
    id: 'sax-3',
    text: 'Added a flare of fun on sax',
    attribution: 'Robert G.',
    category: 'sax',
  },
  {
    id: 'sax-4',
    text: 'Created an amazing atmosphere for our wedding',
    attribution: 'Jared P.',
    category: 'sax',
  },
  {
    id: 'general-1',
    text: 'Misha absolutely crushed it',
    attribution: 'Patricia M.',
    category: 'general',
  },
  {
    id: 'general-2',
    text: 'RUN DO NOT WALK!',
    attribution: 'Patricia M.',
    category: 'general',
  },
  {
    id: 'general-3',
    text: 'Completely understood the assignment',
    attribution: 'Robert G.',
    category: 'general',
  },
  {
    id: 'general-4',
    text: 'Would hire them again in a heartbeat!',
    attribution: 'Jacob S.',
    category: 'general',
  },
];

export const EMOJI_POOLS: Record<QuoteCategory, string[]> = {
  music: ['🎵', '🎶', '🪩', '🔥', '✨'],
  sax: ['🎷', '🎵', '🔥', '✨', '💖'],
  vibe: ['🎵', '🎶', '💖', '🩷', '✨', '🎉', '💃', '😘', '🎷'],
  general: ['🎵', '🎶', '💖', '🩷', '✨', '🎉', '💃', '😘', '🎷'],
};

export const MOTION_PRESETS = [
  'arc-up-left',
  'arc-up-right',
  'drop-in-left',
  'swoop-up',
] as const;

export type MotionPreset = (typeof MOTION_PRESETS)[number];
