<?php
/**
 * Destination-wedding client confirmation.
 * HTML and plain text share this copy.
 */

require_once __DIR__ . '/layout.php';
require_once __DIR__ . '/signature.php';
require_once __DIR__ . '/recap.php';

mscfConfirmationOpen($data, 'Hi');
mscfConfirmationParagraph("Congratulations! I've played from Hawaii to Montana to Nantucket, and I take care of the travel and production so you don't have to.");
mscfConfirmationParagraph("I'd love to hear what kind of music you're picturing for your wedding. Text me at (619) 786-2664.");
mscfConfirmationSignature();
mscfConfirmationRecap($data);
mscfConfirmationClose();
