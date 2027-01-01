<?php
/**
 * Multi-step contact form field helpers — php/mscf-fields.php
 *
 * Pure sanitization and display mapping for lead emails.
 * Safe to include from CLI tests. Missing new fields never warn.
 */

/**
 * Sanitize a single-line POST value. Missing keys become ''.
 */
function mscfSanitizeLine($value): string
{
    if (is_array($value) || is_object($value)) {
        return '';
    }

    return trim(strip_tags((string) $value));
}

/**
 * Read an optional POST field, accepting a primary name and aliases.
 *
 * @param array $post
 * @param string[] $keys
 */
function mscfPostLine(array $post, array $keys): string
{
    foreach ($keys as $key) {
        if (array_key_exists($key, $post)) {
            return mscfSanitizeLine($post[$key]);
        }
    }

    return '';
}

function mscfEventTypeLabel(string $value): string
{
    $map = [
        'wedding' => 'Wedding',
        'corporate' => 'Corporate',
        'private' => 'Private',
        'destination' => 'Destination',
    ];
    $key = strtolower($value);

    return $map[$key] ?? $value;
}

function mscfFormatLabel(string $value): string
{
    $map = [
        'custom-dj' => 'Custom DJ Set',
        'dj-sax' => 'DJ & Saxophone',
        'vinyl' => 'Vinyl Only',
    ];
    $key = strtolower($value);

    return $map[$key] ?? $value;
}

function mscfSoundLabel(string $value): string
{
    $map = [
        'essential' => 'Essential',
        'club' => 'Club',
        'concert' => 'Concert',
        'venue' => 'Venue provides sound',
    ];
    $key = strtolower($value);

    return $map[$key] ?? $value;
}

function mscfLightingLabel(string $value): string
{
    $map = [
        'none' => 'None',
        'dance-floor' => 'Dance Floor',
        'club' => 'Club',
        'concert' => 'Concert',
    ];
    $key = strtolower($value);

    return $map[$key] ?? $value;
}

function mscfWeddingPackageLabel(string $value): string
{
    $map = [
        'essentials' => 'Essentials',
        'signature' => 'Signature',
        'luxury' => 'Luxury',
    ];
    $key = strtolower(trim($value));

    return $map[$key] ?? '';
}

function mscfWeddingPackagePrice(string $value): string
{
    $map = [
        'essentials' => 'From $2,500',
        'signature' => 'From $7,500',
        'luxury' => 'From $13,500',
    ];
    $key = strtolower(trim($value));

    return $map[$key] ?? '';
}

function mscfWeddingPackageKey(array $data): string
{
    $package = strtolower(trim((string) ($data['wedding_package'] ?? '')));
    if (mscfWeddingPackageLabel($package) !== '') {
        return $package;
    }

    $label = strtolower(trim((string) ($data['wedding_package_label'] ?? '')));
    foreach (['essentials', 'signature', 'luxury'] as $key) {
        if ($label === $key || strpos($label, $key . ' ') === 0) {
            return $key;
        }
    }

    return '';
}

function mscfWeddingAddonLabel(string $value): string
{
    $map = [
        'ceremony-sound' => 'Ceremony & cocktail sound',
        'live-saxophone' => 'Live Saxophone',
        'club-sound' => 'Club Sound with subs',
        'uplighting' => 'Architectural Uplighting',
    ];
    $key = strtolower(trim($value));

    return $map[$key] ?? '';
}

/**
 * @param mixed $value
 * @return string[]
 */
function mscfNormalizeWeddingAddons($value): array
{
    if (!is_array($value)) {
        $value = $value === null || $value === '' ? [] : [$value];
    }

    $allowed = ['ceremony-sound', 'live-saxophone', 'club-sound', 'uplighting'];
    $normalized = [];
    foreach ($value as $item) {
        $key = strtolower(mscfSanitizeLine($item));
        if (in_array($key, $allowed, true) && !in_array($key, $normalized, true)) {
            $normalized[] = $key;
        }
    }

    return $normalized;
}

function mscfUplightingLabel(string $value): string
{
    $normalized = strtolower(trim($value));
    if ($normalized === '' || $normalized === 'no' || $normalized === '0' || $normalized === 'false') {
        return $value === '' ? '' : 'No';
    }

    return 'Yes';
}

