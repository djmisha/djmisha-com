<?php
$escapeHtml = static fn(string $text): string => htmlspecialchars(
    $text,
    ENT_NOQUOTES | ENT_SUBSTITUTE,
    'UTF-8'
);
$answerHtml = static fn(string $answer): string => '<strong>'
    . nl2br($escapeHtml($answer), false)
    . '</strong>';
$questionHtml = static fn(string $question, string $answer): string => $escapeHtml($question)
    . '<br>'
    . $answerHtml($answer);

$contactLines = "CONTACT DETAILS\nName: " . $name . "\nSubmitted: " . $timestamp;
$bodyBlocks = [
    nl2br($escapeHtml($contactLines), false),
];

$appendQuestion = static function (array &$blocks, string $question, string $answer) use ($questionHtml): void {
    if ($answer === '') {
        return;
    }
    $blocks[] = $questionHtml($question, $answer);
};

$appendSection = static function (array &$blocks, string $header, array $sectionBlocks): void {
    if ($sectionBlocks === []) {
        return;
    }
    $blocks[] = $header;
    foreach ($sectionBlocks as $sectionBlock) {
        $blocks[] = $sectionBlock;
    }
};

$musicBlocks = [];
$appendQuestion(
    $musicBlocks,
    'What do you want to hear on the dance floor?',
    ($musicStyles ?? []) !== [] ? displayLines($musicStyles, $choiceLabels) : ''
);
$appendQuestion(
    $musicBlocks,
    'Who are your must-play artists?',
    $favoriteSongs
);
$appendQuestion(
    $musicBlocks,
    "Any songs or artists you'd rather not hear?",
    $songsToSkip
);
if (!empty($cleanLyrics)) {
    $appendQuestion($musicBlocks, 'Clean / radio-edit lyrics only', 'Yes');
}
$appendQuestion(
    $musicBlocks,
    'Who will be on the dance floor?',
    displayLines($dancers ?? [], $choiceLabels)
);
$appendSection($bodyBlocks, 'YOUR MUSIC', $musicBlocks);

$dayBlocks = [];
$appendQuestion(
    $dayBlocks,
    'Which parts of your day would you like me involved in?',
    displayLines($partsOfDay ?? [], $choiceLabels)
);
$appendQuestion(
    $dayBlocks,
    'Roughly when does each part happen?',
    $timelineLines !== [] ? implode("\n\n", $timelineLines) : ''
);
$appendQuestion(
    $dayBlocks,
    'Which moments would you like music for?',
    displayLines($keyMoments ?? [], $choiceLabels)
);
$appendQuestion(
    $dayBlocks,
    'Anything else I should know?',
    $keyMomentsOther
);
$appendQuestion(
    $dayBlocks,
    'How involved should I be on the mic?',
    $mcStyleLabels[$mcStyle] ?? ''
);
$appendQuestion(
    $dayBlocks,
    "Who's coordinating your day?",
    $choiceLabels[$coordinator] ?? ''
);
$appendSection($bodyBlocks, 'YOUR DAY', $dayBlocks);

if (($tier ?? '') !== 'essentials') {
    $callBlocks = [];
    $callAnswer = $meetingDay === 'skip_for_now'
        ? 'Skipped'
        : (($choiceLabels[$meetingDay] ?? $meetingDay) . ' at 2:00 PM Pacific');
    $appendQuestion($callBlocks, 'Creative Direction Call', $callAnswer);
    $appendQuestion(
        $callBlocks,
        "Anything you'd like me to know before we talk?",
        $anythingElse
    );
    $appendSection($bodyBlocks, 'CREATIVE DIRECTION CALL', $callBlocks);
} else {
    $appendQuestion($bodyBlocks, 'Additional notes', $anythingElse);
}

echo implode('<br><br>', $bodyBlocks);
