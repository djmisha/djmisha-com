<?php
/**
 * Public note endpoint for questions or change requests.
 */

declare(strict_types=1);

require_once __DIR__ . '/client-event-lib.php';

ini_set('display_errors', '0');
error_reporting(E_ALL);
cePublicHeaders();

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    ceJsonResponse(false, ['message' => 'Method not allowed'], 405);
}

if (!ceOriginAllowed()) {
    ceJsonResponse(false, ['message' => 'Request origin not allowed'], 403);
}

$body = ceReadJsonBody();
if (ceCleanText($body['website'] ?? '', 80) !== '') {
    ceJsonResponse(true, ['message' => 'Note received']);
}

$slug = strtolower(ceCleanText($body['slug'] ?? '', 180));
$note = ceCleanMultiline($body['note_text'] ?? '', 2000);
if (!ceIsValidSlug($slug)) {
    ceJsonResponse(false, ['message' => 'Not found'], 404);
}
if ($note === '') {
    ceJsonResponse(false, ['message' => 'Please enter a note'], 422);
}

try {
    $config = ceLoadConfig();
    $pdo = cePdo($config);
} catch (Throwable $e) {
    ceJsonResponse(false, ['message' => 'Service unavailable'], 503);
}

$ipHash = ceIpHash($config['ip_hash_salt']);
if (!ceRateLimitAllow('note', $ipHash, 6, 600)) {
    ceJsonResponse(false, ['message' => 'Please try again later'], 429);
}

$stmt = $pdo->prepare(
    'SELECT * FROM client_events WHERE slug = :slug LIMIT 1'
);
$stmt->execute([':slug' => $slug]);
$row = $stmt->fetch();
if (!$row || !in_array($row['status'], CE_PUBLIC_STATUSES, true)) {
    ceJsonResponse(false, ['message' => 'Not found'], 404);
}

$insert = $pdo->prepare(
    'INSERT INTO client_event_notes (event_id, note_text, ip_hash, created_at)
     VALUES (:event_id, :note_text, :ip_hash, NOW())'
);
$insert->execute([
    ':event_id' => $row['id'],
    ':note_text' => $note,
    ':ip_hash' => $ipHash,
]);

$mailBody = implode("\n", [
    'A client sent a note from their event page.',
    '',
    'Event: ' . ($row['event_name'] ?? ''),
    'Date: ' . ($row['event_date_display'] ?? ''),
    'Venue: ' . ($row['venue_display'] ?? ''),
    'URL: ' . cePublicUrl($slug),
    '',
    'Note:',
    $note,
    '',
]);
ceSendOwnerMail($row, $mailBody, 'note');

ceJsonResponse(true, ['message' => 'Note received']);