/**
 * Collect sanitized lead fields from a POST-like array.
 * New Step 2 / Step 4 fields are optional for backward compatibility.
 *
 * @return array{
 *   event_type: string,
 *   format: string,
 *   format_rate: string,
 *   sound: string,
 *   lighting: string,
 *   uplighting: string,
 *   event_type_label: string,
 *   format_label: string,
 *   sound_label: string,
 *   lighting_label: string,
 *   uplighting_label: string
 * }
 */
function mscfCollectOptionalLeadFields(array $post): array
{
    $eventType = mscfPostLine($post, ['event_type', 'eventType']);
    $format = mscfPostLine($post, ['format', 'mscf-format']);
    $formatRate = mscfPostLine($post, ['format_rate', 'formatRate']);
    $sound = mscfPostLine($post, ['sound', 'mscf-sound']);
    $lighting = mscfPostLine($post, ['lighting', 'mscf-lighting']);
    $uplighting = mscfPostLine($post, ['uplighting', 'mscf-uplighting']);
    $weddingPackage = strtolower(mscfPostLine($post, ['wedding_package', 'weddingPackage']));
    if (mscfWeddingPackageLabel($weddingPackage) === '') {
        $weddingPackage = '';
    }
    $rawAddons = $post['wedding_addons'] ?? ($post['wedding_addons[]'] ?? []);
    $weddingAddons = $weddingPackage === 'essentials'
        ? mscfNormalizeWeddingAddons($rawAddons)
        : [];
    $weddingAddonLabels = array_values(array_filter(array_map(
        'mscfWeddingAddonLabel',
        $weddingAddons,
    )));

    $formatLabel = mscfFormatLabel($format);
    if ($formatLabel !== '' && $formatRate !== '') {
        $formatDisplay = $formatLabel . ' — 4 hrs (' . $formatRate . ')';
    } else {
        $formatDisplay = $formatLabel;
    }

    $isWeddingEvent = strtolower($eventType) === 'wedding';
    $isWeddingPackage = $isWeddingEvent && $weddingPackage !== '';
    if ($isWeddingEvent) {
        $format = '';
        $formatRate = '';
        $sound = '';
        $lighting = '';
        $uplighting = '';
        $formatDisplay = '';
    }

    return [
        'event_type' => $eventType,
        'format' => $format,
        'format_rate' => $formatRate,
        'sound' => $sound,
        'lighting' => $lighting,
        'uplighting' => $uplighting,
        'event_type_label' => mscfEventTypeLabel($eventType),
        'format_label' => $formatDisplay,
        'sound_label' => $isWeddingEvent ? '' : mscfSoundLabel($sound),
        'lighting_label' => $isWeddingEvent ? '' : mscfLightingLabel($lighting),
        'uplighting_label' => $isWeddingEvent ? '' : mscfUplightingLabel($uplighting),
        'wedding_package' => $weddingPackage,
        'wedding_package_label' => mscfWeddingPackageLabel($weddingPackage),
        'wedding_addons' => $weddingAddons,
        'wedding_addons_label' => implode(', ', $weddingAddonLabels),
    ];
}

/**
 * True when any of the new optional lead fields were submitted.
 */
function mscfHasNewLeadFields(array $data): bool
{
    foreach (['event_type', 'format', 'sound', 'lighting', 'uplighting', 'wedding_package'] as $key) {
        if (!empty($data[$key])) {
            return true;
        }
    }

    return false;
}

function mscfIsWeddingEvent(array $data): bool
{
    $eventType = strtolower(trim((string) ($data['event_type'] ?? '')));
    $label = strtolower(trim((string) ($data['event_type_label'] ?? '')));

    return $eventType === 'wedding' || $label === 'wedding';
}

function mscfIsDestinationEvent(array $data): bool
{
    $eventType = strtolower(trim((string) ($data['event_type'] ?? '')));
    $label = strtolower(trim((string) ($data['event_type_label'] ?? '')));

    return $eventType === 'destination' || $label === 'destination';
}

/**
 * Wedding, wedding-package, and destination leads get a planning-form link
 * in the owner email. Destination stays separate from mscfIsWeddingEvent.
 */
