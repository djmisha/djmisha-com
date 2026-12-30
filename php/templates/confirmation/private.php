<?php
/**
 * Private-event client-confirmation copy.
 * Shared by the HTML and plain-text confirmations.
 */

if (!isset($data) || !is_array($data)) {
    return [];
}

return [
    'greeting' => 'Hey',
    'paragraphs' => [
        'Thanks for thinking of me for your party. I build every DJ set around your vision and your crowd.',
        'What kind of music would you like to hear? Text me at (619) 786-2664.',
    ],
    'ps' => '',
];
