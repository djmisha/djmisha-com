<?php
/**
 * User Confirmation Email Template — mscf-user-confirmation.php
 *
 * Receives $data array with multi-step form fields:
 *   name, email, phone, venue, date_time, attendance, vibes[], service, message
 *   optional: event_type, event_type_label, format, format_label, sound,
 *   sound_label, lighting_label, uplighting_label, wedding_package
 * Copy lives in php/templates/confirmation/. All user-supplied values are
 * escaped with htmlspecialchars().
 */

if (!isset($data) || !is_array($data)) {
    return;
}

require_once __DIR__ . '/../mscf-mail.php';

echo mscfRenderConfirmationHtml($data);
