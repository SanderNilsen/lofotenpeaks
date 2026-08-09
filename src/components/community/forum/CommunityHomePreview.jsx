import { ArrowRight, MessageCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import styled from 'styled-components';
import { getCommunityDiscussions } from '../../../lib/supabase/communityApi.js';
import { theme } from '../../../styles/theme.js';
import { CommunityDiscussionCard } from './CommunityDiscussionCard.jsx';
import { CommunityList, SecondaryAction } from './CommunityUi.js';

const Band = styled.section`
  background: #e5ecea;
  padding: 56px 24px;

  @media (max-width: 640px) {
    padding: 42px 16px;
  }
`;

const Inner = styled.div`
  display: grid;
  gap: 22px;
  margin: 0 auto;
  max-width: ${theme.pageWidth};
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
    font-size: clamp(1.7rem, 4vw, 2.35rem);
    gap: 10px;
  }

  p {
    color: ${theme.colors.muted};
    line-height: 1.55;
    margin-top: 7px;
  }
`;

export function CommunityHomePreview() {
  const [discussions, setDiscussions] = useState([]);

  useEffect(() => {
    let active = true;
    getCommunityDiscussions({ limit: 3 })
      .then((result) => active && setDiscussions(result.discussions))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  if (discussions.length === 0) return null;

  return (
    <Band aria-labelledby="home-community-heading">
      <Inner>
        <Header>
          <div>
            <h2 id="home-community-heading"><MessageCircle size={24} aria-hidden="true" /> From the community</h2>
            <p>See what hikers are discussing about routes, conditions, equipment, and trip planning.</p>
          </div>
          <SecondaryAction to="/community">Visit Community <ArrowRight size={17} aria-hidden="true" /></SecondaryAction>
        </Header>
        <CommunityList>
          {discussions.map((discussion) => (
            <CommunityDiscussionCard key={discussion.id} discussion={discussion} compact />
          ))}
        </CommunityList>
      </Inner>
    </Band>
  );
}
