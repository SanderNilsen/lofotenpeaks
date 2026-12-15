<?php
// Development/test router for: php -S 127.0.0.1:8080 -t dist scripts/php-router.php
// Production routing and headers are supplied by public/.htaccess.
declare(strict_types=1);

$root = realpath($_SERVER['DOCUMENT_ROOT']);
$path = rawurldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?: '/');

if ($root === false || str_contains($path, "\0") || preg_match('~(?:^|/)(?:\.\.?|_server|_seo)(?:/|$)|(?:^|/)\.[^/]+~', $path)) {
    http_response_code(404);
    return true;
}

if (in_array($path, ['/en','/en/index.html','/index.html'], true)) {
    header('Location: ' . ($path === '/index.html' ? '/' : '/en/'), true, 301);
    return true;
}
if (preg_match('~^/((?:en/)?(?:map|mountains|community|community/guidelines|terms|privacy|leaderboard)|(?:en/)?mountains/[a-z0-9-]+|(?:turer|en/guides)/[a-z0-9-]+)/$~D', $path, $m)) {
    header('Location: /' . $m[1], true, 301);
    return true;
}
if (preg_match('~^/(?:|en/|(?:en/)?(?:mountains|map)|(?:en/)?(?:mountains|trails)/.+|(?:turer|en/guides)/.+|sitemap\.xml|llms\.txt)$~D', $path)) {
    require $root . '/mountain.php';
    return true;
}
if (is_file($root . '/_seo' . $path . '.html')) {
    header('Content-Type: text/html; charset=utf-8');
    readfile($root . '/_seo' . $path . '.html');
    return true;
}
if (preg_match('~^/(?:en/)?(?:admin|account|community/new|community/discussions/[^/]+)/?$~D', $path)) {
    header('X-Robots-Tag: noindex');
    readfile($root . '/index.html');
    return true;
}
if (is_file($root . $path)) return false;
http_response_code(404);
return true;
