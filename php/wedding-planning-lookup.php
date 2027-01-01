<?php
/**
 * Public wedding-planning slug lookup.
 * Returns only the stored name and tier. Unknown and invalid slugs share
 * the same empty result.
 */

declare(strict_types=1);

require_once __DIR__ . '/wedding-planning-link.php';

ini_set('display_errors', '0');
error_reporting(E_ALL);

header('Content-Type: application/json; charset=utf-8');
header('X-Robots-Tag: noindex, nofollow');
header('Cache-Control: no-store');

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') {
    http_response_code(405);
    echo json_encode(['name' => '', 'tier' => ''], JSON_UNESCAPED_UNICODE);
    exit;
}

$payload = wplLookupPublic($_GET['slug'] ?? '');
echo json_encode($payload, JSON_UNESCAPED_UNICODE);
