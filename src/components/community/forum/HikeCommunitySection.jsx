import { ArrowRight, MessageCircle, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import styled from 'styled-components';
import { getCommunityDiscussions } from '../../../lib/supabase/communityApi.js';
import { useI18n } from '../../../i18n/I18nProvider.jsx';
import { theme } from '../../../styles/theme.js';
import { CommunityDiscussionCard } from './CommunityDiscussionCard.jsx';
import { CommunityActions, CommunityList, EmptyState, PrimaryAction, SecondaryAction } from './CommunityUi.js';

const Section = styled.section`
  display: grid;
  gap: 20px;
`;

const Header = styled.div`
  align-items: end;
  display: flex;
  flex-wrap: wrap;
  gap: 14px 24px;
  justify-content: space-between;

  h2,
  p {
    margin: 0;
  }

  h2 {
    align-items: center;
    display: flex;
    font-size: 2rem;
    gap: 9px;
    line-height: 1.18;

    @media (max-width: 640px) {
      font-size: 1.7rem;
    }
  }

  p {
    color: ${theme.colors.muted};
    line-height: 1.55;
    margin-top: 6px;
  }
`;

export function HikeCommunitySection({ mountain }) {
  const { t } = useI18n();
  const [state, setState] = useState({ discussions: [], loading: true, error: false });

  useEffect(() => {
    let active = true;
    getCommunityDiscussions({ mountainId: mountain.id, limit: 2 })
      .then(({ discussions }) => {
        if (active) setState({ discussions, loading: false, error: false });
      })
      .catch(() => {
        if (active) setState({ discussions: [], loading: false, error: true });
      });
    return () => {
      active = false;
    };
  }, [mountain.id]);

  const browseLink = `/community?hike=${encodeURIComponent(mountain.id)}#discussions`;
  const askLink = `/community/new?category=hikes-conditions&hike=${encodeURIComponent(mountain.id)}`;

  return (
    <Section aria-labelledby="hike-community-heading">
      <Header>
        <div>
          <h2 id="hike-community-heading"><MessageCircle size={22} aria-hidden="true" /> {t('community.hikeSection.title')}</h2>
          <p>{t('community.hikeSection.intro')}</p>
        </div>
        <CommunityActions>
          <PrimaryAction to={askLink}><Plus size={17} aria-hidden="true" /> {t('community.hikeSection.ask')}</PrimaryAction>
          <SecondaryAction to={browseLink}>{t('community.hikeSection.viewAll')} <ArrowRight size={17} aria-hidden="true" /></SecondaryAction>
        </CommunityActions>
      </Header>
      {state.loading && <p role="status">{t('community.hikeSection.loading')}</p>}
      {state.error && <p role="alert">{t('community.hikeSection.unavailable')}</p>}
      {!state.loading && !state.error && state.discussions.length === 0 && (
        <EmptyState>
          <h3>{t('community.hikeSection.emptyTitle')}</h3>
          <p>{t('community.hikeSection.emptyText')}</p>
          <PrimaryAction to={askLink}>{t('community.hikeSection.ask')}</PrimaryAction>
        </EmptyState>
      )}
      {state.discussions.length > 0 && (
        <CommunityList>
          {state.discussions.map((discussion) => (
            <CommunityDiscussionCard key={discussion.id} discussion={discussion} compact />
          ))}
        </CommunityList>
      )}
    </Section>
  );
}
