<?php
/**
 * Private admin upsert endpoint for client event rows.
 * Authorization: Bearer token, with X-Admin-Token fallback, compared via hash_equals.
 */

declare(strict_types=1);

require_once __DIR__ . '/client-event-lib.php';

ini_set('display_errors', '0');
error_reporting(E_ALL);
header('X-Robots-Tag: noindex, nofollow');
header('Cache-Control: no-store');

if (!in_array($_SERVER['REQUEST_METHOD'] ?? '', ['POST', 'PUT'], true)) {
    ceJsonResponse(false, ['message' => 'Method not allowed'], 405);
}

try {
    $config = ceLoadConfig();
} catch (Throwable $e) {
    ceJsonResponse(false, ['message' => 'Service unavailable'], 503);
}

if (!ceAdminAuthorized($config)) {
    ceJsonResponse(false, ['message' => 'Unauthorized'], 401);
}

$body = ceReadJsonBody();
$slug = strtolower(ceCleanText($body['slug'] ?? '', 180));
if (!ceIsValidSlug($slug)) {
    ceJsonResponse(false, ['message' => 'Invalid slug'], 422);
}

$status = ceCleanText($body['status'] ?? 'proposal', 32);
if ($status === '') {
    $status = 'proposal';
}
if (!in_array($status, CE_STATUSES, true)) {
    ceJsonResponse(false, ['message' => 'Invalid status'], 422);
}

$eventName = ceCleanText($body['event_name'] ?? '', 180);
$eventDate = ceCleanText($body['event_date'] ?? '', 10);
$eventDateDisplay = ceCleanText($body['event_date_display'] ?? '', 80);
if ($eventName === '' || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $eventDate) || $eventDateDisplay === '') {
    ceJsonResponse(false, ['message' => 'Missing required event fields'], 422);
}

$specResult = ceValidateSpecConfig($body['spec_config'] ?? $body['spec_config_json'] ?? null);
if (!$specResult['ok']) {
    ceJsonResponse(false, ['message' => $specResult['error'] ?? 'Invalid spec'], 422);
}

$vibes = $body['vibe_tags'] ?? $body['vibe_tags_json'] ?? [];
if (is_string($vibes)) {
    $decoded = json_decode($vibes, true);
    $vibes = is_array($decoded) ? $decoded : [];
}
if (!is_array($vibes)) {
    ceJsonResponse(false, ['message' => 'Invalid vibe_tags'], 422);
}
$cleanVibes = [];
foreach ($vibes as $vibe) {
    $tag = ceCleanText($vibe, 40);
    if ($tag !== '') {
        $cleanVibes[] = $tag;
    }
}

$investment = $body['total_investment'] ?? 0;
if (!is_numeric($investment) || (int) $investment < 0) {
    ceJsonResponse(false, ['message' => 'Invalid total_investment'], 422);
}

$contactEmail = ceCleanText($body['contact_email'] ?? '', 180);
if ($contactEmail !== '' && !filter_var($contactEmail, FILTER_VALIDATE_EMAIL)) {
    ceJsonResponse(false, ['message' => 'Invalid contact_email'], 422);
}

$inquiryId = $body['inquiry_id'] ?? null;
if ($inquiryId !== null && $inquiryId !== '') {
    if (!is_numeric($inquiryId) || (int) $inquiryId <= 0) {
        ceJsonResponse(false, ['message' => 'Invalid inquiry_id'], 422);
    }
    $inquiryId = (int) $inquiryId;
} else {
    $inquiryId = null;
}

$planning = $body['planning_data'] ?? $body['planning_data_json'] ?? null;
if (is_string($planning) && $planning !== '') {
    $decodedPlanning = json_decode($planning, true);
    $planning = is_array($decodedPlanning) ? $decodedPlanning : null;
}
if ($planning !== null && !is_array($planning)) {
    ceJsonResponse(false, ['message' => 'Invalid planning_data'], 422);
}

try {
    $pdo = cePdo($config);
} catch (Throwable $e) {
    ceJsonResponse(false, ['message' => 'Service unavailable'], 503);
}

$sql = 'INSERT INTO client_events (
            slug, status, event_name, inquiry_id, contact_name, contact_email, contact_phone,
            email_message_id, event_subtitle, event_date, event_date_display, venue_display,
            guest_count_display, coverage_display, total_investment, retainer_note, vision_summary,
            vibe_tags_json, spec_config_json, planning_data_json, schema_version
        ) VALUES (
            :slug, :status, :event_name, :inquiry_id, :contact_name, :contact_email, :contact_phone,
            :email_message_id, :event_subtitle, :event_date, :event_date_display, :venue_display,
            :guest_count_display, :coverage_display, :total_investment, :retainer_note, :vision_summary,
            :vibe_tags_json, :spec_config_json, :planning_data_json, :schema_version
        )
        ON DUPLICATE KEY UPDATE
            status = VALUES(status),
            event_name = VALUES(event_name),
            inquiry_id = VALUES(inquiry_id),
            contact_name = VALUES(contact_name),
            contact_email = VALUES(contact_email),
            contact_phone = VALUES(contact_phone),
            email_message_id = VALUES(email_message_id),
            event_subtitle = VALUES(event_subtitle),
            event_date = VALUES(event_date),
            event_date_display = VALUES(event_date_display),
            venue_display = VALUES(venue_display),
            guest_count_display = VALUES(guest_count_display),
            coverage_display = VALUES(coverage_display),
            total_investment = VALUES(total_investment),
            retainer_note = VALUES(retainer_note),
            vision_summary = VALUES(vision_summary),
            vibe_tags_json = VALUES(vibe_tags_json),
            spec_config_json = VALUES(spec_config_json),
            planning_data_json = VALUES(planning_data_json),
            schema_version = VALUES(schema_version)';

$stmt = $pdo->prepare($sql);
$stmt->execute([
    ':slug' => $slug,
    ':status' => $status,
    ':event_name' => $eventName,
    ':inquiry_id' => $inquiryId,
    ':contact_name' => ceCleanText($body['contact_name'] ?? '', 180) ?: null,
    ':contact_email' => $contactEmail !== '' ? $contactEmail : null,
    ':contact_phone' => ceCleanText($body['contact_phone'] ?? '', 40) ?: null,
    ':email_message_id' => ceCleanText($body['email_message_id'] ?? '', 240) ?: null,
    ':event_subtitle' => ceCleanText($body['event_subtitle'] ?? '', 180) ?: null,
    ':event_date' => $eventDate,
    ':event_date_display' => $eventDateDisplay,
    ':venue_display' => ceCleanText($body['venue_display'] ?? '', 180) ?: null,
    ':guest_count_display' => ceCleanText($body['guest_count_display'] ?? '', 80) ?: null,
    ':coverage_display' => ceCleanText($body['coverage_display'] ?? '', 120) ?: null,
    ':total_investment' => (int) $investment,
    ':retainer_note' => ceCleanMultiline($body['retainer_note'] ?? '', 400) ?: null,
    ':vision_summary' => ceCleanMultiline($body['vision_summary'] ?? '', 800) ?: null,
    ':vibe_tags_json' => json_encode(array_values($cleanVibes), JSON_UNESCAPED_UNICODE),
    ':spec_config_json' => json_encode($specResult['spec'], JSON_UNESCAPED_UNICODE),
    ':planning_data_json' => $planning === null
        ? null
        : json_encode($planning, JSON_UNESCAPED_UNICODE),
    ':schema_version' => 1,
]);

ceJsonResponse(true, [
    'slug' => $slug,
    'url' => cePublicUrl($slug),
    'preview_url' => cePreviewUrl($slug),
]);
