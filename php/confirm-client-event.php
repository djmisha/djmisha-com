<?php
/**
 * Public confirm endpoint. Idempotent: a second confirm does not re-email.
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
    ceJsonResponse(true, ['message' => 'Confirmed']);
}

$slug = strtolower(ceCleanText($body['slug'] ?? '', 180));
if (!ceIsValidSlug($slug)) {
    ceJsonResponse(false, ['message' => 'Not found'], 404);
}

try {
    $config = ceLoadConfig();
    $pdo = cePdo($config);
} catch (Throwable $e) {
    ceJsonResponse(false, ['message' => 'Service unavailable'], 503);
}

$ipHash = ceIpHash($config['ip_hash_salt']);
if (!ceRateLimitAllow('confirm', $ipHash)) {
    ceJsonResponse(false, ['message' => 'Please try again later'], 429);
}

$pdo->beginTransaction();
try {
    $stmt = $pdo->prepare(
        'SELECT * FROM client_events WHERE slug = :slug LIMIT 1 FOR UPDATE'
    );
    $stmt->execute([':slug' => $slug]);
    $row = $stmt->fetch();
    if (!$row || !in_array($row['status'], CE_PUBLIC_STATUSES, true)) {
        $pdo->rollBack();
        ceJsonResponse(false, ['message' => 'Not found'], 404);
    }

    if (in_array($row['status'], ['confirmed', 'booked', 'completed'], true)) {
        $pdo->commit();
        ceJsonResponse(true, [
            'message' => 'Confirmed',
            'event' => cePublicEventPayload($row),
        ]);
    }

    $snapshot = $row['spec_config_json'];
    $update = $pdo->prepare(
        'UPDATE client_events
         SET status = :status,
             confirmed_spec_snapshot_json = :snapshot,
             confirmed_at = NOW(),
             confirmed_ip_hash = :ip_hash
         WHERE id = :id AND status = :proposal'
    );
    $update->execute([
        ':status' => 'confirmed',
        ':snapshot' => $snapshot,
        ':ip_hash' => $ipHash,
        ':id' => $row['id'],
        ':proposal' => 'proposal',
    ]);

    $fresh = $pdo->prepare('SELECT * FROM client_events WHERE id = :id LIMIT 1');
    $fresh->execute([':id' => $row['id']]);
    $updated = $fresh->fetch() ?: $row;
    $pdo->commit();
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    ceJsonResponse(false, ['message' => 'Service unavailable'], 503);
}

if ($update->rowCount() > 0) {
    $mailBody = implode("\n", [
        'A client confirmed their proposal.',
        '',
        'Event: ' . ($updated['event_name'] ?? ''),
        'Date: ' . ($updated['event_date_display'] ?? ''),
        'Venue: ' . ($updated['venue_display'] ?? ''),
        'URL: ' . cePublicUrl($slug),
        '',
    ]);
    ceSendOwnerMail($updated, $mailBody, 'confirm');
}

ceJsonResponse(true, [
    'message' => 'Confirmed',
    'event' => cePublicEventPayload($updated),
]);
