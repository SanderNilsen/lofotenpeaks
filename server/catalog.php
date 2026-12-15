<?php
declare(strict_types=1);

// Keep route geometry, user content and admin fields out of directory reads.
function modificationDate($value): ?string
{
    if (!is_string($value) || !preg_match('/^(\d{4})-(\d{2})-(\d{2})$/D', $value, $parts)) return null;
    return checkdate((int)$parts[2], (int)$parts[3], (int)$parts[1]) && $value <= gmdate('Y-m-d') ? $value : null;
}

function catalog(array $config, bool $details = false, string $locale = 'en', bool $dates = false): array
{
    $fields = 'mountain_id,mountain_slug,mountain_name,region,trail_id,trail_slug,trail_difficulty,length_km,summit_lat,summit_lng';
    if ($dates) $fields .= ',editorial:guide->editorial';
    if ($details) {
        $fields .= ',mountain_summary,trail_summary,mountain_difficulty,height_meters,hero_image_path,estimated_duration,elevation_gain_meters';
    }
    $rows = fetchAllPublicRows($config, 'mountain_guides', [
        'select' => $fields, 'order' => 'mountain_name.asc,mountain_slug.asc,trail_id.asc',
    ]);
    $allowed = array_flip(explode(',', $fields));
    if ($dates) $allowed['editorial'] = true;
    $bySlug = [];
    foreach ($rows as $row) {
        $slug = $row['mountain_slug'] ?? '';
        if (safeGuideSlug($slug) && (empty($row['trail_id']) || safeGuideSlug($row['trail_slug'] ?? ''))) {
            $bySlug[$slug] ??= array_intersect_key($row, $allowed);
        }
    }
    if ($details && $locale === 'nb') {
        foreach (['mountain' => 'summary', 'trail' => 'estimated_duration'] as $kind => $field) {
            $id = $kind . '_id';
            $translations = fetchAllPublicRows($config, $kind . '_translations', [
                'select' => "$id,$field" . ($kind === 'trail' ? ',summary' : ''), 'locale' => 'eq.nb', 'order' => "$id.asc",
            ], true);
            $values = array_column($translations, $field, $id);
            $summaries = array_column($translations, 'summary', $id);
            foreach ($bySlug as $slug => $row) {
                if ($kind === 'trail' && nonblank($summaries[$row[$id] ?? ''] ?? null)) {
                    $bySlug[$slug]['trail_summary'] = $summaries[$row[$id]];
                }
                $value = $values[$row[$id] ?? ''] ?? null;
                if (nonblank($value)) {
                    $bySlug[$slug][$kind === 'trail' ? $field : 'mountain_summary'] = $value;
                }
            }
        }
    }
    if ($details && $locale === 'nb') {
        foreach ($bySlug as $slug => $row) {
            $bySlug[$slug]['estimated_duration'] = localizedDuration($row['estimated_duration'] ?? null, $locale);
        }
    }
    return $bySlug;
}

function collections(array $rows): array
{
    $result = [];
    $seen = [];
    foreach (readServerJson('collections') as $rule) {
        $matches = array_filter($rows, static function ($row) use ($rule) {
            if (empty($row['trail_id'])) return false;
            if (isset($rule['difficulty'])) return ($row['trail_difficulty'] ?? '') === $rule['difficulty'];
            if (isset($rule['maxKm'])) return ($row['length_km'] ?? 0) > 0 && $row['length_km'] <= $rule['maxKm'];
            if (isset($rule['islands'])) return in_array(trim(explode(',', $row['region'] ?? '')[0]), $rule['islands'], true);
            return in_array($row['mountain_slug'], $rule['slugs'] ?? [], true);
        });
        $key = implode(',', array_keys($matches));
        if (count($matches) < 3 || isset($seen[$key])) continue;
        $seen[$key] = true;
        $result[] = ['nb' => $rule['nb'], 'en' => $rule['en'], 'rows' => $matches];
    }
    return $result;
}

