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

    $formatLabel = mscfFormatLabel($format);
    if ($formatLabel !== '' && $formatRate !== '') {
        $formatDisplay = $formatLabel . ' — 4 hrs (' . $formatRate . ')';
    } else {
        $formatDisplay = $formatLabel;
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
        'sound_label' => mscfSoundLabel($sound),
        'lighting_label' => mscfLightingLabel($lighting),
        'uplighting_label' => mscfUplightingLabel($uplighting),
    ];
}

/**
 * True when any of the new optional lead fields were submitted.
 */
function mscfHasNewLeadFields(array $data): bool
{
    foreach (['event_type', 'format', 'sound', 'lighting', 'uplighting'] as $key) {
        if (!empty($data[$key])) {
            return true;
        }
    }

    return false;
}