function mscfIsPlanningLinkLead(array $data): bool
{
    return mscfIsWeddingEvent($data)
        || mscfIsWeddingPackageLead($data)
        || mscfIsDestinationEvent($data);
}

/**
 * Allowlisted confirmation template key for a lead.
 *
 * Unknown or missing event types use the fallback copy. Matching is
 * case-insensitive, like the other field helpers.
 */
function mscfConfirmationTemplateKey(array $data): string
{
    $allowed = ['wedding', 'corporate', 'private', 'destination'];
    foreach (['event_type', 'event_type_label'] as $field) {
        $value = strtolower(trim((string) ($data[$field] ?? '')));
        if (in_array($value, $allowed, true)) {
            return $value;
        }
    }

    return 'fallback';
}

/**
 * True when the lead selected venue-provided sound.
 */
function mscfConfirmationHasVenueSound(array $data): bool
{
    $sound = strtolower(trim((string) ($data['sound'] ?? '')));
    if ($sound === 'venue') {
        return true;
    }

    $label = strtolower(trim((string) ($data['sound_label'] ?? '')));

    return $label === 'venue provides sound';
}

/**
 * True when the lead selected a Custom DJ Set.
 */
function mscfConfirmationIsCustomDj(array $data): bool
{
    $format = strtolower(trim((string) ($data['format'] ?? '')));
    if ($format === 'custom-dj') {
        return true;
    }

    $label = strtolower(trim((string) ($data['format_label'] ?? '')));

    return $label === 'custom dj set' || strpos($label, 'custom dj set') === 0;
}

function mscfIsWeddingPackageLead(array $data): bool
{
    $package = trim((string) ($data['wedding_package'] ?? ''));
    $label = trim((string) ($data['wedding_package_label'] ?? ''));

    return mscfIsWeddingEvent($data) && ($package !== '' || $label !== '');
}

function mscfWeddingPackageValidationError(array $data): string
{
    if (!mscfIsWeddingEvent($data)) {
        return '';
    }

    $package = strtolower(trim((string) ($data['wedding_package'] ?? '')));
    if (mscfWeddingPackageLabel($package) === '') {
        return 'Please select a wedding package';
    }

    return '';
}

function mscfWeddingPackageDisplay(array $data): string
{
    $key = mscfWeddingPackageKey($data);
    $label = mscfWeddingPackageLabel($key);
    $price = mscfWeddingPackagePrice($key);
    if ($label === '') {
        return '';
    }

    return $price !== '' ? $label . ' (' . $price . ')' : $label;
}

function mscfWeddingAddonsDisplay(array $data): string
{
    $label = trim((string) ($data['wedding_addons_label'] ?? ''));
    if ($label !== '') {
        return $label;
    }

    $addons = $data['wedding_addons'] ?? [];
    if (!is_array($addons)) {
        return '';
    }

    return implode(', ', array_values(array_filter(array_map(
        'mscfWeddingAddonLabel',
        $addons,
    ))));
}

/**
 * Display text for Performance Format. Empty when the payload has no format.
 *
 * Prefers a precomputed format_label, then maps a raw format value.
 */
function mscfPerformanceFormatDisplay(array $data): string
{
    if (mscfIsWeddingEvent($data)) {
        return '';
    }

    $label = trim((string) ($data['format_label'] ?? ''));
    if ($label !== '') {
        return $label;
    }

    $format = trim((string) ($data['format'] ?? ''));
    if ($format === '') {
        return '';
    }

    $mapped = mscfFormatLabel($format);
    $rate = trim((string) ($data['format_rate'] ?? ''));
    if ($mapped !== '' && $rate !== '') {
        return $mapped . ' — 4 hrs (' . $rate . ')';
    }

    return $mapped;
}

/**
 * True when a 5-step payload included Performance Format.
 *
 * Legacy payloads send service and omit format, so they stay false.
 */
function mscfHasPerformanceFormat(array $data): bool
{
    return trim((string) ($data['format'] ?? '')) !== ''
        || trim((string) ($data['format_label'] ?? '')) !== '';
}

/**
 * Show the legacy "Select a service" row only when format is absent.
 */
function mscfShowLegacyServiceLine(array $data): bool
{
    return !mscfHasPerformanceFormat($data)
        && !mscfIsWeddingPackageLead($data)
        && !mscfIsWeddingEvent($data);
}
