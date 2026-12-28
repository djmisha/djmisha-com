<?php
/**
 * Shared helpers for the client event / proposal endpoints.
 * Safe to include from tests: no database connection on load.
 */

declare(strict_types=1);

const CE_SITE_URL = 'https://djmisha.com';
const CE_OWNER_EMAIL = 'info@djmisha.com';
const CE_FROM_EMAIL = 'no-reply@djmisha.com';
const CE_FROM_NAME = 'djmisha.com';
const CE_ALLOWED_ORIGINS = [
    'https://djmisha.com',
    'https://test.djmisha.com',
];
const CE_STATUSES = ['proposal', 'confirmed', 'booked', 'completed', 'archived'];
const CE_PUBLIC_STATUSES = ['proposal', 'confirmed', 'booked', 'completed'];

function ceCatalogPath(): string
{
    $candidates = [
        __DIR__ . '/client-event-catalog.json',
        dirname(__DIR__) . '/src/data/client-event-catalog.json',
    ];
    foreach ($candidates as $path) {
        if (is_readable($path)) {
            return $path;
        }
    }
    throw new RuntimeException('Client event catalog is missing');
}

function ceLoadCatalog(): array
{
    $raw = file_get_contents(ceCatalogPath());
    $catalog = json_decode((string) $raw, true);
    if (!is_array($catalog)) {
        throw new RuntimeException('Client event catalog is invalid');
    }
    return $catalog;
}

function ceJsonResponse(bool $ok, array $payload = [], int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('X-Robots-Tag: noindex, nofollow');
    header('Cache-Control: no-store');
    echo json_encode(['ok' => $ok, ...$payload], JSON_UNESCAPED_UNICODE);
    exit;
}

function cePublicHeaders(): void
{
    header('X-Robots-Tag: noindex, nofollow');
    header('Cache-Control: no-store');
}

function ceConfigPath(): string
{
    $override = getenv('CLIENT_EVENTS_CONFIG');
    if (is_string($override) && $override !== '') {
        return $override;
    }
    return '/home/djmisha/.client-events-config.php';
}

function ceLoadConfig(): array
{
    $path = ceConfigPath();
    if (!is_readable($path)) {
        throw new RuntimeException('Client events config is missing');
    }
    $config = require $path;
    if (!is_array($config)) {
        throw new RuntimeException('Client events config is invalid');
    }
    foreach (['db_host', 'db_name', 'db_user', 'db_pass', 'admin_api_token', 'ip_hash_salt'] as $key) {
        if (!isset($config[$key]) || !is_string($config[$key]) || $config[$key] === '') {
            throw new RuntimeException('Client events config is incomplete');
        }
    }
    return $config;
}

