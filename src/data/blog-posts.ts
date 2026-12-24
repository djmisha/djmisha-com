/**
 * Blog post data — single source of truth.
 *
 * Used by the homepage, sidebar, and blog index page.
 */

export type BlogCategory = 'PRICING' | 'WEDDINGS' | 'MUSIC' | 'PARTY';

export interface BlogPost {
  title: string;
  slug: string;
  image: string;
  imageAlt: string;
  imageWidth: number;
  imageHeight: number;
  category: BlogCategory;
  excerpt: string;
}

export const blogPosts: BlogPost[] = [
  {
    title: 'San Diego Wedding & Event DJ Pricing Guide',
    slug: 'prices-rates-and-average-cost-for-hiring-a-dj',
    image: '/images/blog/dj-pricing-guide.webp',
    imageAlt: 'DJ Misha mixing on a controller at an evening event',
    imageWidth: 1200,
    imageHeight: 800,
    category: 'PRICING',
    excerpt:
      'San Diego wedding and event DJ prices, what changes a quote, and how packages scale.',
  },
  {
    title:
      'Your Wedding, Your Music: How I Spin a DJ Set Tailored to Your Vision',
    slug: 'your-wedding-your-music-how-i-spin-a-dj-set-tailored-to-your-vision',
    image: '/images/blog/wedding-your-music.webp',
    imageAlt:
      'Wedding guests dancing with glow sticks on a packed reception dance floor',
    imageWidth: 1200,
    imageHeight: 800,
    category: 'WEDDINGS',
    excerpt:
      'How DJ Misha builds a wedding DJ set around your music, timeline, and dance floor.',
  },
  {
    title: 'A Guide to Planning for Your Wedding with DJ Misha',
    slug: 'a-guide-to-planning-for-your-wedding-with-dj-misha',
    image: '/images/blog/wedding-planning.webp',
    imageAlt:
      'Bride and groom celebrating as they walk back down the aisle after the ceremony',
    imageWidth: 1200,
    imageHeight: 800,
    category: 'WEDDINGS',
    excerpt:
      'A practical guide to planning wedding music with DJ Misha, from first call to last dance.',
  },
  {
    title: 'The Art of Taking Requests: A DJ\u2019s Perspective',
    slug: 'the-art-of-taking-requests-a-djs-perspective',
    image: '/images/blog/taking-requests.webp',
    imageAlt: 'DJ Misha playing for a packed indoor party crowd',
    imageWidth: 1200,
    imageHeight: 800,
    category: 'MUSIC',
    excerpt:
      'How song requests can help the room, and when they pull the night off course.',
  },
  {
    title: 'Crafting the Perfect Toast: DJ Tips for a Memorable Wedding Speech',
    slug: 'crafting-the-perfect-toast-dj-tips-for-a-memorable-wedding-speech',
    image: '/images/blog/wedding-toast.webp',
    imageAlt:
      'Maid of honor giving a wedding toast into a microphone at the head table',
    imageWidth: 999,
    imageHeight: 666,
    category: 'WEDDINGS',
    excerpt:
      'DJ tips for wedding toasts: timing, microphone technique, and keeping the speech on track.',
  },
  {
    title:
      'DJ Misha Rocks the Party: A Night of Electronic Dance Music and House Music in San Diego',
    slug: 'edm-dj-for-party-or-private-event-electronic-dance-music',
    image: '/images/blog/edm-party.webp',
    imageAlt: 'DJ Misha playing an outdoor festival set for a dancing crowd',
    imageWidth: 1200,
    imageHeight: 800,
    category: 'PARTY',
    excerpt:
      'House and dance music for a San Diego party, shaped around your guests and the room.',
  },
];
