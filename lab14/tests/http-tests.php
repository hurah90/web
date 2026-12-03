<?php
// 14 жинхэнэ HTTP тест. php -S серверийг түр өгөгдлийн файлтай асааж, хүсэлт илгээнэ.
// Ажиллуулах: lab14 хавтсанд  php tests/http-tests.php
declare(strict_types=1);

require __DIR__ . '/lib.php';

$root = dirname(__DIR__);
$port = random_int(18000, 18999);
$base = "http://127.0.0.1:$port";
$dataFile = tempnam(sys_get_temp_dir(), 'lab14_http_');
copy($root . '/data/photos.seed.json', $dataFile);

$null = PHP_OS_FAMILY === 'Windows' ? 'NUL' : '/dev/null';
$env = array_merge(getenv(), ['PHOTOS_FILE' => $dataFile, 'CORS_ORIGINS' => '']);
$server = proc_open(
    [PHP_BINARY, '-S', "127.0.0.1:$port", 'router.php'],
    [0 => ['pipe', 'r'], 1 => ['file', $null, 'w'], 2 => ['file', $null, 'w']],
    $pipes,
    $root,
    $env,
);
if (!is_resource($server)) {
    fwrite(STDERR, "Сервер асаж чадсангүй\n");
    exit(1);
}

// Сервер бэлэн болтол хүлээнэ
$ready = false;
for ($i = 0; $i < 50 && !$ready; $i++) {
    usleep(100_000);
    $sock = @fsockopen('127.0.0.1', $port, $errno, $errstr, 0.2);
    if ($sock) {
        fclose($sock);
        $ready = true;
    }
}
if (!$ready) {
    proc_terminate($server);
    fwrite(STDERR, "Сервер $port порт дээр асаагүй\n");
    exit(1);
}

// Буцаах: [status, headers (жижиг үсгээр), body]
function http(string $method, string $path, ?string $body = null, array $headers = []): array
{
    global $base;
    $ctx = stream_context_create(['http' => [
        'method' => $method,
        'header' => implode("\r\n", $headers),
        'content' => $body ?? '',
        'ignore_errors' => true,
        'follow_location' => 0,
        'timeout' => 5,
    ]]);
    $resBody = (string) @file_get_contents($base . $path, false, $ctx);
    $raw = function_exists('http_get_last_response_headers') ? (http_get_last_response_headers() ?? []) : ($http_response_header ?? []);
    preg_match('#^HTTP/\S+\s+(\d+)#', $raw[0] ?? '', $m);
    $h = [];
    foreach (array_slice($raw, 1) as $line) {
        [$k, $v] = array_pad(explode(':', $line, 2), 2, '');
        $h[strtolower(trim($k))] = trim($v);
    }
    return [(int) ($m[1] ?? 0), $h, $resBody];
}
$json = fn (string $s) => json_decode($s, true);

group('Даалгавар 3. Жинхэнэ HTTP тест', 14);

test('GET / → index.html', function () {
    [$s, , $b] = http('GET', '/');
    ok($s === 200 && str_contains($b, 'Монголын байгаль'));
});
test('GET /api/photos → 200 JSON', function () use ($json) {
    [$s, $h, $b] = http('GET', '/api/photos');
    eq(200, $s);
    ok(str_starts_with($h['content-type'] ?? '', 'application/json'));
    eq(9, $json($b)['total']);
});
test('GET ?q=нуур', function () use ($json) {
    [, , $b] = http('GET', '/api/photos?q=' . rawurlencode('нуур'));
    eq(2, $json($b)['total']);
});
test('GET ?per=4&page=3 → 1 зураг', function () use ($json) {
    [, , $b] = http('GET', '/api/photos?per=4&page=3');
    eq(1, count($json($b)['items']));
});
test('GET /api/photos/2', function () use ($json) {
    [$s, , $b] = http('GET', '/api/photos/2');
    ok($s === 200 && $json($b)['title'] === 'Хонгорын элс');
});
test('GET /api/photos/404 → 404', fn () => eq(404, http('GET', '/api/photos/404')[0]));
test('POST like → 200, +1', function () use ($json) {
    [$s, , $b] = http('POST', '/api/photos/1/like');
    ok($s === 200 && $json($b)['likes'] === 13);
});
test('POST /api/photos → 201 + Location', function () {
    $body = json_encode(['title' => 'Хар нуур', 'place' => 'Ховд', 'date' => '2024-08-01', 'tags' => 'нуур']);
    [$s, $h] = http('POST', '/api/photos', $body, ['Content-Type: application/json']);
    ok($s === 201 && ($h['location'] ?? '') === 'api/photos/10');
});
test('POST буруу JSON → 400', fn () => eq(400, http('POST', '/api/photos', '{bad', ['Content-Type: application/json'])[0]));
test('OPTIONS preflight → 204 + CORS', function () {
    [$s, $h] = http('OPTIONS', '/api/photos', null, ['Origin: http://localhost:5500', 'Access-Control-Request-Method: POST']);
    eq(204, $s);
    ok(($h['access-control-allow-origin'] ?? '') === '*' && str_contains($h['allow'] ?? '', 'POST'));
});
test('DELETE → 405 + Allow', function () {
    [$s, $h] = http('DELETE', '/api/photos');
    ok($s === 405 && ($h['allow'] ?? '') === 'GET, POST, OPTIONS');
});
test('submit.php зөв → 303 (PRG)', function () {
    $form = http_build_query(['title' => 'Тэрхийн цагаан нуур', 'place' => 'Архангай', 'date' => '2024-07-01', 'tags' => 'нуур']);
    [$s, $h] = http('POST', '/submit.php', $form, ['Content-Type: application/x-www-form-urlencoded']);
    ok($s === 303 && ($h['location'] ?? '') === 'submit.php?ok=11');
});
test('submit.php XSS → 422, escape хийгдсэн', function () {
    $form = http_build_query(['title' => '<script>alert(1)</script>', 'place' => '']);
    [$s, , $b] = http('POST', '/submit.php', $form, ['Content-Type: application/x-www-form-urlencoded']);
    ok($s === 422 && !str_contains($b, '<script>alert') && str_contains($b, '&lt;script&gt;'));
});
test('GET /data/photos.json → 403', fn () => eq(403, http('GET', '/data/photos.json')[0]));

$failed = run_all();
proc_terminate($server);
proc_close($server);
@unlink($dataFile);
exit($failed > 0 ? 1 : 0);
