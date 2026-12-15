import { ArrowRight, MapPinned } from 'lucide-react';
import { lazy, Suspense, useMemo } from 'react';
import { Link } from 'react-router-dom';
import styled from 'styled-components';
import { Seo } from '../../components/common/Seo.jsx';
import { useI18n } from '../../i18n/I18nProvider.jsx';
import { theme } from '../../styles/theme.js';
import { useMountainGuides } from '../mountains/useMountainGuides.js';

const MountainOverviewMap = lazy(
  () => import('../../components/mountains/MountainOverviewMap.jsx'),
);

const IntroBand = styled.section`
  background: ${theme.colors.ink};
  color: ${theme.colors.surface};
`;

const Intro = styled.div`
  margin: 0 auto;
  max-width: ${theme.pageWidth};
  padding: 64px 24px 58px;

  h1 {
    font-size: 3.7rem;
    line-height: 1.06;
    margin: 0;
    max-width: 760px;
  }

  > p:last-child {
    color: rgba(255, 255, 255, 0.82);
    font-size: 1.08rem;
    line-height: 1.65;
    margin: 18px 0 0;
    max-width: 700px;
  }

  @media (max-width: 640px) {
    padding: 48px 18px 44px;

    h1 {
      font-size: 2.55rem;
    }
  }
`;

const Eyebrow = styled.p`
  color: rgba(255, 255, 255, 0.72);
  font-size: 0.78rem;
  font-weight: 800;
  margin: 0 0 12px;
  text-transform: uppercase;
`;

const MapBand = styled.section`
  background: ${theme.colors.background};
`;

const MapContent = styled.div`
  margin: 0 auto;
  max-width: ${theme.pageWidth};
  padding: 52px 24px 72px;

  @media (max-width: 640px) {
    padding: 38px 16px 54px;
  }
`;

const SectionHeader = styled.header`
  align-items: end;
  display: flex;
  gap: 28px;
  justify-content: space-between;
  margin-bottom: 22px;

  h2 {
    font-size: 2rem;
    line-height: 1.2;
    margin: 0;
  }

  p {
    color: ${theme.colors.muted};
    line-height: 1.6;
    margin: 8px 0 0;
    max-width: 680px;
  }

  @media (max-width: 700px) {
    align-items: start;
    flex-direction: column;
    gap: 14px;
  }
`;

const Status = styled.p`
  color: ${theme.colors.muted};
  flex: 0 0 auto;
  font-size: 0.9rem;
  font-weight: 800;
  margin: 0 !important;
`;

const MapFallback = styled.div`
  align-items: center;
  background: ${theme.colors.surface};
  border: 1px solid ${theme.colors.line};
  border-radius: ${theme.radii.medium};
  color: ${theme.colors.muted};
  display: flex;
  min-height: 430px;
  padding: 24px;
`;

const MapError = styled.div`
  background: ${theme.colors.surface};
  border: 1px solid ${theme.colors.line};
  border-radius: ${theme.radii.medium};
  display: grid;
  gap: 10px;
  justify-items: start;
  min-height: 220px;
  padding: 28px;

  h2,
  p {
    margin: 0;
  }

  p {
    color: ${theme.colors.muted};
    line-height: 1.6;
  }
`;

const FooterRow = styled.div`
  align-items: center;
  border-top: 1px solid ${theme.colors.line};
  display: flex;
  gap: 24px;
  justify-content: space-between;
  margin-top: 28px;
  padding-top: 22px;

  p {
    color: ${theme.colors.muted};
    line-height: 1.55;
    margin: 0;
    max-width: 700px;
  }

  @media (max-width: 700px) {
    align-items: start;
    flex-direction: column;
    gap: 16px;
  }
`;

const BrowseLink = styled(Link)`
  align-items: center;
  color: ${theme.colors.forest};
  display: inline-flex;
  flex: 0 0 auto;
  font-weight: 800;
  gap: 7px;
  min-height: 44px;
  text-underline-offset: 4px;

  &:focus-visible {
    border-radius: ${theme.radii.small};
    outline: 3px solid ${theme.colors.fjord};
    outline-offset: 3px;
  }
`;

function getPrimaryTrail(mountain, trails) {
  return trails.find((trail) => trail.mountainId === mountain.id);
}

export default function MapPage() {
  const { t } = useI18n();
  const content = useMountainGuides();
  const items = useMemo(
    () =>
      content.mountains.map((mountain) => ({
        mountain,
        trail: getPrimaryTrail(mountain, content.trails),
      })),
    [content.mountains, content.trails],
  );

  const statusText = content.isLoading
    ? t('mapPage.loading')
    : items.length === 1
      ? t('mapPage.guideCountOne')
      : t('mapPage.guideCountMany', { count: items.length });

  return (
    <>
      <Seo
        title={t('mapPage.seoTitle')}
        description={t('mapPage.seoDescription')}
        canonicalPath="/map"
      />

      <IntroBand>
        <Intro>
          <Eyebrow>{t('mapPage.eyebrow')}</Eyebrow>
          <h1>{t('mapPage.title')}</h1>
          <p>{t('mapPage.intro')}</p>
        </Intro>
      </IntroBand>

      <MapBand>
        <MapContent>
          <SectionHeader>
            <div>
              <h2>{t('mapPage.mapTitle')}</h2>
              <p>{t('mapPage.mapIntro')}</p>
            </div>
            <Status role="status" aria-live="polite">{statusText}</Status>
          </SectionHeader>

          {content.isLoading ? (
            <MapFallback role="status">{t('mapPage.mapLoading')}</MapFallback>
          ) : content.error ? (
            <MapError role="alert">
              <MapPinned size={24} aria-hidden="true" />
              <h2>{t('mapPage.unavailableTitle')}</h2>
              <p>{content.error}</p>
            </MapError>
          ) : items.length === 0 ? (
            <MapError>
              <MapPinned size={24} aria-hidden="true" />
              <h2>{t('mapPage.emptyTitle')}</h2>
              <p>{t('mapPage.emptyText')}</p>
            </MapError>
          ) : (
            <Suspense fallback={<MapFallback role="status">{t('mapPage.mapLoading')}</MapFallback>}>
              <MountainOverviewMap items={items} />
            </Suspense>
          )}

          <nav className="guide-links">{items.map(({ mountain }) => (
            <Link key={mountain.id} to={`/mountains/${mountain.slug}`}>{mountain.name}</Link>
          ))}</nav>
          <FooterRow>
            <p>{t('mapPage.planningNote')}</p>
            <BrowseLink to="/mountains">
              {t('mapPage.browseHikes')} <ArrowRight size={17} aria-hidden="true" />
            </BrowseLink>
          </FooterRow>
        </MapContent>
      </MapBand>
    </>
  );
}
