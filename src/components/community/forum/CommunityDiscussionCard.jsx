import { ArrowRight, Heart, MessageCircle, Mountain } from 'lucide-react';
import { Link } from 'react-router-dom';
import styled from 'styled-components';
import { formatCommunityDate, localizeCommunityCategory } from '../../../lib/communityForum.js';
import { getGuidePath } from '../../../lib/urlSafety.js';
import { useI18n } from '../../../i18n/I18nProvider.jsx';
import { theme } from '../../../styles/theme.js';
import { ProfileAvatar } from '../../profile/ProfileAvatar.jsx';
import { CommunityCard } from './CommunityUi.js';

const Card = styled(CommunityCard)`
  display: grid;
  gap: 14px;
  transition: border-color 140ms ease, box-shadow 140ms ease;

  &:focus-within,
  &:hover {
    border-color: #b5b2a9;
    box-shadow: 0 8px 22px rgba(38, 40, 36, 0.08);
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const Topline = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 8px 12px;
`;

const Category = styled.span`
  background: #e8f0ed;
  border-radius: ${theme.radii.small};
  color: ${theme.colors.forest};
  font-size: 0.78rem;
  font-weight: 900;
  padding: 5px 7px;
`;

const DateText = styled.span`
  color: ${theme.colors.muted};
  font-size: 0.84rem;
`;

const Title = styled.h3`
  font-size: 1.2rem;
  line-height: 1.25;
  margin: 0;
  overflow-wrap: anywhere;

  a {
    text-decoration: none;
  }

  a:hover {
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  a:focus-visible {
    border-radius: ${theme.radii.small};
    outline: 3px solid ${theme.colors.fjord};
    outline-offset: 3px;
  }
`;

const Excerpt = styled.p`
  color: ${theme.colors.muted};
  display: -webkit-box;
  line-height: 1.55;
  margin: 0;
  overflow: hidden;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
`;

const Meta = styled.div`
  align-items: center;
  color: ${theme.colors.muted};
  display: flex;
  flex-wrap: wrap;
  font-size: 0.84rem;
  gap: 9px 15px;

  > span,
  > a {
    align-items: center;
    display: inline-flex;
    gap: 6px;
  }

  a {
    color: ${theme.colors.forest};
    font-weight: 800;
  }
`;

const Author = styled.span`
  align-items: center;
  color: ${theme.colors.ink};
  display: inline-flex;
  font-weight: 800;
  gap: 7px;
`;

const ReadLink = styled(Link)`
  align-items: center;
  color: ${theme.colors.forest};
  display: inline-flex;
  font-weight: 900;
  gap: 7px;
  justify-self: start;
  min-height: 40px;
  text-decoration: none;

  &:hover {
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  &:focus-visible {
    border-radius: ${theme.radii.small};
    outline: 3px solid ${theme.colors.fjord};
    outline-offset: 2px;
  }
`;

export function CommunityDiscussionCard({ discussion, compact = false }) {
  const { localeTag, t } = useI18n();
  const category = localizeCommunityCategory({ id: discussion.categoryId, name: discussion.categoryName }, t);
  const replyLabel = t(discussion.replyCount === 1 ? 'community.card.replyOne' : 'community.card.replyMany', {
    count: discussion.replyCount,
  });

  return (
    <Card>
      <Topline>
        <Category>{category.name}</Category>
        <DateText>{formatCommunityDate(discussion.lastActivityAt ?? discussion.createdAt, localeTag)}</DateText>
      </Topline>
      <Title>
        <Link to={`/community/discussions/${discussion.id}`}>{discussion.title}</Link>
      </Title>
      {!compact && <Excerpt>{discussion.bodyExcerpt || discussion.body}</Excerpt>}
      <Meta>
        <Author>
          <ProfileAvatar
            name={discussion.authorName}
            src={discussion.authorAvatarUrl}
            size="small"
          />
          {discussion.authorName}
        </Author>
        <span><MessageCircle size={15} aria-hidden="true" /> {replyLabel}</span>
        <span><Heart size={15} aria-hidden="true" /> {t('community.card.helpful', { count: discussion.helpfulCount })}</span>
        {discussion.mountainSlug && (
          <Link to={getGuidePath(discussion.mountainSlug)}>
            <Mountain size={15} aria-hidden="true" /> {discussion.mountainName}
          </Link>
        )}
      </Meta>
      {!compact && (
        <ReadLink to={`/community/discussions/${discussion.id}`}>
          {t('community.card.open')} <ArrowRight size={16} aria-hidden="true" />
        </ReadLink>
      )}
    </Card>
  );
}
