import quotes from './card-tap-quotes.json';

export type QuoteCategory = 'music' | 'sax' | 'vibe' | 'sound' | 'general';

export interface PullQuote {
  id: string;
  text: string;
  author: string;
  category: QuoteCategory;
}

export const CARD_TAP_QUOTES: PullQuote[] = quotes.map((quote, index) => ({
  id: `${quote.category}-${index + 1}`,
  text: quote.text,
  author: quote.author,
  category: quote.category as QuoteCategory,
}));

export const EMOJI_POOLS: Record<QuoteCategory, string[]> = {
  music: ['🎵', '🎶', '🪩', '🔥', '✨'],
  sax: ['🎷', '🎵', '🔥', '✨', '💖'],
  vibe: ['🎵', '🎶', '💖', '🩷', '✨', '🎉', '💃', '😘', '🎷'],
  sound: ['🔊', '✨', '🔥', '🎶', '💡'],
  general: ['🎵', '🎶', '💖', '🩷', '✨', '🎉', '💃', '😘', '🎷'],
};

export const ANGLE_PRESETS = [
  { id: 'n12', angle: -12, enterX: -28, enterY: 34, enterAngle: -18 },
  { id: 'n16', angle: -16, enterX: -34, enterY: 30, enterAngle: -22 },
  { id: 'p10', angle: 10, enterX: 30, enterY: 32, enterAngle: 16 },
  { id: 'n8', angle: -8, enterX: -22, enterY: 36, enterAngle: -14 },
] as const;

export type AnglePreset = (typeof ANGLE_PRESETS)[number];
