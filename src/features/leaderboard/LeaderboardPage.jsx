import styled from 'styled-components';
import { Seo } from '../../components/common/Seo.jsx';
import { LeaderboardPanel } from '../../components/community/LeaderboardPanel.jsx';
import { theme } from '../../styles/theme.js';
import { useAuth } from '../auth/AuthProvider.jsx';
import { useI18n } from '../../i18n/I18nProvider.jsx';

const Page = styled.section`
  margin: 0 auto;
  max-width: ${theme.pageWidth};
  padding: 48px 24px 80px;

  @media (max-width: 640px) {
    padding: 34px 16px 56px;
  }
`;

const Intro = styled.header`
  display: grid;
  gap: 10px;
  margin-bottom: 24px;

  h1 {
    font-size: 3rem;
    line-height: 1.08;
    margin: 0;
  }

  p {
    color: ${theme.colors.muted};
    line-height: 1.65;
    margin: 0;
    max-width: 720px;
  }

  @media (max-width: 640px) {
    h1 {
      font-size: 2.25rem;
    }
  }
`;

export default function LeaderboardPage() {
  const { user } = useAuth();
  const { t } = useI18n();

  return (
    <Page>
      <Seo
        title={t('leaderboard.seoTitle')}
        description={t('leaderboard.seoDescription')}
        canonicalPath="/leaderboard"
      />
      <Intro>
        <h1>{t('leaderboard.pageTitle')}</h1>
        <p>{t('leaderboard.pageIntro')}</p>
      </Intro>
      <LeaderboardPanel currentUserId={user?.id ?? null} full />
    </Page>
  );
}
