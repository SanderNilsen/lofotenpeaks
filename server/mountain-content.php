<?php
declare(strict_types=1);

/**
 * Public, readable guide content for the first response. React replaces this
 * document with the existing interactive page after loading the same data.
 */
function renderMountainContent(?array $row, string $locale, array $dictionary, int $status, ?array $page = null, string $related = ''): string
{
    $escape = static fn ($value): string => htmlspecialchars(
        is_scalar($value) ? (string) $value : '', ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'
    );
    $t = static function (string $key, array $values = []) use ($dictionary): string {
        $value = $dictionary;
        foreach (explode('.', $key) as $segment) {
            $value = is_array($value) ? ($value[$segment] ?? '') : '';
        }
        if (!is_string($value)) {
            return '';
        }
        foreach ($values as $name => $replacement) {
            $value = str_replace('{' . $name . '}', (string) $replacement, $value);
        }
        return $value;
    };
    $path = static fn (string $value): string => $locale === 'en'
        ? '/en' . ($value === '/' ? '/' : $value) : $value;
    $safeUrl = static function ($value): string {
        if (!is_string($value) || strlen($value) > 2048) {
            return '';
        }
        $value = trim($value);
        if ($value === '' || preg_match('/[\x00-\x20\x7f\\\\]/', $value)) {
            return '';
        }
        if ($value[0] === '/' && substr($value, 0, 2) !== '//') {
            return $value;
        }
        $parts = parse_url($value);
        return is_array($parts)
            && in_array(strtolower($parts['scheme'] ?? ''), ['http', 'https'], true)
            && !empty($parts['host']) && !isset($parts['user']) && !isset($parts['pass'])
            ? $value : '';
    };
    $number = static function ($value, int $precision = 0) use ($locale): string {
        if (!is_numeric($value) || !is_finite((float) $value)) {
            return '—';
        }
        $decimals = $precision > 0 && round((float) $value, $precision) != round((float) $value)
            ? $precision : 0;
        return number_format((float) $value, $decimals, $locale === 'nb' ? ',' : '.', $locale === 'nb' ? "\u{00a0}" : ',');
    };
    $icon = static function (string $name): string {
        $paths = [
            'mountain' => '<path d="m8 3 4 8 5-3 5 13H2L8 3Z"/><path d="m6.2 7 3.1 3.1L12 8"/>',
            'pin' => '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
            'route' => '<circle cx="6" cy="6" r="3"/><circle cx="18" cy="18" r="3"/><path d="M9 6h8a4 4 0 0 1 0 8H7a4 4 0 0 0 0 8h8"/>',
            'rise' => '<path d="m3 17 6-6 4 4 8-10M15 5h6v6"/>',
            'clock' => '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
            'flag' => '<path d="M4 22V3c5-3 11 3 16 0v12c-5 3-11-3-16 0"/>',
            'list' => '<path d="m3 6 1 1 2-2m-3 7 1 1 2-2m-3 7 1 1 2-2M10 6h11M10 12h11M10 18h11"/>',
            'shield' => '<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="M12 8v4m0 4h.01"/>',
            'camera' => '<path d="M14.5 4h-5L7 7H3a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h18a1 1 0 0 0 1-1V8a1 1 0 0 0-1-1h-4l-2.5-3Z"/><circle cx="12" cy="13" r="3"/>',
            'arrow' => '<path d="M5 12h14m-6-6 6 6-6 6"/>',
        ];
        return '<svg class="md-icon" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
            . ($paths[$name] ?? $paths['list']) . '</svg>';
    };

    $navigation = ['/mountains' => 'hikes', '/map' => 'map', '/community' => 'community', '/terms#hiking-safety' => 'safety'];
    $slug = is_string($row['mountain_slug'] ?? null) ? $row['mountain_slug'] : '';
    $guidePath = preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/', $slug) && strlen($slug) <= 80
        ? '/mountains/' . $slug : '/mountains';
    $name = $row['trail_name'] ?? $row['mountain_name'] ?? '';
    $textLanguage = $locale === 'nb' && empty($row['translated_description']) ? 'en' : $locale;
    $summary = $row['trail_summary'] ?? $row['mountain_summary'] ?? '';
    $description = $row['trail_description'] ?? $row['mountain_description'] ?? '';
    $heroImage = $safeUrl($row['hero_image_path'] ?? '') ?: '/images/homebanner-900.jpg';
    $difficulty = strtolower((string) ($row['trail_difficulty'] ?? $row['mountain_difficulty'] ?? ''));
    if (!in_array($difficulty, ['easy', 'moderate', 'hard', 'expert'], true)) {
        $difficulty = '';
    }
    $highPoint = $number($row['height_meters'] ?? null) . ' m';
    $guide = is_array($row['guide'] ?? null) ? $row['guide'] : [];
    $planning = [];
    foreach (['parking', 'trailhead', 'bestSeason', 'suitableFor', 'gearNotes', 'access'] as $key) {
        if (is_string($guide[$key] ?? null) && trim($guide[$key]) !== '') {
            $planning[$key] = $guide[$key];
        }
    }
    $beforeYouGo = array_values(array_filter(is_array($guide['beforeYouGo'] ?? null) ? $guide['beforeYouGo'] : [], 'is_string'));
    $safetyNotes = array_values(array_filter(is_array($row['safety_notes'] ?? null) ? $row['safety_notes'] : [], 'is_string'));
    $facts = array_filter([
        $difficulty && !empty($row['trail_id']) ? $t('difficulty.' . $difficulty . '.label') : '',
        ($row['length_km'] ?? 0) > 0 ? $number($row['length_km'], 1) . ' km' : '',
        isset($row['elevation_gain_meters']) ? $t('trail.ascentFact', ['gain' => $number($row['elevation_gain_meters']) . ' m']) : '',
        $row['estimated_duration'] ?? '',
    ]);
    $faq = array_filter([
        'timeQuestion' => $row['estimated_duration'] ?? '',
        'heightQuestion' => isset($row['height_meters']) ? $highPoint : '',
        'startQuestion' => $planning['trailhead'] ?? '',
        'parkingQuestion' => $planning['parking'] ?? '',
    ], 'nonblank');
    $editorial = $guide['editorial'][$locale] ?? [];
    $questions = [];
    foreach (is_array($editorial['faq'] ?? null) ? $editorial['faq'] : [] as $pair) {
        if (is_array($pair) && count($pair) === 2 && nonblank($pair[0] ?? '') && nonblank($pair[1] ?? '')) $questions[$pair[0]] = $pair[1];
    }
    if (!$questions) {
        foreach ($faq as $key => $answer) $questions[$t('trail.' . $key, ['name' => $row['mountain_name']])] = $answer;
    }
    $photos = [];
    foreach (is_array($row['images'] ?? null) ? $row['images'] : [] as $image) {
        if (!is_array($image)) {
            continue;
        }
        $source = $safeUrl($image['filePath'] ?? '');
        if ($source !== '' && $source !== $heroImage) {
            $photos[$source] = $image;
        }
    }
    $hasPlanning = count($planning) > 0 || count($beforeYouGo) > 0;

    ob_start();
    ?>
<div class="mountain-document">
  <header class="md-header">
    <div class="md-header-inner">
      <a class="md-brand" href="<?= $escape($path('/')) ?>" aria-label="Lofoten Peaks">
        <img src="/images/lofoten-peaks-logo.svg" width="76" height="44" alt="" />
        <span>Lofoten Peaks</span>
      </a>
      <nav class="md-navigation" aria-label="<?= $escape($t('navigation.main')) ?>">
        <?php foreach ($navigation as $url => $key): ?>
          <a href="<?= $escape($path($url)) ?>"<?= $key === 'hikes' && (!$page || $page['kind'] === 'hikes') ? ' class="md-current"' : '' ?>><?= $escape($t('navigation.' . $key)) ?></a>
        <?php endforeach; ?>
        <a class="md-account" href="<?= $escape($path('/account')) ?>"><?= $escape($t('navigation.account')) ?></a>
        <span class="md-languages" role="group" aria-label="<?= $escape($t('language.label')) ?>">
          <a href="<?= $escape($page['paths']['nb'] ?? $guidePath) ?>" lang="nb" hreflang="nb"<?= $locale === 'nb' ? ' aria-current="true"' : '' ?>><?= $escape($t('language.norwegian')) ?></a>
          <a href="<?= $escape($page['paths']['en'] ?? '/en' . $guidePath) ?>" lang="en" hreflang="en"<?= $locale === 'en' ? ' aria-current="true"' : '' ?>><?= $escape($t('language.english')) ?></a>
        </span>
      </nav>
    </div>
  </header>
  <main>
  <?php if ($page): require __DIR__ . '/directory-content.php'; elseif ($row === null || $status !== 200): ?>
    <div class="md-state"<?= $status >= 500 ? ' role="alert"' : '' ?>>
      <h1><?= $escape($t($status === 404 ? 'trail.notFoundTitle' : 'trail.unavailableTitle')) ?></h1>
      <p><?= $escape($t($status === 404 ? 'trail.notFoundText' : 'errors.guidesUnavailable')) ?></p>
      <a class="md-action" href="<?= $escape($path('/mountains')) ?>"><?= $escape($t($status === 404 ? 'trail.exploreHikes' : 'trail.returnToHikes')) ?> <?= $icon('arrow') ?></a>
    </div>
  <?php else: ?>
    <article>
      <header class="md-hero">
        <img class="md-hero-image" src="<?= $escape($heroImage) ?>" alt="" aria-hidden="true" width="1920" height="1200" fetchpriority="high" decoding="async" />
        <div class="md-hero-overlay"></div>
        <div class="md-hero-inner">
          <nav class="md-breadcrumbs" aria-label="<?= $escape($t('trail.breadcrumb')) ?>">
            <ol>
              <li><a href="<?= $escape($path('/')) ?>"><?= $escape($t('trail.home')) ?></a></li>
              <li><a href="<?= $escape($path('/mountains')) ?>"><?= $escape($t('navigation.hikes')) ?></a></li>
              <li aria-current="page"><?= $escape($name) ?></li>
            </ol>
          </nav>
          <div></div>
          <div class="md-hero-content">
            <?php if ($difficulty): ?><span class="md-badge md-badge-<?= $escape($difficulty) ?>"><?= $escape($t('difficulty.' . $difficulty . '.label')) ?></span><?php endif; ?>
            <h1><?= $escape($name) ?></h1>
            <div class="md-meta">
              <span><?= $icon('pin') ?> <?= $escape($row['region'] ?? 'Lofoten') ?></span>
              <?php if (isset($row['height_meters'])): ?><span><?= $icon('mountain') ?> <?= $escape($t('trail.highPointInline', ['height' => $highPoint])) ?></span><?php endif; ?>
            </div>
            <?php if (nonblank($editorial['summary'] ?? null)): ?><p><?= $escape($editorial['summary']) ?></p><?php elseif ($facts): ?><p><?= $escape($row['mountain_name'] . ' · ' . implode(' · ', $facts)) ?></p><?php endif; ?>
            <p><?= $escape($summary) ?></p>
            <?php if ($hasPlanning): ?>
              <div class="md-hero-actions"><a class="md-action" href="#planning"><?= $icon('list') ?> <?= $escape($t('trail.planThisHike')) ?></a></div>
            <?php endif; ?>
          </div>
        </div>
      </header>
      <section class="md-facts-band" aria-label="<?= $escape($t('trail.routeFacts')) ?>">
        <dl class="md-facts">
          <?php foreach ([
              ['route', 'common.distance', $number($row['length_km'] ?? null, 1) . ' km'],
              ['rise', 'common.elevationGain', $number($row['elevation_gain_meters'] ?? null) . ' m'],
              ['clock', 'trail.estimatedTime', $row['estimated_duration'] ?? '—'],
              ['flag', 'trail.highPoint', $highPoint],
          ] as [$symbol, $label, $value]): if (!$value || str_starts_with((string)$value, '—')) continue; ?>
            <div><?= $icon($symbol) ?><dt><?= $escape($t($label)) ?></dt><dd><?= $escape($value) ?></dd></div>
          <?php endforeach; ?>
        </dl>
      </section>
      <div class="md-guide-nav-band">
        <nav class="md-guide-nav" aria-label="<?= $escape($t('trail.onThisGuide')) ?>">
          <a href="#route-overview"><?= $escape($t('trail.overview')) ?></a>
          <?php if ($hasPlanning): ?><a href="#planning"><?= $escape($t('trail.planning')) ?></a><?php endif; ?>
          <a href="#route-safety"><?= $escape($t('trail.routeSafety')) ?></a>
          <?php if (count($photos) > 0): ?><a href="#photos"><?= $escape($t('trail.photos')) ?></a><?php endif; ?>
        </nav>
      </div>
      <div class="md-content">
        <aside class="md-notice" aria-labelledby="route-safety-notice-title">
          <h2 id="route-safety-notice-title"><?= $icon('shield') ?> <?= $escape($t('safetyNotice.title')) ?></h2>
          <p><?= $escape($t('safetyNotice.text')) ?></p>
          <a href="<?= $escape($path('/terms#hiking-safety')) ?>"><?= $escape($t('safetyNotice.link')) ?></a>
        </aside>
        <div class="md-overview-grid">
          <div class="md-guide-column">
            <section id="route-overview" class="md-section" aria-labelledby="route-overview-heading">
              <h2 id="route-overview-heading"><?= $icon('route') ?> <?= $escape($t('trail.routeOverview')) ?></h2>
              <p class="md-lead" lang="<?= $textLanguage ?>"><?= $escape($description) ?></p>
              <?php foreach (['author', 'source', 'modified'] as $field): ?>
                <?php if (nonblank($editorial[$field] ?? null)): ?><p><?= $escape($t('trail.' . $field)) ?> · <?= $escape($editorial[$field]) ?></p><?php endif; ?>
              <?php endforeach; ?>
              <?php if (!empty($row['last_reviewed_at'])): ?>
                <p><?= $escape($t('trail.reviewed', ['date' => substr($row['last_reviewed_at'], 0, 10)])) ?></p>
              <?php endif; ?>
            </section>
            <?php if ($hasPlanning): ?>
              <section id="planning" class="md-section" aria-labelledby="planning-heading">
                <h2 id="planning-heading"><?= $icon('list') ?> <?= $escape($t('trail.planTitle')) ?></h2>
                <p class="md-intro"><?= $escape($t('trail.planIntro')) ?></p>
                <?php if (count($planning) > 0): ?>
                  <div class="md-planning-list">
                    <?php foreach ($planning as $key => $value): ?>
                      <div class="md-planning-item"><h3><?= $escape($t('trail.' . $key)) ?></h3><p><?= $escape($value) ?></p></div>
                    <?php endforeach; ?>
                  </div>
                <?php endif; ?>
                <?php if (count($beforeYouGo) > 0): ?>
                  <div class="md-before"><h3><?= $icon('list') ?> <?= $escape($t('trail.beforeYouGo')) ?></h3>
                    <ul class="md-checklist"><?php foreach ($beforeYouGo as $item): ?><li><?= $escape($item) ?></li><?php endforeach; ?></ul>
                  </div>
                <?php endif; ?>
              </section>
            <?php endif; ?>
            <section id="route-safety" class="md-section md-route-safety" aria-labelledby="route-safety-heading">
              <h2 id="route-safety-heading"><?= $icon('shield') ?> <?= $escape($t('trail.routeSafety')) ?></h2>
              <?php if (count($safetyNotes) > 0): ?>
                <ul class="md-safety-list"><?php foreach ($safetyNotes as $note): ?><li><?= $escape($note) ?></li><?php endforeach; ?></ul>
              <?php endif; ?>
              <div class="md-official-links" aria-label="<?= $escape($t('trail.officialForecasts')) ?>">
                <?php foreach (['officialWeather', 'avalanche'] as $key): ?>
                  <?php $forecastUrl = $safeUrl($t('trail.' . $key . 'Url')); ?>
                  <?php if ($forecastUrl !== ''): ?><a href="<?= $escape($forecastUrl) ?>" rel="noreferrer"><?= $escape($t('trail.' . $key)) ?></a><?php endif; ?>
                <?php endforeach; ?>
              </div>
            </section>
          </div>
        </div>
        <?php if (!empty($row['route_note']) && is_string($row['route_note'])): ?>
          <section class="md-section md-full-section" aria-labelledby="route-note-heading">
            <h2 id="route-note-heading"><?= $icon('pin') ?> <?= $escape($t('common.route')) ?></h2>
            <p class="md-route-note"><?= $escape($row['route_note']) ?></p>
          </section>
        <?php endif; ?>
        <?php if (count($photos) > 0): ?>
          <section id="photos" class="md-section md-full-section" aria-labelledby="photos-heading">
            <h2 id="photos-heading"><?= $icon('camera') ?> <?= $escape($t('trail.photosTitle')) ?></h2>
            <p class="md-intro"><?= $escape($t('trail.photosIntro')) ?></p>
            <div class="md-photos">
              <?php foreach ($photos as $source => $image): ?>
                <figure>
                  <a href="<?= $escape($source) ?>"><img src="<?= $escape($source) ?>" alt="<?= $escape($image['alt'] ?? $name) ?>" loading="lazy" decoding="async" width="900" height="600" /></a>
                  <?php if (!empty($image['source']) || !empty($image['license'])): ?>
                    <figcaption>
                      <?php $creditUrl = $safeUrl($image['creditUrl'] ?? ''); ?>
                      <?php if ($creditUrl !== ''): ?><a href="<?= $escape($creditUrl) ?>" rel="noreferrer"><?php endif; ?><?= $escape($image['source'] ?? '') ?><?php if ($creditUrl !== ''): ?></a><?php endif; ?>
                      <?= $escape($image['license'] ?? '') ?>
                    </figcaption>
                  <?php endif; ?>
                </figure>
              <?php endforeach; ?>
            </div>
          </section>
        <?php endif; ?>
        <?php if ($questions): ?>
          <section class="md-section guide-faq"><h2><?= $escape($t('trail.faq')) ?></h2>
            <?php foreach ($questions as $question => $answer): ?>
              <details><summary><?= $escape($question) ?></summary>
              <p><?= $escape($answer) ?></p></details>
            <?php endforeach; ?>
          </section>
        <?php endif; ?>
        <?php if ($related): ?>
          <section class="md-section"><h2><?= $escape($t('trail.relatedTitle')) ?></h2><?= $related ?></section>
        <?php endif; ?>
      </div>
    </article>
  <?php endif; ?>
  </main>
  <footer class="md-footer">
    <div class="md-mountain-transition" aria-hidden="true"><img src="/images/footerv3.png" alt="" width="4317" height="571" loading="lazy" decoding="async" /></div>
    <div class="md-footer-inner">
      <div class="md-footer-brand">
        <a class="md-brand" href="<?= $escape($path('/')) ?>"><img src="/images/lofoten-peaks-logo.svg" width="78" height="43" alt="" /><span>Lofoten Peaks</span></a>
        <p><?= $escape($t('navigation.independentGuide')) ?></p>
        <p class="md-disclosure"><?= $escape($t('navigation.aiTranslationDisclosure')) ?></p>
      </div>
      <nav class="md-footer-links" aria-label="<?= $escape($t('navigation.footer')) ?>">
        <div><?php foreach ($navigation as $url => $key): ?><a href="<?= $escape($path($url)) ?>"><?= $escape($t('navigation.' . $key)) ?></a><?php endforeach; ?></div>
        <div>
          <a href="<?= $escape($path('/#about')) ?>"><?= $escape($t('navigation.about')) ?></a>
          <a href="mailto:contact@lofotenpeaks.no"><?= $escape($t('navigation.contact')) ?></a>
          <a href="<?= $escape($path('/privacy')) ?>"><?= $escape($t('navigation.privacy')) ?></a>
          <a href="<?= $escape($path('/terms')) ?>"><?= $escape($t('navigation.terms')) ?></a>
          <a href="<?= $escape($path('/privacy#cookies')) ?>"><?= $escape($t('navigation.cookies')) ?></a>
        </div>
      </nav>
    </div>
  </footer>
</div>
    <?php
    return (string) ob_get_clean();
}
