<?php
declare(strict_types=1);
require __DIR__.'/core.php';
require_once __DIR__.'/ambient.php';
header('Content-Type: application/json; charset=utf-8');header('Cache-Control: no-store');header('X-Content-Type-Options: nosniff');

// Called every minute by a scheduler with the header X-Ambient-Key. The key lives outside the web root.
$expected = is_file(storage().'/ambient.key') ? trim((string)file_get_contents(storage().'/ambient.key')) : '';
$given = $_SERVER['HTTP_X_AMBIENT_KEY'] ?? '';
if ($expected === '' || !is_string($given) || !hash_equals($expected, $given)) {
    http_response_code(403);
    echo '{"ok":false}';
    exit;
}

$now = time();
$applied = 0;
transact(function (&$db) use ($now, &$applied) {
    $db['hotels'] ??= [];
    foreach ($db['hotels'] as &$s) { // by reference on the real array
        $applied += ambientTick($s, $now);
    }
    unset($s);
    return null;
});
echo json_encode(['ok' => true, 'steps' => $applied], JSON_THROW_ON_ERROR);
