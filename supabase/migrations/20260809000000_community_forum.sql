-- Focused public Community for hiking discussions in Lofoten.
-- Apply after the privacy, leaderboard, and Strava migrations.

begin;

update public.legal_document_versions
set current_version = '2026-08-09', updated_at = now()
where document_type in ('terms', 'privacy');

alter table public.content_reports
  drop constraint if exists content_reports_content_type_check;

alter table public.content_reports
  add constraint content_reports_content_type_check check (
    content_type in (
      'comment', 'profile', 'hike_recommendation', 'check_in',
      'community_discussion', 'community_reply'
    )
  );

alter table public.content_reports
  drop constraint if exists content_reports_reason_check;

alter table public.content_reports
  add constraint content_reports_reason_check check (
    reason in (
      'spam', 'harassment', 'dangerous', 'misleading', 'privacy',
      'illegal', 'copyright', 'off_topic', 'other'
    )
  );

create table public.community_categories (
  id text primary key,
  name text not null unique,
  description text not null,
  sort_order integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint community_category_id_format check (id ~ '^[a-z0-9-]{3,40}$'),
  constraint community_category_name_length check (char_length(name) between 3 and 60),
  constraint community_category_description_length check (char_length(description) between 20 and 240)
);

insert into public.community_categories (id, name, description, sort_order)
values
  (
    'hikes-conditions',
    'Hikes & Conditions',
    'Share recent hiking experiences, ask route questions, and discuss trail conditions in Lofoten.',
    10
  ),
  (
    'gear-equipment',
    'Gear & Equipment',
    'Discuss hiking equipment, clothing, navigation tools, and gear for exploring Lofoten.',
    20
  ),
  (
    'trip-planning',
    'Trip Planning',
    'Ask for advice and share ideas when planning a trip to Lofoten.',
    30
  )
on conflict (id) do update
set
  name = excluded.name,
  description = excluded.description,
  sort_order = excluded.sort_order,
  active = true;

create table public.community_discussions (
  id uuid primary key default gen_random_uuid(),
  author_user_id uuid references public.profiles(id) on delete set null,
  category_id text not null references public.community_categories(id),
  mountain_id text references public.mountains(id) on delete set null,
  title text not null,
  body text not null,
  status text not null default 'published'
    check (status in ('published', 'hidden', 'removed', 'under_review')),
  edited_at timestamptz,
  deleted_at timestamptz,
  deleted_by_author boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_activity_at timestamptz not null default now(),
  constraint community_discussion_title_length check (char_length(title) between 8 and 140),
  constraint community_discussion_body_length check (char_length(body) between 20 and 6000)
);

create table public.community_replies (
  id uuid primary key default gen_random_uuid(),
  discussion_id uuid not null references public.community_discussions(id) on delete cascade,
  author_user_id uuid references public.profiles(id) on delete set null,
  body text not null,
  status text not null default 'published'
    check (status in ('published', 'hidden', 'removed', 'under_review')),
  edited_at timestamptz,
  deleted_at timestamptz,
  deleted_by_author boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint community_reply_body_length check (char_length(body) between 2 and 3000)
);

create table public.community_helpful_votes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  discussion_id uuid references public.community_discussions(id) on delete cascade,
  reply_id uuid references public.community_replies(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint community_helpful_target check (
    (discussion_id is not null and reply_id is null)
    or (discussion_id is null and reply_id is not null)
  )
);

create unique index community_helpful_discussion_unique_idx
  on public.community_helpful_votes (user_id, discussion_id)
  where discussion_id is not null;

create unique index community_helpful_reply_unique_idx
  on public.community_helpful_votes (user_id, reply_id)
  where reply_id is not null;

create index community_discussions_public_activity_idx
  on public.community_discussions (status, last_activity_at desc, id)
  where deleted_at is null;

create index community_discussions_category_activity_idx
  on public.community_discussions (category_id, last_activity_at desc)
  where status = 'published' and deleted_at is null;

create index community_discussions_mountain_activity_idx
  on public.community_discussions (mountain_id, last_activity_at desc)
  where status = 'published' and deleted_at is null and mountain_id is not null;

create index community_discussions_author_idx
  on public.community_discussions (author_user_id, created_at desc);

create index community_discussions_search_idx
  on public.community_discussions using gin (
    to_tsvector('english'::regconfig, coalesce(title, '') || ' ' || coalesce(body, ''))
  );

create index community_replies_discussion_idx
  on public.community_replies (discussion_id, created_at, id);

create index community_replies_author_idx
  on public.community_replies (author_user_id, created_at desc);

