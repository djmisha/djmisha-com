<?php
/**
 * Destination-wedding client-confirmation copy.
 * Shared by the HTML and plain-text confirmations.
 */

if (!isset($data) || !is_array($data)) {
    return [];
}

return [
    'greeting' => 'Hi',
    'paragraphs' => [
        "Congratulations! I've played from Hawaii to Montana to Nantucket, and I take care of the travel and production so you don't have to.",
        "I'd love to hear what kind of music you're picturing for your wedding. Text me at (619) 786-2664.",
    ],
    'ps' => '',
];
