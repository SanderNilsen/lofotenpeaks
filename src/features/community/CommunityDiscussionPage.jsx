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
      setPageStatus({ type: 'error', message: 'We could not load this discussion. Please try again.' });
    }
  }, [discussionId, replyLimit]);

  useEffect(() => {
    loadDiscussion();
  }, [loadDiscussion]);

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
    });
    return () => {
      active = false;
    };
  }, []);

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
      setActionStatus({ type: 'error', message: getCommunityMutationError(error, fallbackMessage) });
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
      'Your reply has been published.',
      'We could not publish your reply. Please try again.',
    );
    if (saved) {
      setReplyBody('');
      setReplySubmitted(false);
    }
  }

  async function toggleHelpful(contentType, targetId) {
    if (!user) {
      setActionStatus({ type: 'error', message: 'Sign in to mark a contribution as helpful.' });
      return;
    }
    await runAction(
      () => toggleCommunityHelpful({ contentType, targetId }),
      'Your helpful selection has been updated.',
      'We could not update this selection. Please try again.',
    );
  }

  async function saveDiscussion(form) {
    const saved = await runAction(
      () => updateOwnCommunityDiscussion({ discussionId, ...form }),
      'Your discussion has been updated.',
      'We could not update this discussion. Please try again.',
    );
    if (saved) {
      setEditingDiscussion(false);
    }
  }

  async function saveReply(replyId) {
    const cleanBody = editingReplyBody.trim();
    if (cleanBody.length < COMMUNITY_LIMITS.replyMin || cleanBody.length > COMMUNITY_LIMITS.replyMax) {
      setActionStatus({ type: 'error', message: `Replies must be between ${COMMUNITY_LIMITS.replyMin} and ${COMMUNITY_LIMITS.replyMax} characters.` });
      return;
    }
    const saved = await runAction(
      () => updateOwnCommunityReply({ replyId, body: editingReplyBody }),
      'Your reply has been updated.',
      'We could not update this reply. Please try again.',
    );
    if (saved) {
      setEditingReplyId(null);
      setEditingReplyBody('');
    }
  }

  if (pageStatus.type === 'loading') {
    return <CommunityContent><StatusMessage role="status">Loading discussion...</StatusMessage></CommunityContent>;
  }

  if (pageStatus.type === 'error') {
    return <CommunityContent><StatusMessage $error role="alert">{pageStatus.message}</StatusMessage></CommunityContent>;
  }

  if (!discussion || pageStatus.type === 'missing') {
    return (
      <CommunityContent>
        <Seo title="Discussion unavailable" noIndex />
        <EmptyState>
          <h1>Discussion unavailable</h1>
          <p>This discussion may have been removed or is not available publicly.</p>
          <PrimaryAction to="/community">Browse Community</PrimaryAction>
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
        noIndex={discussion.status !== 'published' || Boolean(discussion.deletedAt)}
      />
      <CommunityContent>
        <Breadcrumb to="/community"><ArrowLeft size={17} aria-hidden="true" /> Back to Community</Breadcrumb>

        {discussion.categoryId === 'hikes-conditions' && (
          <SafetyContext>
            <strong>Community information</strong>
            Experiences shared here may reflect conditions at a specific time. Mountain conditions in Lofoten can change quickly, so check current weather, official information, and your own circumstances before heading out.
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
                  submitLabel="Save changes"
                />
                <Button $secondary type="button" onClick={() => setEditingDiscussion(false)}>Cancel editing</Button>
              </CommunityCard>
            ) : (
              <Post>
                <Category>{discussion.categoryName}</Category>
                <h1>{discussion.title}</h1>
                <AuthorLine>
                  <ProfileAvatar name={discussion.authorName} src={discussion.authorAvatarUrl} size="small" />
                  <strong>{discussion.authorName}</strong>
                  <span>{formatCommunityDate(discussion.createdAt, { includeTime: true })}</span>
                  {discussion.editedAt && <span>Edited</span>}
                </AuthorLine>
                {discussion.status !== 'published' && (
                  <StatusMessage>This discussion is currently {discussion.status.replace('_', ' ')} and is not publicly listed.</StatusMessage>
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
                    Helpful ({discussion.helpfulCount})
                  </HelpfulButton>
                  {user && !isOwner && (
                    <Button $secondary type="button" onClick={() => setReportTarget({ type: 'community_discussion', id: discussion.id })}>
                      <Flag size={17} aria-hidden="true" /> Report
                    </Button>
                  )}
                  {isOwner && !discussion.deletedAt && (
                    <>
                      <Button $secondary type="button" onClick={() => setEditingDiscussion(true)}><Edit3 size={17} aria-hidden="true" /> Edit</Button>
                      <Button
                        $danger
                        type="button"
                        onClick={() => window.confirm('Delete this discussion? Existing replies will remain available in the deleted thread.') && runAction(
                          () => deleteOwnCommunityDiscussion(discussion.id),
                          'Your discussion has been deleted.',
                          'We could not delete this discussion. Please try again.',
                        )}
                      ><Trash2 size={17} aria-hidden="true" /> Delete</Button>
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
                <h2>About {discussion.mountainName}</h2>
                <p>Read the Lofoten Peaks route information before using community experiences to plan your hike.</p>
                <SecondaryAction to={`/mountains/${discussion.mountainSlug}`}>View hike guide</SecondaryAction>
              </RelatedHike>
            ) : (
              <RelatedHike>
                <MessageCircle size={21} aria-hidden="true" />
                <h2>Community discussion</h2>
                <p>Shared by hikers. Conditions and individual experiences may change.</p>
              </RelatedHike>
            )}
          </aside>
        </DiscussionLayout>

        {discussion.status === 'published' && !discussion.deletedAt && (
          <CommunitySection aria-labelledby="community-replies-heading">
            <h2 id="community-replies-heading">Replies ({replyTotal})</h2>
            {replies.length === 0 ? (
              <EmptyState><h3>No replies yet</h3><p>Share a useful answer or recent experience.</p></EmptyState>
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
                          <span>{formatCommunityDate(reply.createdAt, { includeTime: true })}</span>
                          {reply.editedAt && <span>Edited</span>}
                        </AuthorLine>
                      </ReplyHeader>
                      {editingReplyId === reply.id ? (
                        <ReplyForm onSubmit={(event) => { event.preventDefault(); saveReply(reply.id); }}>
                          <Field>
                            <span>Edit reply</span>
                            <textarea maxLength={COMMUNITY_LIMITS.replyMax} value={editingReplyBody} onChange={(event) => setEditingReplyBody(event.target.value)} />
                          </Field>
                          <CommunityActions>
                            <Button type="submit">Save reply</Button>
                            <Button $secondary type="button" onClick={() => setEditingReplyId(null)}>Cancel</Button>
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
                            <Heart size={16} fill={reply.currentUserHelpful ? 'currentColor' : 'none'} aria-hidden="true" /> Helpful ({reply.helpfulCount})
                          </HelpfulButton>
                        )}
                        {user && !replyOwner && !reply.deletedAt && (
                          <Button $secondary type="button" onClick={() => setReportTarget({ type: 'community_reply', id: reply.id })}>
                            <Flag size={16} aria-hidden="true" /> Report
                          </Button>
                        )}
                        {replyOwner && !reply.deletedAt && (
                          <>
                            <Button $secondary type="button" onClick={() => { setEditingReplyId(reply.id); setEditingReplyBody(reply.body); }}>
                              <Edit3 size={16} aria-hidden="true" /> Edit
                            </Button>
                            <Button
                              $danger
                              type="button"
                              onClick={() => window.confirm('Delete this reply?') && runAction(
                                () => deleteOwnCommunityReply(reply.id),
                                'Your reply has been deleted.',
                                'We could not delete this reply. Please try again.',
                              )}
                            ><Trash2 size={16} aria-hidden="true" /> Delete</Button>
                          </>
                        )}
                      </CommunityActions>
                    </Reply>
                  );
                })}
              </CommunityList>
            )}
            {replies.length < replyTotal && (
              <Button $secondary type="button" onClick={() => setReplyLimit((current) => current + 30)}>Load more replies</Button>
            )}

            {user ? (
              <CommunityCard>
                <ReplyForm onSubmit={submitReply} noValidate>
                  <Field>
                    <span>Add a reply</span>
                    <textarea
                      value={replyBody}
                      maxLength={COMMUNITY_LIMITS.replyMax}
                      aria-invalid={replySubmitted && replyBody.trim().length < COMMUNITY_LIMITS.replyMin}
                      onChange={(event) => setReplyBody(event.target.value)}
                    />
                    <small>{replyBody.length} of {COMMUNITY_LIMITS.replyMax} characters</small>
                  </Field>
                  <Button type="submit" disabled={actionStatus.type === 'loading'}><Send size={17} aria-hidden="true" /> Publish reply</Button>
                </ReplyForm>
              </CommunityCard>
            ) : (
              <EmptyState>
                <h3>Join the discussion</h3>
                <p>Sign in with your Lofoten Peaks account to reply or mark contributions as helpful.</p>
                <PrimaryAction to="/account">Sign in</PrimaryAction>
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
