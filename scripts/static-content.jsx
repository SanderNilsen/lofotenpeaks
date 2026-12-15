import { renderToStaticMarkup } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server.js';
import { ServerStyleSheet } from 'styled-components';
import { AppShell } from '../src/components/layout/AppShell.jsx';
import { I18nProvider } from '../src/i18n/I18nProvider.jsx';
import { AuthProvider } from '../src/features/auth/AuthProvider.jsx';
import { GlobalStyles } from '../src/styles/GlobalStyles.js';
import Terms from '../src/features/terms/TermsPage.jsx';
import Privacy from '../src/features/privacy/PrivacyPage.jsx';
import Guidelines from '../src/features/community/CommunityGuidelinesPage.jsx';
import Community from '../src/features/community/CommunityPage.jsx';
import Leaderboard from '../src/features/leaderboard/LeaderboardPage.jsx';

const pages = {
  '/terms': Terms,
  '/privacy': Privacy,
  '/community/guidelines': Guidelines,
  '/community': Community,
  '/leaderboard': Leaderboard,
};

// Render only public components. Effects (including user and forum reads) never run.
export function staticContent(path, locale, dictionary) {
  const Component = pages[path];
  const sheet = new ServerStyleSheet();
  const prefix = locale === 'en' ? '/en' : '';
  try {
    const markup = renderToStaticMarkup(
      sheet.collectStyles(
        <StaticRouter basename={prefix || '/'} location={prefix + path}>
          <I18nProvider dictionary={dictionary} locale={locale}>
            <AuthProvider>
              <GlobalStyles />
              <AppShell>
                <Component />
              </AppShell>
            </AuthProvider>
          </I18nProvider>
        </StaticRouter>,
      ),
    );
    return { markup, styles: sheet.getStyleTags().replace('data-styled="true"', 'data-static="true"') };
  } finally {
    sheet.seal();
  }
}
