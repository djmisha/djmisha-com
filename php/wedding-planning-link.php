<?php
/**
 * Wedding-planning short-link helpers — php/wedding-planning-link.php
 *
 * Builds a name slug, stores it with the lead and thread data, and looks up
 * a slug for the public form or the wedding processor. Database and config
 * failures return null/empty and never throw to the form handlers.
 *
 * Safe to include from tests: no database connection on load.
 */

declare(strict_types=1);

require_once __DIR__ . '/client-event-lib.php';
require_once __DIR__ . '/wedding-thread.php';

const WPL_SLUG_MAX = 40;
const WPL_RANDOM_LENGTH = 6;
const WPL_RANDOM_ALPHABET = '23456789abcdefghijkmnpqrstuvwxyz';
const WPL_SUFFIX_ATTEMPTS = 25;
const WPL_RANDOM_ATTEMPTS = 8;
const WPL_ALLOWED_TIERS = ['essentials', 'signature', 'luxury'];
const WPL_TABLE = 'wedding_planning_links';
const WPL_CREATE_TABLE_SQL = <<<'SQL'
CREATE TABLE IF NOT EXISTS wedding_planning_links (
  slug VARCHAR(40) NOT NULL,
  name VARCHAR(100) NOT NULL,
  tier VARCHAR(16) NULL,
  message_id VARCHAR(64) NULL,
  email VARCHAR(254) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
SQL;

function wplIsValidSlug($raw): bool
{
    if (!is_string($raw) && !is_int($raw)) {
        return false;
    }

    $slug = (string) $raw;
    if ($slug === '' || strlen($slug) > WPL_SLUG_MAX) {
        return false;
    }

    return preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/', $slug) === 1;
}

function wplNormalizeTier($raw): ?string
{
    if (!is_string($raw) && !is_int($raw)) {
        return null;
    }

    $tier = strtolower(trim((string) $raw));
    return in_array($tier, WPL_ALLOWED_TIERS, true) ? $tier : null;
}

function wplManualTransliterate(string $value): string
{
    static $map = [
        'À' => 'A', 'Á' => 'A', 'Â' => 'A', 'Ã' => 'A', 'Ä' => 'A', 'Å' => 'A',
        'Æ' => 'AE', 'Ç' => 'C', 'È' => 'E', 'É' => 'E', 'Ê' => 'E', 'Ë' => 'E',
        'Ì' => 'I', 'Í' => 'I', 'Î' => 'I', 'Ï' => 'I', 'Ð' => 'D', 'Ñ' => 'N',
        'Ò' => 'O', 'Ó' => 'O', 'Ô' => 'O', 'Õ' => 'O', 'Ö' => 'O', 'Ø' => 'O',
        'Ù' => 'U', 'Ú' => 'U', 'Û' => 'U', 'Ü' => 'U', 'Ý' => 'Y', 'Þ' => 'TH',
        'ß' => 'ss', 'à' => 'a', 'á' => 'a', 'â' => 'a', 'ã' => 'a', 'ä' => 'a',
        'å' => 'a', 'æ' => 'ae', 'ç' => 'c', 'è' => 'e', 'é' => 'e', 'ê' => 'e',
        'ë' => 'e', 'ì' => 'i', 'í' => 'i', 'î' => 'i', 'ï' => 'i', 'ð' => 'd',
        'ñ' => 'n', 'ò' => 'o', 'ó' => 'o', 'ô' => 'o', 'õ' => 'o', 'ö' => 'o',
        'ø' => 'o', 'ù' => 'u', 'ú' => 'u', 'û' => 'u', 'ü' => 'u', 'ý' => 'y',
        'þ' => 'th', 'ÿ' => 'y', 'Ā' => 'A', 'ā' => 'a', 'Ă' => 'A', 'ă' => 'a',
        'Ą' => 'A', 'ą' => 'a', 'Ć' => 'C', 'ć' => 'c', 'Č' => 'C', 'č' => 'c',
        'Ď' => 'D', 'ď' => 'd', 'Đ' => 'D', 'đ' => 'd', 'Ē' => 'E', 'ē' => 'e',
        'Ė' => 'E', 'ė' => 'e', 'Ę' => 'E', 'ę' => 'e', 'Ě' => 'E', 'ě' => 'e',
        'Ğ' => 'G', 'ğ' => 'g', 'Ĩ' => 'I', 'ĩ' => 'i', 'Ī' => 'I', 'ī' => 'i',
        'Į' => 'I', 'į' => 'i', 'İ' => 'I', 'ı' => 'i', 'Ĺ' => 'L', 'ĺ' => 'l',
        'Ľ' => 'L', 'ľ' => 'l', 'Ł' => 'L', 'ł' => 'l', 'Ń' => 'N', 'ń' => 'n',
        'Ň' => 'N', 'ň' => 'n', 'Ō' => 'O', 'ō' => 'o', 'Ő' => 'O', 'ő' => 'o',
        'Œ' => 'OE', 'œ' => 'oe', 'Ŕ' => 'R', 'ŕ' => 'r', 'Ř' => 'R', 'ř' => 'r',
        'Ś' => 'S', 'ś' => 's', 'Ş' => 'S', 'ş' => 's', 'Š' => 'S', 'š' => 's',
        'Ť' => 'T', 'ť' => 't', 'Ũ' => 'U', 'ũ' => 'u', 'Ū' => 'U', 'ū' => 'u',
        'Ů' => 'U', 'ů' => 'u', 'Ű' => 'U', 'ű' => 'u', 'Ų' => 'U', 'ų' => 'u',
        'Ŵ' => 'W', 'ŵ' => 'w', 'Ŷ' => 'Y', 'ŷ' => 'y', 'Ÿ' => 'Y', 'Ź' => 'Z',
        'ź' => 'z', 'Ż' => 'Z', 'ż' => 'z', 'Ž' => 'Z', 'ž' => 'z',
    ];

    return strtr($value, $map);
}

function wplRemoveAccents(string $value): string
{
    $mapped = wplManualTransliterate($value);

    if (function_exists('iconv')) {
        $converted = @iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $mapped);
        if (is_string($converted) && $converted !== '') {
            $mapped = $converted;
        }
    }

    $stripped = preg_replace('/[^\x20-\x7E]/', '', $mapped);
    return is_string($stripped) ? $stripped : $mapped;
}

