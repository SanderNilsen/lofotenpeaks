<?php
$english = $locale === 'en';
$home = $page['kind'] === 'homepage';
$collection = $page['kind'] === 'collection';
$cards = $home ? array_slice($page['rows'], 0, 6, true) : $page['rows'];
$smallImage = $page['kind'] === 'hikes' ? '/images/matmora-900.webp' : '/images/homebanner-900.jpg';
?>
<?php if ($home || $page['kind'] === 'hikes'): ?>
  <header class="directory-banner <?= $home ? 'home-banner' : '' ?>">
    <img src="<?= $page['image'] ?>" srcset="<?= $smallImage ?> 900w, <?= $page['image'] ?> 1512w" sizes="100vw" fetchpriority="high" width="1512" height="<?= $home ? 509 : 619 ?>" alt="<?= $escape($t($page['kind'] . '.heroAlt')) ?>">
    <div>
      <h1><?= $escape($page['heading']) ?></h1>
      <p><?= $escape($page['intro']) ?></p>
      <a class="md-action" href="<?= $home ? $path('/mountains') : '#hike-directory' ?>"><?= $escape($t($home ? 'homepage.explore' : 'hikes.browse')) ?></a>
    </div>
  </header>
<?php endif; ?>
<article class="directory" id="hike-directory">
  <?php if ($collection): ?>
    <nav><a href="<?= $path('/') ?>"><?= $escape($t('trail.home')) ?></a> / <a href="<?= $path('/mountains') ?>"><?= $escape($t('navigation.hikes')) ?></a></nav>
  <?php endif; ?>
  <?php if ($collection || $page['kind'] === 'mapPage'): ?>
    <h1><?= $escape($page['heading']) ?></h1>
    <p><?= $escape($page['intro']) ?></p>
  <?php else: ?>
    <h2><?= $escape($t($home ? 'homepage.findTitle' : 'hikes.chooseTitle')) ?></h2>
  <?php endif; ?>
  <nav class="guide-links">
    <a href="<?= $path('/mountains') ?>"><?= $escape($t('homepage.allHikes')) ?></a>
    <a href="<?= $path('/map') ?>"><?= $escape($t('mapPage.title')) ?></a>
    <a href="<?= $path('/terms#hiking-safety') ?>"><?= $escape($t('navigation.safety')) ?></a>
  </nav>
  <?php if ($collection): ?>
    <div class="comparison" tabindex="0">
    <table>
      <caption><?= $english ? 'Compare routes' : 'Sammenlign ruter' ?></caption>
      <thead><tr>
        <?php foreach ([$english ? 'Hike' : 'Tur', $english ? 'Area' : 'Område', $t('common.distance'), $t('common.elevationGain'), $t('trail.estimatedTime'), $t('common.difficulty')] as $label): ?>
          <th scope="col"><?= $escape($label) ?></th>
        <?php endforeach; ?>
      </tr></thead>
      <tbody>
        <?php foreach ($cards as $key => $item): ?>
          <tr><th scope="row"><a href="<?= $path('/mountains/' . $key) ?>"><?= $escape($item['mountain_name']) ?></a></th>
          <td><?= $escape($item['region'] ?? '') ?></td>
          <td><?= isset($item['length_km']) ? $number($item['length_km'], 1) . ' km' : '—' ?></td>
          <td><?= isset($item['elevation_gain_meters']) ? $number($item['elevation_gain_meters']) . ' m' : '—' ?></td>
          <td><?= $escape($item['estimated_duration'] ?? '—') ?></td>
          <td><?= $escape($t('difficulty.' . ($item['trail_difficulty'] ?? '') . '.label')) ?></td></tr>
        <?php endforeach; ?>
      </tbody>
    </table>
    </div>
  <?php endif; ?>
  <div class="guide-cards">
    <?php foreach ($cards as $key => $item): ?>
      <section>
        <?php if ($src = $safeUrl($item['hero_image_path'] ?? '')): ?>
          <img src="<?= $escape($src) ?>" alt="<?= $escape($item['mountain_name']) ?>" width="800" height="600" loading="lazy" decoding="async">
        <?php endif; ?>
        <?php $tag = $collection || $page['kind'] === 'mapPage' ? 'h2' : 'h3'; ?>
        <<?= $tag ?>><a href="<?= $path('/mountains/' . $key) ?>"><?= $escape($item['mountain_name']) ?></a></<?= $tag ?>>
        <p><?= $escape(implode(' · ', array_filter([
            $item['region'] ?? '', $t('difficulty.' . ($item['trail_difficulty'] ?? $item['mountain_difficulty'] ?? '') . '.label'),
            isset($item['length_km']) ? $number($item['length_km'], 1) . ' km' : '',
            $item['estimated_duration'] ?? '', isset($item['height_meters']) ? $number($item['height_meters']) . ' m' : '',
        ]))) ?></p>
        <p><?= $escape($item['mountain_summary'] ?? '') ?></p>
      </section>
    <?php endforeach; ?>
  </div>
  <?php if ($collection): ?>
    <h2><?= $escape($page['question']) ?></h2><p><?= $escape($page['answer']) ?></p>
  <?php endif; ?>
  <?= collectionLinks($page['groups'], $locale, null, $page['paths'][$locale]) ?>
  <?php if ($home): ?>
    <section id="about"><h2><?= $escape($t('homepage.builtTitle')) ?></h2><p><?= $escape($t('homepage.builtIntro')) ?></p>
    <p><?= $escape($t('homepage.method')) ?> <a href="mailto:contact@lofotenpeaks.no">contact@lofotenpeaks.no</a></p></section>
  <?php endif; ?>
</article>