function collectionPaths(array $group): array
{
    return ['nb' => '/turer/' . $group['nb'][0], 'en' => '/en/guides/' . $group['en'][0]];
}

function collectionLinks(array $groups, string $locale, ?string $slug = null, ?string $exclude = null): string
{
    $links = [];
    foreach ($groups as $group) {
        if ($slug !== null && !isset($group['rows'][$slug])) continue;
        $href = collectionPaths($group)[$locale];
        if ($href !== $exclude) $links[] = '<a href="' . htmlEscape($href) . '">' . htmlEscape($group[$locale][1]) . '</a>';
    }
    return $links ? '<nav class="guide-links">' . implode(' ', $links) . '</nav>' : '';
}

function directoryPage(string $path, string $locale, array $config): ?array
{
    $rows = catalog($config, true, $locale);
    $groups = collections($rows);
    $dictionary = readServerJson('dictionaries')[$locale];
    foreach (['/' => 'homepage', '/mountains' => 'hikes', '/map' => 'mapPage'] as $base => $key) {
        if ($path !== localizedPath($base, $locale)) continue;
        $copy = $dictionary[$key];
        return [
            'paths' => ['nb' => $base, 'en' => '/en' . $base], 'rows' => $rows, 'groups' => $groups,
            'heading' => $copy['title'], 'intro' => $copy['intro'], 'kind' => $key,
            'title' => $copy['seoTitle'], 'description' => $copy['seoDescription'],
            'image' => $key === 'hikes' ? '/images/matmora-1512.webp' : '/images/homebanner.jpg',
        ];
    }
    foreach ($groups as $group) {
        $paths = collectionPaths($group);
        if ($path !== $paths[$locale]) continue;
        [, $title, $intro, $question, $answer] = $group[$locale];
        return compact('paths', 'title', 'intro', 'question', 'answer', 'groups') + [
            'catalog' => $rows, 'rows' => $group['rows'], 'heading' => $title, 'description' => $intro,
            'kind' => 'collection', 'image' => '/images/homebanner.jpg',
        ];
    }
    return null;
}

function directorySchema(array $page, string $locale, array $d): array
{
    $url = SITE_URL . $page['paths'][$locale];
    $items = [];
    $visible = $page['kind'] === 'homepage' ? array_slice($page['rows'], 0, 6, true) : $page['rows'];
    foreach ($visible as $slug => $row) {
        $items[] = ['@type' => 'ListItem', 'position' => count($items) + 1, 'name' => $row['mountain_name'],
            'url' => SITE_URL . localizedPath('/mountains/' . $slug, $locale)];
    }
    $data = ['@type' => 'CollectionPage', 'name' => $page['heading'], 'url' => $url, 'inLanguage' => $locale,
        'description' => $page['description'], 'mainEntity' => ['@type' => 'ItemList', 'itemListElement' => $items]];
    if ($page['kind'] === 'homepage') {
        $data['isPartOf'] = ['@type' => 'WebSite', '@id' => SITE_URL . '/#website', 'url' => SITE_URL . '/', 'name' => SITE_NAME,
            'publisher' => ['@type' => 'Organization', 'name' => SITE_NAME, 'url' => SITE_URL . '/']];
    } elseif ($page['kind'] === 'collection') {
        $data['breadcrumb'] = breadcrumbs($locale, $d, $page['heading'], $url);
    }
    return $data;
}

function breadcrumbs(string $locale, array $d, string $name, string $url): array
{
    return ['@type' => 'BreadcrumbList', 'itemListElement' => [
        ['@type' => 'ListItem', 'position' => 1, 'name' => $d['trail']['home'], 'item' => SITE_URL . localizedPath('/', $locale)],
        ['@type' => 'ListItem', 'position' => 2, 'name' => $d['navigation']['hikes'], 'item' => SITE_URL . localizedPath('/mountains', $locale)],
        ['@type' => 'ListItem', 'position' => 3, 'name' => $name, 'item' => $url],
    ]];
}

