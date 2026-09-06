export function getMountainSeo(mountain, trail, t) {
  const firstText = (...values) => values.find((value) => typeof value === 'string' && value.trim())?.trim() ?? '';
  const title = firstText(trail?.seoTitle, mountain?.seoTitle, t('trail.seoTitle', { name: mountain?.name ?? trail?.name }));
  const fullDescription = firstText(
    trail?.seoDescription, mountain?.seoDescription, trail?.summary, mountain?.summary,
    trail?.description, mountain?.description, title,
  ).replace(/\s+/gu, ' ');
  const characters = Array.from(fullDescription);
  const description = characters.length > 160 ? `${characters.slice(0, 157).join('').trimEnd()}…` : fullDescription;
  return { title, description, canonicalPath: `/mountains/${mountain?.slug ?? trail?.slug}` };
}
