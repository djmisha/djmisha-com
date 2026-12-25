<?php
header('Content-Type: application/json; charset=utf-8');

// ── JSON response and input helpers ────────────────────────────────────────
function jsonResponse(bool $ok, array $payload = [], int $status = 200): void
{
    http_response_code($status);
    echo json_encode(['ok' => $ok, ...$payload]);
    exit;
}

function cleanText($value): string
{
    return trim(preg_replace('/[\r\n\t]+/', ' ', cleanMultilineText($value)) ?? '');
}

function cleanMultilineText($value): string
{
    if (!is_scalar($value) && $value !== null) {
        return '';
    }

    $value = str_replace(["\r\n", "\r"], "\n", (string) $value);
    $value = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/', '', $value);
    return trim((string) $value);
}

function textLength(string $value): int
{
    if (function_exists('mb_strlen')) {
        return mb_strlen($value, 'UTF-8');
    }

    $length = preg_match_all('/./us', $value);
    return $length === false ? strlen($value) : $length;
}

function cleanArrayValues($value, array $allowed, array $ignored = []): ?array
{
    if ($value === null || $value === '') {
        return [];
    }

    if (!is_array($value)) {
        return null;
    }

    $clean = [];
    foreach ($value as $item) {
        if (!is_scalar($item)) {
            return null;
        }

        $entry = cleanText($item);
        if ($entry === '') {
            continue;
        }

        if (in_array($entry, $ignored, true)) {
            continue;
        }

        if (!in_array($entry, $allowed, true)) {
            return null;
        }

        $clean[] = $entry;
    }

    return array_values(array_unique($clean));
}

function displayValues(array $values, array $labels): string
{
    return implode(', ', array_map(
        static fn(string $value): string => $labels[$value] ?? $value,
        $values
    ));
}

function displayLines(array $values, array $labels, string $empty = 'None selected'): string
{
    if ($values === []) {
        return $empty;
    }

    return implode("\n", array_map(
        static fn(string $value): string => $labels[$value] ?? $value,
        $values
    ));
}

function cleanCheckboxFlag($value): bool
{
    if (is_array($value)) {
        $value = $value[0] ?? '';
    }

    return cleanText($value) === 'yes';
}

// ── 1. Reject non-POST requests ────────────────────────────────────────────
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonResponse(false, ['errors' => ['request' => 'Method not allowed.']], 405);
}

// ── 2. Silently reject honeypot submissions ────────────────────────────────
$honeypot = cleanText($_POST['website'] ?? '');
if ($honeypot !== '') {
    jsonResponse(true, ['message' => 'Thank you. Your response has been received.']);
}

// ── 3. Define accepted form values ─────────────────────────────────────────
$allowedParts = ['ceremony', 'cocktail_hour', 'reception', 'afterparty'];
$allowedSpaces = ['indoor_event_space', 'ballroom', 'outdoors', 'tent_or_marquee', 'inside_a_house', 'backyard', 'other'];
$allowedSeparateSound = ['ceremony', 'cocktail_hour', 'reception', 'afterparty', 'not_sure'];
$allowedMoments = ['grand_entrance', 'first_dance', 'parent_dances', 'cake_cutting', 'bouquet_garter', 'last_dance', 'not_sure_yet'];
$allowedMusicStyles = ['dance', 'pop', 'disco', 'funk', 'edm', 'house', 'tech_house', 'hip_hop', 'rnb', 'sing_alongs', 'rock', 'country', 'latin', 'reggaeton', 'reggae', 'dancehall', 'soul', 'indie', '1970s', '1980s', '1990s', '2000s', '2010s', '2020s'];
$allowedLighting = ['dance_floor_lighting', 'club_lighting', 'concert_lighting', 'architectural_uplighting', 'not_sure', 'not_interested'];
$allowedDancers = ['friends_my_age', 'mixed_generations', 'older_relatives', 'kids'];
$allowedCoordinatorValues = ['wedding_planner', 'day_of_coordinator', 'both', 'diy', 'not_sure'];
$allowedMeetingOptions = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'skip_for_now'];
$allowedMcStyles = ['light_professional', 'front_and_center', 'not_sure'];
$allowedTiers = ['essentials', 'signature', 'luxury'];
$tierLabels = [
    'essentials' => 'Essentials',
    'signature' => 'Signature',
    'luxury' => 'Luxury',
];

