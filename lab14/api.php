<?php
// API-ийн оролтын цэг. Apache (.htaccess) эсвэл php -S (router.php) энд дамжуулна.
declare(strict_types=1);

require __DIR__ . '/lib/api.php';

send_response(route_api(
    $_SERVER['REQUEST_METHOD'] ?? 'GET',
    $_SERVER['REQUEST_URI'] ?? '/api/',
    $_GET,
    (string) file_get_contents('php://input'),
    $_SERVER['HTTP_ORIGIN'] ?? null,
));
