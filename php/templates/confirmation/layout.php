<?php
/**
 * Shared HTML layout for the client confirmation email.
 *
 * Expects $data and $copy. Body paragraph and link colors match the
 * previous confirmation template.
 */

if (!isset($data) || !is_array($data) || !isset($copy) || !is_array($copy)) {
    return;
}

require_once __DIR__ . '/signature.php';
require_once __DIR__ . '/recap.php';

$e = static function ($value) {
    return htmlspecialchars((string) $value, ENT_QUOTES, 'UTF-8');
};

$greeting = (string) ($copy['greeting'] ?? 'Hey');
$paragraphs = $copy['paragraphs'] ?? [];
if (!is_array($paragraphs)) {
    $paragraphs = [];
}
$ps = isset($copy['ps']) ? (string) $copy['ps'] : '';
?>
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Thank You</title>
</head>
<body style="margin:0;padding:20px;background-color:#ffffff;font-family:Arial,Helvetica,sans-serif;font-size:14px;color:#444;line-height:1.6;">

<p style="margin:0 0 16px;"><?= $e($greeting) ?> <?= $e(mscfGreetingName((string) ($data['name'] ?? ''))) ?>,</p>

<?php foreach ($paragraphs as $paragraph): ?>
<p style="margin:0 0 16px;"><?= mscfConfirmationHtmlParagraph((string) $paragraph) ?></p>

<?php endforeach; ?>
<?php mscfConfirmationSignatureHtml(); ?>
<?php if ($ps !== ''): ?>

<p style="margin:16px 0 0;"><?= $e($ps) ?></p>
<?php endif; ?>

<?php mscfConfirmationRecapHtml($data); ?>

</body>
</html>