// ── 4. Sanitize submitted values ───────────────────────────────────────────
$name = trim(strip_tags(cleanText($_POST['name'] ?? '')));
$tier = strtolower(cleanText($_POST['tier'] ?? ''));
if (!in_array($tier, $allowedTiers, true)) {
    $tier = '';
}
$timelineValues = [
    'ceremony' => [
        'label' => 'Ceremony',
        'start' => cleanText($_POST['timeline_ceremony_start'] ?? ''),
        'end' => cleanText($_POST['timeline_ceremony_end'] ?? ''),
        'touched' => cleanText($_POST['timeline_ceremony_touched'] ?? 'false'),
    ],
    'cocktail_hour' => [
        'label' => 'Cocktail hour',
        'start' => cleanText($_POST['timeline_cocktail_hour_start'] ?? ''),
        'end' => cleanText($_POST['timeline_cocktail_hour_end'] ?? ''),
        'touched' => cleanText($_POST['timeline_cocktail_hour_touched'] ?? 'false'),
    ],
    'reception_dinner' => [
        'label' => 'Reception & Dinner',
        'start' => cleanText($_POST['timeline_reception_dinner_start'] ?? ''),
        'end' => cleanText($_POST['timeline_reception_dinner_end'] ?? ''),
        'touched' => cleanText($_POST['timeline_reception_dinner_touched'] ?? 'false'),
    ],
    'dance_party' => [
        'label' => 'Dance party',
        'start' => cleanText($_POST['timeline_dance_party_start'] ?? ''),
        'end' => cleanText($_POST['timeline_dance_party_end'] ?? ''),
        'touched' => cleanText($_POST['timeline_dance_party_touched'] ?? 'false'),
    ],
    'afterparty' => [
        'label' => 'Afterparty',
        'start' => cleanText($_POST['timeline_afterparty_start'] ?? ''),
        'end' => cleanText($_POST['timeline_afterparty_end'] ?? ''),
        'touched' => cleanText($_POST['timeline_afterparty_touched'] ?? 'false'),
    ],
];
$spaceTypeOther = cleanText($_POST['space_type_other'] ?? '');
$weddingPriorities = cleanMultilineText($_POST['wedding_priorities'] ?? '');
$anythingElse = cleanMultilineText($_POST['anything_else'] ?? '');
$keyMomentsOther = cleanMultilineText($_POST['key_moments_other'] ?? '');
$keyMomentsOtherEnabled = cleanText($_POST['key_moments_other_enabled'] ?? 'no');
$favoriteSongs = cleanMultilineText($_POST['favorite_songs'] ?? '');
$meetingDay = cleanText($_POST['meeting_day'] ?? '');
$songsToSkip = cleanMultilineText($_POST['songs_to_skip'] ?? '');
$cleanLyrics = cleanCheckboxFlag($_POST['clean_lyrics'] ?? '');

// ── 5. Validate submitted values ───────────────────────────────────────────
$errors = [];

if ($name === '' || textLength($name) > 100) {
    $errors['name'] = 'Please provide a name of 100 characters or fewer.';
}

$partsOfDay = cleanArrayValues($_POST['parts_of_day'] ?? [], $allowedParts);
if (is_array($partsOfDay) && count($partsOfDay) < 1) {
    $errors['parts_of_day'] = 'Please select at least one part of your day.';
} elseif ($partsOfDay === null) {
    $errors['parts_of_day'] = 'Please select a valid option for your day.';
}

$timelineSectionKeys = [];
if (is_array($partsOfDay)) {
    if (in_array('ceremony', $partsOfDay, true)) {
        $timelineSectionKeys[] = 'ceremony';
    }
    if (in_array('cocktail_hour', $partsOfDay, true)) {
        $timelineSectionKeys[] = 'cocktail_hour';
    }
    if (in_array('reception', $partsOfDay, true)) {
        $timelineSectionKeys[] = 'reception_dinner';
        $timelineSectionKeys[] = 'dance_party';
    }
    if (in_array('afterparty', $partsOfDay, true)) {
        $timelineSectionKeys[] = 'afterparty';
    }
}

$timelineLines = [];
foreach ($timelineSectionKeys as $sectionKey) {
    $section = $timelineValues[$sectionKey];
    $start = $section['start'];
    $end = $section['end'];
    $touched = in_array($section['touched'], ['true', 'false'], true)
        ? $section['touched'] === 'true'
        : false;
    if ($start === '' && $end === '') {
        continue;
    }

    if (
        !preg_match('/^(?:[01]\d|2[0-3]):(?:00|30)$/', $start) ||
        !preg_match('/^(?:[01]\d|2[0-3]):(?:00|30)$/', $end)
    ) {
        $errors['timeline'] = 'Please choose valid timeline times in 30-minute increments.';
        continue;
    }

    $timelineLines[] = $section['label'] . ': '
        . DateTimeImmutable::createFromFormat('!H:i', $start)->format('g:i A')
        . ' - '
        . DateTimeImmutable::createFromFormat('!H:i', $end)->format('g:i A')
        . ($touched ? ' (adjusted)' : ' (default, not adjusted)');
}

