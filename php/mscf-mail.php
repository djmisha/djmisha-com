<?php
/**
 * Multi-step contact form mail helpers — php/mscf-mail.php
 *
 * Included by process-multistep-form.php. No side effects on include.
 * HTML and plain-text confirmations share the copy files in
 * php/templates/confirmation/.
 */

require_once __DIR__ . '/mscf-fields.php';
require_once __DIR__ . '/templates/confirmation/signature.php';
require_once __DIR__ . '/templates/confirmation/recap.php';

/**
 * First name for the confirmation greeting.
 *
 * The first whitespace-delimited token of the trimmed name, or the original
 * name when that token is empty.
 */
function mscfFirstName(string $name): string
{
    $parts = preg_split('/\s+/', trim($name), 2);
    $first = is_array($parts) && isset($parts[0]) ? $parts[0] : '';

    return $first !== '' ? $first : $name;
}

/**
 * Greeting name for HTML and plain-text confirmations.
 *
 * Uses the first name. When the submitted name contains "&" or a standalone
 * "and", keeps both first names and the separator the client typed. If either
 * side of that separator is empty, falls back to the first-name rule.
 */
function mscfGreetingName(string $name): string
{
    $trimmed = trim($name);
    if ($trimmed === '') {
        return mscfFirstName($name);
    }

    $amp = null;
    if (preg_match('/^(.*?)(\s*&\s*)(.*)$/u', $trimmed, $ampMatch) === 1) {
        $amp = $ampMatch;
    }

    $and = null;
    if (preg_match('/^(.*?)(\s+and\s+)(.*)$/iu', $trimmed, $andMatch) === 1) {
        $and = $andMatch;
    }

    $match = null;
    if (is_array($amp) && is_array($and)) {
        $match = strlen($amp[1]) <= strlen($and[1]) ? $amp : $and;
    } elseif (is_array($amp)) {
        $match = $amp;
    } elseif (is_array($and)) {
        $match = $and;
    }

    if (!is_array($match)) {
        return mscfFirstName($name);
    }

    $left = trim((string) $match[1]);
    $right = trim((string) $match[3]);
    if ($left === '' || $right === '') {
        return mscfFirstName($name);
    }

    return mscfFirstName($left) . $match[2] . mscfFirstName($right);
}

/**
 * Load the allowlisted confirmation copy for one inquiry.
 *
 * @return array{greeting: string, paragraphs: string[], ps: string}
 */
function mscfConfirmationCopy(array $data): array
{
    $files = [
        'wedding' => __DIR__ . '/templates/confirmation/wedding.php',
        'corporate' => __DIR__ . '/templates/confirmation/corporate.php',
        'private' => __DIR__ . '/templates/confirmation/private.php',
        'destination' => __DIR__ . '/templates/confirmation/destination.php',
        'fallback' => __DIR__ . '/templates/confirmation/fallback.php',
    ];

    $key = mscfConfirmationTemplateKey($data);
    if (!isset($files[$key])) {
        $key = 'fallback';
    }

    $copy = include $files[$key];
    if (!is_array($copy)) {
        $copy = include $files['fallback'];
    }

    $paragraphs = [];
    if (isset($copy['paragraphs']) && is_array($copy['paragraphs'])) {
        foreach ($copy['paragraphs'] as $paragraph) {
            $paragraphs[] = (string) $paragraph;
        }
    }

    return [
        'greeting' => (string) ($copy['greeting'] ?? 'Hey'),
        'paragraphs' => $paragraphs,
        'ps' => (string) ($copy['ps'] ?? ''),
    ];
}

/**
 * Escape confirmation copy and turn the business number into an sms: link.
 */
function mscfConfirmationHtmlParagraph(string $text): string
{
    $escaped = htmlspecialchars($text, ENT_QUOTES, 'UTF-8');
    $phone = '(619) 786-2664';
    $link = '<a href="sms:+16197862664" style="color:#e44c65;">' . $phone . '</a>';

    return str_replace($phone, $link, $escaped);
}

/**
 * HTML client confirmation for one inquiry.
 */
function mscfRenderConfirmationHtml(array $data): string
{
    $copy = mscfConfirmationCopy($data);
    ob_start();
    include __DIR__ . '/templates/confirmation/layout.php';

    return (string) ob_get_clean();
}

/**
 * Plain-text client confirmation for one inquiry.
 *
 * @param array $data Form fields: name, email, phone, venue, date_time,
 *                    attendance, service, vibes, message
 */
function mscfBuildConfirmationText(array $data): string
{
    $copy = mscfConfirmationCopy($data);
    $name = (string) ($data['name'] ?? '');

    $lines = [];
    $lines[] = $copy['greeting'] . ' ' . mscfGreetingName($name) . ',';
    $lines[] = '';
    foreach ($copy['paragraphs'] as $paragraph) {
        $lines[] = $paragraph;
        $lines[] = '';
    }
    foreach (mscfConfirmationSignatureTextLines() as $line) {
        $lines[] = $line;
    }
    $lines[] = '';
    if ($copy['ps'] !== '') {
        $lines[] = $copy['ps'];
        $lines[] = '';
    }
    foreach (mscfConfirmationRecapTextLines($data) as $line) {
        $lines[] = $line;
    }

    return implode("\n", $lines) . "\n";
}

/**
 * multipart/alternative body for the client confirmation.
 *
 * Text/plain comes first, then text/html. Both parts are quoted-printable
 * UTF-8. The boundary is regenerated when it occurs in either part.
 *
 * @return array{headers: string, body: string}
 */
function mscfBuildMultipartAlternative(string $text, string $html): array
{
    $toCrlf = static function (string $value): string {
        $value = str_replace(["\r\n", "\r"], "\n", $value);
        return str_replace("\n", "\r\n", $value);
    };

    // quoted_printable_encode() soft-wraps with LF. Normalize to CRLF so the
    // message on the wire uses CRLF line endings throughout.
    $encode = static function (string $value) use ($toCrlf): string {
        return $toCrlf(quoted_printable_encode($toCrlf($value)));
    };

    $plain = $encode($text);
    $htmlPart = $encode($html);

    do {
        $boundary = '=_mscf_' . bin2hex(random_bytes(16));
    } while (
        str_contains($text, $boundary)
        || str_contains($html, $boundary)
        || str_contains($plain, $boundary)
        || str_contains($htmlPart, $boundary)
    );

    $headers = 'MIME-Version: 1.0' . "\r\n"
        . 'Content-Type: multipart/alternative; boundary="' . $boundary . '"' . "\r\n";

    $part = static function (string $mediaType, string $encoded) use ($boundary): string {
        return '--' . $boundary . "\r\n"
            . 'Content-Type: ' . $mediaType . '; charset=UTF-8' . "\r\n"
            . "Content-Transfer-Encoding: quoted-printable\r\n"
            . "\r\n"
            . $encoded
            // This CRLF belongs to the following boundary delimiter, so the
            // encoded part (including a trailing newline) is preserved.
            . "\r\n";
    };

    $body = $part('text/plain', $plain)
        . $part('text/html', $htmlPart)
        . '--' . $boundary . '--' . "\r\n";

    return [
        'headers' => $headers,
        'body' => $body,
    ];
}
