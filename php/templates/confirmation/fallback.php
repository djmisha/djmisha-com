<?php
/**
 * Fallback client-confirmation copy for a missing or unknown event type.
 *
 * Body copy matches the previous confirmation. Signature and recap use the
 * shared partials, including the two approved text edits.
 */

if (!isset($data) || !is_array($data)) {
    return [];
}

return [
    'greeting' => 'Hey',
    'paragraphs' => [
        "Thanks for getting in touch — I've got your details, and I'd love to provide the music for your event!",
        'Texting is the quickest way to reach me, so look for my text soon, and feel free to text me directly at (619) 786-2664.',
        "In the meantime, I'd love to hear your musical vision. What songs, artists and vibes get you excited, and is there anything else on your mind about the music?",
        "Also, in case it's helpful: I travel for events across the US and internationally, and I can bring a live saxophonist to any event.",
    ],
    'ps' => '',
];
