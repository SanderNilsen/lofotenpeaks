import { Backpack, Compass, MapPinned, Plus, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import styled from 'styled-components';
import { CommunityDiscussionCard } from '../../components/community/forum/CommunityDiscussionCard.jsx';
import {
  Button,
  CommunityActions,
  CommunityCard,
  CommunityContent,
  CommunityHero,
  CommunityHeroInner,
  CommunityList,
  CommunityPageFrame,
  CommunitySection,
  CommunitySectionHeader,
  EmptyState,
  Field,
  PrimaryAction,
  SecondaryAction,
  StatusMessage,
} from '../../components/community/forum/CommunityUi.js';
import { Seo } from '../../components/common/Seo.jsx';
import {
  COMMUNITY_CATEGORIES,
  COMMUNITY_SORT_OPTIONS,
} from '../../lib/communityForum.js';
import { getCommunityCategories, getCommunityDiscussions } from '../../lib/supabase/communityApi.js';
import { getRemoteMountainGuides } from '../../lib/supabase/api.js';
import { theme } from '../../styles/theme.js';

const HeroActions = styled(CommunityActions)`
  margin-top: 4px;
`;

const CategoryGrid = styled.div`
  display: grid;
  gap: 14px;
  grid-template-columns: repeat(3, minmax(0, 1fr));

  @media (max-width: 820px) {
    grid-template-columns: 1fr;
  }
`;

const CategoryCard = styled(Link)`
  background: ${theme.colors.surface};
  border: 1px solid ${theme.colors.line};
  border-radius: ${theme.radii.medium};
  color: ${theme.colors.ink};
  display: grid;
  gap: 12px;
  min-height: 200px;
  padding: 24px;
  text-decoration: none;

  svg {
    color: ${theme.colors.forest};
  }

  h3,
  p {
    margin: 0;
  }

  h3 {
    font-size: 1.2rem;
  }

  p {
    color: ${theme.colors.muted};
    line-height: 1.55;
  }

  &:hover {
    border-color: #aaa79f;
    box-shadow: 0 8px 22px rgba(38, 40, 36, 0.08);
  }

  &:focus-visible {
    outline: 3px solid ${theme.colors.fjord};
    outline-offset: 3px;
  }
`;

const Filters = styled.form`
  align-items: end;
  background: ${theme.colors.surface};
  border: 1px solid ${theme.colors.line};
  border-radius: ${theme.radii.medium};
  display: grid;
  gap: 12px;
  grid-template-columns: minmax(155px, 0.8fr) minmax(180px, 1fr) minmax(150px, 0.75fr) minmax(240px, 1.35fr) auto;
  padding: 16px;

  @media (max-width: 1080px) {
    grid-template-columns: 1fr 1fr;
  }

  @media (max-width: 560px) {
    grid-template-columns: 1fr;
  }
`;

const GuidelineCard = styled(CommunityCard)`
  align-items: center;
  background: #edf3f1;
  display: flex;
  flex-wrap: wrap;
  gap: 16px 28px;
  justify-content: space-between;

  h2,
  p {
    margin: 0;
  }

  p {
    color: ${theme.colors.muted};
    line-height: 1.55;
    margin-top: 6px;
    max-width: 680px;
  }
`;

const categoryIcons = {
  'hikes-conditions': Compass,
  'gear-equipment': Backpack,
  'trip-planning': MapPinned,
};

export default function CommunityPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const categoryId = searchParams.get('category') ?? '';
  const mountainId = searchParams.get('hike') ?? '';
  const sort = searchParams.get('sort') ?? 'recent';
  const search = searchParams.get('q') ?? '';
  const [searchInput, setSearchInput] = useState(search);
  const [categories, setCategories] = useState(COMMUNITY_CATEGORIES);
  const [hikes, setHikes] = useState([]);
  const [discussions, setDiscussions] = useState([]);
  const [total, setTotal] = useState(0);
  const [limit, setLimit] = useState(12);
  const [status, setStatus] = useState({ type: 'loading', message: '' });

  useEffect(() => {
    let active = true;

    Promise.allSettled([getCommunityCategories(), getRemoteMountainGuides()]).then(([categoryResult, hikeResult]) => {
      if (!active) return;
      if (categoryResult.status === 'fulfilled' && categoryResult.value.length > 0) {
        setCategories(categoryResult.value.map((category) => ({
          id: category.id,
          name: category.name,
          description: category.description,
        })));
      }
      if (hikeResult.status === 'fulfilled') {
        setHikes(hikeResult.value.mountains);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  useEffect(() => {
    let active = true;
    setStatus({ type: 'loading', message: '' });

    getCommunityDiscussions({ categoryId, mountainId, sort, search, limit })
      .then((result) => {
        if (!active) return;
        setDiscussions(result.discussions);
        setTotal(result.total);
        setStatus({ type: 'success', message: '' });
      })
      .catch(() => {
        if (!active) return;
        setDiscussions([]);
        setTotal(0);
        setStatus({ type: 'error', message: 'We could not load Community discussions. Please try again.' });
      });

    return () => {
      active = false;
    };
  }, [categoryId, limit, mountainId, search, sort]);

  const createLink = useMemo(() => {
    const params = new URLSearchParams();
    if (categoryId) params.set('category', categoryId);
    if (mountainId) params.set('hike', mountainId);
    const query = params.toString();
    return `/community/new${query ? `?${query}` : ''}`;
  }, [categoryId, mountainId]);

  function updateParam(name, value) {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(name, value);
    else next.delete(name);
    setLimit(12);
    setSearchParams(next);
  }

  function submitSearch(event) {
    event.preventDefault();
    updateParam('q', searchInput.trim());
  }

  return (
    <CommunityPageFrame>
      <Seo
        title="Lofoten Community"
        description="Share hiking experiences, ask route questions, and plan Lofoten trips with other hikers."
        canonicalPath="/community"
      />
      <CommunityHero>
        <CommunityHeroInner>
          <div>
            <h1>Lofoten Community</h1>
          </div>
          <p>Share experiences, ask questions, and help others explore Lofoten.</p>
          <HeroActions>
            <PrimaryAction to={createLink}><Plus size={18} aria-hidden="true" /> Start a discussion</PrimaryAction>
            <SecondaryAction $onDark to="/community#discussions">Browse discussions</SecondaryAction>
          </HeroActions>
        </CommunityHeroInner>
      </CommunityHero>

      <CommunityContent>
        <CommunitySection aria-labelledby="community-categories-heading">
          <CommunitySectionHeader>
            <div>
              <h2 id="community-categories-heading">Choose a topic</h2>
              <p>Focused spaces for practical hiking knowledge and trip planning.</p>
            </div>
          </CommunitySectionHeader>
          <CategoryGrid>
            {categories.map((category) => {
              const Icon = categoryIcons[category.id] ?? Compass;
              return (
                <CategoryCard key={category.id} to={`/community?category=${category.id}#discussions`}>
                  <Icon size={25} aria-hidden="true" />
                  <h3>{category.name}</h3>
                  <p>{category.description}</p>
                </CategoryCard>
              );
            })}
          </CategoryGrid>
        </CommunitySection>

        <CommunitySection id="discussions" aria-labelledby="community-discussions-heading">
          <CommunitySectionHeader>
            <div>
              <h2 id="community-discussions-heading">Latest discussions</h2>
              <p>Questions and recent experiences shared by the Lofoten Peaks community.</p>
            </div>
            <PrimaryAction to={createLink}><Plus size={18} aria-hidden="true" /> Start a discussion</PrimaryAction>
          </CommunitySectionHeader>

          <Filters onSubmit={submitSearch}>
            <Field>
              <span>Category</span>
              <select value={categoryId} onChange={(event) => updateParam('category', event.target.value)}>
                <option value="">All categories</option>
                {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
              </select>
            </Field>
            <Field>
              <span>Related hike</span>
              <select value={mountainId} onChange={(event) => updateParam('hike', event.target.value)}>
                <option value="">All hikes</option>
                {hikes.map((hike) => <option key={hike.id} value={hike.id}>{hike.name}</option>)}
              </select>
            </Field>
            <Field>
              <span>Order</span>
              <select value={sort} onChange={(event) => updateParam('sort', event.target.value)}>
                {COMMUNITY_SORT_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </Field>
            <Field>
              <span>Search discussions</span>
              <input
                type="search"
                value={searchInput}
                placeholder="Route, conditions, equipment..."
                onChange={(event) => setSearchInput(event.target.value)}
              />
            </Field>
            <Button type="submit"><Search size={17} aria-hidden="true" /> Search</Button>
          </Filters>

          {status.type === 'loading' && <StatusMessage role="status">Loading discussions...</StatusMessage>}
          {status.type === 'error' && <StatusMessage $error role="alert">{status.message}</StatusMessage>}
          {status.type === 'success' && discussions.length === 0 && (
            <EmptyState>
              <h3>No discussions yet</h3>
              <p>Be the first to start a conversation about hiking in Lofoten.</p>
              <PrimaryAction to={createLink}>Start a discussion</PrimaryAction>
            </EmptyState>
          )}
          {discussions.length > 0 && (
            <CommunityList>
              {discussions.map((discussion) => (
                <CommunityDiscussionCard key={discussion.id} discussion={discussion} />
              ))}
            </CommunityList>
          )}
          {discussions.length < total && (
            <Button $secondary type="button" onClick={() => setLimit((current) => current + 12)}>
              Load more discussions
            </Button>
          )}
        </CommunitySection>

        <GuidelineCard>
          <div>
            <h2>Helpful, respectful, and relevant</h2>
            <p>Share honest experiences, respect other hikers, and report content that could put people at risk.</p>
          </div>
          <SecondaryAction to="/community/guidelines">Read Community Guidelines</SecondaryAction>
        </GuidelineCard>
      </CommunityContent>
    </CommunityPageFrame>
  );
}