$spaceType = cleanArrayValues($_POST['space_type'] ?? [], $allowedSpaces, ['barn']);
if (is_array($spaceType) && count($spaceType) < 1) {
    $errors['space_type'] = 'Please tell us where the music will happen.';
} elseif ($spaceType === null) {
    $errors['space_type'] = 'Please select a valid space type.';
}

if (is_array($spaceType) && in_array('other', $spaceType, true)) {
    if (textLength($spaceTypeOther) > 150) {
        $errors['space_type'] = 'Please keep the other space description to 150 characters or fewer.';
    } elseif ($spaceTypeOther === '') {
        $errors['space_type'] = 'Please tell us more about the other space type.';
    }
} else {
    $spaceTypeOther = '';
}

$keyMoments = cleanArrayValues($_POST['key_moments'] ?? [], $allowedMoments);
if (is_array($keyMoments) && count($keyMoments) < 1) {
    $errors['key_moments'] = 'Please choose at least one key moment.';
} elseif ($keyMoments === null) {
    $errors['key_moments'] = 'Please choose a valid key moment.';
} elseif (in_array('not_sure_yet', $keyMoments, true) && count($keyMoments) > 1) {
    $errors['key_moments'] = 'Please choose either specific key moments or not sure yet.';
}

$separateSound = cleanArrayValues($_POST['separate_sound'] ?? [], $allowedSeparateSound);
if ($separateSound === null) {
    $errors['separate_sound'] = 'Please choose valid sound system options.';
} else {
    $partsForSound = $partsOfDay ?? [];
    $separateSound = array_values(array_filter(
        $separateSound,
        static fn(string $value): bool => $value === 'not_sure'
            || in_array($value, $partsForSound, true)
    ));
    if (in_array('not_sure', $separateSound, true) && count($separateSound) > 1) {
        $errors['separate_sound'] = 'Please choose either specific spaces or not sure yet.';
    }
}

$dancers = cleanArrayValues($_POST['dancers'] ?? [], $allowedDancers);
if (is_array($dancers) && count($dancers) < 1) {
    $errors['dancers'] = 'Please select at least one group of guests.';
} elseif ($dancers === null) {
    $errors['dancers'] = 'Please select valid guest groups.';
}

$mcStyle = cleanText($_POST['mc_style'] ?? '');
if ($mcStyle === '' || !in_array($mcStyle, $allowedMcStyles, true)) {
    $errors['mc_style'] = 'Please pick the MC style that fits your day.';
}

$coordinator = cleanText($_POST['coordinator'] ?? '');
if (in_array($coordinator, ['yes', 'no'], true)) {
    $coordinator = 'not_sure';
}
if ($coordinator === '' || !in_array($coordinator, $allowedCoordinatorValues, true)) {
    $errors['coordinator'] = 'Please tell us whether you have a planner or coordinator.';
}

$musicStyles = cleanArrayValues($_POST['music_styles'] ?? [], $allowedMusicStyles);
if ($musicStyles === null) {
    $errors['music_styles'] = 'Please select valid music styles.';
}

$lighting = cleanArrayValues($_POST['lighting'] ?? [], $allowedLighting);
if ($lighting === null) {
    $errors['lighting'] = 'Please choose valid lighting options.';
} elseif (
    count(array_intersect($lighting, ['not_sure', 'not_interested'])) > 0
    && count($lighting) > 1
) {
    $errors['lighting'] = 'Please choose either a lighting service or one of the exclusive options.';
}

if (textLength($weddingPriorities) > 1000) {
    $errors['wedding_priorities'] = 'Please keep your wedding priorities to 1,000 characters or fewer.';
}

if (!in_array($keyMomentsOtherEnabled, ['yes', 'no'], true)) {
    $errors['key_moments_other'] = 'Please use the write-in control to add key moment notes.';
} elseif ($keyMomentsOtherEnabled !== 'yes') {
    $keyMomentsOther = '';
} elseif (textLength($keyMomentsOther) > 1000) {
    $errors['key_moments_other'] = 'Please keep your additional key moment notes to 1,000 characters or fewer.';
}

if (textLength($favoriteSongs) > 1500) {
    $errors['favorite_songs'] = 'Please keep your favorite songs to 1,500 characters or fewer.';
}

if (textLength($songsToSkip) > 1500) {
    $errors['songs_to_skip'] = 'Please keep your song notes to 1,500 characters or fewer.';
}

if (textLength($anythingElse) > 2000) {
    $errors['anything_else'] = 'Please keep your note to 2,000 characters or fewer.';
}

if (!in_array($meetingDay, $allowedMeetingOptions, true)) {
    $errors['meeting_day'] = 'Please select a weekday or skip for now.';
}

if (!empty($errors)) {
    jsonResponse(false, ['errors' => $errors], 400);
}

