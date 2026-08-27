import { requireSupabaseClient } from './client.js';
import { isSafeGuideSlug } from '../urlSafety.js';

function mapDiscussion(row) {
  return {
    id: row.id,
    title: row.title,
    body: row.body ?? '',
    bodyExcerpt: row.body_excerpt ?? '',
    categoryId: row.category_id,
    categoryName: row.category_name,
    mountainId: row.mountain_id,
    mountainName: row.mountain_name,
    mountainSlug: isSafeGuideSlug(row.mountain_slug) ? row.mountain_slug : null,
    isOwner: Boolean(row.is_owner),
    authorName: row.author_name || 'Hiker',
    authorAvatarUrl: row.author_avatar_url,
    status: row.status ?? 'published',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    editedAt: row.edited_at,
    deletedAt: row.deleted_at,
    lastActivityAt: row.last_activity_at,
    replyCount: Number(row.reply_count ?? 0),
    helpfulCount: Number(row.helpful_count ?? 0),
    currentUserHelpful: Boolean(row.current_user_helpful),
    totalCount: Number(row.total_count ?? 0),
  };
}

function mapReply(row) {
  return {
    id: row.id,
    discussionId: row.discussion_id,
    body: row.body,
    isOwner: Boolean(row.is_owner),
    authorName: row.author_name || 'Hiker',
    authorAvatarUrl: row.author_avatar_url,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    editedAt: row.edited_at,
    deletedAt: row.deleted_at,
    helpfulCount: Number(row.helpful_count ?? 0),
    currentUserHelpful: Boolean(row.current_user_helpful),
    totalCount: Number(row.total_count ?? 0),
  };
}

export async function getCommunityCategories() {
  const client = requireSupabaseClient();
  const { data, error } = await client
    .from('community_categories')
    .select('id, name, description, sort_order')
    .eq('active', true)
    .order('sort_order');

  if (error) {
    throw error;
  }

  return data ?? [];
}

export async function getCommunityDiscussions({
  categoryId = null,
  mountainId = null,
  sort = 'recent',
  search = '',
  limit = 20,
  offset = 0,
} = {}) {
  const client = requireSupabaseClient();
  const { data, error } = await client.rpc('get_community_discussions', {
    p_category_id: categoryId || null,
    p_mountain_id: mountainId || null,
    p_sort: sort,
    p_search: search.trim() || null,
    p_limit: limit,
    p_offset: offset,
  });

  if (error) {
    throw error;
  }

  const discussions = (data ?? []).map(mapDiscussion);
  return { discussions, total: discussions[0]?.totalCount ?? 0 };
}

export async function getCommunityDiscussion(discussionId) {
  const client = requireSupabaseClient();
  const { data, error } = await client.rpc('get_community_discussion', {
    p_discussion_id: discussionId,
  });

  if (error) {
    throw error;
  }

  return data?.[0] ? mapDiscussion(data[0]) : null;
}

export async function getCommunityReplies(discussionId, { limit = 50, offset = 0 } = {}) {
  const client = requireSupabaseClient();
  const { data, error } = await client.rpc('get_community_replies', {
    p_discussion_id: discussionId,
    p_limit: limit,
    p_offset: offset,
  });

  if (error) {
    throw error;
  }

  const replies = (data ?? []).map(mapReply);
  return { replies, total: replies[0]?.totalCount ?? 0 };
}

export async function createCommunityDiscussion({ categoryId, title, body, mountainId }) {
  const client = requireSupabaseClient();
  const { data, error } = await client.rpc('create_community_discussion', {
    p_category_id: categoryId,
    p_title: title.trim(),
    p_body: body.trim(),
    p_mountain_id: mountainId || null,
  });

  if (error) {
    throw error;
  }

  return data;
}

export async function updateOwnCommunityDiscussion({ discussionId, categoryId, title, body, mountainId }) {
  const client = requireSupabaseClient();
  const { error } = await client.rpc('update_own_community_discussion', {
    p_discussion_id: discussionId,
    p_category_id: categoryId,
    p_title: title.trim(),
    p_body: body.trim(),
    p_mountain_id: mountainId || null,
  });

  if (error) {
    throw error;
  }
}

export async function deleteOwnCommunityDiscussion(discussionId) {
  const client = requireSupabaseClient();
  const { error } = await client.rpc('delete_own_community_discussion', {
    p_discussion_id: discussionId,
  });

  if (error) {
    throw error;
  }
}

export async function createCommunityReply({ discussionId, body }) {
  const client = requireSupabaseClient();
  const { data, error } = await client.rpc('create_community_reply', {
    p_discussion_id: discussionId,
    p_body: body.trim(),
  });

  if (error) {
    throw error;
  }

  return data;
}

export async function updateOwnCommunityReply({ replyId, body }) {
  const client = requireSupabaseClient();
  const { error } = await client.rpc('update_own_community_reply', {
    p_reply_id: replyId,
    p_body: body.trim(),
  });

  if (error) {
    throw error;
  }
}

export async function deleteOwnCommunityReply(replyId) {
  const client = requireSupabaseClient();
  const { error } = await client.rpc('delete_own_community_reply', {
    p_reply_id: replyId,
  });

  if (error) {
    throw error;
  }
}

export async function toggleCommunityHelpful({ contentType, targetId }) {
  const client = requireSupabaseClient();
  const { data, error } = await client.rpc('toggle_community_helpful', {
    p_content_type: contentType,
    p_target_id: targetId,
  });

  if (error) {
    throw error;
  }

  return Boolean(data);
}

export async function getMyCommunityActivity(limit = 10) {
  const client = requireSupabaseClient();
  const { data, error } = await client.rpc('get_my_community_activity', { p_limit: limit });

  if (error) {
    throw error;
  }

  return (data ?? []).map((activity) => ({
    activityType: activity.activity_type,
    contentId: activity.content_id,
    discussionId: activity.discussion_id,
    title: activity.title,
    bodyExcerpt: activity.body_excerpt,
    status: activity.content_status,
    createdAt: activity.created_at,
  }));
}

export async function getMyCommunitySummary() {
  const client = requireSupabaseClient();
  const { data, error } = await client.rpc('get_my_community_summary');

  if (error) {
    throw error;
  }

  return {
    discussions: Number(data?.discussions ?? 0),
    replies: Number(data?.replies ?? 0),
    helpfulReceived: Number(data?.helpfulReceived ?? 0),
  };
}

export async function getAdminCommunityReports() {
  const client = requireSupabaseClient();
  const { data, error } = await client.rpc('get_admin_community_reports');

  if (error) {
    throw error;
  }

  return data ?? [];
}

export async function moderateAdminCommunityContent({
  contentType,
  targetId,
  reportId,
  action,
  publicReason,
  internalNote,
}) {
  const client = requireSupabaseClient();
  const { error } = await client.rpc('admin_moderate_community_content', {
    p_content_type: contentType,
    p_target_id: targetId,
    p_report_id: reportId,
    p_action: action,
    p_public_reason: publicReason?.trim() || null,
    p_internal_note: internalNote?.trim() || null,
  });

  if (error) {
    throw error;
  }
}
