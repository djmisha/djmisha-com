<?php
/**
 * Public read-by-slug endpoint for a client event proposal.
 */

declare(strict_types=1);

require_once __DIR__ . '/client-event-lib.php';

ini_set('display_errors', '0');
error_reporting(E_ALL);
cePublicHeaders();

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') {
    ceJsonResponse(false, ['message' => 'Method not allowed'], 405);
}

$slug = strtolower(ceCleanText($_GET['slug'] ?? '', 180));
if (!ceIsValidSlug($slug)) {
    ceJsonResponse(false, ['message' => 'Not found'], 404);
}

$preview = isset($_GET['preview']) && (string) $_GET['preview'] === '1';
$owner = $preview || (isset($_GET['owner']) && (string) $_GET['owner'] === '1');

try {
    $config = ceLoadConfig();
    $pdo = cePdo($config);
} catch (Throwable $e) {
    ceJsonResponse(false, ['message' => 'Service unavailable'], 503);
}

$stmt = $pdo->prepare(
    'SELECT * FROM client_events WHERE slug = :slug LIMIT 1'
);
$stmt->execute([':slug' => $slug]);
$row = $stmt->fetch();
if (!$row || !in_array($row['status'], CE_PUBLIC_STATUSES, true)) {
    ceJsonResponse(false, ['message' => 'Not found'], 404);
}

$ipHash = ceIpHash($config['ip_hash_salt']);

if (!$owner) {
    $pdo->beginTransaction();
    try {
        $update = $pdo->prepare(
            'UPDATE client_events
             SET view_count = view_count + 1, last_viewed_at = NOW()
             WHERE id = :id'
        );
        $update->execute([':id' => $row['id']]);

        $upsert = $pdo->prepare(
            'INSERT INTO client_event_views (event_id, ip_hash, first_viewed_at, last_viewed_at)
             VALUES (:event_id, :ip_hash, NOW(), NOW())
             ON DUPLICATE KEY UPDATE last_viewed_at = NOW()'
        );
        $upsert->execute([
            ':event_id' => $row['id'],
            ':ip_hash' => $ipHash,
        ]);
        $pdo->commit();
        $row['view_count'] = (int) $row['view_count'] + 1;
        $row['last_viewed_at'] = date('Y-m-d H:i:s');
    } catch (Throwable $e) {
        $pdo->rollBack();
        ceJsonResponse(false, ['message' => 'Service unavailable'], 503);
    }
}

$payload = ['event' => cePublicEventPayload($row)];

if ($preview) {
    $uniqueStmt = $pdo->prepare(
        'SELECT COUNT(*) FROM client_event_views WHERE event_id = :event_id'
    );
    $uniqueStmt->execute([':event_id' => $row['id']]);
    $unique = (int) $uniqueStmt->fetchColumn();

    $fresh = $pdo->prepare(
        'SELECT view_count, last_viewed_at FROM client_events WHERE id = :id LIMIT 1'
    );
    $fresh->execute([':id' => $row['id']]);
    $stats = $fresh->fetch() ?: $row;

    $payload['preview'] = [
        'views' => (int) $stats['view_count'],
        'unique' => $unique,
        'last_viewed_at' => $stats['last_viewed_at'],
    ];
}

ceJsonResponse(true, $payload);
