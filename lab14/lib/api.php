<?php
// Даалгавар 4. cors_headers, route_api
declare(strict_types=1);

require_once __DIR__ . '/helpers.php';
require_once __DIR__ . '/validate.php';
require_once __DIR__ . '/store.php';

const API_METHODS = 'GET, POST, OPTIONS';

// $allowed: зөвшөөрөх origin-ууд. Хоосон эсвэл '*' агуулсан бол бүгдийг зөвшөөрнө.
// CORS_ORIGINS орчны хувьсагчаар (таслалаар) тохируулж болно.
function cors_headers(?string $origin, ?array $allowed = null): array
{
    $allowed ??= array_values(array_filter(array_map('trim', explode(',', (string) getenv('CORS_ORIGINS')))));
    $headers = [
        'Access-Control-Allow-Methods' => API_METHODS,
        'Access-Control-Allow-Headers' => 'Content-Type',
        'Access-Control-Max-Age' => '600',
    ];
    if ($allowed === [] || in_array('*', $allowed, true)) {
        $headers['Access-Control-Allow-Origin'] = '*';
    } else {
        $headers['Vary'] = 'Origin';
        if ($origin !== null && in_array($origin, $allowed, true)) {
            $headers['Access-Control-Allow-Origin'] = $origin;
        }
    }
    return $headers;
}

// Маршрутын хүснэгт: загвар => [арга => үйлдэл]
function api_routes(): array
{
    return [
        '#^photos$#' => ['GET' => 'list', 'POST' => 'create'],
        '#^photos/(\d+)$#' => ['GET' => 'show'],
        '#^photos/(\d+)/like$#' => ['POST' => 'like'],
    ];
}

function json_response(int $status, ?array $body, array $headers = []): array
{
    return ['status' => $status, 'headers' => $headers, 'body' => $body];
}

// Буцаах: ['status' => int, 'headers' => [нэр => утга], 'body' => array|null]
// $path: '/api/photos/3/like' эсвэл '/web/lab14/api/photos' — '/api/'-ийн дараах хэсгийг авна.
function route_api(string $method, string $path, array $query = [], string $body = '', ?string $origin = null): array
{
    $method = strtoupper($method);
    $cors = cors_headers($origin);
    $path = (string) parse_url($path, PHP_URL_PATH);
    $pos = strpos($path, '/api/');
    $rel = trim($pos === false ? (str_ends_with($path, '/api') ? '' : $path) : substr($path, $pos + 5), '/');

    foreach (api_routes() as $pattern => $handlers) {
        if (!preg_match($pattern, $rel, $m)) continue;

        $allow = implode(', ', [...array_keys($handlers), 'OPTIONS']);
        if ($method === 'OPTIONS') {
            return json_response(204, null, $cors + ['Allow' => $allow]);
        }
        if (!isset($handlers[$method])) {
            return json_response(405, ['error' => 'Энэ хаягт ' . $method . ' арга зөвшөөрөгдөхгүй.'], $cors + ['Allow' => $allow]);
        }

        $id = isset($m[1]) ? (int) $m[1] : 0;
        try {
            switch ($handlers[$method]) {
                case 'list':
                    return json_response(200, list_photos($query), $cors);

                case 'show':
                    $photo = find_photo($id);
                    return $photo
                        ? json_response(200, $photo, $cors)
                        : json_response(404, ['error' => 'Зураг олдсонгүй.'], $cors);

                case 'like':
                    $res = like_photo($id);
                    return $res
                        ? json_response(200, $res, $cors)
                        : json_response(404, ['error' => 'Зураг олдсонгүй.'], $cors);

                case 'create':
                    try {
                        $input = json_decode($body, true, 32, JSON_THROW_ON_ERROR);
                    } catch (JsonException) {
                        return json_response(400, ['error' => 'JSON буруу байна.'], $cors);
                    }
                    if (!is_array($input)) {
                        return json_response(400, ['error' => 'JSON объект илгээнэ үү.'], $cors);
                    }
                    $v = validate_submission($input);
                    if (!$v['ok']) {
                        return json_response(422, ['errors' => $v['errors']], $cors);
                    }
                    $photo = create_photo($v['data']);
                    return json_response(201, $photo, $cors + ['Location' => 'api/photos/' . $photo['id']]);
            }
        } catch (Throwable $err) {
            error_log('API алдаа: ' . $err->getMessage());
            return json_response(500, ['error' => 'Серверийн алдаа.'], $cors);
        }
    }

    return json_response(404, ['error' => 'Ийм API хаяг байхгүй.'], $cors);
}

// route_api-ийн үр дүнг хөтөч рүү илгээнэ
function send_response(array $res): void
{
    http_response_code($res['status']);
    foreach ($res['headers'] as $name => $value) {
        header($name . ': ' . $value);
    }
    if ($res['body'] !== null) {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode($res['body'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    }
}