create index community_helpful_discussion_idx
  on public.community_helpful_votes (discussion_id)
  where discussion_id is not null;

create index community_helpful_reply_idx
  on public.community_helpful_votes (reply_id)
  where reply_id is not null;

create trigger community_discussions_set_updated_at
before update on public.community_discussions
for each row execute function public.set_updated_at();

create trigger community_replies_set_updated_at
before update on public.community_replies
for each row execute function public.set_updated_at();

alter table public.community_categories enable row level security;
alter table public.community_discussions enable row level security;
alter table public.community_replies enable row level security;
alter table public.community_helpful_votes enable row level security;

create policy "Active Community categories are public"
on public.community_categories for select
using (active = true or public.is_admin());

create policy "Published Community discussions are public"
on public.community_discussions for select
using (
  status = 'published'
  or auth.uid() = author_user_id
  or public.is_admin()
);

create policy "Published Community replies are public"
on public.community_replies for select
using (
  status = 'published'
  or auth.uid() = author_user_id
  or public.is_admin()
);

create policy "Users can read own helpful votes"
on public.community_helpful_votes for select
using (auth.uid() = user_id or public.is_admin());

revoke all on public.community_categories from anon, authenticated;
grant select on public.community_categories to anon, authenticated;

revoke all on public.community_discussions from anon, authenticated;
revoke all on public.community_replies from anon, authenticated;
revoke all on public.community_helpful_votes from anon, authenticated;

create or replace function public.refresh_community_discussion_activity()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  affected_discussion_id uuid := coalesce(new.discussion_id, old.discussion_id);
begin
  update public.community_discussions as discussion
  set last_activity_at = greatest(
    discussion.created_at,
    coalesce((
      select max(reply.created_at)
      from public.community_replies as reply
      where reply.discussion_id = affected_discussion_id
        and reply.status = 'published'
        and reply.deleted_at is null
    ), discussion.created_at)
  )
  where discussion.id = affected_discussion_id;

  return null;
end;
$$;

create trigger community_replies_refresh_activity
after insert or update or delete on public.community_replies
for each row execute function public.refresh_community_discussion_activity();

