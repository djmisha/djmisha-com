<?php
/**
 * Wedding-planning mail thread helpers — php/wedding-thread.php
 *
 * Builds a unique owner-notification Message-ID. The wedding processor loads
 * the stored Message-ID and client email from the planning-link row to set
 * In-Reply-To, References, and Reply-To.
 *
 * Safe to include from either form handler: missing entropy falls back to
 * null and never throws.
 */

const WT_MSGID_BYTES = 16;
const WT_MAX_EMAIL_BYTES = 254;
const WT_MESSAGE_ID_DOMAIN = 'djmisha.com';

function wtContainsNewline(string $value): bool
{
    return preg_match('/[\r\n]/', $value) === 1;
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

/**
 * @return array{message_id: string}|null
 */
function wtPrepareOwnerThread(string $email): ?array
{
    if (!wtIsSafeEmail($email)) {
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

    return [
        'message_id' => $messageId,
    ];
}

function wtSafeMessageIdHeader(string $messageId): ?string
{
    return wtParseMessageId($messageId) !== null ? $messageId : null;
}