function relatedLinks(array $row, array $rows, string $locale): string
{
    $slug = $row['mountain_slug'];
    $links = collectionLinks(collections($rows), $locale, $slug);
    unset($rows[$slug]);
    $scores = [];
    foreach ($rows as $key => $candidate) {
        if (empty($candidate['trail_id'])) continue;
        $sameGrade = !empty($row['trail_difficulty']) && $row['trail_difficulty'] === ($candidate['trail_difficulty'] ?? null);
        $sameRegion = !empty($row['region']) && $row['region'] === ($candidate['region'] ?? null);
        $distance = INF;
        if (isset($row['summit_lat'], $row['summit_lng'], $candidate['summit_lat'], $candidate['summit_lng'])) {
            $distance = hypot($row['summit_lat'] - $candidate['summit_lat'],
                ($row['summit_lng'] - $candidate['summit_lng']) * cos(deg2rad((float)$row['summit_lat'])));
        }
        if ($sameRegion || $sameGrade || is_finite($distance)) {
            $scores[$key] = [$sameRegion ? 0 : 1, $sameGrade ? 0 : 1, $distance];
        }
    }
    asort($scores);
    foreach (array_keys(array_slice($scores, 0, 3, true)) as $key) {
        $links .= '<a href="' . localizedPath('/mountains/' . $key, $locale) . '">' . htmlEscape($rows[$key]['mountain_name']) . '</a> ';
    }
    return $links;
}

function discovery(array $config, bool $text): string
{
    $rows = catalog($config, false, 'en', !$text);
    $entries = [];
    foreach (['/', '/mountains', '/map', '/leaderboard', '/community', '/community/guidelines', '/privacy', '/terms'] as $base) {
        $entries[] = ['nb' => $base, 'en' => '/en' . $base];
    }
    foreach (collections($rows) as $group) $entries[] = collectionPaths($group);
    foreach ($rows as $slug => $row) {
        $entries[] = ['nb' => '/mountains/' . $slug, 'en' => '/en/mountains/' . $slug];
    }
    if ($text) {
        $out = "# Lofoten Peaks\n\n> Hiking guides, maps and route planning for Lofoten, Norway.\n";
        foreach (['nb' => 'Norsk', 'en' => 'English'] as $locale => $heading) {
            $out .= "\n## $heading\n";
            foreach ($entries as $paths) {
                if (in_array($paths['nb'], ['/privacy','/leaderboard','/community','/community/guidelines'], true)) continue;
                $target = $paths[$locale];
                $label = basename($target) ?: SITE_NAME;
                if ($target === '/en/') $label = SITE_NAME;
                if ($paths['nb'] === '/terms') {
                    $target .= '#hiking-safety';
                    $label = $locale === 'en' ? 'Hiking safety' : 'Sikkerhet på tur';
                }
                $out .= "- [$label](" . SITE_URL . $target . ")\n";
            }
        }
        return $out;
    }
    $xml = '<?xml version="1.0" encoding="UTF-8"?>' . "\n" . '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">';
    foreach ($entries as $paths) {
        foreach ($paths as $locale => $path) {
            $xml .= '<url><loc>' . htmlEscape(SITE_URL . $path) . '</loc>';
            if (str_starts_with($paths['nb'], '/mountains/')) {
                $date = modificationDate($rows[basename($path)]['editorial'][$locale]['modified'] ?? null);
                if ($date) $xml .= '<lastmod>' . $date . '</lastmod>';
            }
            foreach ($paths + ['x-default' => $paths['nb']] as $language => $target) {
                $xml .= '<xhtml:link rel="alternate" hreflang="' . $language . '" href="' . htmlEscape(SITE_URL . $target) . '"/>';
            }
            $xml .= '</url>';
        }
    }
    return $xml . '</urlset>';
}
