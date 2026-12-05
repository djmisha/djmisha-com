const portraitSizes = '(max-width: 600px) 46vw, 30vw';
const danceSizes = '(max-width: 600px) 92vw, 36vw';
/* dance-b is drawn at 118.5% of the cell, so its slot is wider than the cell. */
const danceZoomSizes = '(max-width: 600px) 112vw, 43vw';

function portrait(name: string) {
  const widths = [600, 900, 1200, 1600];
  return {
    src: `/images/sax-hero/${name}-1600.jpg`,
    srcset: widths
      .map((width) => `/images/sax-hero/${name}-${width}.jpg ${width}w`)
      .join(', '),
    webpSrcset: widths
      .map((width) => `/images/sax-hero/${name}-${width}.webp ${width}w`)
      .join(', '),
    width: 1600,
    height: 2400,
  };
}

function landscape(name: string, fullWidth: number) {
  const widths = [800, 1200, 1800, fullWidth];
  return {
    src: `/images/sax-hero/${name}-${fullWidth}.jpg`,
    srcset: widths
      .map((width) => `/images/sax-hero/${name}-${width}.jpg ${width}w`)
      .join(', '),
    webpSrcset: widths
      .map((width) => `/images/sax-hero/${name}-${width}.webp ${width}w`)
      .join(', '),
    width: fullWidth,
    height: 1600,
  };
}

const dj = portrait('dj-01');
const sax = portrait('sax-03');
const danceA = landscape('dance-01', 2280);
const danceB = landscape('dance-06', 2256);

export const saxHero = {
  label: 'DJ and Saxophone',
  ambient: '/images/sax-hero/dance-01-ambient.webp',
  images: {
    dj: {
      ...dj,
      sizes: portraitSizes,
      alt: 'DJ Misha mixing at the decks in red headphones',
      position: '50% 50%',
      positionMobile: '50% 0%',
      priority: true,
    },
    danceA: {
      ...danceA,
      sizes: danceSizes,
      alt: 'Guests dancing with their arms up at a private party',
      position: '50% 0%',
      positionMobile: '50% 0%',
      priority: true,
    },
    danceB: {
      ...danceB,
      sizes: danceZoomSizes,
      alt: 'Guests dancing while a saxophonist plays behind them',
      zoom: { width: 118.5, top: 21.55, topMobile: 0.135 },
    },
    sax: {
      ...sax,
      sizes: portraitSizes,
      alt: 'Live saxophonist playing at a private party',
      position: '50% 50%',
      positionMobile: '50% 12%',
    },
  },
};
