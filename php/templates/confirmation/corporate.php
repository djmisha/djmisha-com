<?php
/**
 * Corporate client-confirmation copy.
 *
 * Venue-provided sound adds one sentence inside the closing paragraph.
 * Custom DJ Set adds a P.S. after the signature. Copy is shared by HTML
 * and plain text.
 */

if (!isset($data) || !is_array($data)) {
    return [];
}

require_once __DIR__ . '/../../mscf-fields.php';

$closing = 'Are you picturing music in the background, a full dance floor, or a bit of both?';
if (mscfConfirmationHasVenueSound($data)) {
    $closing .= ' And can you confirm the venue will be providing the sound system?';
}
$closing .= ' A quick reply here is perfect.';

$ps = '';
if (mscfConfirmationIsCustomDj($data)) {
    $ps = 'P.S. I often perform with a live saxophonist to elevate the vibe. Happy to include that if it interests you.';
}

return [
    'greeting' => 'Hi',
    'paragraphs' => [
        "Thanks for thinking of me for your event. I've played for Tiffany & Co., Salesforce, and Intel, and I shape each DJ set around the room and the people in it.",
        $closing,
    ],
    'ps' => $ps,
];
