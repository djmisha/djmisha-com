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

$appendQuestion(
    $bodyBlocks,
    'What do you want to hear on the dance floor?',
    ($musicStyles ?? []) !== [] ? displayLines($musicStyles, $choiceLabels) : ''
);
$appendQuestion(
    $bodyBlocks,
    'Who are your must-play artists?',
    $favoriteSongs
);
$appendQuestion(
    $bodyBlocks,
    "Any songs or artists you'd rather not hear?",
    $songsToSkip
);
if (!empty($cleanLyrics)) {
    $appendQuestion($bodyBlocks, 'Clean / radio-edit lyrics only', 'Yes');
}
$appendQuestion(
    $bodyBlocks,
    'Who will be on the dance floor?',
    displayLines($dancers ?? [], $choiceLabels)
);
$appendQuestion(
    $bodyBlocks,
    'Which parts of your day would you like me involved in?',
    displayLines($partsOfDay ?? [], $choiceLabels)
);
$appendQuestion(
    $bodyBlocks,
    'Roughly when does each part happen?',
    $timelineLines !== [] ? implode("\n\n", $timelineLines) : ''
);
$appendQuestion(
    $bodyBlocks,
    'Which moments would you like music for?',
    displayLines($keyMoments ?? [], $choiceLabels)
);
$appendQuestion(
    $bodyBlocks,
    'Anything else I should know?',
    $keyMomentsOther
);
$appendQuestion(
    $bodyBlocks,
    'How involved should I be on the mic?',
    $mcStyleLabels[$mcStyle] ?? ($choiceLabels[$mcStyle] ?? '')
);
$appendQuestion(
    $bodyBlocks,
    "Who's coordinating your day?",
    $choiceLabels[$coordinator] ?? ''
);

if (($tier ?? '') !== 'essentials') {
    $callAnswer = $meetingDay === 'skip_for_now'
        ? 'Skipped'
        : (($choiceLabels[$meetingDay] ?? $meetingDay) . ' at 2:00 PM Pacific');
    $appendQuestion($bodyBlocks, "Let's talk through your night.", $callAnswer);
    $appendQuestion(
        $bodyBlocks,
        "Anything you'd like me to know before we talk?",
        $anythingElse
    );
} else {
    $appendQuestion($bodyBlocks, 'Additional notes', $anythingElse);
}

echo implode('<br><br>', $bodyBlocks);