function cePdo(array $config): PDO
{
    $dsn = sprintf(
        'mysql:host=%s;dbname=%s;charset=utf8mb4',
        $config['db_host'],
        $config['db_name']
    );
    return new PDO($dsn, $config['db_user'], $config['db_pass'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
}

function ceClientIp(): string
{
    $candidates = [
        $_SERVER['HTTP_CF_CONNECTING_IP'] ?? '',
        $_SERVER['REMOTE_ADDR'] ?? '',
    ];
    foreach ($candidates as $ip) {
        if (is_string($ip) && filter_var($ip, FILTER_VALIDATE_IP)) {
            return $ip;
        }
    }
    return '0.0.0.0';
}

function ceIpHash(string $salt, ?string $ip = null): string
{
    return hash('sha256', $salt . ($ip ?? ceClientIp()));
}

function ceIsValidSlug(string $slug): bool
{
    return (bool) preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*-\d{2}-\d{2}-\d{4}$/', $slug);
}

function cePublicUrl(string $slug): string
{
    return CE_SITE_URL . '/client/event/' . $slug;
}

function cePreviewUrl(string $slug): string
{
    return cePublicUrl($slug) . '?preview=1';
}

function ceRequestIsLocal(): bool
{
    $host = $_SERVER['HTTP_HOST'] ?? '';
    return str_contains($host, 'localhost') || str_contains($host, '127.0.0.1');
}

function ceAllowedOrigins(): array
{
    if (ceRequestIsLocal()) {
        return ['http://' . ($_SERVER['HTTP_HOST'] ?? 'localhost')];
    }
    return CE_ALLOWED_ORIGINS;
}

function ceOriginAllowed(): bool
{
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    $referer = $_SERVER['HTTP_REFERER'] ?? '';
    foreach (ceAllowedOrigins() as $allowed) {
        if ($origin !== '' && str_starts_with($origin, $allowed)) {
            return true;
        }
        if ($referer !== '' && str_starts_with($referer, $allowed)) {
            return true;
        }
    }
    return false;
}

function ceReadJsonBody(): array
{
    $raw = file_get_contents('php://input');
    if (!is_string($raw) || trim($raw) === '') {
        return $_POST;
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function ceCleanText($value, int $max = 500): string
{
    if (!is_scalar($value) && $value !== null) {
        return '';
    }
    $text = trim(preg_replace('/[\r\n\t]+/', ' ', strip_tags((string) $value)) ?? '');
    if (function_exists('mb_substr')) {
        return mb_substr($text, 0, $max, 'UTF-8');
    }
    return substr($text, 0, $max);
}

function ceCleanMultiline($value, int $max = 2000): string
{
    if (!is_scalar($value) && $value !== null) {
        return '';
    }
    $text = str_replace(["\r\n", "\r"], "\n", (string) $value);
    $text = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/', '', $text) ?? '';
    $text = trim(strip_tags($text));
    if (function_exists('mb_substr')) {
        return mb_substr($text, 0, $max, 'UTF-8');
    }
    return substr($text, 0, $max);
}

function ceBool($value): bool
{
    return $value === true || $value === 1 || $value === '1' || $value === 'true';
}

function ceAllowedKey($value, array $allowed): ?string
{
    if ($value === null || $value === '' || $value === false) {
        return null;
    }
    $key = (string) $value;
    return in_array($key, $allowed, true) ? $key : null;
}

/**
 * @return array{ok: bool, spec?: array, error?: string}
 */
function ceValidateSpecConfig($raw, ?array $catalog = null): array
{
    $catalog = $catalog ?? ceLoadCatalog();
    if (is_string($raw)) {
        $decoded = json_decode($raw, true);
        $raw = $decoded;
    }
    if (!is_array($raw)) {
        return ['ok' => false, 'error' => 'spec_config_json must be an object'];
    }

    $performance = array_keys($catalog['performance_format']['formats']);
    $sound = array_keys($catalog['sound']['tiers']);
    $mics = array_keys($catalog['sound']['wireless_mics']);
    $zones = array_keys($catalog['sound']['audio_zones']);
    $lighting = array_keys($catalog['lighting_and_dj_booth']['lighting_tiers']);
    $booth = array_keys($catalog['lighting_and_dj_booth']['booth_tiers']);

    $format = ceAllowedKey($raw['performance_format'] ?? 'custom_dj', $performance);
    if ($format === null) {
        return ['ok' => false, 'error' => 'Invalid performance_format'];
    }

    $soundTier = array_key_exists('sound_tier', $raw)
        ? ceAllowedKey($raw['sound_tier'], $sound)
        : null;
    if (array_key_exists('sound_tier', $raw) && $raw['sound_tier'] !== null && $raw['sound_tier'] !== '' && $soundTier === null) {
        return ['ok' => false, 'error' => 'Invalid sound_tier'];
    }

    $wireless = array_key_exists('wireless_mics', $raw)
        ? ceAllowedKey($raw['wireless_mics'], $mics)
        : null;
    if (array_key_exists('wireless_mics', $raw) && $raw['wireless_mics'] !== null && $raw['wireless_mics'] !== '' && $wireless === null) {
        return ['ok' => false, 'error' => 'Invalid wireless_mics'];
    }

    $zone = array_key_exists('audio_zone', $raw)
        ? ceAllowedKey($raw['audio_zone'], $zones)
        : null;
    if (array_key_exists('audio_zone', $raw) && $raw['audio_zone'] !== null && $raw['audio_zone'] !== '' && $zone === null) {
        return ['ok' => false, 'error' => 'Invalid audio_zone'];
    }

    $lightingTier = array_key_exists('lighting_tier', $raw)
        ? ceAllowedKey($raw['lighting_tier'], $lighting)
        : null;
    if (array_key_exists('lighting_tier', $raw) && $raw['lighting_tier'] !== null && $raw['lighting_tier'] !== '' && $lightingTier === null) {
        return ['ok' => false, 'error' => 'Invalid lighting_tier'];
    }

    $boothTier = array_key_exists('booth_tier', $raw)
        ? ceAllowedKey($raw['booth_tier'], $booth)
        : null;
    if (array_key_exists('booth_tier', $raw) && $raw['booth_tier'] !== null && $raw['booth_tier'] !== '' && $boothTier === null) {
        return ['ok' => false, 'error' => 'Invalid booth_tier'];
    }

    $coverage = ceAllowedKey($raw['ceremony_coverage'] ?? null, ['full', 'reception_only', 'none']);
    if ($coverage === null) {
        $coverage = ceBool($raw['include_ceremony_drawer'] ?? false) ? 'full' : 'none';
    }

    $soundOverride = ceCleanText($raw['sound_override'] ?? '', 240);
    $lightingOverride = ceCleanText($raw['lighting_override'] ?? '', 240);
    if ($soundOverride !== '' && $soundTier !== 'concert') {
        return ['ok' => false, 'error' => 'sound_override is only allowed for concert sound'];
    }
    if ($lightingOverride !== '' && $lightingTier !== 'concert') {
        return ['ok' => false, 'error' => 'lighting_override is only allowed for concert lighting'];
    }

    $spec = [
        'performance_format' => $format,
        'include_sax' => ceBool($raw['include_sax'] ?? false),
        'include_mc' => ceBool($raw['include_mc'] ?? false),
        'sound_tier' => $soundTier,
        'sound_override' => $soundOverride !== '' ? $soundOverride : null,
        'wireless_mics' => $wireless,
        'audio_zone' => $zone,
        'lighting_tier' => $lightingTier,
        'lighting_override' => $lightingOverride !== '' ? $lightingOverride : null,
        'include_uplighting' => ceBool($raw['include_uplighting'] ?? false),
        'booth_tier' => $boothTier,
        'include_planning_coordination' => ceBool($raw['include_planning_coordination'] ?? false),
        'include_coi' => ceBool($raw['include_coi'] ?? false),
        'include_early_arrival_backup' => ceBool($raw['include_early_arrival_backup'] ?? false),
        'is_wedding' => ceBool($raw['is_wedding'] ?? false),
        'ceremony_coverage' => $coverage,
        'custom_note' => ceCleanMultiline($raw['custom_note'] ?? '', 500) ?: null,
    ];

    return ['ok' => true, 'spec' => $spec];
}

function ceLightingHeading(array $spec, ?array $catalog = null): ?string
{
    $catalog = $catalog ?? ceLoadCatalog();
    $hasLighting = !empty($spec['lighting_tier']) || !empty($spec['include_uplighting']);
    $hasBooth = !empty($spec['booth_tier']);
    if ($hasLighting && $hasBooth) {
        return $catalog['lighting_and_dj_booth']['headings']['both'];
    }
    if ($hasLighting) {
        return $catalog['lighting_and_dj_booth']['headings']['lighting_only'];
    }
    if ($hasBooth) {
        return $catalog['lighting_and_dj_booth']['headings']['booth_only'];
    }
    return null;
}

function ceDrawerCeremonyHeading(array $spec, ?array $catalog = null): ?string
{
    $catalog = $catalog ?? ceLoadCatalog();
    if (empty($spec['is_wedding']) || ($spec['ceremony_coverage'] ?? 'none') === 'none') {
        return null;
    }
    if (($spec['ceremony_coverage'] ?? '') === 'reception_only') {
        return $catalog['drawer']['groups']['ceremony_dinner']['heading_reception_only'];
    }
    return $catalog['drawer']['groups']['ceremony_dinner']['heading_full'];
}

function ceSpeakerPlacementLine(array $spec, ?array $catalog = null): string
{
    $catalog = $catalog ?? ceLoadCatalog();
    if (($spec['sound_tier'] ?? '') === 'venue_provided') {
        return $catalog['drawer']['groups']['venue_readiness']['venue_av_integration'];
    }
    return $catalog['drawer']['groups']['venue_readiness']['speaker_placement'];
}

function ceNormalizeMessageId(?string $messageId): ?string
{
    $id = trim((string) $messageId);
    if ($id === '') {
        return null;
    }
    $id = preg_replace('/[\r\n]+/', '', $id) ?? '';
    if ($id === '') {
        return null;
    }
    if ($id[0] !== '<') {
        $id = '<' . $id . '>';
    }
    return $id;
}

function ceMailSubject(?string $contactName, ?string $eventName, ?array $catalog = null): string
{
    $catalog = $catalog ?? ceLoadCatalog();
    $name = ceCleanText($contactName ?? '', 180);
    if ($name === '') {
        $name = ceCleanText($eventName ?? '', 180);
    }
    $template = $catalog['ui']['gmail_subject'];
    return str_replace('{contact_name}', $name, $template);
}

/**
 * @return array{headers: string, subject: string}
 */
function ceBuildOwnerMail(array $event, string $bodyLabel, ?array $catalog = null): array
{
    $catalog = $catalog ?? ceLoadCatalog();
    $subject = ceMailSubject(
        isset($event['contact_name']) ? (string) $event['contact_name'] : null,
        isset($event['event_name']) ? (string) $event['event_name'] : null,
        $catalog
    );

    $headers = 'From: ' . CE_FROM_NAME . ' <' . CE_FROM_EMAIL . ">\r\n";
    $email = ceCleanText($event['contact_email'] ?? '', 180);
    if ($email !== '' && filter_var($email, FILTER_VALIDATE_EMAIL)) {
        $headers .= 'Reply-To: ' . $email . "\r\n";
    }
    $messageId = ceNormalizeMessageId(
        isset($event['email_message_id']) ? (string) $event['email_message_id'] : null
    );
    if ($messageId !== null) {
        $headers .= 'In-Reply-To: ' . $messageId . "\r\n";
        $headers .= 'References: ' . $messageId . "\r\n";
    }
    $headers .= "MIME-Version: 1.0\r\n";
    $headers .= "Content-Type: text/plain; charset=UTF-8\r\n";
    $headers .= 'X-Client-Event: ' . $bodyLabel . "\r\n";

    return ['headers' => $headers, 'subject' => $subject];
}

function ceSendOwnerMail(array $event, string $body, string $label): bool
{
    $mail = ceBuildOwnerMail($event, $label);
    return mail(
        CE_OWNER_EMAIL,
        $mail['subject'],
        $body,
        $mail['headers'],
        '-f ' . CE_FROM_EMAIL
    );
}

function ceRateLimitAllow(string $bucket, string $ipHash, int $max = 8, int $windowSeconds = 600): bool
{
    $dir = sys_get_temp_dir() . '/djmisha-ce-rate';
    if (!is_dir($dir) && !mkdir($dir, 0700, true) && !is_dir($dir)) {
        return true;
    }
    $file = $dir . '/' . hash('sha256', $bucket . '|' . $ipHash) . '.json';
    $now = time();
    $handle = fopen($file, 'c+');
    if ($handle === false) {
        return true;
    }
    flock($handle, LOCK_EX);
    $raw = stream_get_contents($handle);
    $hits = [];
    if (is_string($raw) && $raw !== '') {
        $decoded = json_decode($raw, true);
        if (is_array($decoded)) {
            $hits = $decoded;
        }
    }
    $hits = array_values(array_filter($hits, static fn($ts) => is_int($ts) && ($now - $ts) < $windowSeconds));
    $allowed = count($hits) < $max;
    if ($allowed) {
        $hits[] = $now;
    }
    ftruncate($handle, 0);
    rewind($handle);
    fwrite($handle, json_encode($hits));
    fflush($handle);
    flock($handle, LOCK_UN);
    fclose($handle);
    return $allowed;
}

function ceHeaderFromGetAllHeaders(string $name): string
{
    if (!function_exists('getallheaders')) {
        return '';
    }
    $headers = getallheaders();
    if (!is_array($headers)) {
        return '';
    }
    foreach ($headers as $headerName => $value) {
        if (is_string($headerName) && strcasecmp($headerName, $name) === 0 && is_string($value)) {
            return $value;
        }
    }
    return '';
}

function ceFirstNonEmptyHeader(array $candidates): string
{
    foreach ($candidates as $value) {
        if (is_string($value) && $value !== '') {
            return $value;
        }
    }
    return '';
}

function ceAuthorizationHeader(): string
{
    return ceFirstNonEmptyHeader([
        $_SERVER['HTTP_AUTHORIZATION'] ?? '',
        $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '',
        ceHeaderFromGetAllHeaders('Authorization'),
    ]);
}

function ceAdminTokenHeader(): string
{
    return ceFirstNonEmptyHeader([
        $_SERVER['HTTP_X_ADMIN_TOKEN'] ?? '',
        $_SERVER['REDIRECT_HTTP_X_ADMIN_TOKEN'] ?? '',
        ceHeaderFromGetAllHeaders('X-Admin-Token'),
    ]);
}

function ceBearerToken(): string
{
    $header = ceAuthorizationHeader();
    if ($header !== '' && preg_match('/^Bearer\s+(\S+)$/i', $header, $matches)) {
        return $matches[1];
    }
    return '';
}

function ceAdminAuthorized(array $config): bool
{
    $provided = ceBearerToken();
    if ($provided === '') {
        $provided = ceAdminTokenHeader();
    }
    $expected = $config['admin_api_token'];
    if ($provided === '' || !is_string($expected) || $expected === '') {
        return false;
    }
    return hash_equals($expected, $provided);
}

function ceDecodeJsonField($value)
{
    if ($value === null || $value === '') {
        return null;
    }
    if (is_array($value)) {
        return $value;
    }
    $decoded = json_decode((string) $value, true);
    return $decoded;
}

function cePublicEventPayload(array $row): array
{
    $status = (string) $row['status'];
    $spec = ceDecodeJsonField($row['spec_config_json']) ?? [];
    $snapshot = ceDecodeJsonField($row['confirmed_spec_snapshot_json'] ?? null);
    if (in_array($status, ['confirmed', 'booked', 'completed'], true) && is_array($snapshot)) {
        $spec = $snapshot;
    }

    return [
        'slug' => $row['slug'],
        'status' => $status,
        'event_name' => $row['event_name'],
        'event_subtitle' => $row['event_subtitle'],
        'event_date' => $row['event_date'],
        'event_date_display' => $row['event_date_display'],
        'venue_display' => $row['venue_display'],
        'guest_count_display' => $row['guest_count_display'],
        'coverage_display' => $row['coverage_display'],
        'total_investment' => (int) $row['total_investment'],
        'retainer_note' => $row['retainer_note'],
        'vision_summary' => $row['vision_summary'],
        'vibe_tags' => ceDecodeJsonField($row['vibe_tags_json']) ?? [],
        'spec_config' => $spec,
        'updated_at' => $row['updated_at'],
        'confirmed_at' => $row['confirmed_at'],
    ];
}
