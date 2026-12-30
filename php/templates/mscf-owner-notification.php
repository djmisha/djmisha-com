<?php
/**
 * Owner Notification Email Template — mscf-owner-notification.php
 *
 * Receives $data array with multi-step form fields:
 *   name, email, phone, venue, date_time, attendance, vibes[], service, message
 *   optional: event_type_label, format_label, sound_label, lighting_label, uplighting_label
 * All user-supplied values are escaped with htmlspecialchars().
 *
 * Headers set by process-multistep-form.php:
 *   Reply-To: submitter's email
 */

if (!isset($data) || !is_array($data)) {
    return;
}

require_once __DIR__ . '/../mscf-fields.php';

$e = function ($value) {
    return htmlspecialchars((string) $value, ENT_QUOTES, 'UTF-8');
};

$vibesDisplay = '';
if (!empty($data['vibes']) && is_array($data['vibes'])) {
    $vibesDisplay = implode(', ', array_map($e, $data['vibes']));
}

$performanceFormat = mscfPerformanceFormatDisplay($data);
$showLegacyService = mscfShowLegacyServiceLine($data);
$weddingPackage = mscfWeddingPackageDisplay($data);
$weddingAddons = mscfWeddingAddonsDisplay($data);
$isWeddingPackage = mscfIsWeddingPackageLead($data);
$isWeddingEvent = mscfIsWeddingEvent($data);
$weddingPlanningQuery = [];
$planningName = trim((string) ($data['name'] ?? ''));
if ($planningName !== '') {
    $weddingPlanningQuery[] = 'name=' . rawurlencode($planningName);
}
$weddingTier = mscfWeddingPackageKey($data);
if ($isWeddingPackage && in_array($weddingTier, ['essentials', 'signature', 'luxury'], true)) {
    $weddingPlanningQuery[] = 'tier=' . rawurlencode($weddingTier);
}
$weddingThreadRef = trim((string) ($data['wedding_thread_ref'] ?? ''));
if ($weddingThreadRef !== '' && preg_match('/^[A-Za-z0-9_-]+$/', $weddingThreadRef) === 1) {
    $weddingPlanningQuery[] = 'ref=' . rawurlencode($weddingThreadRef);
}
$weddingPlanningLink = 'https://djmisha.com/wedding-planning/'
    . ($weddingPlanningQuery !== [] ? '?' . implode('&', $weddingPlanningQuery) : '');
?>
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>New Inquiry</title>
</head>
<body style="margin:0;padding:20px;background-color:#ffffff;font-family:Arial,Helvetica,sans-serif;font-size:14px;color:#333;line-height:1.6;">

<p><b>New Multi-Step Contact Form Inquiry</b></p>

<p>
<b>Name:</b> <?= $e($data['name'] ?? '') ?><br>
<b>Email Address:</b> <a href="mailto:<?= $e($data['email'] ?? '') ?>" style="color:#1a73e8;"><?= $e($data['email'] ?? '') ?></a><br>
<b>Phone Number:</b> <?= $e($data['phone'] ?? '') ?><br>
<?php if (!empty($data['venue'])): ?>
<b>Venue / Location:</b> <?= $e($data['venue']) ?><br>
<?php endif; ?>
<b>Event Date &amp; Time:</b> <?= $e($data['date_time'] ?? '') ?><br>
<b>Expected Attendance:</b> <?= $e($data['attendance'] ?? '') ?><br>
<?php if (!empty($data['event_type_label'])): ?>
<b>Event Type:</b> <?= $e($data['event_type_label']) ?><br>
<?php endif; ?>
<?php if ($isWeddingPackage && $weddingPackage !== ''): ?>
<b>Wedding Package:</b> <?= $e($weddingPackage) ?><br>
<?php endif; ?>
<?php if ($isWeddingPackage && $weddingAddons !== ''): ?>
<b>Essentials add-ons:</b> <?= $e($weddingAddons) ?><br>
<?php endif; ?>
<?php if (!$isWeddingEvent && $performanceFormat !== ''): ?>
<b>Performance Format:</b> <?= $e($performanceFormat) ?><br>
<?php endif; ?>
<?php if (!$isWeddingEvent && !empty($data['sound_label'])): ?>
<b>Sound:</b> <?= $e($data['sound_label']) ?><br>
<?php endif; ?>
<?php if (!$isWeddingEvent && !empty($data['lighting_label'])): ?>
<b>Lighting:</b> <?= $e($data['lighting_label']) ?><br>
<?php endif; ?>
<?php if (!$isWeddingEvent && !empty($data['uplighting_label'])): ?>
<b>Architectural Uplighting:</b> <?= $e($data['uplighting_label']) ?><br>
<?php endif; ?>
<?php if ($showLegacyService): ?>
<b>Select a service:</b> <?= $e($data['service'] ?? '') ?><br>
<?php endif; ?>
<b>Vibes &amp; mood:</b> <?= $vibesDisplay ?><br>
<?php if (!empty($data['message'])): ?>
<b>Message:</b><br>
<?= nl2br($e($data['message']), false) ?>
<?php endif; ?>
</p>

<p style="margin-top:24px;">
  <b>Wedding planning form link:</b><br>
  <a href="<?= $e($weddingPlanningLink) ?>" style="color:#1a73e8; word-break:break-word; text-decoration:underline;">
    <?= $e($weddingPlanningLink) ?>
  </a>
</p>

</body>
</html>
