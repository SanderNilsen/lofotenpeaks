import { ArrowRight, MessageCircle, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import styled from 'styled-components';
import { getCommunityDiscussions } from '../../../lib/supabase/communityApi.js';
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
    font-size: 1.55rem;
    gap: 9px;
  }

  p {
    color: ${theme.colors.muted};
    line-height: 1.55;
    margin-top: 6px;
  }
`;

const ContextLabel = styled.p`
  background: #edf3f6;
  border-left: 3px solid ${theme.colors.fjord};
  color: ${theme.colors.ink} !important;
  padding: 10px 13px;
`;

export function HikeCommunitySection({ mountain }) {
  const [state, setState] = useState({ discussions: [], loading: true, error: false });

  useEffect(() => {
    let active = true;
    getCommunityDiscussions({ mountainId: mountain.id, limit: 3 })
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
          <h2 id="hike-community-heading"><MessageCircle size={22} aria-hidden="true" /> Community discussions</h2>
          <p>Recent questions and experiences shared by hikers.</p>
        </div>
        <CommunityActions>
          <PrimaryAction to={askLink}><Plus size={17} aria-hidden="true" /> Ask the community</PrimaryAction>
          <SecondaryAction to={browseLink}>View all discussions <ArrowRight size={17} aria-hidden="true" /></SecondaryAction>
        </CommunityActions>
      </Header>
      <ContextLabel><strong>Community discussion:</strong> Shared by hikers. Conditions and experiences may change.</ContextLabel>
      {state.loading && <p role="status">Loading Community discussions...</p>}
      {state.error && <p role="alert">Community discussions are temporarily unavailable.</p>}
      {!state.loading && !state.error && state.discussions.length === 0 && (
        <EmptyState>
          <h3>No community discussions yet</h3>
          <p>Have a question or recent experience from this hike?</p>
          <PrimaryAction to={askLink}>Ask the community</PrimaryAction>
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
