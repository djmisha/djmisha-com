<?php
/**
 * Corporate client confirmation.
 *
 * Venue-provided sound adds one sentence inside the closing paragraph.
 * Custom DJ Set adds a P.S. after the signature. HTML and plain text
 * share this copy.
 */

require_once __DIR__ . '/layout.php';
require_once __DIR__ . '/signature.php';
require_once __DIR__ . '/recap.php';
require_once __DIR__ . '/../../mscf-fields.php';

$closing = 'Are you picturing music in the background, a full dance floor, or a bit of both?';
if (mscfConfirmationHasVenueSound($data)) {
    $closing .= ' And can you confirm the venue will be providing the sound system?';
}
$closing .= ' A quick reply here is perfect.';

mscfConfirmationOpen($data, 'Hi');
mscfConfirmationParagraph("Thanks for thinking of me for your event. I've played for Tiffany & Co., Salesforce, and Intel, and I shape each DJ set around the room and the people in it.");
mscfConfirmationParagraph($closing);
mscfConfirmationSignature();
if (mscfConfirmationIsCustomDj($data)) {
    mscfConfirmationPs('P.S. I often perform with a live saxophonist to elevate the vibe. Happy to include that if it interests you.');
}
mscfConfirmationRecap($data);
mscfConfirmationClose();
