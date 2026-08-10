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
import { useI18n } from '../../i18n/I18nProvider.jsx';

export default function CommunityNewPage() {
  const { locale, t } = useI18n();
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
    Promise.allSettled([getCommunityCategories(), getRemoteMountainGuides(locale)]).then(([categoryResult, hikeResult]) => {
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
  }, [locale]);

  if (authLoading) {
    return <CommunityContent><StatusMessage role="status">{t('community.new.checking')}</StatusMessage></CommunityContent>;
  }

  if (!user) {
    return (
      <CommunityPageFrame>
        <Seo title={t('community.new.seoTitle')} noIndex />
        <CommunityContent>
          <CommunitySection>
            <CommunitySectionHeader>
              <div>
                <h1>{t('community.new.signInTitle')}</h1>
                <p>{t('community.new.signInText')}</p>
              </div>
            </CommunitySectionHeader>
            <CommunityCard>
              <PrimaryAction to="/account">{t('community.new.signInAction')}</PrimaryAction>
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
        message: getCommunityMutationError(error, t('community.new.error'), t),
      });
    }
  }

  if (loadingOptions) {
    return <CommunityContent><StatusMessage role="status">{t('community.new.preparing')}</StatusMessage></CommunityContent>;
  }

  return (
    <CommunityPageFrame>
      <Seo title={t('community.new.seoTitle')} description={t('community.new.seoDescription')} noIndex />
      <CommunityContent>
        <CommunitySection aria-labelledby="new-discussion-heading">
          <CommunitySectionHeader>
            <div>
              <h1 id="new-discussion-heading">{t('community.new.title')}</h1>
              <p>{t('community.new.intro')}</p>
            </div>
            <SecondaryAction to="/community"><ArrowLeft size={17} aria-hidden="true" /> {t('community.new.back')}</SecondaryAction>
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
