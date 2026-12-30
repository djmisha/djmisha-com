<?php
/**
 * Wedding-planning mail thread helpers — php/wedding-thread.php
 *
 * Builds a unique owner-notification Message-ID and a short authenticated
 * reference for the /wedding-planning/ link. The wedding processor uses that
 * reference to set In-Reply-To, References, and Reply-To.
 *
 * Safe to include from either form handler: missing config or crypto falls
 * back to null and never throws.
 */

const WT_TOKEN_VERSION = 1;
const WT_MSGID_BYTES = 16;
const WT_GCM_NONCE_BYTES = 12;
const WT_GCM_TAG_BYTES = 16;
const WT_MAX_EMAIL_BYTES = 254;
const WT_MAX_TOKEN_CHARS = 512;
const WT_HKDF_INFO = 'djmisha.com wedding-thread v1';
const WT_HKDF_SALT = 'djmisha-wedding-thread';
const WT_MESSAGE_ID_DOMAIN = 'djmisha.com';

function wtConfigPath(): string
{
    $override = getenv('CLIENT_EVENTS_CONFIG');
    if (is_string($override) && $override !== '') {
        return $override;
    }

    return '/home/djmisha/.client-events-config.php';
}

function wtCryptoAvailable(): bool
{
    return function_exists('hash_hkdf')
        && function_exists('openssl_encrypt')
        && function_exists('openssl_decrypt')
        && function_exists('random_bytes')
        && in_array('aes-256-gcm', openssl_get_cipher_methods(), true);
}

function wtContainsNewline(string $value): bool
{
    return preg_match('/[\r\n]/', $value) === 1;
}

/**
 * Load a purpose-specific key from the existing outside-webroot config.
 * Never throws; returns null when threading cannot run.
 */
function wtLoadThreadKey(): ?string
{
    static $cached = false;
    static $key = null;

    if ($cached) {
        return $key;
    }
    $cached = true;

    if (!wtCryptoAvailable()) {
        return null;
    }

    $path = wtConfigPath();
    if (!is_readable($path)) {
        return null;
    }

    try {
        $config = include $path;
    } catch (Throwable $e) {
        return null;
    }

    if (!is_array($config)) {
        return null;
    }

    $ikm = $config['admin_api_token'] ?? '';
    if (!is_string($ikm) || $ikm === '' || wtContainsNewline($ikm)) {
        return null;
    }

    try {
        $derived = hash_hkdf('sha256', $ikm, 32, WT_HKDF_INFO, WT_HKDF_SALT);
    } catch (Throwable $e) {
        return null;
    }

    if (!is_string($derived) || strlen($derived) !== 32) {
        return null;
    }

    $key = $derived;
    return $key;
}

function wtBase64UrlEncode(string $raw): string
{
    return rtrim(strtr(base64_encode($raw), '+/', '-_'), '=');
}

function wtBase64UrlDecode(string $token): ?string
{
    if ($token === '' || preg_match('/^[A-Za-z0-9_-]+$/', $token) !== 1) {
        return null;
    }

    $padded = strtr($token, '-_', '+/');
    $remainder = strlen($padded) % 4;
    if ($remainder > 0) {
        $padded .= str_repeat('=', 4 - $remainder);
    }

    $decoded = base64_decode($padded, true);
    return is_string($decoded) ? $decoded : null;
}

function wtIsSafeEmail(string $email): bool
{
    if ($email === '' || strlen($email) > WT_MAX_EMAIL_BYTES || wtContainsNewline($email)) {
        return false;
    }

    return filter_var($email, FILTER_VALIDATE_EMAIL) !== false;
}

function wtFormatMessageId(string $idBytes): ?string
{
    if (strlen($idBytes) !== WT_MSGID_BYTES) {
        return null;
    }

    $messageId = '<' . bin2hex($idBytes) . '@' . WT_MESSAGE_ID_DOMAIN . '>';
    if (wtContainsNewline($messageId)) {
        return null;
    }

    return $messageId;
}

function wtParseMessageId(string $messageId): ?string
{
    if (wtContainsNewline($messageId)) {
        return null;
    }

    if (preg_match('/^<([a-f0-9]{32})@djmisha\.com>$/', $messageId, $matches) !== 1) {
        return null;
    }

    $bytes = hex2bin($matches[1]);
    return is_string($bytes) && strlen($bytes) === WT_MSGID_BYTES ? $bytes : null;
}

function wtPackPayload(string $messageId, string $email): ?string
{
    $idBytes = wtParseMessageId($messageId);
    if ($idBytes === null || !wtIsSafeEmail($email)) {
        return null;
    }

    return chr(WT_TOKEN_VERSION) . $idBytes . chr(strlen($email)) . $email;
}

