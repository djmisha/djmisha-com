<?php
/**
 * Wedding client confirmation.
 *
 * Default closing line is for Essentials. Signature and Luxury use the
 * Creative Direction Call line. HTML and plain text share this copy.
 */

require_once __DIR__ . '/layout.php';
require_once __DIR__ . '/signature.php';
require_once __DIR__ . '/recap.php';
require_once __DIR__ . '/../../mscf-fields.php';

$package = mscfWeddingPackageKey($data);
$closing = ($package === 'signature' || $package === 'luxury')
    ? 'What kind of music would you love to hear at your wedding? Text me at (619) 786-2664 and we can find a time for a Creative Direction Call.'
    : 'What kind of music would you love to hear at your wedding? Text me at (619) 786-2664.';

mscfConfirmationOpen($data, 'Hi');
mscfConfirmationParagraph("Congratulations! I'm glad you found me. I build every DJ set around the couple.");
mscfConfirmationParagraph($closing);
mscfConfirmationSignature();
mscfConfirmationRecap($data);
mscfConfirmationClose();