create or replace function public.get_community_discussions(
  p_category_id text default null,
  p_mountain_id text default null,
  p_sort text default 'recent',
  p_search text default null,
  p_limit integer default 20,
  p_offset integer default 0
)
returns table (
  id uuid,
  title text,
  body_excerpt text,
  category_id text,
  category_name text,
  mountain_id text,
  mountain_name text,
  mountain_slug text,
  author_name text,
  author_avatar_url text,
  created_at timestamptz,
  updated_at timestamptz,
  last_activity_at timestamptz,
  reply_count bigint,
  helpful_count bigint,
  total_count bigint
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  clean_search text := nullif(btrim(coalesce(p_search, '')), '');
  safe_limit integer := least(greatest(coalesce(p_limit, 20), 1), 50);
  safe_offset integer := greatest(coalesce(p_offset, 0), 0);
begin
  if p_sort not in ('recent', 'most_discussed', 'most_helpful') then
    raise exception 'Choose a valid Community sort order' using errcode = '22023';
  end if;

  return query
  with visible as (
    select
      discussion.id,
      discussion.title,
      left(discussion.body, 260) as body_excerpt,
      discussion.category_id,
      category.name as category_name,
      discussion.mountain_id,
      mountain.name as mountain_name,
      mountain.slug as mountain_slug,
      coalesce(nullif(btrim(profile.display_name), ''), 'Hiker') as author_name,
      profile.avatar_url as author_avatar_url,
      discussion.created_at,
      discussion.updated_at,
      discussion.last_activity_at,
      (select count(*) from public.community_replies as reply
        where reply.discussion_id = discussion.id
          and reply.status = 'published'
          and reply.deleted_at is null) as reply_count,
      (select count(*) from public.community_helpful_votes as vote
        where vote.discussion_id = discussion.id) as helpful_count
    from public.community_discussions as discussion
    join public.community_categories as category on category.id = discussion.category_id and category.active = true
    left join public.profiles as profile on profile.id = discussion.author_user_id
    left join public.mountains as mountain on mountain.id = discussion.mountain_id and mountain.published = true
    where discussion.status = 'published'
      and discussion.deleted_at is null
      and (p_category_id is null or discussion.category_id = p_category_id)
      and (p_mountain_id is null or discussion.mountain_id = p_mountain_id)
      and (
        clean_search is null
        or to_tsvector('english'::regconfig, discussion.title || ' ' || discussion.body)
          @@ websearch_to_tsquery('english'::regconfig, clean_search)
        or mountain.name ilike '%' || clean_search || '%'
      )
  ), counted as (
    select visible.*, count(*) over() as total_count
    from visible
  )
  select counted.*
  from counted
  order by
    case when p_sort = 'most_helpful' then counted.helpful_count end desc,
    case when p_sort = 'most_discussed' then counted.reply_count end desc,
    counted.last_activity_at desc,
    counted.id
  limit safe_limit
  offset safe_offset;
end;
$$;

revoke all on function public.get_community_discussions(text, text, text, text, integer, integer) from public;
grant execute on function public.get_community_discussions(text, text, text, text, integer, integer) to anon, authenticated;

create or replace function public.get_community_discussion(p_discussion_id uuid)
returns table (
  id uuid,
  title text,
  body text,
  category_id text,
  category_name text,
  mountain_id text,
  mountain_name text,
  mountain_slug text,
  is_owner boolean,
  author_name text,
  author_avatar_url text,
  status text,
  created_at timestamptz,
  updated_at timestamptz,
  edited_at timestamptz,
  deleted_at timestamptz,
  reply_count bigint,
  helpful_count bigint,
  current_user_helpful boolean
)
language sql
stable
security definer
set search_path = public
as $$
  select
    discussion.id,
    discussion.title,
    discussion.body,
    discussion.category_id,
    category.name,
    discussion.mountain_id,
    mountain.name,
    mountain.slug,
    discussion.author_user_id = auth.uid(),
    coalesce(nullif(btrim(profile.display_name), ''), 'Hiker'),
    profile.avatar_url,
    discussion.status,
    discussion.created_at,
    discussion.updated_at,
    discussion.edited_at,
    discussion.deleted_at,
    (select count(*) from public.community_replies as reply
      where reply.discussion_id = discussion.id
        and reply.status = 'published'
        and reply.deleted_at is null),
    (select count(*) from public.community_helpful_votes as vote
      where vote.discussion_id = discussion.id),
    exists (
      select 1 from public.community_helpful_votes as vote
      where vote.discussion_id = discussion.id and vote.user_id = auth.uid()
    )
  from public.community_discussions as discussion
  join public.community_categories as category on category.id = discussion.category_id
  left join public.mountains as mountain on mountain.id = discussion.mountain_id and mountain.published = true
  left join public.profiles as profile on profile.id = discussion.author_user_id
  where discussion.id = p_discussion_id
    and (
      discussion.status = 'published'
      or discussion.author_user_id = auth.uid()
      or public.is_admin()
    );
$$;

revoke all on function public.get_community_discussion(uuid) from public;
grant execute on function public.get_community_discussion(uuid) to anon, authenticated;

create or replace function public.get_community_replies(
  p_discussion_id uuid,
  p_limit integer default 50,
  p_offset integer default 0
)
returns table (
  id uuid,
  discussion_id uuid,
  body text,
  is_owner boolean,
  author_name text,
  author_avatar_url text,
  status text,
  created_at timestamptz,
  updated_at timestamptz,
  edited_at timestamptz,
  deleted_at timestamptz,
  helpful_count bigint,
  current_user_helpful boolean,
  total_count bigint
)
language sql
stable
security definer
set search_path = public
as $$
  with visible as (
    select
      reply.id,
      reply.discussion_id,
      reply.body,
      reply.author_user_id = auth.uid() as is_owner,
      coalesce(nullif(btrim(profile.display_name), ''), 'Hiker') as author_name,
      profile.avatar_url as author_avatar_url,
      reply.status,
      reply.created_at,
      reply.updated_at,
      reply.edited_at,
      reply.deleted_at,
      (select count(*) from public.community_helpful_votes as vote where vote.reply_id = reply.id) as helpful_count,
      exists (
        select 1 from public.community_helpful_votes as vote
        where vote.reply_id = reply.id and vote.user_id = auth.uid()
      ) as current_user_helpful
    from public.community_replies as reply
    join public.community_discussions as discussion on discussion.id = reply.discussion_id
    left join public.profiles as profile on profile.id = reply.author_user_id
    where reply.discussion_id = p_discussion_id
      and discussion.status = 'published'
      and (
        reply.status = 'published'
        or reply.author_user_id = auth.uid()
        or public.is_admin()
      )
  )
  select visible.*, count(*) over() as total_count
  from visible
  order by visible.created_at, visible.id
  limit least(greatest(coalesce(p_limit, 50), 1), 100)
  offset greatest(coalesce(p_offset, 0), 0);
$$;

revoke all on function public.get_community_replies(uuid, integer, integer) from public;
grant execute on function public.get_community_replies(uuid, integer, integer) to anon, authenticated;

create or replace function public.create_community_discussion(
  p_category_id text,
  p_title text,
  p_body text,
  p_mountain_id text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  clean_title text := btrim(coalesce(p_title, ''));
  clean_body text := btrim(coalesce(p_body, ''));
  link_count integer;
  discussion_id uuid;
begin
  perform public.require_current_terms_acceptance();

  if char_length(clean_title) not between 8 and 140 then
    raise exception 'Discussion titles must be between 8 and 140 characters' using errcode = '22023';
  end if;

  if char_length(clean_body) not between 20 and 6000 then
    raise exception 'Discussions must be between 20 and 6000 characters' using errcode = '22023';
  end if;

  if not exists (
    select 1 from public.community_categories as category
    where category.id = p_category_id and category.active = true
  ) then
    raise exception 'Choose a valid Community category' using errcode = '22023';
  end if;

  if p_mountain_id is not null and not exists (
    select 1 from public.mountains as mountain
    where mountain.id = p_mountain_id and mountain.published = true
  ) then
    raise exception 'Related hike not found' using errcode = 'P0002';
  end if;

  if (
    select count(*) from public.community_discussions as discussion
    where discussion.author_user_id = auth.uid()
      and discussion.created_at > now() - interval '1 hour'
  ) >= 3 then
    raise exception 'Please wait before starting another discussion' using errcode = 'P0001';
  end if;

  if exists (
    select 1 from public.community_discussions as discussion
    where discussion.author_user_id = auth.uid()
      and lower(discussion.title) = lower(clean_title)
      and discussion.created_at > now() - interval '24 hours'
  ) then
    raise exception 'This discussion was already posted' using errcode = '23505';
  end if;

  link_count := (
    char_length(lower(clean_body)) - char_length(replace(lower(clean_body), 'http', ''))
  ) / 4;

  if link_count > 3 then
    raise exception 'Discussions can contain at most three links' using errcode = '22023';
  end if;

  insert into public.community_discussions (
    author_user_id, category_id, mountain_id, title, body, status
  ) values (
    auth.uid(), p_category_id, p_mountain_id, clean_title, clean_body, 'published'
  ) returning id into discussion_id;

  return discussion_id;
end;
$$;

revoke all on function public.create_community_discussion(text, text, text, text) from public, anon;
grant execute on function public.create_community_discussion(text, text, text, text) to authenticated;

create or replace function public.update_own_community_discussion(
  p_discussion_id uuid,
  p_category_id text,
  p_title text,
  p_body text,
  p_mountain_id text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  clean_title text := btrim(coalesce(p_title, ''));
  clean_body text := btrim(coalesce(p_body, ''));
  link_count integer;
begin
  perform public.require_current_terms_acceptance();

  if char_length(clean_title) not between 8 and 140
    or char_length(clean_body) not between 20 and 6000 then
    raise exception 'Review the discussion title and body lengths' using errcode = '22023';
  end if;

  if not exists (select 1 from public.community_categories where id = p_category_id and active = true) then
    raise exception 'Choose a valid Community category' using errcode = '22023';
  end if;

  if p_mountain_id is not null
    and not exists (select 1 from public.mountains where id = p_mountain_id and published = true) then
    raise exception 'Related hike not found' using errcode = 'P0002';
  end if;

  link_count := (
    char_length(lower(clean_body)) - char_length(replace(lower(clean_body), 'http', ''))
  ) / 4;

  if link_count > 3 then
    raise exception 'Discussions can contain at most three links' using errcode = '22023';
  end if;

  update public.community_discussions as discussion
  set
    category_id = p_category_id,
    mountain_id = p_mountain_id,
    title = clean_title,
    body = clean_body,
    edited_at = now()
  where discussion.id = p_discussion_id
    and discussion.author_user_id = auth.uid()
    and discussion.deleted_at is null
    and discussion.status in ('published', 'under_review');

  if not found then
    raise exception 'Discussion not found or cannot be edited' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.update_own_community_discussion(uuid, text, text, text, text) from public, anon;
grant execute on function public.update_own_community_discussion(uuid, text, text, text, text) to authenticated;

create or replace function public.delete_own_community_discussion(p_discussion_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in required' using errcode = '42501';
  end if;

  update public.community_discussions as discussion
  set
    title = 'Discussion deleted by author',
    body = 'This discussion was deleted by its author.',
    mountain_id = null,
    author_user_id = null,
    deleted_at = now(),
    deleted_by_author = true,
    edited_at = now()
  where discussion.id = p_discussion_id
    and discussion.author_user_id = auth.uid()
    and discussion.deleted_at is null;

  if not found then
    raise exception 'Discussion not found' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.delete_own_community_discussion(uuid) from public, anon;
grant execute on function public.delete_own_community_discussion(uuid) to authenticated;

create or replace function public.create_community_reply(p_discussion_id uuid, p_body text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  clean_body text := btrim(coalesce(p_body, ''));
  link_count integer;
  reply_id uuid;
begin
  perform public.require_current_terms_acceptance();

  if char_length(clean_body) not between 2 and 3000 then
    raise exception 'Replies must be between 2 and 3000 characters' using errcode = '22023';
  end if;

  if not exists (
    select 1 from public.community_discussions as discussion
    where discussion.id = p_discussion_id
      and discussion.status = 'published'
      and discussion.deleted_at is null
  ) then
    raise exception 'Discussion not found or closed' using errcode = 'P0002';
  end if;

  if (
    select count(*) from public.community_replies as reply
    where reply.author_user_id = auth.uid()
      and reply.created_at > now() - interval '10 minutes'
  ) >= 6 then
    raise exception 'Please wait before posting another reply' using errcode = 'P0001';
  end if;

  if exists (
    select 1 from public.community_replies as reply
    where reply.author_user_id = auth.uid()
      and reply.discussion_id = p_discussion_id
      and lower(reply.body) = lower(clean_body)
      and reply.created_at > now() - interval '24 hours'
  ) then
    raise exception 'This reply was already posted' using errcode = '23505';
  end if;

  link_count := (
    char_length(lower(clean_body)) - char_length(replace(lower(clean_body), 'http', ''))
  ) / 4;

  if link_count > 2 then
    raise exception 'Replies can contain at most two links' using errcode = '22023';
  end if;

  insert into public.community_replies (discussion_id, author_user_id, body, status)
  values (p_discussion_id, auth.uid(), clean_body, 'published')
  returning id into reply_id;

  return reply_id;
end;
$$;

revoke all on function public.create_community_reply(uuid, text) from public, anon;
grant execute on function public.create_community_reply(uuid, text) to authenticated;

create or replace function public.update_own_community_reply(p_reply_id uuid, p_body text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  clean_body text := btrim(coalesce(p_body, ''));
  link_count integer;
begin
  perform public.require_current_terms_acceptance();

  if char_length(clean_body) not between 2 and 3000 then
    raise exception 'Replies must be between 2 and 3000 characters' using errcode = '22023';
  end if;

  link_count := (
    char_length(lower(clean_body)) - char_length(replace(lower(clean_body), 'http', ''))
  ) / 4;

  if link_count > 2 then
    raise exception 'Replies can contain at most two links' using errcode = '22023';
  end if;

  update public.community_replies as reply
  set body = clean_body, edited_at = now()
  where reply.id = p_reply_id
    and reply.author_user_id = auth.uid()
    and reply.deleted_at is null
    and reply.status in ('published', 'under_review');

  if not found then
    raise exception 'Reply not found or cannot be edited' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.update_own_community_reply(uuid, text) from public, anon;
grant execute on function public.update_own_community_reply(uuid, text) to authenticated;

create or replace function public.delete_own_community_reply(p_reply_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in required' using errcode = '42501';
  end if;

  update public.community_replies as reply
  set
    body = 'This reply was deleted by its author.',
    author_user_id = null,
    deleted_at = now(),
    deleted_by_author = true,
    edited_at = now()
  where reply.id = p_reply_id
    and reply.author_user_id = auth.uid()
    and reply.deleted_at is null;

  if not found then
    raise exception 'Reply not found' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.delete_own_community_reply(uuid) from public, anon;
grant execute on function public.delete_own_community_reply(uuid) to authenticated;

create or replace function public.toggle_community_helpful(
  p_content_type text,
  p_target_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  target_author_id uuid;
  existing_vote_id uuid;
begin
  perform public.require_current_terms_acceptance();

  if p_content_type = 'community_discussion' then
    select discussion.author_user_id into target_author_id
    from public.community_discussions as discussion
    where discussion.id = p_target_id
      and discussion.status = 'published'
      and discussion.deleted_at is null;
  elsif p_content_type = 'community_reply' then
    select reply.author_user_id into target_author_id
    from public.community_replies as reply
    join public.community_discussions as discussion on discussion.id = reply.discussion_id
    where reply.id = p_target_id
      and reply.status = 'published'
      and reply.deleted_at is null
      and discussion.status = 'published';
  else
    raise exception 'Choose a valid helpful target' using errcode = '22023';
  end if;

  if target_author_id is null then
    raise exception 'Community contribution not found' using errcode = 'P0002';
  end if;

  if target_author_id = auth.uid() then
    raise exception 'You cannot mark your own contribution as helpful' using errcode = '22023';
  end if;

  select vote.id into existing_vote_id
  from public.community_helpful_votes as vote
  where vote.user_id = auth.uid()
    and (
      (p_content_type = 'community_discussion' and vote.discussion_id = p_target_id)
      or (p_content_type = 'community_reply' and vote.reply_id = p_target_id)
    );

  if existing_vote_id is not null then
    delete from public.community_helpful_votes where id = existing_vote_id;
    return false;
  end if;

  insert into public.community_helpful_votes (user_id, discussion_id, reply_id)
  values (
    auth.uid(),
    case when p_content_type = 'community_discussion' then p_target_id else null end,
    case when p_content_type = 'community_reply' then p_target_id else null end
  );

  return true;
end;
$$;

revoke all on function public.toggle_community_helpful(text, uuid) from public, anon;
grant execute on function public.toggle_community_helpful(text, uuid) to authenticated;

create or replace function public.get_my_community_activity(p_limit integer default 10)
returns table (
  activity_type text,
  content_id uuid,
  discussion_id uuid,
  title text,
  body_excerpt text,
  content_status text,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select activity.*
  from (
    select
      'discussion'::text as activity_type,
      discussion.id as content_id,
      discussion.id as discussion_id,
      discussion.title,
      left(discussion.body, 180) as body_excerpt,
      discussion.status as content_status,
      discussion.created_at
    from public.community_discussions as discussion
    where discussion.author_user_id = auth.uid()
      and discussion.deleted_at is null

    union all

    select
      'reply'::text,
      reply.id,
      reply.discussion_id,
      discussion.title,
      left(reply.body, 180),
      reply.status,
      reply.created_at
    from public.community_replies as reply
    join public.community_discussions as discussion on discussion.id = reply.discussion_id
    where reply.author_user_id = auth.uid()
      and reply.deleted_at is null
  ) as activity
  order by activity.created_at desc
  limit least(greatest(coalesce(p_limit, 10), 1), 50);
$$;

revoke all on function public.get_my_community_activity(integer) from public, anon;
grant execute on function public.get_my_community_activity(integer) to authenticated;

create or replace function public.get_my_community_summary()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'discussions', (
      select count(*) from public.community_discussions
      where author_user_id = auth.uid() and deleted_at is null
    ),
    'replies', (
      select count(*) from public.community_replies
      where author_user_id = auth.uid() and deleted_at is null
    ),
    'helpfulReceived', (
      select count(*)
      from public.community_helpful_votes as vote
      where vote.discussion_id in (
          select id from public.community_discussions where author_user_id = auth.uid()
        )
        or vote.reply_id in (
          select id from public.community_replies where author_user_id = auth.uid()
        )
    )
  )
  where auth.uid() is not null;
$$;

revoke all on function public.get_my_community_summary() from public, anon;
grant execute on function public.get_my_community_summary() to authenticated;

create or replace function public.submit_content_report(
  p_content_type text,
  p_target_id uuid,
  p_reason text,
  p_details text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  report_id uuid;
  clean_details text := nullif(btrim(coalesce(p_details, '')), '');
  target_snapshot jsonb;
  target_author_id uuid;
begin
  perform public.require_current_terms_acceptance();

  if p_content_type not in ('comment', 'community_discussion', 'community_reply') then
    raise exception 'This content type cannot be reported here' using errcode = '22023';
  end if;

  if p_reason not in (
    'spam', 'harassment', 'dangerous', 'misleading', 'privacy',
    'illegal', 'copyright', 'off_topic', 'other'
  ) then
    raise exception 'Choose a valid report reason' using errcode = '22023';
  end if;

  if clean_details is not null and char_length(clean_details) > 500 then
    raise exception 'Report details must be 500 characters or fewer' using errcode = '22023';
  end if;

  if p_content_type = 'comment' then
    select
      comment.user_id,
      jsonb_build_object(
        'body', comment.body,
        'userId', comment.user_id,
        'trailId', comment.trail_id,
        'mountainId', comment.mountain_id,
        'createdAt', comment.created_at
      )
    into target_author_id, target_snapshot
    from public.comments as comment
    where comment.id = p_target_id
      and comment.status = 'approved'
      and comment.visibility_status = 'published';
  elsif p_content_type = 'community_discussion' then
    select
      discussion.author_user_id,
      jsonb_build_object(
        'title', discussion.title,
        'body', discussion.body,
        'userId', discussion.author_user_id,
        'categoryId', discussion.category_id,
        'mountainId', discussion.mountain_id,
        'createdAt', discussion.created_at
      )
    into target_author_id, target_snapshot
    from public.community_discussions as discussion
    where discussion.id = p_target_id
      and discussion.status = 'published'
      and discussion.deleted_at is null;
  else
    select
      reply.author_user_id,
      jsonb_build_object(
        'body', reply.body,
        'userId', reply.author_user_id,
        'discussionId', reply.discussion_id,
        'createdAt', reply.created_at
      )
    into target_author_id, target_snapshot
    from public.community_replies as reply
    join public.community_discussions as discussion on discussion.id = reply.discussion_id
    where reply.id = p_target_id
      and reply.status = 'published'
      and reply.deleted_at is null
      and discussion.status = 'published';
  end if;

  if target_snapshot is null then
    raise exception 'Community contribution not found' using errcode = 'P0002';
  end if;

  if target_author_id = auth.uid() then
    raise exception 'You cannot report your own contribution' using errcode = '22023';
  end if;

  if (
    select count(*) from public.content_reports as report
    where report.reporter_user_id = auth.uid()
      and report.created_at > now() - interval '1 hour'
  ) >= 5 then
    raise exception 'Please wait before submitting another report' using errcode = 'P0001';
  end if;

  if exists (
    select 1 from public.content_reports as report
    where report.reporter_user_id = auth.uid()
      and report.content_type = p_content_type
      and report.target_id = p_target_id
      and report.status in ('open', 'under_review')
  ) then
    raise exception 'You already reported this contribution' using errcode = '23505';
  end if;

  insert into public.content_reports (
    reporter_user_id, content_type, target_id, reason, details, content_snapshot
  ) values (
    auth.uid(), p_content_type, p_target_id, p_reason, clean_details, target_snapshot
  ) returning id into report_id;

  return report_id;
end;
$$;

revoke all on function public.submit_content_report(text, uuid, text, text) from public, anon;
grant execute on function public.submit_content_report(text, uuid, text, text) to authenticated;

create or replace function public.get_admin_community_reports()
returns table (
  report_id uuid,
  content_type text,
  target_id uuid,
  reason text,
  details text,
  report_status text,
  reported_at timestamptz,
  content_status text,
  title text,
  body text,
  author_name text,
  discussion_id uuid,
  discussion_title text,
  category_name text,
  mountain_name text
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;

  return query
  select
    report.id,
    report.content_type,
    report.target_id,
    report.reason,
    report.details,
    report.status,
    report.created_at,
    discussion.status,
    discussion.title,
    coalesce(discussion.body, report.content_snapshot->>'body'),
    coalesce(nullif(btrim(profile.display_name), ''), 'Deleted user'),
    discussion.id,
    discussion.title,
    category.name,
    mountain.name
  from public.content_reports as report
  left join public.community_discussions as discussion on discussion.id = report.target_id
  left join public.profiles as profile on profile.id = coalesce(
    discussion.author_user_id,
    nullif(report.content_snapshot->>'userId', '')::uuid
  )
  left join public.community_categories as category on category.id = coalesce(
    discussion.category_id,
    report.content_snapshot->>'categoryId'
  )
  left join public.mountains as mountain on mountain.id = coalesce(
    discussion.mountain_id,
    report.content_snapshot->>'mountainId'
  )
  where report.content_type = 'community_discussion'

  union all

  select
    report.id,
    report.content_type,
    report.target_id,
    report.reason,
    report.details,
    report.status,
    report.created_at,
    reply.status,
    discussion.title,
    coalesce(reply.body, report.content_snapshot->>'body'),
    coalesce(nullif(btrim(profile.display_name), ''), 'Deleted user'),
    coalesce(reply.discussion_id, nullif(report.content_snapshot->>'discussionId', '')::uuid),
    discussion.title,
    category.name,
    mountain.name
  from public.content_reports as report
  left join public.community_replies as reply on reply.id = report.target_id
  left join public.community_discussions as discussion on discussion.id = coalesce(
    reply.discussion_id,
    nullif(report.content_snapshot->>'discussionId', '')::uuid
  )
  left join public.profiles as profile on profile.id = coalesce(
    reply.author_user_id,
    nullif(report.content_snapshot->>'userId', '')::uuid
  )
  left join public.community_categories as category on category.id = discussion.category_id
  left join public.mountains as mountain on mountain.id = discussion.mountain_id
  where report.content_type = 'community_reply'
  order by reported_at;
end;
$$;

revoke all on function public.get_admin_community_reports() from public, anon;
grant execute on function public.get_admin_community_reports() to authenticated;

create or replace function public.admin_moderate_community_content(
  p_content_type text,
  p_target_id uuid,
  p_report_id uuid,
  p_action text,
  p_public_reason text default null,
  p_internal_note text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  content_snapshot jsonb;
  next_status text;
  next_report_status text;
begin
  if not public.is_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;

  if p_content_type not in ('community_discussion', 'community_reply') then
    raise exception 'Choose valid Community content' using errcode = '22023';
  end if;

  if p_action not in ('under_review', 'hide', 'remove', 'restore', 'dismiss') then
    raise exception 'Choose a valid moderation action' using errcode = '22023';
  end if;

  if p_report_id is not null and not exists (
    select 1 from public.content_reports as report
    where report.id = p_report_id
      and report.content_type = p_content_type
      and report.target_id = p_target_id
  ) then
    raise exception 'Report does not match this content' using errcode = '22023';
  end if;

  if p_content_type = 'community_discussion' then
    select to_jsonb(discussion) into content_snapshot
    from public.community_discussions as discussion
    where discussion.id = p_target_id;
  else
    select to_jsonb(reply) into content_snapshot
    from public.community_replies as reply
    where reply.id = p_target_id;
  end if;

  if content_snapshot is null then
    content_snapshot := coalesce((
      select report.content_snapshot from public.content_reports as report where report.id = p_report_id
    ), '{}'::jsonb);
  end if;

  next_status := case p_action
    when 'under_review' then 'under_review'
    when 'hide' then 'hidden'
    when 'remove' then 'removed'
    when 'restore' then 'published'
    else null
  end;

  if next_status is not null then
    if p_content_type = 'community_discussion' then
      update public.community_discussions set status = next_status where id = p_target_id;
    else
      update public.community_replies set status = next_status where id = p_target_id;
    end if;
  end if;

  next_report_status := case p_action
    when 'under_review' then 'under_review'
    when 'dismiss' then 'no_action_required'
    else 'action_taken'
  end;

  if p_report_id is not null then
    update public.content_reports
    set
      status = next_report_status,
      resolved_at = case when next_report_status = 'under_review' then null else now() end,
      resolved_by = case when next_report_status = 'under_review' then null else auth.uid() end,
      resolution_note = nullif(btrim(coalesce(p_public_reason, '')), '')
    where id = p_report_id;
  end if;

  insert into public.moderation_actions (
    actor_user_id,
    content_type,
    target_id,
    action,
    public_reason,
    internal_note,
    content_snapshot
  ) values (
    auth.uid(),
    p_content_type,
    p_target_id::text,
    p_action,
    nullif(btrim(coalesce(p_public_reason, '')), ''),
    nullif(btrim(coalesce(p_internal_note, '')), ''),
    content_snapshot
  );
end;
$$;

revoke all on function public.admin_moderate_community_content(text, uuid, uuid, text, text, text) from public, anon;
grant execute on function public.admin_moderate_community_content(text, uuid, uuid, text, text, text) to authenticated;

create or replace function public.delete_my_account(p_confirmation text)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  current_user_id uuid := auth.uid();
  issued_at bigint := coalesce((auth.jwt()->>'iat')::bigint, 0);
begin
  if current_user_id is null then
    raise exception 'Sign in required' using errcode = '42501';
  end if;

  if p_confirmation is distinct from 'DELETE' then
    raise exception 'Type DELETE to confirm account deletion' using errcode = '22023';
  end if;

  if issued_at = 0 or extract(epoch from now())::bigint - issued_at > 900 then
    raise exception 'Recent sign-in required. Sign out, sign in again, and retry within 15 minutes.'
      using errcode = '42501';
  end if;

  update public.community_replies
  set
    body = 'This reply was deleted by its author.',
    author_user_id = null,
    deleted_at = now(),
    deleted_by_author = true,
    edited_at = now()
  where author_user_id = current_user_id;

  update public.community_discussions
  set
    title = 'Discussion deleted by author',
    body = 'This discussion was deleted by its author.',
    mountain_id = null,
    author_user_id = null,
    deleted_at = now(),
    deleted_by_author = true,
    edited_at = now()
  where author_user_id = current_user_id;

  delete from auth.users as auth_user where auth_user.id = current_user_id;

  if not found then
    raise exception 'Account not found' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.delete_my_account(text) from public, anon;
grant execute on function public.delete_my_account(text) to authenticated;

commit;
