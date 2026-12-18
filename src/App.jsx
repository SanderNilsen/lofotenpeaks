import { lazy, Suspense, useLayoutEffect, useRef } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigationType, useParams } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell.jsx';
import { CollectionPage } from './features/mountains/CollectionPage.jsx';
import { HomePage } from './features/home/HomePage.jsx';
import { useI18n } from './i18n/I18nProvider.jsx';
import { MountainListPage } from './features/mountains/MountainListPage.jsx';
import { getGuidePath } from './lib/urlSafety.js';

const TrailDetailPage = lazy(() =>
  import('./features/trails/TrailDetailPage.jsx').then((module) => ({ default: module.TrailDetailPage })),
);
const AuthRoute = lazy(() => import('./features/auth/AuthRoute.jsx'));
const AdminRoute = lazy(() => import('./features/admin/AdminRoute.jsx'));
const PrivacyPage = lazy(() => import('./features/privacy/PrivacyPage.jsx'));
const TermsPage = lazy(() => import('./features/terms/TermsPage.jsx'));
const LeaderboardPage = lazy(() => import('./features/leaderboard/LeaderboardPage.jsx'));
const CommunityPage = lazy(() => import('./features/community/CommunityPage.jsx'));
const CommunityNewPage = lazy(() => import('./features/community/CommunityNewPage.jsx'));
const CommunityDiscussionPage = lazy(() => import('./features/community/CommunityDiscussionPage.jsx'));
const CommunityGuidelinesPage = lazy(() => import('./features/community/CommunityGuidelinesPage.jsx'));
const MapPage = lazy(() => import('./features/map/MapPage.jsx'));

function LegacyTrailRedirect() {
  const { slug } = useParams();
  return <Navigate to={getGuidePath(slug)} replace />;
}

function RouteFallback() {
  const { t } = useI18n();
  return <div style={{ padding: '48px 24px' }}>{t('errors.routeLoading')}</div>;
}

export default function App() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const previousLocation = useRef(location);

  useLayoutEffect(() => {
    const previous = previousLocation.current;
    previousLocation.current = location;

    // Leave history restoration to the browser and section links to their pages.
    if (navigationType === 'POP' || location.hash) return;
    // Keep the current position when changing filters or account tabs.
    if (previous.pathname === location.pathname && previous.search !== location.search) return;

    window.scrollTo(0, 0);
  }, [location, navigationType]);

  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route
          path="/account"
          element={
            <Suspense fallback={<RouteFallback />}>
              <AuthRoute />
            </Suspense>
          }
        />
        <Route
          path="/admin"
          element={
            <Suspense fallback={<RouteFallback />}>
              <AdminRoute />
            </Suspense>
          }
        />
        <Route path="/guides/:collection" element={<CollectionPage />} />
        <Route path="/turer/:collection" element={<CollectionPage />} />
        <Route path="/mountains" element={<MountainListPage />} />
        <Route
          path="/mountains/:slug"
          element={
            <Suspense fallback={<RouteFallback />}>
              <TrailDetailPage />
            </Suspense>
          }
        />
        <Route
          path="/map"
          element={
            <Suspense fallback={<RouteFallback />}>
              <MapPage />
            </Suspense>
          }
        />
        <Route
          path="/community"
          element={
            <Suspense fallback={<RouteFallback />}>
              <CommunityPage />
            </Suspense>
          }
        />
        <Route
          path="/community/new"
          element={
            <Suspense fallback={<RouteFallback />}>
              <CommunityNewPage />
            </Suspense>
          }
        />
        <Route
          path="/community/discussions/:discussionId"
          element={
            <Suspense fallback={<RouteFallback />}>
              <CommunityDiscussionPage />
            </Suspense>
          }
        />
        <Route
          path="/community/guidelines"
          element={
            <Suspense fallback={<RouteFallback />}>
              <CommunityGuidelinesPage />
            </Suspense>
          }
        />
        <Route
          path="/leaderboard"
          element={
            <Suspense fallback={<RouteFallback />}>
              <LeaderboardPage />
            </Suspense>
          }
        />
        <Route
          path="/privacy"
          element={
            <Suspense fallback={<RouteFallback />}>
              <PrivacyPage />
            </Suspense>
          }
        />
        <Route
          path="/terms"
          element={
            <Suspense fallback={<RouteFallback />}>
              <TermsPage />
            </Suspense>
          }
        />
        <Route path="/trails/:slug" element={<LegacyTrailRedirect />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  );
}
