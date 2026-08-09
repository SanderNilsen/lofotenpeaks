import { ArrowRight, Heart, MessageCircle, MessagesSquare } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import styled from 'styled-components';
import { formatCommunityDate } from '../../../lib/communityForum.js';
import { getMyCommunityActivity, getMyCommunitySummary } from '../../../lib/supabase/communityApi.js';
import { theme } from '../../../styles/theme.js';

const Panel = styled.div`
  background: ${theme.colors.surface};
  border: 1px solid ${theme.colors.line};
  border-radius: ${theme.radii.medium};
  display: grid;
  gap: 18px;
  padding: 22px;
`;

const Stats = styled.dl`
  display: grid;
  gap: 10px;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin: 0;

  div {
    background: #edf3f1;
    border-radius: ${theme.radii.small};
    min-width: 0;
    padding: 13px;
  }

  dt {
    color: ${theme.colors.muted};
    font-size: 0.78rem;
    font-weight: 800;
  }

  dd {
    font-size: 1.35rem;
    font-weight: 900;
    margin: 4px 0 0;
  }

  @media (max-width: 520px) {
    grid-template-columns: 1fr;
  }
`;

const List = styled.ul`
  display: grid;
  gap: 10px;
  list-style: none;
  margin: 0;
  padding: 0;

  li {
    border-top: 1px solid ${theme.colors.line};
    display: grid;
    gap: 5px;
    padding-top: 10px;
  }

  a {
    font-weight: 800;
    overflow-wrap: anywhere;
  }

  small {
    color: ${theme.colors.muted};
  }
`;

const CommunityLink = styled(Link)`
  align-items: center;
  color: ${theme.colors.forest};
  display: inline-flex;
  font-weight: 900;
  gap: 7px;
  justify-self: start;
  min-height: 40px;
`;

export function ProfileCommunityActivity() {
  const [state, setState] = useState({ summary: null, activity: [], loading: true, error: false });

  useEffect(() => {
    let active = true;
    Promise.all([getMyCommunitySummary(), getMyCommunityActivity(5)])
      .then(([summary, activity]) => active && setState({ summary, activity, loading: false, error: false }))
      .catch(() => active && setState({ summary: null, activity: [], loading: false, error: true }));
    return () => {
      active = false;
    };
  }, []);

  if (state.loading) return <Panel role="status">Loading your Community activity...</Panel>;
  if (state.error) return <Panel role="alert">We could not load your Community activity.</Panel>;

  return (
    <Panel>
      <Stats>
        <div><dt><MessageCircle size={14} aria-hidden="true" /> Discussions</dt><dd>{state.summary.discussions}</dd></div>
        <div><dt><MessagesSquare size={14} aria-hidden="true" /> Replies</dt><dd>{state.summary.replies}</dd></div>
        <div><dt><Heart size={14} aria-hidden="true" /> Helpful received</dt><dd>{state.summary.helpfulReceived}</dd></div>
      </Stats>
      {state.activity.length === 0 ? (
        <div>
          <h3>Your Community activity will appear here</h3>
          <p>Ask a route question or share useful experience with other hikers.</p>
        </div>
      ) : (
        <List>
          {state.activity.map((item) => (
            <li key={`${item.activityType}-${item.contentId}`}>
              <Link to={`/community/discussions/${item.discussionId}`}>{item.title}</Link>
              <small>{item.activityType === 'discussion' ? 'Discussion' : 'Reply'} | {formatCommunityDate(item.createdAt)}</small>
            </li>
          ))}
        </List>
      )}
      <CommunityLink to="/community">Visit Community <ArrowRight size={17} aria-hidden="true" /></CommunityLink>
    </Panel>
  );
}
