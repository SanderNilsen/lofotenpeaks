export function getMountainSeo(mountain, trail, t, localeTag = 'en-US') {
  const firstText = (...values) =>
    values.find((value) => typeof value === 'string' && value.trim())?.trim() ?? '';
  const editorial = trail?.editorial;
  const title = firstText(
    editorial?.title,
    trail?.seoTitle,
    mountain?.seoTitle,
    trail ? t('trail.seoTitle', { name: mountain?.name ?? trail.name }) : t('trail.summitTitle', { name: mountain?.name }),
  );
  const override = firstText(editorial?.description, trail?.seoDescription, mountain?.seoDescription);
  const generated = mountain && trail ? guideFacts(mountain, trail, t, localeTag).sentence : '';
  const text = firstText(
    override,
    generated,
    trail?.summary,
    mountain?.summary,
    trail?.description,
    mountain?.description,
    title,
  ).replace(/\s+/gu, ' ');
  const fullDescription =
    !override && mountain?.name && !text.includes(mountain.name) ? mountain.name + ' – ' + text : text;
  const characters = Array.from(fullDescription);
  const description =
    characters.length > 160 ? `${characters.slice(0, 157).join('').trimEnd()}…` : fullDescription;
  return { title, description, canonicalPath: `/mountains/${mountain?.slug ?? trail?.slug}` };
}

export function guideFacts(mountain, trail, t, localeTag) {
  const name = mountain.name;
  const number = (value) => Number(value).toLocaleString(localeTag, { maximumFractionDigits: 1 });
  const grade =
    trail?.difficulty && ['easy', 'moderate', 'hard', 'expert'].includes(trail.difficulty)
      ? t(`difficulty.${trail.difficulty}.label`)
      : '';
  const distance = trail?.lengthKm > 0 ? number(trail.lengthKm) + ' km' : '';
  const gain = trail?.elevationGainMeters != null ? number(trail.elevationGainMeters) + ' m' : '';
  const time = trail?.estimatedDuration?.trim();
  const height = mountain.heightMeters != null ? number(mountain.heightMeters) + ' m' : '';
  const facts = [grade, distance, gain && t('trail.ascentFact', { gain }), time].filter(Boolean);
  const custom = Array.isArray(trail?.editorial?.faq)
    ? trail.editorial.faq.filter(
        (pair) =>
          Array.isArray(pair) &&
          pair.length === 2 &&
          pair.every((text) => typeof text === 'string' && text.trim()),
      )
    : [];
  return {
    sentence:
      distance && gain && time
        ? t('trail.seoRouteFacts', {
            name,
            distance,
            elevation: gain,
            duration: time.replace(/\.$/, ''),
          })
        : '',
    summary:
      (typeof trail?.editorial?.summary === 'string' && trail.editorial.summary.trim()) ||
      (facts.length ? name + ' · ' + facts.join(' · ') : ''),
    faq: custom.length
      ? custom
      : [
          [t('trail.timeQuestion', { name }), time],
          [t('trail.heightQuestion', { name }), height],
          [t('trail.startQuestion', { name }), trail?.guide?.trailhead],
          [t('trail.parkingQuestion', { name }), trail?.guide?.parking],
        ].filter(([, answer]) => typeof answer === 'string' && answer.trim()),
  };
}

export function mountainEntity(mountain) {
  const point = mountain.coordinates;
  return {
    '@type': 'Mountain',
    name: mountain.name,
    geo:
      point && Number.isFinite(point.lat) && Number.isFinite(point.lng)
        ? {
            '@type': 'GeoCoordinates',
            latitude: point.lat,
            longitude: point.lng,
            elevation: mountain.heightMeters ?? undefined,
          }
        : undefined,
  };
}
