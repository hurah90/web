<?php
// Зураг нэмэх form. Логик нь lib/submit.php-д (тест хийхэд хялбар).
declare(strict_types=1);

require __DIR__ . '/lib/submit.php';
require __DIR__ . '/lib/store.php';

$res = handle_submit($_SERVER['REQUEST_METHOD'] ?? 'GET', $_POST, $_GET, 'create_photo');

http_response_code($res['status']);
foreach ($res['headers'] as $name => $value) {
    header($name . ': ' . $value);
}
header('Content-Type: text/html; charset=utf-8');
header("Content-Security-Policy: default-src 'self'; img-src 'self' data:; script-src 'self'");
echo $res['html'];
