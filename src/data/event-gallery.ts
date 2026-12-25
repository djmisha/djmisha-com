/**
 * Recent event photos for the PhotoStrip gallery.
 * Full-size WebPs live in /public/images/event-gallery/.
 * Thumbnails live in /public/images/event-gallery/thumbs/.
 */

export interface EventGalleryPhoto {
  src: string;
  thumb: string;
  alt: string;
  width: number;
  height: number;
  objectPosition?: string;
}

export const eventGallery: EventGalleryPhoto[] = [
  {
    src: '/images/event-gallery/wedding-guests-cheering-on-dance-floor.webp',
    thumb:
      '/images/event-gallery/thumbs/wedding-guests-cheering-on-dance-floor.webp',
    alt: 'Wedding guests cheering and dancing together on a reception dance floor',
    width: 540,
    height: 360,
    objectPosition: 'center 30%',
  },
  {
    src: '/images/event-gallery/wedding-guests-dancing-with-drinks.webp',
    thumb:
      '/images/event-gallery/thumbs/wedding-guests-dancing-with-drinks.webp',
    alt: 'Wedding guests dancing with drinks raised during an evening reception',
    width: 540,
    height: 360,
    objectPosition: 'center 25%',
  },
  {
    src: '/images/event-gallery/saxophonist-playing-under-pink-reception-lights.webp',
    thumb:
      '/images/event-gallery/thumbs/saxophonist-playing-under-pink-reception-lights.webp',
    alt: 'Saxophonist playing among dancing guests under pink reception lights',
    width: 540,
    height: 360,
    objectPosition: 'center 20%',
  },
  {
    src: '/images/event-gallery/saxophonist-performing-beside-sweetheart-table.webp',
    thumb:
      '/images/event-gallery/thumbs/saxophonist-performing-beside-sweetheart-table.webp',
    alt: 'Saxophonist performing beside a candlelit sweetheart table at a wedding',
    width: 540,
    height: 360,
    objectPosition: 'center 28%',
  },
  {
    src: '/images/event-gallery/wedding-party-cheering-on-white-dance-floor.webp',
    thumb:
      '/images/event-gallery/thumbs/wedding-party-cheering-on-white-dance-floor.webp',
    alt: 'Wedding party and guests cheering with arms raised on a white dance floor',
    width: 540,
    height: 360,
    objectPosition: 'center 38%',
  },
  {
    src: '/images/event-gallery/guests-dancing-on-amphitheater-patio.webp',
    thumb:
      '/images/event-gallery/thumbs/guests-dancing-on-amphitheater-patio.webp',
    alt: 'Guests dancing on an outdoor amphitheater patio under string lights',
    width: 360,
    height: 540,
    objectPosition: 'center 18%',
  },
  {
    src: '/images/event-gallery/bride-smiling-while-dancing-with-guests.webp',
    thumb:
      '/images/event-gallery/thumbs/bride-smiling-while-dancing-with-guests.webp',
    alt: 'Bride smiling with one arm raised while dancing with guests outdoors',
    width: 360,
    height: 540,
    objectPosition: 'center 22%',
  },
  {
    src: '/images/event-gallery/groom-dancing-with-glow-sticks.webp',
    thumb: '/images/event-gallery/thumbs/groom-dancing-with-glow-sticks.webp',
    alt: 'Groom dancing in a vest while guests wave glow sticks around him',
    width: 540,
    height: 360,
    objectPosition: 'center 32%',
  },
  {
    src: '/images/event-gallery/wedding-guests-raising-arms-with-drinks.webp',
    thumb:
      '/images/event-gallery/thumbs/wedding-guests-raising-arms-with-drinks.webp',
    alt: 'Wide view of wedding guests raising their arms and drinks on the dance floor',
    width: 540,
    height: 360,
    objectPosition: 'center 40%',
  },
  {
    src: '/images/event-gallery/guests-dancing-under-colorful-motion-lights.webp',
    thumb:
      '/images/event-gallery/thumbs/guests-dancing-under-colorful-motion-lights.webp',
    alt: 'Guests dancing under colorful motion lights at a wedding reception',
    width: 540,
    height: 360,
    objectPosition: 'center 40%',
  },
  {
    src: '/images/event-gallery/wedding-guest-laughing-on-the-dance-floor.webp',
    thumb:
      '/images/event-gallery/thumbs/wedding-guest-laughing-on-the-dance-floor.webp',
    alt: 'Wedding guest laughing while dancing with friends at the reception',
    width: 540,
    height: 360,
    objectPosition: 'center 35%',
  },
  {
    src: '/images/event-gallery/guest-dancing-with-sparkler-outdoors.webp',
    thumb:
      '/images/event-gallery/thumbs/guest-dancing-with-sparkler-outdoors.webp',
    alt: 'Guest in a blue floral dress dancing with a sparkler on an outdoor patio',
    width: 360,
    height: 540,
    objectPosition: 'center 12%',
  },
  {
    src: '/images/event-gallery/guests-dancing-with-arms-outstretched.webp',
    thumb:
      '/images/event-gallery/thumbs/guests-dancing-with-arms-outstretched.webp',
    alt: 'Guests dancing with arms outstretched under pink and blue reception lights',
    width: 540,
    height: 360,
    objectPosition: 'center 30%',
  },
  {
    src: '/images/event-gallery/overhead-view-of-packed-dance-floor.webp',
    thumb:
      '/images/event-gallery/thumbs/overhead-view-of-packed-dance-floor.webp',
    alt: 'Overhead view of a packed wedding dance floor with the couple in the center',
    width: 540,
    height: 360,
    objectPosition: 'center 42%',
  },
  {
    src: '/images/event-gallery/guests-taking-selfie-on-amphitheater-patio.webp',
    thumb:
      '/images/event-gallery/thumbs/guests-taking-selfie-on-amphitheater-patio.webp',
    alt: 'Three guests taking a selfie while dancing on an amphitheater patio',
    width: 540,
    height: 360,
    objectPosition: 'center 22%',
  },
  {
    src: '/images/event-gallery/guests-dancing-outdoors-under-string-lights.webp',
    thumb:
      '/images/event-gallery/thumbs/guests-dancing-outdoors-under-string-lights.webp',
    alt: 'Guests dancing outdoors under string lights and a shade sail',
    width: 360,
    height: 540,
    objectPosition: 'center 28%',
  },
  {
    src: '/images/event-gallery/wedding-guest-smiling-during-reception-dance.webp',
    thumb:
      '/images/event-gallery/thumbs/wedding-guest-smiling-during-reception-dance.webp',
    alt: 'Wedding guest smiling as friends reach toward her on the dance floor',
    width: 540,
    height: 360,
    objectPosition: 'center 30%',
  },
  {
    src: '/images/event-gallery/wedding-party-holding-foam-sticks-and-signs.webp',
    thumb:
      '/images/event-gallery/thumbs/wedding-party-holding-foam-sticks-and-signs.webp',
    alt: 'Wedding party holding foam sticks and playful signs on the dance floor',
    width: 540,
    height: 360,
    objectPosition: 'center 28%',
  },
  {
    src: '/images/event-gallery/guests-dancing-together-on-amphitheater-patio.webp',
    thumb:
      '/images/event-gallery/thumbs/guests-dancing-together-on-amphitheater-patio.webp',
    alt: 'Guests dancing together on an outdoor amphitheater patio',
    width: 540,
    height: 360,
    objectPosition: 'center 22%',
  },
  {
    src: '/images/event-gallery/saxophonist-playing-near-congrats-sign.webp',
    thumb:
      '/images/event-gallery/thumbs/saxophonist-playing-near-congrats-sign.webp',
    alt: 'Saxophonist playing on the dance floor near a congratulations sign',
    width: 540,
    height: 360,
    objectPosition: 'center 28%',
  },
  {
    src: '/images/event-gallery/groom-lifting-bride-on-dance-floor.webp',
    thumb:
      '/images/event-gallery/thumbs/groom-lifting-bride-on-dance-floor.webp',
    alt: 'Groom lifting the bride as she raises a fist on the dance floor',
    width: 540,
    height: 360,
    objectPosition: 'center 28%',
  },
  {
    src: '/images/event-gallery/couple-dancing-together-on-outdoor-patio.webp',
    thumb:
      '/images/event-gallery/thumbs/couple-dancing-together-on-outdoor-patio.webp',
    alt: 'Couple dancing together with arms raised on an outdoor patio',
    width: 360,
    height: 540,
    objectPosition: 'center 18%',
  },
  {
    src: '/images/event-gallery/bride-and-groom-kissing-after-ceremony.webp',
    thumb:
      '/images/event-gallery/thumbs/bride-and-groom-kissing-after-ceremony.webp',
    alt: 'Bride and groom kissing in the aisle after an outdoor ceremony',
    width: 540,
    height: 360,
    objectPosition: 'center 48%',
  },
  {
    src: '/images/event-gallery/couple-dancing-under-purple-reception-lights.webp',
    thumb:
      '/images/event-gallery/thumbs/couple-dancing-under-purple-reception-lights.webp',
    alt: 'Couple smiling while dancing under purple reception lights',
    width: 540,
    height: 360,
    objectPosition: 'center 22%',
  },
  {
    src: '/images/event-gallery/wedding-guest-raising-arms-on-dance-floor.webp',
    thumb:
      '/images/event-gallery/thumbs/wedding-guest-raising-arms-on-dance-floor.webp',
    alt: 'Wedding guest raising both arms while dancing with friends',
    width: 540,
    height: 360,
    objectPosition: 'center 28%',
  },
  {
    src: '/images/event-gallery/bride-in-white-dress-dancing-outdoors.webp',
    thumb:
      '/images/event-gallery/thumbs/bride-in-white-dress-dancing-outdoors.webp',
    alt: 'Bride in a white dress dancing outdoors with guests under string lights',
    width: 540,
    height: 360,
    objectPosition: 'center 20%',
  },
  {
    src: '/images/event-gallery/guest-in-blue-dress-dancing-indoors.webp',
    thumb:
      '/images/event-gallery/thumbs/guest-in-blue-dress-dancing-indoors.webp',
    alt: 'Guest in a blue dress dancing indoors beside glass doors',
    width: 540,
    height: 360,
    objectPosition: 'center 18%',
  },
  {
    src: '/images/event-gallery/guests-dancing-with-arms-raised-outdoors.webp',
    thumb:
      '/images/event-gallery/thumbs/guests-dancing-with-arms-raised-outdoors.webp',
    alt: 'Two guests dancing with arms raised on an outdoor patio',
    width: 360,
    height: 540,
    objectPosition: 'center 16%',
  },
  {
    src: '/images/event-gallery/two-guests-dancing-on-white-dance-floor.webp',
    thumb:
      '/images/event-gallery/thumbs/two-guests-dancing-on-white-dance-floor.webp',
    alt: 'Two guests holding hands and dancing on a white reception dance floor',
    width: 540,
    height: 360,
    objectPosition: 'center 30%',
  },
  {
    src: '/images/event-gallery/guest-in-blue-suit-dancing-outdoors.webp',
    thumb:
      '/images/event-gallery/thumbs/guest-in-blue-suit-dancing-outdoors.webp',
    alt: 'Guest in a blue suit dancing with a drink on an outdoor patio',
    width: 360,
    height: 540,
    objectPosition: 'center 14%',
  },
  {
    src: '/images/event-gallery/saxophonist-playing-while-guests-dance.webp',
    thumb:
      '/images/event-gallery/thumbs/saxophonist-playing-while-guests-dance.webp',
    alt: 'Saxophonist playing while guests dance and raise drinks on the floor',
    width: 540,
    height: 360,
    objectPosition: 'center 32%',
  },
  {
    src: '/images/event-gallery/bride-dancing-with-glow-sticks.webp',
    thumb: '/images/event-gallery/thumbs/bride-dancing-with-glow-sticks.webp',
    alt: 'Bride dancing with glow sticks as guests fill the reception floor',
    width: 540,
    height: 360,
    objectPosition: 'center 35%',
  },
  {
    src: '/images/event-gallery/wedding-toasts-at-sweetheart-table.webp',
    thumb:
      '/images/event-gallery/thumbs/wedding-toasts-at-sweetheart-table.webp',
    alt: 'Guests giving toasts beside the bride and groom at the sweetheart table',
    width: 540,
    height: 360,
    objectPosition: 'center 32%',
  },
  {
    src: '/images/event-gallery/three-guests-dancing-on-amphitheater-patio.webp',
    thumb:
      '/images/event-gallery/thumbs/three-guests-dancing-on-amphitheater-patio.webp',
    alt: 'Three guests dancing together on an amphitheater patio',
    width: 470,
    height: 540,
    objectPosition: 'center 20%',
  },
  {
    src: '/images/event-gallery/bride-and-groom-kissing-at-sunset-ceremony.webp',
    thumb:
      '/images/event-gallery/thumbs/bride-and-groom-kissing-at-sunset-ceremony.webp',
    alt: 'Bride and groom kissing on the grass during a sunset ceremony',
    width: 540,
    height: 360,
    objectPosition: 'center 42%',
  },
  {
    src: '/images/event-gallery/child-dancing-with-guests-at-reception.webp',
    thumb:
      '/images/event-gallery/thumbs/child-dancing-with-guests-at-reception.webp',
    alt: 'Child dancing with guests on a white wedding reception dance floor',
    width: 540,
    height: 360,
    objectPosition: 'center 45%',
  },
  {
    src: '/images/event-gallery/guest-in-red-dress-dancing-on-patio.webp',
    thumb:
      '/images/event-gallery/thumbs/guest-in-red-dress-dancing-on-patio.webp',
    alt: 'Guest in a red dress dancing on an outdoor patio beside a speaker',
    width: 360,
    height: 540,
    objectPosition: 'center 16%',
  },
  {
    src: '/images/event-gallery/dj-misha-mixing-at-wedding-reception.webp',
    thumb:
      '/images/event-gallery/thumbs/dj-misha-mixing-at-wedding-reception.webp',
    alt: 'DJ Misha mixing on a controller at a wedding reception',
    width: 540,
    height: 360,
    objectPosition: 'center 28%',
  },
  {
    src: '/images/event-gallery/bride-in-red-dress-dancing-with-guests.webp',
    thumb:
      '/images/event-gallery/thumbs/bride-in-red-dress-dancing-with-guests.webp',
    alt: 'Bride in a red dress dancing with guests under colorful reception lights',
    width: 540,
    height: 360,
    objectPosition: 'center 32%',
  },
  {
    src: '/images/event-gallery/groom-lifting-bride-during-reception-dance.webp',
    thumb:
      '/images/event-gallery/thumbs/groom-lifting-bride-during-reception-dance.webp',
    alt: 'Groom lifting the bride while guests cheer during the reception dance',
    width: 540,
    height: 500,
    objectPosition: 'center 30%',
  },
  {
    src: '/images/event-gallery/bride-and-groom-raising-glasses-outdoors.webp',
    thumb:
      '/images/event-gallery/thumbs/bride-and-groom-raising-glasses-outdoors.webp',
    alt: 'Bride and groom raising glasses while speaking outdoors after the ceremony',
    width: 360,
    height: 540,
    objectPosition: 'center 16%',
  },
  {
    src: '/images/event-gallery/overhead-dance-floor-with-raised-hands.webp',
    thumb:
      '/images/event-gallery/thumbs/overhead-dance-floor-with-raised-hands.webp',
    alt: 'Wide overhead view of a dance floor with guests raising their hands',
    width: 540,
    height: 360,
    objectPosition: 'center 42%',
  },
  {
    src: '/images/event-gallery/guest-in-blue-floral-dress-dancing-outdoors.webp',
    thumb:
      '/images/event-gallery/thumbs/guest-in-blue-floral-dress-dancing-outdoors.webp',
    alt: 'Guest in a blue floral dress dancing outdoors with friends',
    width: 360,
    height: 540,
    objectPosition: 'center 14%',
  },
  {
    src: '/images/event-gallery/guests-laughing-together-on-dance-floor.webp',
    thumb:
      '/images/event-gallery/thumbs/guests-laughing-together-on-dance-floor.webp',
    alt: 'Guests laughing together while dancing under purple reception lights',
    width: 540,
    height: 360,
    objectPosition: 'center 22%',
  },
];
