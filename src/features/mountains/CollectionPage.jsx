import { Link, useLocation } from 'react-router-dom';
import { useI18n } from '../../i18n/I18nProvider.jsx';
import { Seo } from '../../components/common/Seo.jsx';
import { MountainCard } from '../../components/mountains/MountainCard.jsx';
import { formatDistance, formatElevation } from '../../lib/formatters.js';
import { collectionPath, publishedCollections } from './collections.js';
import { useMountainGuides } from './useMountainGuides.js';

export function CollectionLinks({ content, slug, exclude }) {
  const { locale } = useI18n();
  const groups = publishedCollections(content).filter(
    ({ rule, items }) => rule !== exclude && (!slug || items.some(({ mountain }) => mountain.slug === slug)),
  );
  if (!groups.length) return null;
  return (
    <nav className="guide-links">
      {groups.map(({ rule }) => (
        <a key={rule.en[0]} href={collectionPath(rule, locale)}>
          {rule[locale][1]}
        </a>
      ))}
    </nav>
  );
}

export function itemList(items, locale) {
  return {
    '@type': 'ItemList',
    itemListElement: items.map(({ mountain }, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: mountain.name,
      url: `https://lofotenpeaks.no${locale === 'en' ? '/en' : ''}/mountains/${mountain.slug}`,
    })),
  };
}

export function CollectionPage() {
  const { locale, localeTag, t } = useI18n();
  const en = locale === 'en';
  const path = (en ? '/en' : '') + useLocation().pathname;
  const content = useMountainGuides();
  const group = publishedCollections(content).find(({ rule }) => collectionPath(rule, locale) === path);
  if (content.isLoading) return <p>{t('homepage.loading')}</p>;
  if (!group)
    return (
      <section className="directory">
        <Seo noIndex title={t('trail.notFoundTitle')} />
        <h1>{content.error || t('trail.notFoundTitle')}</h1>
        <Link to="/mountains">{t('homepage.allHikes')}</Link>
      </section>
    );
  const { rule, items } = group;
  const [, title, intro, question, answer] = rule[locale];
  const labels = [
    en ? 'Hike' : 'Tur',
    en ? 'Area' : 'Område',
    t('common.distance'),
    t('common.elevationGain'),
    t('trail.estimatedTime'),
    t('common.difficulty'),
  ];
  const base = 'https://lofotenpeaks.no' + (en ? '/en' : '');
  return (
    <article className="directory">
      <Seo
        title={title}
        description={intro}
        canonicalPath={path}
        structuredData={{
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: title,
          description: intro,
          url: 'https://lofotenpeaks.no' + path,
          inLanguage: locale,
          mainEntity: itemList(items, locale),
          breadcrumb: {
            '@type': 'BreadcrumbList',
            itemListElement: [
              [t('trail.home'), base + '/'],
              [t('navigation.hikes'), base + '/mountains'],
              [title, 'https://lofotenpeaks.no' + path],
            ].map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })),
          },
        }}
      />
      <nav>
        <Link to="/">{t('trail.home')}</Link> / <Link to="/mountains">{t('navigation.hikes')}</Link>
      </nav>
      <h1>{title}</h1>
      <p>{intro}</p>
      <nav className="guide-links">
        <Link to="/mountains">{t('homepage.allHikes')}</Link>
        <Link to="/map">{t('mapPage.title')}</Link>
        <Link to="/terms#hiking-safety">{t('navigation.safety')}</Link>
      </nav>
      <div className="comparison" tabIndex={0}>
        <table>
          <caption>{en ? 'Compare routes' : 'Sammenlign ruter'}</caption>
          <thead>
            <tr>
              {labels.map((label) => (
                <th scope="col" key={label}>
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.map(({ mountain, trail }) => (
              <tr key={mountain.id}>
                <th scope="row">
                  <Link to={`/mountains/${mountain.slug}`}>{mountain.name}</Link>
                </th>
                <td>{mountain.region}</td>
                <td>{formatDistance(trail.lengthKm, localeTag)}</td>
                <td>{formatElevation(trail.elevationGainMeters, localeTag)}</td>
                <td>{trail.estimatedDuration}</td>
                <td>{trail.difficulty && t(`difficulty.${trail.difficulty}.label`)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="guide-cards">
        {items.map(({ mountain, trail }) => (
          <MountainCard key={mountain.id} mountain={mountain} trail={trail} />
        ))}
      </div>
      <h2>{question}</h2>
      <p>{answer}</p>
      <CollectionLinks content={content} exclude={rule} />
    </article>
  );
}