function wplCapSlug(string $slug, int $max = WPL_SLUG_MAX): string
{
    if ($max < 1) {
        return '';
    }
    if (strlen($slug) <= $max) {
        return $slug;
    }

    $cut = substr($slug, 0, $max);
    $lastHyphen = strrpos($cut, '-');
    if ($lastHyphen !== false && $lastHyphen > 0) {
        $cut = substr($cut, 0, $lastHyphen);
    }

    return rtrim($cut, '-');
}

/**
 * Build a slug from the contact-form name. Empty when nothing usable remains.
 */
function wplSlugFromName(string $name): string
{
    $value = wplRemoveAccents($name);
    $value = strtolower($value);
    $value = preg_replace('/[^a-z0-9]+/', '-', $value) ?? '';
    $value = trim($value, '-');
    $value = preg_replace('/-+/', '-', $value) ?? '';

    return wplCapSlug($value);
}

function wplRandomCode(): ?string
{
    $alphabet = WPL_RANDOM_ALPHABET;
    $max = strlen($alphabet) - 1;
    $code = '';

    try {
        for ($i = 0; $i < WPL_RANDOM_LENGTH; $i++) {
            $code .= $alphabet[random_int(0, $max)];
        }
    } catch (Throwable $e) {
        return null;
    }

    return wplIsValidSlug($code) ? $code : null;
}

function wplSlugWithSuffix(string $base, int $suffix): string
{
    if ($suffix < 2) {
        return wplCapSlug($base);
    }

    $tail = '-' . $suffix;
    $budget = WPL_SLUG_MAX - strlen($tail);
    $trimmed = wplCapSlug($base, $budget);
    if ($trimmed === '') {
        return '';
    }

    return $trimmed . $tail;
}

function wplPdo(): ?PDO
{
    try {
        return cePdo(ceLoadConfig());
    } catch (Throwable $e) {
        return null;
    }
}

function wplIsDuplicateKey(Throwable $e): bool
{
    if (!$e instanceof PDOException) {
        return false;
    }

    $sqlState = (string) ($e->errorInfo[0] ?? '');
    $driverCode = (int) ($e->errorInfo[1] ?? 0);

    return $sqlState === '23000' || $driverCode === 1062 || (string) $e->getCode() === '23000';
}

function wplIsMissingTable(Throwable $e): bool
{
    if (!$e instanceof PDOException) {
        return false;
    }

    $sqlState = (string) ($e->errorInfo[0] ?? '');
    $driverCode = (int) ($e->errorInfo[1] ?? 0);

    return $sqlState === '42S02' || $driverCode === 1146;
}

function wplCreateTable(PDO $pdo): bool
{
    try {
        $pdo->exec(WPL_CREATE_TABLE_SQL);
        return true;
    } catch (Throwable $e) {
        return false;
    }
}

/**
 * @param array{name: string, tier: ?string, message_id: ?string, email: ?string} $lead
 */
function wplInsertSlug(PDO $pdo, string $slug, array $lead): bool
{
    $stmt = $pdo->prepare(
        'INSERT INTO ' . WPL_TABLE . ' (slug, name, tier, message_id, email)
         VALUES (:slug, :name, :tier, :message_id, :email)'
    );
    $stmt->execute([
        ':slug' => $slug,
        ':name' => $lead['name'],
        ':tier' => $lead['tier'],
        ':message_id' => $lead['message_id'],
        ':email' => $lead['email'],
    ]);

    return true;
}

/**
 * @param array{name: string, tier: ?string, message_id: ?string, email: ?string} $lead
 */
