import definitions from './collections.json' with { type: 'json' };

// Rules may also select a reviewed, explicit list of mountain slugs.
/** @type {Array<{en: string[], nb: string[], difficulty?: string, maxKm?: number, islands?: string[], slugs?: string[]}>} */
const rules = definitions;

export function collectionPath(rule, locale) {
  return (locale === 'en' ? '/en/guides/' : '/turer/') + rule[locale][0];
}

export function translatedCollection(path, locale) {
  const rule = rules.find((item) => ['nb', 'en'].some((key) => collectionPath(item, key) === path));
  return rule && collectionPath(rule, locale);
}

export function publishedCollections({ mountains, trails }) {
  const seen = new Set();
  const primary = new Map();
  for (const trail of trails) {
    if (!primary.has(trail.mountainId) && trail.published !== false) primary.set(trail.mountainId, trail);
  }
  return rules.flatMap((rule) => {
    const items = mountains.flatMap((mountain) => {
      const trail = primary.get(mountain.id);
      if (!trail || mountain.published === false) return [];
      const matches = rule.difficulty
        ? trail.difficulty === rule.difficulty
        : rule.maxKm
          ? trail.lengthKm > 0 && trail.lengthKm <= rule.maxKm
          : rule.islands
            ? rule.islands.includes(mountain.region?.split(',')[0].trim())
            : rule.slugs?.includes(mountain.slug);
      return matches ? [{ mountain, trail }] : [];
    });
    const key = items.map(({ mountain }) => mountain.slug).join(',');
    if (items.length < 3 || seen.has(key)) return [];
    seen.add(key);
    return [{ rule, items }];
  });
}
