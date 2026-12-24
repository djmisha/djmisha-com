<?php
/**
 * Optional Verizon Lead Notification Email Template — mscf-verizon-notification.php
 *
 * Sent only when ENABLE_VERIZON_LEAD_EMAIL is true in process-multistep-form.php.
 * The content is plain text and intentionally compact for SMS/email clients.
 */

if (!isset($data) || !is_array($data)) {
    return;
}

require_once __DIR__ . '/../mscf-fields.php';

$e = function ($value) {
    return trim((string) $value);
};

$performanceFormat = mscfPerformanceFormatDisplay($data);
$showLegacyService = mscfShowLegacyServiceLine($data);

$lines = [];
$lines[] = 'New lead from djmisha.com:';
$lines[] = 'Name: ' . $e($data['name'] ?? '');
$lines[] = 'Email: ' . $e($data['email'] ?? '');
$lines[] = 'Phone: ' . $e($data['phone'] ?? '');
$lines[] = 'Date: ' . $e($data['date_time'] ?? '');
$lines[] = 'Venue: ' . $e($data['venue'] ?? '');
if ($showLegacyService) {
    $lines[] = 'Type: ' . $e($data['service'] ?? '');
}
$lines[] = 'Attendance: ' . $e($data['attendance'] ?? '');
if (!empty($data['event_type_label'])) {
    $lines[] = 'Event Type: ' . $e($data['event_type_label']);
}
if ($performanceFormat !== '') {
    $lines[] = 'Performance Format: ' . $e($performanceFormat);
}
if (!empty($data['sound_label'])) {
    $lines[] = 'Sound: ' . $e($data['sound_label']);
}
if (!empty($data['lighting_label'])) {
    $lines[] = 'Lighting: ' . $e($data['lighting_label']);
}
if (!empty($data['uplighting_label'])) {
    $lines[] = 'Architectural Uplighting: ' . $e($data['uplighting_label']);
}

if (!empty($data['vibes']) && is_array($data['vibes'])) {
    $lines[] = 'Vibes: ' . implode(', ', array_map($e, $data['vibes']));
}

if (!empty($data['message'])) {
    $lines[] = 'Message: ' . $e($data['message']);
}

$body = implode("\r\n", $lines);

echo $body;