// ── 6. Prepare display labels and email details ────────────────────────────
$choiceLabels = [
    'ceremony' => 'Ceremony',
    'cocktail_hour' => 'Cocktail hour',
    'reception' => 'Reception',
    'afterparty' => 'Afterparty',
    'indoor_event_space' => 'Indoor Event Space',
    'ballroom' => 'Ballroom',
    'tent_or_marquee' => 'Tent or marquee',
    'outdoors' => 'Outdoors',
    'inside_a_house' => 'Inside a house',
    'other' => 'Other',
    'backyard' => 'Backyard',
    'grand_entrance' => 'Grand entrance',
    'first_dance' => 'First dance',
    'parent_dances' => 'Parent dances',
    'cake_cutting' => 'Cake cutting',
    'bouquet_garter' => 'Bouquet/garter',
    'last_dance' => 'Last dance or send-off',
    'not_sure_yet' => "I'm not sure yet",
    'pop' => 'Pop',
    'dance' => 'Dance',
    'disco' => 'Disco',
    'funk' => 'Funk',
    'edm' => 'EDM',
    'house' => 'House',
    'tech_house' => 'Tech house',
    'hip_hop' => 'Hip hop',
    'rnb' => 'R&B',
    'sing_alongs' => 'Sing-alongs',
    'rock' => 'Rock',
    'country' => 'Country',
    'latin' => 'Latin',
    'reggaeton' => 'Reggaeton',
    'reggae' => 'Reggae',
    'dancehall' => 'Dancehall',
    'soul' => 'Soul',
    'indie' => 'Indie',
    '1970s' => "70's",
    '1980s' => "80's",
    '1990s' => "90's",
    '2000s' => "2000's",
    '2010s' => "2010's",
    '2020s' => "2020's",
    'light_professional' => 'Light and professional',
    'front_and_center' => 'Front and center',
    'wedding_planner' => 'Wedding Planner',
    'day_of_coordinator' => 'Day-of Coordinator',
    'both' => 'Both',
    'diy' => "I'm DIY coordinating",
    'not_sure' => "I'm not sure yet",
    'dance_floor_lighting' => 'Dance Floor Lighting',
    'club_lighting' => 'Club Lighting',
    'concert_lighting' => 'Concert Lighting',
    'architectural_uplighting' => 'Architectural Uplighting',
    'not_interested' => "I'm not interested in lighting services",
    'friends_my_age' => 'Friends in my age group',
    'mixed_generations' => 'Mixed generations',
    'older_relatives' => 'Lots of older relatives',
    'kids' => 'Lots of kids',
    'monday' => 'Monday',
    'tuesday' => 'Tuesday',
    'wednesday' => 'Wednesday',
    'thursday' => 'Thursday',
    'friday' => 'Friday',
    'skip_for_now' => 'Skip for now',
];
$separateSoundLabels = [
    'ceremony' => 'Ceremony',
    'cocktail_hour' => 'Cocktail hour',
    'reception' => 'Reception',
    'afterparty' => 'Afterparty',
    'not_sure' => "I'm not sure yet. Please advise.",
];
$lightingLabels = $choiceLabels;
$lightingLabels['not_sure'] = "Not sure yet. Show me what's possible.";
// info@ already forwards each lead, so it is the only owner recipient.
$to = 'info@djmisha.com';
$fromEmail = 'no-reply@djmisha.com';
$fromName = 'djmisha.com';
$subject = 'Contact from djmisha.com - ' . $name;
$timestamp = (new DateTimeImmutable('now', new DateTimeZone('America/Los_Angeles')))
    ->format('M j, Y g:i A T');

$meetingSnapshot = $meetingDay === 'skip_for_now'
    ? 'Skipped'
    : $choiceLabels[$meetingDay];
$leadSnapshotParts = [];
if ($tier !== '') {
    $leadSnapshotParts[] = 'Tier: ' . $tierLabels[$tier];
}
$leadSnapshotParts[] = 'Call: ' . $meetingSnapshot;
$leadSnapshot = implode(' · ', $leadSnapshotParts);

// ── 7. Render the HTML notification template ───────────────────────────────
ob_start();
require __DIR__ . '/templates/wedding-planning-notification.php';
$body = ob_get_clean();

// ── 8. Send the notification email ─────────────────────────────────────────
$headers = [
    'From: ' . $fromName . ' <' . $fromEmail . '>',
    'Reply-To: info@djmisha.com',
    'MIME-Version: 1.0',
    'Content-Type: text/html; charset=UTF-8'
];

$sent = mail($to, $subject, $body, implode("\r\n", $headers), '-f ' . $fromEmail);
if (!$sent) {
    error_log('Failed to send wedding planning form email.');
    jsonResponse(false, ['errors' => ['form' => 'We could not send your answers. Please try again.']], 500);
}

// ── 9. Return success response ─────────────────────────────────────────────
jsonResponse(true, ['message' => 'Thank you. Your response has been received.']);