function wplTryStoreLead(PDO $pdo, array $lead): ?string
{
    $base = wplSlugFromName($lead['name']);
    $candidates = [];

    if ($base !== '' && wplIsValidSlug($base)) {
        $candidates[] = $base;
        for ($n = 2; $n < 2 + WPL_SUFFIX_ATTEMPTS; $n++) {
            $suffixed = wplSlugWithSuffix($base, $n);
            if ($suffixed !== '' && wplIsValidSlug($suffixed)) {
                $candidates[] = $suffixed;
            }
        }
    } else {
        for ($i = 0; $i < WPL_RANDOM_ATTEMPTS; $i++) {
            $code = wplRandomCode();
            if ($code !== null) {
                $candidates[] = $code;
            }
        }
    }

    $createdMissingTable = false;
    foreach ($candidates as $slug) {
        try {
            wplInsertSlug($pdo, $slug, $lead);
            return $slug;
        } catch (Throwable $e) {
            if (wplIsDuplicateKey($e)) {
                continue;
            }
            if (!$createdMissingTable && wplIsMissingTable($e)) {
                $createdMissingTable = true;
                if (!wplCreateTable($pdo)) {
                    return null;
                }
                try {
                    wplInsertSlug($pdo, $slug, $lead);
                    return $slug;
                } catch (Throwable $retryError) {
                    if (wplIsDuplicateKey($retryError)) {
                        continue;
                    }
                    return null;
                }
            }
            return null;
        }
    }

    return null;
}

/**
 * Store a planning-link row. Retries the whole insert once after a failure.
 * Duplicate-key collisions walk -2, -3, ... separately from that extra retry.
 *
 * @param array{name?: mixed, tier?: mixed, message_id?: mixed, email?: mixed} $input
 */
function wplStoreLead(array $input): ?string
{
    try {
        $name = trim((string) ($input['name'] ?? ''));
        if ($name === '' || strlen($name) > 100 || wtContainsNewline($name)) {
            return null;
        }

        $tier = wplNormalizeTier($input['tier'] ?? null);
        $messageId = null;
        if (isset($input['message_id']) && is_string($input['message_id'])) {
            $messageId = wtSafeMessageIdHeader($input['message_id']);
        }
        $email = null;
        if (isset($input['email']) && is_string($input['email']) && wtIsSafeEmail($input['email'])) {
            $email = $input['email'];
        }

        $lead = [
            'name' => $name,
            'tier' => $tier,
            'message_id' => $messageId,
            'email' => $email,
        ];

        $pdo = wplPdo();
        if ($pdo instanceof PDO) {
            $slug = wplTryStoreLead($pdo, $lead);
            if (is_string($slug) && $slug !== '') {
                return $slug;
            }
        }

        $retryPdo = wplPdo();
        if (!$retryPdo instanceof PDO) {
            return null;
        }

        $retry = wplTryStoreLead($retryPdo, $lead);
        return is_string($retry) && $retry !== '' ? $retry : null;
    } catch (Throwable $e) {
        return null;
    }
}

/**
 * Public lookup payload: name and tier only.
 *
 * @return array{name: string, tier: string}
 */
function wplLookupPublic($rawSlug): array
{
    $empty = ['name' => '', 'tier' => ''];

    try {
        if (!is_scalar($rawSlug) && $rawSlug !== null) {
            return $empty;
        }

        $slug = trim((string) $rawSlug);
        if (!wplIsValidSlug($slug)) {
            return $empty;
        }

        $pdo = wplPdo();
        if (!$pdo instanceof PDO) {
            return $empty;
        }

        $stmt = $pdo->prepare(
            'SELECT name, tier FROM ' . WPL_TABLE . ' WHERE slug = :slug LIMIT 1'
        );
        $stmt->execute([':slug' => $slug]);
        $row = $stmt->fetch();
        if (!is_array($row)) {
            return $empty;
        }

        $name = trim((string) ($row['name'] ?? ''));
        if ($name === '' || wtContainsNewline($name)) {
            return $empty;
        }

        return [
            'name' => $name,
            'tier' => wplNormalizeTier($row['tier'] ?? null) ?? '',
        ];
    } catch (Throwable $e) {
        return $empty;
    }
}

/**
 * @return array{message_id: string, email: string}|null
 */
function wplResolveThread($rawSlug): ?array
{
    try {
        if (!is_scalar($rawSlug) && $rawSlug !== null) {
            return null;
        }

        $slug = trim((string) $rawSlug);
        if (!wplIsValidSlug($slug)) {
            return null;
        }

        $pdo = wplPdo();
        if (!$pdo instanceof PDO) {
            return null;
        }

        $stmt = $pdo->prepare(
            'SELECT message_id, email FROM ' . WPL_TABLE . ' WHERE slug = :slug LIMIT 1'
        );
        $stmt->execute([':slug' => $slug]);
        $row = $stmt->fetch();
        if (!is_array($row)) {
            return null;
        }

        $messageId = wtSafeMessageIdHeader((string) ($row['message_id'] ?? ''));
        $email = (string) ($row['email'] ?? '');
        if ($messageId === null || !wtIsSafeEmail($email)) {
            return null;
        }

        return [
            'message_id' => $messageId,
            'email' => $email,
        ];
    } catch (Throwable $e) {
        return null;
    }
}

function wplPublicLink(string $slug): string
{
    return 'https://djmisha.com/wedding-planning/' . $slug;
}