/**
 * @return array{message_id: string, email: string}|null
 */
function wtUnpackPayload(string $payload): ?array
{
    $length = strlen($payload);
    if ($length < 1 + WT_MSGID_BYTES + 1) {
        return null;
    }

    if (ord($payload[0]) !== WT_TOKEN_VERSION) {
        return null;
    }

    $idBytes = substr($payload, 1, WT_MSGID_BYTES);
    $emailLength = ord($payload[1 + WT_MSGID_BYTES]);
    $email = substr($payload, 1 + WT_MSGID_BYTES + 1);
    if ($emailLength !== strlen($email) || $length !== 1 + WT_MSGID_BYTES + 1 + $emailLength) {
        return null;
    }

    $messageId = wtFormatMessageId($idBytes);
    if ($messageId === null || !wtIsSafeEmail($email)) {
        return null;
    }

    return [
        'message_id' => $messageId,
        'email' => $email,
    ];
}

function wtEncryptThreadRef(string $key, string $messageId, string $email): ?string
{
    $payload = wtPackPayload($messageId, $email);
    if ($payload === null) {
        return null;
    }

    try {
        $nonce = random_bytes(WT_GCM_NONCE_BYTES);
    } catch (Throwable $e) {
        return null;
    }

    $tag = '';
    $cipher = openssl_encrypt(
        $payload,
        'aes-256-gcm',
        $key,
        OPENSSL_RAW_DATA,
        $nonce,
        $tag,
        '',
        WT_GCM_TAG_BYTES
    );
    if (!is_string($cipher) || !is_string($tag) || strlen($tag) !== WT_GCM_TAG_BYTES) {
        return null;
    }

    $token = wtBase64UrlEncode(chr(WT_TOKEN_VERSION) . $nonce . $tag . $cipher);
    if ($token === '' || strlen($token) > WT_MAX_TOKEN_CHARS) {
        return null;
    }

    return $token;
}

/**
 * @return array{message_id: string, email: string}|null
 */
function wtDecryptThreadRef(string $key, string $token): ?array
{
    if (
        $token === ''
        || strlen($token) > WT_MAX_TOKEN_CHARS
        || wtContainsNewline($token)
        || preg_match('/^[A-Za-z0-9_-]+$/', $token) !== 1
    ) {
        return null;
    }

    $raw = wtBase64UrlDecode($token);
    $minLength = 1 + WT_GCM_NONCE_BYTES + WT_GCM_TAG_BYTES + 1 + WT_MSGID_BYTES + 1;
    if (!is_string($raw) || strlen($raw) < $minLength) {
        return null;
    }

    if (ord($raw[0]) !== WT_TOKEN_VERSION) {
        return null;
    }

    $nonce = substr($raw, 1, WT_GCM_NONCE_BYTES);
    $tag = substr($raw, 1 + WT_GCM_NONCE_BYTES, WT_GCM_TAG_BYTES);
    $cipher = substr($raw, 1 + WT_GCM_NONCE_BYTES + WT_GCM_TAG_BYTES);
    $payload = openssl_decrypt(
        $cipher,
        'aes-256-gcm',
        $key,
        OPENSSL_RAW_DATA,
        $nonce,
        $tag
    );
    if (!is_string($payload)) {
        return null;
    }

    return wtUnpackPayload($payload);
}

/**
 * @return array{message_id: string, ref: string}|null
 */
function wtPrepareOwnerThread(string $email): ?array
{
    $key = wtLoadThreadKey();
    if ($key === null || !wtIsSafeEmail($email)) {
        return null;
    }

    try {
        $messageId = wtFormatMessageId(random_bytes(WT_MSGID_BYTES));
    } catch (Throwable $e) {
        return null;
    }
    if ($messageId === null) {
        return null;
    }

    $ref = wtEncryptThreadRef($key, $messageId, $email);
    if ($ref === null) {
        return null;
    }

    return [
        'message_id' => $messageId,
        'ref' => $ref,
    ];
}

/**
 * @return array{message_id: string, email: string}|null
 */
function wtResolveThreadRef($rawRef): ?array
{
    if (!is_scalar($rawRef) && $rawRef !== null) {
        return null;
    }

    $token = trim((string) $rawRef);
    if ($token === '') {
        return null;
    }

    $key = wtLoadThreadKey();
    if ($key === null) {
        return null;
    }

    return wtDecryptThreadRef($key, $token);
}

function wtSafeMessageIdHeader(string $messageId): ?string
{
    return wtParseMessageId($messageId) !== null ? $messageId : null;
}
