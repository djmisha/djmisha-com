<?php
/**
 * Wedding client-confirmation copy.
 *
 * Default closing line is for Essentials. Signature and Luxury use the
 * Creative Direction Call line. Copy is shared by HTML and plain text.
 */

if (!isset($data) || !is_array($data)) {
    return [];
}

require_once __DIR__ . '/../../mscf-fields.php';

$package = mscfWeddingPackageKey($data);
$closing = ($package === 'signature' || $package === 'luxury')
    ? 'What kind of music would you love to hear at your wedding? Text me at (619) 786-2664 and we can find a time for a Creative Direction Call.'
    : 'What kind of music would you love to hear at your wedding? Text me at (619) 786-2664.';

return [
    'greeting' => 'Hi',
    'paragraphs' => [
        "Congratulations! I'm glad you found me. I build every DJ set around the couple.",
        $closing,
    ],
    'ps' => '',
];
