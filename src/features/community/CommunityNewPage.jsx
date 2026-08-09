import { ArrowLeft } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CommunityComposer } from '../../components/community/forum/CommunityComposer.jsx';
import {
  CommunityCard,
  CommunityContent,
  CommunityPageFrame,
  CommunitySection,
  CommunitySectionHeader,
  PrimaryAction,
  SecondaryAction,
  StatusMessage,
} from '../../components/community/forum/CommunityUi.js';
import { Seo } from '../../components/common/Seo.jsx';
import { useAuth } from '../auth/AuthProvider.jsx';
import { COMMUNITY_CATEGORIES, getCommunityMutationError } from '../../lib/communityForum.js';
import { createCommunityDiscussion, getCommunityCategories } from '../../lib/supabase/communityApi.js';
import { getRemoteMountainGuides } from '../../lib/supabase/api.js';

export default function CommunityNewPage() {
  const { isLoading: authLoading, user } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [categories, setCategories] = useState(COMMUNITY_CATEGORIES);
  const [hikes, setHikes] = useState([]);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [status, setStatus] = useState({ type: 'idle', message: '' });
  const initialValues = useMemo(() => ({
    categoryId: searchParams.get('category') ?? COMMUNITY_CATEGORIES[0].id,
    mountainId: searchParams.get('hike') ?? '',
  }), [searchParams]);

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
      if (hikeResult.status === 'fulfilled') setHikes(hikeResult.value.mountains);
      setLoadingOptions(false);
    });
    return () => {
      active = false;
    };
  }, []);

  if (authLoading) {
    return <CommunityContent><StatusMessage role="status">Checking your account...</StatusMessage></CommunityContent>;
  }

  if (!user) {
    return (
      <CommunityPageFrame>
        <Seo title="Start a Community discussion" noIndex />
        <CommunityContent>
          <CommunitySection>
            <CommunitySectionHeader>
              <div>
                <h1>Sign in to start a discussion</h1>
                <p>Anyone can browse Community. A Lofoten Peaks account is required to publish or reply.</p>
              </div>
            </CommunitySectionHeader>
            <CommunityCard>
              <PrimaryAction to="/account">Sign in or create an account</PrimaryAction>
            </CommunityCard>
          </CommunitySection>
        </CommunityContent>
      </CommunityPageFrame>
    );
  }

  async function submit(form) {
    setStatus({ type: 'loading', message: '' });
    try {
      const discussionId = await createCommunityDiscussion(form);
      navigate(`/community/discussions/${discussionId}`);
    } catch (error) {
      setStatus({
        type: 'error',
        message: getCommunityMutationError(error, 'We could not publish this discussion. Please try again.'),
      });
    }
  }

  if (loadingOptions) {
    return <CommunityContent><StatusMessage role="status">Preparing the discussion form...</StatusMessage></CommunityContent>;
  }

  return (
    <CommunityPageFrame>
      <Seo title="Start a Community discussion" description="Ask a question or share a hiking experience with the Lofoten Peaks community." noIndex />
      <CommunityContent>
        <CommunitySection aria-labelledby="new-discussion-heading">
          <CommunitySectionHeader>
            <div>
              <h1 id="new-discussion-heading">Start a discussion</h1>
              <p>Ask a practical question or share useful experience from hiking in Lofoten.</p>
            </div>
            <SecondaryAction to="/community"><ArrowLeft size={17} aria-hidden="true" /> Back to Community</SecondaryAction>
          </CommunitySectionHeader>
          <CommunityCard>
            <CommunityComposer
              categories={categories}
              hikes={hikes}
              initialValues={initialValues}
              onSubmit={submit}
              status={status}
            />
          </CommunityCard>
        </CommunitySection>
      </CommunityContent>
    </CommunityPageFrame>
  );
}
