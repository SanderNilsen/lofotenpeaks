<?php
// Development/test router for: php -S 127.0.0.1:8080 -t dist scripts/php-router.php
// Production routing and headers are supplied by public/.htaccess.
declare(strict_types=1);

$root = realpath($_SERVER['DOCUMENT_ROOT']);
$path = rawurldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?: '/');

if ($root === false || str_contains($path, "\0") || preg_match('~(?:^|/)(?:\.\.?|_server)(?:/|$)|(?:^|/)\.[^/]+~', $path)) {
    http_response_code(404);
    return true;
}

if (preg_match('~^/(?:en/)?(?:mountains|trails)/|^/sitemap\.xml/?$~', $path)) {
    require $root . '/mountain.php';
    return true;
}

$file = realpath($root . $path);
if ($file !== false && str_starts_with($file, $root . DIRECTORY_SEPARATOR)) {
    if (is_file($file)) {
        return false;
    }
    if (is_file($file . '/index.html')) {
        header('Content-Type: text/html; charset=utf-8');
        readfile($file . '/index.html');
        return true;
    }
}

header('Content-Type: text/html; charset=utf-8');
readfile($root . '/index.html');
return true;
