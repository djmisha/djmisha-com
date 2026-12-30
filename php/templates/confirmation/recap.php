<?php
/**
 * Shared client-confirmation inquiry recap.
 *
 * Field order, optional rows, and formatting match the previous templates.
 * The only copy change is the intro sentence.
 */

require_once __DIR__ . '/../../mscf-fields.php';

if (!function_exists('mscfConfirmationRecapIntro')) {
    function mscfConfirmationRecapIntro(): string
    {
        return "Here's what I have for your event so far:";
    }
}

if (!function_exists('mscfConfirmationRecapHtml')) {
    function mscfConfirmationRecapHtml(array $data): void
    {
        $e = static function ($value) {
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
        ?>
<hr style="border:none;border-top:1px solid #ddd;margin:20px 0;" />

<p>
<b><?= $e(mscfConfirmationRecapIntro()) ?></b><br><br>
<b>Name:</b> <?= $e($data['name'] ?? '') ?><br>
<b>Email Address:</b> <?= $e($data['email'] ?? '') ?><br>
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
<?php
    }
}

if (!function_exists('mscfConfirmationRecapTextLines')) {
    /**
     * @return string[]
     */
    function mscfConfirmationRecapTextLines(array $data): array
    {
        $name = (string) ($data['name'] ?? '');
        $email = (string) ($data['email'] ?? '');
        $phone = (string) ($data['phone'] ?? '');
        $dateTime = (string) ($data['date_time'] ?? '');
        $attendance = (string) ($data['attendance'] ?? '');
        $service = (string) ($data['service'] ?? '');
        $message = (string) ($data['message'] ?? '');

        $vibes = $data['vibes'] ?? [];
        if (!is_array($vibes)) {
            $vibes = [];
        }
        $vibesDisplay = implode(', ', array_map(static function ($vibe) {
            return (string) $vibe;
        }, $vibes));

        $lines = [];
        $lines[] = mscfConfirmationRecapIntro();
        $lines[] = '';
        $lines[] = 'Name: ' . $name;
        $lines[] = 'Email Address: ' . $email;
        $lines[] = 'Phone Number: ' . $phone;
        if (!empty($data['venue'])) {
            $lines[] = 'Venue / Location: ' . (string) $data['venue'];
        }
        $lines[] = 'Event Date & Time: ' . $dateTime;
        $lines[] = 'Expected Attendance: ' . $attendance;
        if (!empty($data['event_type_label'])) {
            $lines[] = 'Event Type: ' . (string) $data['event_type_label'];
        }
        $isWeddingPackage = mscfIsWeddingPackageLead($data);
        $isWeddingEvent = mscfIsWeddingEvent($data);
        $weddingPackage = mscfWeddingPackageDisplay($data);
        $weddingAddons = mscfWeddingAddonsDisplay($data);
        if ($isWeddingPackage && $weddingPackage !== '') {
            $lines[] = 'Wedding Package: ' . $weddingPackage;
        }
        if ($isWeddingPackage && $weddingAddons !== '') {
            $lines[] = 'Essentials add-ons: ' . $weddingAddons;
        }
        $performanceFormat = mscfPerformanceFormatDisplay($data);
        if (!$isWeddingEvent && $performanceFormat !== '') {
            $lines[] = 'Performance Format: ' . $performanceFormat;
        }
        if (!$isWeddingEvent && !empty($data['sound_label'])) {
            $lines[] = 'Sound: ' . (string) $data['sound_label'];
        }
        if (!$isWeddingEvent && !empty($data['lighting_label'])) {
            $lines[] = 'Lighting: ' . (string) $data['lighting_label'];
        }
        if (!$isWeddingEvent && !empty($data['uplighting_label'])) {
            $lines[] = 'Architectural Uplighting: ' . (string) $data['uplighting_label'];
        }
        if (mscfShowLegacyServiceLine($data)) {
            $lines[] = 'Select a service: ' . $service;
        }
        $lines[] = 'Vibes & mood: ' . $vibesDisplay;
        if ($message !== '') {
            $lines[] = 'Message: ' . $message;
        }

        return $lines;
    }
}
