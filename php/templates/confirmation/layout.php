<?php
/**
 * Shared confirmation layout helpers.
 *
 * Event templates call these in order. Each helper writes HTML or plain
 * text from $GLOBALS['mscfConfirmationFormat'].
 */

require_once __DIR__ . '/../../mscf-mail.php';

function mscfConfirmationIsHtml(): bool
{
    return ($GLOBALS['mscfConfirmationFormat'] ?? 'html') === 'html';
}

function mscfConfirmationHtmlParagraph(string $text): string
{
    $escaped = htmlspecialchars($text, ENT_QUOTES, 'UTF-8');
    $phone = '(619) 786-2664';
    $link = '<a href="sms:+16197862664" style="color:#e44c65;">' . $phone . '</a>';

    return str_replace($phone, $link, $escaped);
}

function mscfConfirmationOpen(array $data, string $greeting): void
{
    $name = mscfGreetingName((string) ($data['name'] ?? ''));
    if (!mscfConfirmationIsHtml()) {
        echo $greeting . ' ' . $name . ",\n\n";
        return;
    }

    $e = static function ($value) {
        return htmlspecialchars((string) $value, ENT_QUOTES, 'UTF-8');
    };

    echo "<!DOCTYPE html>\n";
    echo "<html lang=\"en\">\n";
    echo "<head>\n";
    echo "<meta charset=\"UTF-8\">\n";
    echo "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">\n";
    echo "<title>Thank You</title>\n";
    echo "</head>\n";
    echo "<body style=\"margin:0;padding:20px;background-color:#ffffff;font-family:Arial,Helvetica,sans-serif;font-size:14px;color:#444;line-height:1.6;\">\n\n";
    echo '<p style="margin:0 0 16px;">' . $e($greeting) . ' ' . $e($name) . ",</p>\n\n";
}

function mscfConfirmationParagraph(string $text): void
{
    if (!mscfConfirmationIsHtml()) {
        echo $text . "\n\n";
        return;
    }

    echo '<p style="margin:0 0 16px;">' . mscfConfirmationHtmlParagraph($text) . "</p>\n\n";
}

function mscfConfirmationPs(string $text): void
{
    if (!mscfConfirmationIsHtml()) {
        echo $text . "\n\n";
        return;
    }

    echo "\n<p style=\"margin:16px 0 0;\">" . htmlspecialchars($text, ENT_QUOTES, 'UTF-8') . "</p>\n";
}

function mscfConfirmationClose(): void
{
    if (!mscfConfirmationIsHtml()) {
        return;
    }

    echo "\n</body>\n</html>\n";
}
