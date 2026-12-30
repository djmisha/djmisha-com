<?php
/**
 * Private-event client confirmation.
 * HTML and plain text share this copy.
 */

require_once __DIR__ . '/layout.php';
require_once __DIR__ . '/signature.php';
require_once __DIR__ . '/recap.php';

mscfConfirmationOpen($data, 'Hey');
mscfConfirmationParagraph('Thanks for thinking of me for your party. I build every DJ set around your vision and your crowd.');
mscfConfirmationParagraph('What kind of music would you like to hear? Text me at (619) 786-2664.');
mscfConfirmationSignature();
mscfConfirmationRecap($data);
mscfConfirmationClose();
