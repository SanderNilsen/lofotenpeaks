<?php
declare(strict_types=1);

require_once __DIR__ . '/mountain-content.php';

const SITE_URL = 'https://lofotenpeaks.no';
const SITE_NAME = 'Lofoten Peaks';
const SEO_PATTERN = '/<!-- SEO_METADATA_START -->[\s\S]*?<!-- SEO_METADATA_END -->/';
const PAGE_SIZE = 500;

function htmlEscape($value): string
{
    return htmlspecialchars((string) ($value ?? ''), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function safeGuideSlug($value): bool
{
    return is_string($value) && strlen($value) <= 80 && preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/D', $value) === 1;
}

function localizedPath(string $path, string $locale): string
{
    return $locale === 'en' ? '/en' . $path : $path;
}

function readServerJson(string $name): array
{
    $data = json_decode((string) file_get_contents(__DIR__ . '/' . $name . '.json'), true, 512, JSON_THROW_ON_ERROR);
    if (!is_array($data)) {
        throw new RuntimeException('Invalid renderer configuration');
    }
    return $data;
}

// No request cookies, user tokens, or privileged credentials enter this public reader.
function fetchPublicRows(array $config, string $table, array $params, bool $optionalTranslation = false): array
{
    if (empty($config['supabaseUrl']) || empty($config['anonKey'])) {
        throw new RuntimeException('Supabase is not configured');
    }
    $url = rtrim($config['supabaseUrl'], '/') . '/rest/v1/' . $table . '?' . http_build_query($params, '', '&', PHP_QUERY_RFC3986);
    $request = curl_init($url);
    curl_setopt_array($request, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_FOLLOWLOCATION => false,
        CURLOPT_CONNECTTIMEOUT => 3,
        CURLOPT_TIMEOUT => 8,
        CURLOPT_HTTPHEADER => [
            'Accept: application/json',
            'apikey: ' . $config['anonKey'],
            'Authorization: Bearer ' . $config['anonKey'],
        ],
    ]);
    $body = curl_exec($request);
    $status = curl_getinfo($request, CURLINFO_RESPONSE_CODE);
    curl_close($request);
    if ($body === false) {
        throw new RuntimeException('Public content request failed');
    }
    $data = json_decode($body, true, 512, JSON_THROW_ON_ERROR);
    if ($status < 200 || $status >= 300) {
        // Match the existing client's behavior on projects without the translation migration.
        if ($optionalTranslation && in_array($data['code'] ?? '', ['42P01', 'PGRST205'], true)) {
            return [];
        }
        throw new RuntimeException('Public content API returned ' . $status);
    }
    if (!is_array($data) || !array_is_list($data)) {
        throw new RuntimeException('Invalid public content response');
    }
    return $data;
}

function fetchAllPublicRows(array $config, string $table, array $params, bool $optionalTranslation = false): array
{
    $rows = [];
    $offset = 0;
    // Continue until empty, even when Supabase's configured row cap is below PAGE_SIZE.
    do {
        $page = fetchPublicRows($config, $table, $params + ['limit' => PAGE_SIZE, 'offset' => $offset], $optionalTranslation);
        $rows = array_merge($rows, $page);
        $offset += count($page);
    } while (count($page) > 0);
    return $rows;
}

function fetchMountain(array $config, string $slug, string $locale, string $slugColumn = 'mountain_slug'): array
{
    // The existing public view enforces publication and excludes private GPX/reviewer fields.
    $rows = fetchAllPublicRows($config, 'mountain_guides', [
        'select' => '*', $slugColumn => 'eq.' . $slug, 'order' => 'trail_id.asc',
    ]);
    $translations = ['mountains' => [], 'trails' => [], 'images' => []];
    if (!$rows || $locale === 'en') {
        return ['rows' => $rows, 'translations' => $translations];
    }
    $translations['mountains'] = fetchPublicRows($config, 'mountain_translations', [
        'select' => '*', 'locale' => 'eq.' . $locale, 'mountain_id' => 'eq.' . $rows[0]['mountain_id'],
    ], true);
    foreach ($rows as $row) {
        if (empty($row['trail_id'])) {
            continue;
        }
        $translations['trails'] = array_merge($translations['trails'], fetchPublicRows($config, 'trail_translations', [
            'select' => '*', 'locale' => 'eq.' . $locale, 'trail_id' => 'eq.' . $row['trail_id'],
        ], true));
        foreach (array_chunk(array_column($row['images'] ?? [], 'id'), 50) as $ids) {
            $translations['images'] = array_merge($translations['images'], fetchAllPublicRows($config, 'trail_image_translations', [
                'select' => '*', 'locale' => 'eq.' . $locale,
                'trail_image_id' => 'in.(' . implode(',', $ids) . ')', 'order' => 'trail_image_id.asc',
            ], true));
        }
    }
    return ['rows' => $rows, 'translations' => $translations];
}

function nonblank($value): bool
{
    return is_string($value) && trim($value) !== '';
}

function localizeMountain(array $row, array $translations): array
{
    foreach (['mountains' => 'mountain', 'trails' => 'trail'] as $table => $prefix) {
        foreach ($translations[$table] as $translation) {
            if ($translation[$prefix . '_id'] !== ($row[$prefix . '_id'] ?? null)) {
                continue;
            }
            foreach (['summary', 'description', 'seo_title', 'seo_description'] as $key) {
                if (nonblank($translation[$key] ?? null)) {
                    $row[$prefix . '_' . $key] = $translation[$key];
                }
            }
            if ($prefix === 'trail') {
                foreach (['estimated_duration', 'route_note'] as $key) {
                    if (nonblank($translation[$key] ?? null)) {
                        $row[$key] = $translation[$key];
                    }
                }
                if (!empty($translation['safety_notes'])) {
                    $row['safety_notes'] = $translation['safety_notes'];
                }
                foreach ($translation['guide'] ?? [] as $key => $value) {
                    if (nonblank($value) || (is_array($value) && count($value))) {
                        $row['guide'][$key] = $value;
                    }
                }
            }
        }
    }
    foreach ($row['images'] ?? [] as $index => $image) {
        foreach ($translations['images'] as $translation) {
            if ((string) $translation['trail_image_id'] === (string) $image['id'] && nonblank($translation['alt'] ?? null)) {
                $row['images'][$index]['alt'] = $translation['alt'];
            }
        }
    }
    return $row;
}

function firstText(array $values): string
{
    foreach ($values as $value) {
        if (nonblank($value)) {
            return trim($value);
        }
    }
    return '';
}

function metadata(?array $row, string $locale, array $dictionary, int $status): array
{
    if ($status !== 200) {
        $key = $status === 404 ? 'notFound' : 'unavailable';
        return [$dictionary['trail'][$key . 'SeoTitle'], $dictionary['trail'][$key . 'SeoDescription']];
    }
    $title = firstText([
        $row['trail_seo_title'] ?? null, $row['mountain_seo_title'] ?? null,
        str_replace('{name}', $row['mountain_name'], $dictionary['trail']['seoTitle']),
    ]);
    $description = firstText([
        $row['trail_seo_description'] ?? null, $row['mountain_seo_description'] ?? null,
        $row['trail_summary'] ?? null, $row['mountain_summary'] ?? null,
        $row['trail_description'] ?? null, $row['mountain_description'] ?? null, $title,
    ]);
    // Keep the full editorial description visible in the body; only shorten metadata.
    $description = preg_replace('/\s+/u', ' ', $description);
    $characters = preg_split('//u', $description, -1, PREG_SPLIT_NO_EMPTY);
    if (count($characters) > 160) {
        $description = rtrim(implode('', array_slice($characters, 0, 157))) . '…';
    }
    return [$title, $description];
}

function metadataHtml(?array $row, string $path, string $locale, array $dictionary, int $status): string
{
    [$title, $description] = metadata($row, $locale, $dictionary, $status);
    $title = str_contains($title, SITE_NAME) ? $title : $title . ' | ' . SITE_NAME;
    $canonical = SITE_URL . localizedPath($path, $locale);
    $image = $row['hero_image_path'] ?? '/images/homebanner-900.jpg';
    if (!preg_match('~^https?://~i', $image)) {
        $image = SITE_URL . (str_starts_with($image, '/') && !str_starts_with($image, '//') ? $image : '/images/homebanner-900.jpg');
    }
    $tags = '<title>' . htmlEscape($title) . '</title>';
    $tags .= '<meta name="description" content="' . htmlEscape($description) . '">';
    $tags .= '<meta name="robots" content="' . ($status === 200 ? 'index, follow, max-image-preview:large' : 'noindex, nofollow') . '">';
    $tags .= '<link rel="canonical" href="' . htmlEscape($canonical) . '">';
    if ($status === 200) {
        foreach (['nb' => 'nb', 'en' => 'en', 'x-default' => 'nb'] as $language => $target) {
            $tags .= '<link rel="alternate" hreflang="' . $language . '" href="' . htmlEscape(SITE_URL . localizedPath($path, $target)) . '">';
        }
    }
    foreach ([
        'og:site_name' => SITE_NAME, 'og:type' => 'article', 'og:title' => $title,
        'og:description' => $description, 'og:url' => $canonical, 'og:image' => $image,
        'og:image:secure_url' => $image, 'og:image:alt' => $row['mountain_name'] ?? SITE_NAME,
        'og:locale' => $locale === 'nb' ? 'nb_NO' : 'en_US',
    ] as $property => $content) {
        $tags .= '<meta property="' . $property . '" content="' . htmlEscape($content) . '">';
    }
    foreach (['card' => 'summary_large_image', 'title' => $title, 'description' => $description, 'image' => $image, 'image:alt' => $row['mountain_name'] ?? SITE_NAME] as $name => $content) {
        $tags .= '<meta name="twitter:' . $name . '" content="' . htmlEscape($content) . '">';
    }
    if ($status === 200) {
        $data = ['@context' => 'https://schema.org', '@type' => 'WebPage',
            '@id' => $canonical . '#webpage', 'url' => $canonical, 'name' => $title,
            'description' => $description, 'inLanguage' => $locale === 'nb' ? 'nb-NO' : 'en-US',
            'isPartOf' => ['@id' => SITE_URL . '/#website'],
            'primaryImageOfPage' => ['@type' => 'ImageObject', 'url' => $image],
        ];
        $tags .= '<script id="lofoten-peaks-structured-data" type="application/ld+json">' . safeJson($data) . '</script>';
    }
    return '<!-- SEO_METADATA_START -->' . $tags . '<!-- SEO_METADATA_END -->';
}

function safeJson(array $data): string
{
    return json_encode($data, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_THROW_ON_ERROR);
}

function renderDocument(array $payload, string $slug, string $locale, int $status): string
{
    $dictionary = readServerJson('dictionaries')[$locale];
    $template = (string) file_get_contents(dirname(__DIR__) . '/index.html');
    $row = empty($payload['rows']) ? null : localizeMountain($payload['rows'][0], $payload['translations']);
    $html = preg_replace_callback(SEO_PATTERN, fn() => metadataHtml($row, '/mountains/' . $slug, $locale, $dictionary, $status), $template, 1, $count);
    if ($count !== 1 || !str_contains($html, '<div id="root"></div>')) {
        throw new RuntimeException('Invalid HTML template');
    }
    $html = str_replace('<html lang="nb">', '<html lang="' . $locale . '">', $html);
    $html = str_replace('</head>', '<link rel="stylesheet" href="/mountain-page.css"><style>body{margin:0}</style></head>', $html);
    $bootstrap = $payload + ['slug' => $slug, 'locale' => $locale, 'status' => $status];
    $content = renderMountainContent($row, $locale, $dictionary, $status);
    // Inert JSON is compatible with the existing CSP; no executable inline script.
    return str_replace('<div id="root"></div>', '<div id="root">' . $content . '</div><script id="mountain-page-data" type="application/json">' . safeJson($bootstrap) . '</script>', $html);
}

function renderSitemap(array $config): string
{
    $paths = ['/', '/mountains', '/map', '/leaderboard', '/community', '/community/guidelines', '/privacy', '/terms'];
    $rows = fetchAllPublicRows($config, 'mountain_guides', ['select' => 'mountain_slug', 'order' => 'mountain_slug.asc,trail_id.asc']);
    foreach ($rows as $row) {
        if (safeGuideSlug($row['mountain_slug'] ?? null)) {
            $paths[] = '/mountains/' . $row['mountain_slug'];
        }
    }
    $xml = '<?xml version="1.0" encoding="UTF-8"?>' . "\n" . '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">';
    foreach (array_unique($paths) as $path) {
        foreach (['nb', 'en'] as $locale) {
            $xml .= '<url><loc>' . htmlEscape(SITE_URL . localizedPath($path, $locale)) . '</loc>';
            foreach (['nb' => 'nb', 'en' => 'en', 'x-default' => 'nb'] as $language => $target) {
                $xml .= '<xhtml:link rel="alternate" hreflang="' . $language . '" href="' . htmlEscape(SITE_URL . localizedPath($path, $target)) . '"/>';
            }
            $xml .= '</url>';
        }
    }
    return $xml . '</urlset>';
}

function handleRequest(): void
{
    // Publication changes must take effect on the next request, including at the hosting proxy.
    header('Cache-Control: no-store');
    header('Content-Type: text/html; charset=utf-8');
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    if (!in_array($method, ['GET', 'HEAD'], true)) {
        http_response_code(405);
        header('Allow: GET, HEAD');
        header('X-Robots-Tag: noindex');
        return;
    }
    $path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH);
    $path = is_string($path) ? rawurldecode($path) : '';
    $locale = str_starts_with($path, '/en/') ? 'en' : 'nb';
    $slug = '';
    $status = 404;
    $payload = ['rows' => [], 'translations' => ['mountains' => [], 'trails' => [], 'images' => []]];
    try {
        if ($path === '/sitemap.xml') {
            $body = renderSitemap(readServerJson('config'));
            header('Content-Type: application/xml; charset=utf-8');
            if ($method !== 'HEAD') {
                echo $body;
            }
            return;
        }
        if (preg_match('~^/(?:en/)?(mountains|trails)/([^/]+)/?$~D', $path, $matches)) {
            $slug = $matches[2];
            if (safeGuideSlug($slug)) {
                $payload = fetchMountain(readServerJson('config'), $slug, $locale);
                if (!$payload['rows'] && $matches[1] === 'trails') {
                    $payload = fetchMountain(readServerJson('config'), $slug, $locale, 'trail_slug');
                }
                $status = count($payload['rows']) ? 200 : 404;
                if ($status === 200 && $matches[1] === 'trails') {
                    http_response_code(301);
                    header('Location: ' . localizedPath('/mountains/' . $payload['rows'][0]['mountain_slug'], $locale));
                    return;
                }
            }
        }
    } catch (Throwable $error) {
        error_log('Mountain renderer: ' . $error->getMessage());
        $status = 503;
        $payload = ['rows' => [], 'translations' => ['mountains' => [], 'trails' => [], 'images' => []]];
    }
    http_response_code($status);
    if ($status !== 200) {
        header('X-Robots-Tag: noindex');
    }
    if ($status === 503) {
        header('Retry-After: 60');
    }
    try {
        $body = renderDocument($payload, $slug, $locale, $status);
    } catch (Throwable $error) {
        error_log('Mountain renderer template unavailable');
        http_response_code(503);
        header('X-Robots-Tag: noindex');
        header('Retry-After: 60');
        $body = '<!doctype html><html lang="en"><meta charset="utf-8"><title>Temporarily unavailable | Lofoten Peaks</title><meta name="robots" content="noindex"><h1>Temporarily unavailable</h1><p>Please try again shortly.</p></html>';
    }
    if ($method !== 'HEAD') {
        echo $body;
    }
}
