import {
  ArrowLeft,
  Edit3,
  Flag,
  Heart,
  MessageCircle,
  Mountain,
  Send,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import styled from 'styled-components';
import { CommunityComposer } from '../../components/community/forum/CommunityComposer.jsx';
import { CommunityReportDialog } from '../../components/community/forum/CommunityReportDialog.jsx';
import {
  Button,
  CommunityActions,
  CommunityCard,
  CommunityContent,
  CommunityList,
  CommunityPageFrame,
  CommunitySection,
  EmptyState,
  Field,
  PrimaryAction,
  SecondaryAction,
  StatusMessage,
} from '../../components/community/forum/CommunityUi.js';
import { ProfileAvatar } from '../../components/profile/ProfileAvatar.jsx';
import { Seo } from '../../components/common/Seo.jsx';
import { useAuth } from '../auth/AuthProvider.jsx';
import {
  COMMUNITY_CATEGORIES,
  COMMUNITY_LIMITS,
  formatCommunityDate,
  getCommunityMutationError,
  localizeCommunityCategory,
} from '../../lib/communityForum.js';
import {
  createCommunityReply,
  deleteOwnCommunityDiscussion,
  deleteOwnCommunityReply,
  getCommunityCategories,
  getCommunityDiscussion,
  getCommunityReplies,
  toggleCommunityHelpful,
  updateOwnCommunityDiscussion,
  updateOwnCommunityReply,
} from '../../lib/supabase/communityApi.js';
import { getRemoteMountainGuides } from '../../lib/supabase/api.js';
import { getGuidePath } from '../../lib/urlSafety.js';
import { useI18n } from '../../i18n/I18nProvider.jsx';
import { theme } from '../../styles/theme.js';

const Breadcrumb = styled(Link)`
  align-items: center;
  color: ${theme.colors.forest};
  display: inline-flex;
  font-weight: 800;
  gap: 7px;
  justify-self: start;
  min-height: 40px;

  &:focus-visible {
    border-radius: ${theme.radii.small};
    outline: 3px solid ${theme.colors.fjord};
    outline-offset: 2px;
  }
`;

const DiscussionLayout = styled.div`
  display: grid;
  gap: 22px;
  grid-template-columns: minmax(0, 1fr) 280px;

  @media (max-width: 850px) {
    grid-template-columns: 1fr;
  }
`;

const Post = styled(CommunityCard)`
  display: grid;
  gap: 18px;

  h1 {
    font-size: clamp(1.8rem, 5vw, 3.1rem);
    line-height: 1.08;
    margin: 0;
    overflow-wrap: anywhere;
  }
`;

const Category = styled.span`
  background: #e8f0ed;
  border-radius: ${theme.radii.small};
  color: ${theme.colors.forest};
  font-size: 0.78rem;
  font-weight: 900;
  justify-self: start;
  padding: 5px 7px;
`;

const AuthorLine = styled.div`
  align-items: center;
  color: ${theme.colors.muted};
  display: flex;
  flex-wrap: wrap;
  font-size: 0.88rem;
  gap: 8px 12px;

  strong {
    color: ${theme.colors.ink};
  }
`;

const Body = styled.div`
  font-size: 1rem;
  line-height: 1.72;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
`;

const RelatedHike = styled(CommunityCard)`
  align-content: start;
  display: grid;
  gap: 10px;

  h2,
  p {
    margin: 0;
  }

  h2 {
    font-size: 1.05rem;
  }

  p {
    color: ${theme.colors.muted};
    line-height: 1.5;
  }
`;

const SafetyContext = styled.aside`
  background: #edf3f6;
  border-left: 3px solid ${theme.colors.fjord};
  color: ${theme.colors.ink};
  line-height: 1.55;
  padding: 13px 15px;

  strong {
    display: block;
    margin-bottom: 3px;
  }
`;

const Reply = styled(CommunityCard)`
  display: grid;
  gap: 14px;
`;

const ReplyHeader = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 8px 12px;
  justify-content: space-between;
`;

const ReplyForm = styled.form`
  display: grid;
  gap: 12px;
`;

const HelpfulButton = styled(Button)`
  &[aria-pressed='true'] {
    background: #e8f0ed;
    border-color: #bdd7cd;
    color: ${theme.colors.forest};
  }
`;

export default function CommunityDiscussionPage() {
  const { locale, localeTag, t } = useI18n();
  const { discussionId } = useParams();
  const { user } = useAuth();
  const [discussion, setDiscussion] = useState(null);
  const [replies, setReplies] = useState([]);
  const [replyTotal, setReplyTotal] = useState(0);
  const [replyLimit, setReplyLimit] = useState(30);
  const [pageStatus, setPageStatus] = useState({ type: 'loading', message: '' });
  const [actionStatus, setActionStatus] = useState({ type: 'idle', message: '' });
  const [replyBody, setReplyBody] = useState('');
  const [replySubmitted, setReplySubmitted] = useState(false);
  const [editingDiscussion, setEditingDiscussion] = useState(false);
  const [editingReplyId, setEditingReplyId] = useState(null);
  const [editingReplyBody, setEditingReplyBody] = useState('');
  const [reportTarget, setReportTarget] = useState(null);
  const [categories, setCategories] = useState(COMMUNITY_CATEGORIES);
  const [hikes, setHikes] = useState([]);

  const loadDiscussion = useCallback(async () => {
    setPageStatus({ type: 'loading', message: '' });
    try {
      const nextDiscussion = await getCommunityDiscussion(discussionId);
      if (!nextDiscussion) {
        setDiscussion(null);
        setReplies([]);
        setPageStatus({ type: 'missing', message: '' });
        return;
      }
      setDiscussion(nextDiscussion);
      if (nextDiscussion.status === 'published') {
        const replyResult = await getCommunityReplies(discussionId, { limit: replyLimit });
        setReplies(replyResult.replies);
        setReplyTotal(replyResult.total);
      } else {
        setReplies([]);
        setReplyTotal(0);
      }
      setPageStatus({ type: 'success', message: '' });
    } catch {
      setPageStatus({ type: 'error', message: t('community.discussion.loadError') });
    }
  }, [discussionId, replyLimit, t]);

  useEffect(() => {
    loadDiscussion();
  }, [loadDiscussion]);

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
    });
    return () => {
      active = false;
    };
  }, [locale]);

  const isOwner = Boolean(user && discussion?.isOwner);
  const canonicalPath = `/community/discussions/${discussionId}`;
  const reportClose = useCallback(() => setReportTarget(null), []);
  const editInitialValues = useMemo(() => discussion ? {
    categoryId: discussion.categoryId,
    title: discussion.title,
    body: discussion.body,
    mountainId: discussion.mountainId ?? '',
  } : null, [discussion]);

  async function runAction(action, successMessage, fallbackMessage) {
    setActionStatus({ type: 'loading', message: '' });
    try {
      await action();
      setActionStatus({ type: 'success', message: successMessage });
      await loadDiscussion();
      return true;
    } catch (error) {
      setActionStatus({ type: 'error', message: getCommunityMutationError(error, fallbackMessage, t) });
      return false;
    }
  }

  async function submitReply(event) {
    event.preventDefault();
    setReplySubmitted(true);
    const cleanBody = replyBody.trim();
    if (cleanBody.length < COMMUNITY_LIMITS.replyMin || cleanBody.length > COMMUNITY_LIMITS.replyMax) return;

    const saved = await runAction(
      () => createCommunityReply({ discussionId, body: replyBody }),
      t('community.discussion.replyPublished'),
      t('community.discussion.replyPublishError'),
    );
    if (saved) {
      setReplyBody('');
      setReplySubmitted(false);
    }
  }

  async function toggleHelpful(contentType, targetId) {
    if (!user) {
      setActionStatus({ type: 'error', message: t('community.discussion.signInHelpful') });
      return;
    }
    await runAction(
      () => toggleCommunityHelpful({ contentType, targetId }),
      t('community.discussion.helpfulUpdated'),
      t('community.discussion.helpfulError'),
    );
  }

  async function saveDiscussion(form) {
    const saved = await runAction(
      () => updateOwnCommunityDiscussion({ discussionId, ...form }),
      t('community.discussion.updated'),
      t('community.discussion.updateError'),
    );
    if (saved) {
      setEditingDiscussion(false);
    }
  }

  async function saveReply(replyId) {
    const cleanBody = editingReplyBody.trim();
    if (cleanBody.length < COMMUNITY_LIMITS.replyMin || cleanBody.length > COMMUNITY_LIMITS.replyMax) {
      setActionStatus({
        type: 'error',
        message: t('community.discussion.replyLengthError', {
          minimum: COMMUNITY_LIMITS.replyMin,
          maximum: COMMUNITY_LIMITS.replyMax,
        }),
      });
      return;
    }
    const saved = await runAction(
      () => updateOwnCommunityReply({ replyId, body: editingReplyBody }),
      t('community.discussion.replyUpdated'),
      t('community.discussion.replyUpdateError'),
    );
    if (saved) {
      setEditingReplyId(null);
      setEditingReplyBody('');
    }
  }

  if (pageStatus.type === 'loading') {
    return <CommunityContent><StatusMessage role="status">{t('community.discussion.loading')}</StatusMessage></CommunityContent>;
  }

  if (pageStatus.type === 'error') {
    return <CommunityContent><StatusMessage $error role="alert">{pageStatus.message}</StatusMessage></CommunityContent>;
  }

  if (!discussion || pageStatus.type === 'missing') {
    return (
      <CommunityContent>
        <Seo title={t('community.discussion.unavailable')} noIndex />
        <EmptyState>
          <h1>{t('community.discussion.unavailable')}</h1>
          <p>{t('community.discussion.unavailableText')}</p>
          <PrimaryAction to="/community">{t('community.browse')}</PrimaryAction>
        </EmptyState>
      </CommunityContent>
    );
  }

  return (
    <CommunityPageFrame>
      <Seo
        title={discussion.title}
        description={(discussion.body ?? '').slice(0, 155)}
        canonicalPath={canonicalPath}
        type="article"
        sharedAcrossLocales
        noIndex={discussion.status !== 'published' || Boolean(discussion.deletedAt)}
      />
      <CommunityContent>
        <Breadcrumb to="/community"><ArrowLeft size={17} aria-hidden="true" /> {t('community.discussion.back')}</Breadcrumb>

        {discussion.categoryId === 'hikes-conditions' && (
          <SafetyContext>
            <strong>{t('community.discussion.information')}</strong>
            {t('community.discussion.informationText')}
          </SafetyContext>
        )}

        <DiscussionLayout>
          <div>
            {editingDiscussion ? (
              <CommunityCard>
                <CommunityComposer
                  key={discussion.updatedAt}
                  categories={categories}
                  hikes={hikes}
                  initialValues={editInitialValues}
                  onSubmit={saveDiscussion}
                  status={actionStatus}
                  submitLabel={t('community.discussion.saveChanges')}
                />
                <Button $secondary type="button" onClick={() => setEditingDiscussion(false)}>{t('community.discussion.cancelEditing')}</Button>
              </CommunityCard>
            ) : (
              <Post>
                <Category>{localizeCommunityCategory({ id: discussion.categoryId, name: discussion.categoryName }, t).name}</Category>
                <h1>{discussion.title}</h1>
                <AuthorLine>
                  <ProfileAvatar name={discussion.authorName} src={discussion.authorAvatarUrl} size="small" />
                  <strong>{discussion.authorName}</strong>
                  <span>{formatCommunityDate(discussion.createdAt, localeTag, { includeTime: true })}</span>
                  {discussion.editedAt && <span>{t('community.discussion.edited')}</span>}
                </AuthorLine>
                {discussion.status !== 'published' && (
                  <StatusMessage>{t('community.discussion.status', { status: discussion.status.replace('_', ' ') })}</StatusMessage>
                )}
                <Body>{discussion.body}</Body>
                <CommunityActions>
                  <HelpfulButton
                    $secondary
                    type="button"
                    aria-pressed={discussion.currentUserHelpful}
                    onClick={() => toggleHelpful('community_discussion', discussion.id)}
                  >
                    <Heart size={17} fill={discussion.currentUserHelpful ? 'currentColor' : 'none'} aria-hidden="true" />
                    {t('community.discussion.helpful', { count: discussion.helpfulCount })}
                  </HelpfulButton>
                  {user && !isOwner && (
                    <Button $secondary type="button" onClick={() => setReportTarget({ type: 'community_discussion', id: discussion.id })}>
                      <Flag size={17} aria-hidden="true" /> {t('community.discussion.report')}
                    </Button>
                  )}
                  {isOwner && !discussion.deletedAt && (
                    <>
                      <Button $secondary type="button" onClick={() => setEditingDiscussion(true)}><Edit3 size={17} aria-hidden="true" /> {t('community.discussion.edit')}</Button>
                      <Button
                        $danger
                        type="button"
                        onClick={() => window.confirm(t('community.discussion.deleteConfirm')) && runAction(
                          () => deleteOwnCommunityDiscussion(discussion.id),
                          t('community.discussion.deleted'),
                          t('community.discussion.deleteError'),
                        )}
                      ><Trash2 size={17} aria-hidden="true" /> {t('community.discussion.delete')}</Button>
                    </>
                  )}
                </CommunityActions>
              </Post>
            )}

            {actionStatus.message && !editingDiscussion && (
              <StatusMessage $error={actionStatus.type === 'error'} role={actionStatus.type === 'error' ? 'alert' : 'status'}>
                {actionStatus.message}
              </StatusMessage>
            )}
          </div>

          <aside>
            {discussion.mountainSlug ? (
              <RelatedHike>
                <Mountain size={21} aria-hidden="true" />
                <h2>{t('community.discussion.aboutHike', { name: discussion.mountainName })}</h2>
                <p>{t('community.discussion.aboutHikeText')}</p>
                <SecondaryAction to={getGuidePath(discussion.mountainSlug)}>{t('community.discussion.viewGuide')}</SecondaryAction>
              </RelatedHike>
            ) : (
              <RelatedHike>
                <MessageCircle size={21} aria-hidden="true" />
                <h2>{t('community.discussion.contextTitle')}</h2>
                <p>{t('community.discussion.contextText')}</p>
              </RelatedHike>
            )}
          </aside>
        </DiscussionLayout>

        {discussion.status === 'published' && !discussion.deletedAt && (
          <CommunitySection aria-labelledby="community-replies-heading">
            <h2 id="community-replies-heading">{t('community.discussion.replies', { count: replyTotal })}</h2>
            {replies.length === 0 ? (
              <EmptyState><h3>{t('community.discussion.noReplies')}</h3><p>{t('community.discussion.noRepliesText')}</p></EmptyState>
            ) : (
              <CommunityList>
                {replies.map((reply) => {
                  const replyOwner = Boolean(user && reply.isOwner);
                  return (
                    <Reply key={reply.id}>
                      <ReplyHeader>
                        <AuthorLine>
                          <ProfileAvatar name={reply.authorName} src={reply.authorAvatarUrl} size="small" />
                          <strong>{reply.authorName}</strong>
                          <span>{formatCommunityDate(reply.createdAt, localeTag, { includeTime: true })}</span>
                          {reply.editedAt && <span>{t('community.discussion.edited')}</span>}
                        </AuthorLine>
                      </ReplyHeader>
                      {editingReplyId === reply.id ? (
                        <ReplyForm onSubmit={(event) => { event.preventDefault(); saveReply(reply.id); }}>
                          <Field>
                            <span>{t('community.discussion.editReply')}</span>
                            <textarea maxLength={COMMUNITY_LIMITS.replyMax} value={editingReplyBody} onChange={(event) => setEditingReplyBody(event.target.value)} />
                          </Field>
                          <CommunityActions>
                            <Button type="submit">{t('community.discussion.saveReply')}</Button>
                            <Button $secondary type="button" onClick={() => setEditingReplyId(null)}>{t('community.discussion.cancel')}</Button>
                          </CommunityActions>
                        </ReplyForm>
                      ) : (
                        <Body>{reply.body}</Body>
                      )}
                      <CommunityActions>
                        {!reply.deletedAt && (
                          <HelpfulButton
                            $secondary
                            type="button"
                            aria-pressed={reply.currentUserHelpful}
                            onClick={() => toggleHelpful('community_reply', reply.id)}
                          >
                            <Heart size={16} fill={reply.currentUserHelpful ? 'currentColor' : 'none'} aria-hidden="true" /> {t('community.discussion.helpful', { count: reply.helpfulCount })}
                          </HelpfulButton>
                        )}
                        {user && !replyOwner && !reply.deletedAt && (
                          <Button $secondary type="button" onClick={() => setReportTarget({ type: 'community_reply', id: reply.id })}>
                            <Flag size={16} aria-hidden="true" /> {t('community.discussion.report')}
                          </Button>
                        )}
                        {replyOwner && !reply.deletedAt && (
                          <>
                            <Button $secondary type="button" onClick={() => { setEditingReplyId(reply.id); setEditingReplyBody(reply.body); }}>
                              <Edit3 size={16} aria-hidden="true" /> {t('community.discussion.edit')}
                            </Button>
                            <Button
                              $danger
                              type="button"
                              onClick={() => window.confirm(t('community.discussion.deleteReplyConfirm')) && runAction(
                                () => deleteOwnCommunityReply(reply.id),
                                t('community.discussion.replyDeleted'),
                                t('community.discussion.replyDeleteError'),
                              )}
                            ><Trash2 size={16} aria-hidden="true" /> {t('community.discussion.delete')}</Button>
                          </>
                        )}
                      </CommunityActions>
                    </Reply>
                  );
                })}
              </CommunityList>
            )}
            {replies.length < replyTotal && (
              <Button $secondary type="button" onClick={() => setReplyLimit((current) => current + 30)}>{t('community.discussion.loadMoreReplies')}</Button>
            )}

            {user ? (
              <CommunityCard>
                <ReplyForm onSubmit={submitReply} noValidate>
                  <Field>
                    <span>{t('community.discussion.addReply')}</span>
                    <textarea
                      value={replyBody}
                      maxLength={COMMUNITY_LIMITS.replyMax}
                      aria-invalid={replySubmitted && replyBody.trim().length < COMMUNITY_LIMITS.replyMin}
                      onChange={(event) => setReplyBody(event.target.value)}
                    />
                    <small>{t('community.composer.characters', { current: replyBody.length, maximum: COMMUNITY_LIMITS.replyMax })}</small>
                  </Field>
                  <Button type="submit" disabled={actionStatus.type === 'loading'}><Send size={17} aria-hidden="true" /> {t('community.discussion.publishReply')}</Button>
                </ReplyForm>
              </CommunityCard>
            ) : (
              <EmptyState>
                <h3>{t('community.discussion.join')}</h3>
                <p>{t('community.discussion.joinText')}</p>
                <PrimaryAction to="/account">{t('community.discussion.signIn')}</PrimaryAction>
              </EmptyState>
            )}
          </CommunitySection>
        )}
      </CommunityContent>

      <CommunityReportDialog
        contentType={reportTarget?.type}
        targetId={reportTarget?.id}
        isOpen={Boolean(reportTarget)}
        onClose={reportClose}
      />
    </CommunityPageFrame>
  );
}
