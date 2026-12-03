<?php
// PHP-ийн суурилагдсан сервер:  php -S localhost:8000 router.php   (lab14 хавтсанд)
$path = (string) parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

// Дотоод хавтсуудыг гаднаас нээхгүй
if (preg_match('#^/(lib|data|tests|experiments)(/|$)#', $path)) {
    http_response_code(403);
    echo 'Forbidden';
    return true;
}
if (preg_match('#^/api(/|$)#', $path)) {
    require __DIR__ . '/api.php';
    return true;
}
return false; // index.html, style.css, submit.php гэх мэтийг сервер өөрөө өгнө
