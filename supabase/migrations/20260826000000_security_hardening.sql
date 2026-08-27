-- Browser-facing authorization, validation, and session hardening.
-- Apply after every earlier migration.

begin;

-- Keep profile edits limited to the two fields exposed by Account settings.
alter table public.profiles
  add constraint profiles_bio_length
  check (bio is null or char_length(bio) <= 280) not valid,
  add constraint profiles_avatar_url_format
  check (
    avatar_url is null
    or (
      char_length(avatar_url) <= 1000
      and avatar_url ~* '^https?://[^[:space:]]+$'
      and position('@' in split_part(split_part(avatar_url, '://', 2), '/', 1)) = 0
    )
  ) not valid;

revoke update on table public.profiles from public, anon, authenticated;
grant update (display_name, bio) on table public.profiles to authenticated;

-- Slugs become URL and build-output path segments, so enforce one canonical form.
alter table public.mountains
  add constraint mountains_slug_format
  check (
    char_length(slug) between 1 and 80
    and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
  ) not valid;

alter table public.trails
  add constraint trails_slug_format
  check (
    char_length(slug) between 1 and 80
    and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
  ) not valid;

-- Credit links are public, clickable URLs. Only bounded HTTP(S) links are valid.
alter table public.trail_images
  add constraint trail_images_alt_length
  check (alt is null or char_length(alt) <= 500) not valid,
  add constraint trail_images_source_length
  check (source is null or char_length(source) <= 500) not valid,
  add constraint trail_images_license_length
  check (license is null or char_length(license) <= 200) not valid,
  add constraint trail_images_credit_url_format
  check (
    credit_url is null
    or (
      char_length(credit_url) <= 1000
      and credit_url ~* '^https?://[^[:space:]]+$'
      and position('@' in split_part(split_part(credit_url, '://', 2), '/', 1)) = 0
    )
  ) not valid;

alter table public.trail_image_translations
  add constraint trail_image_translations_alt_length
  check (alt is null or char_length(alt) <= 500) not valid;

alter table public.user_hikes
  add constraint user_hikes_title_length
  check (char_length(btrim(title)) between 4 and 80) not valid,
  add constraint user_hikes_body_length
  check (body is null or char_length(body) <= 1200) not valid;

alter table public.moderation_actions
  add constraint moderation_actions_public_reason_length
  check (public_reason is null or char_length(public_reason) <= 500) not valid,
  add constraint moderation_actions_internal_note_length
  check (internal_note is null or char_length(internal_note) <= 2000) not valid;

alter table public.content_reports
  add constraint content_reports_resolution_note_length
  check (resolution_note is null or char_length(resolution_note) <= 2000) not valid;

alter table public.route_corrections
  add constraint route_corrections_resolution_note_length
  check (resolution_note is null or char_length(resolution_note) <= 2000) not valid,
  add constraint route_corrections_source_url_format
  check (
    source_url is null
    or (
      source_url ~* '^https?://[^[:space:]]+$'
      and position('@' in split_part(split_part(source_url, '://', 2), '/', 1)) = 0
    )
  ) not valid,
  add constraint route_corrections_observed_not_future
  check (
    observed_on is null
    or observed_on <= (created_at at time zone 'Europe/Oslo')::date
  ) not valid;

create or replace function public.is_valid_route_linestring(p_route jsonb)
returns boolean
language plpgsql
immutable
set search_path = pg_catalog
as $$
declare
  coordinate jsonb;
  longitude numeric;
  latitude numeric;
begin
  if p_route is null then
    return true;
  end if;

  if p_route->>'type' <> 'LineString'
    or jsonb_typeof(p_route->'coordinates') <> 'array'
    or jsonb_array_length(p_route->'coordinates') not between 2 and 50000
  then
    return false;
  end if;

  for coordinate in
    select value from jsonb_array_elements(p_route->'coordinates')
  loop
    if jsonb_typeof(coordinate) <> 'array'
      or jsonb_array_length(coordinate) <> 2
      or jsonb_typeof(coordinate->0) <> 'number'
      or jsonb_typeof(coordinate->1) <> 'number'
    then
      return false;
    end if;

    longitude := (coordinate->>0)::numeric;
    latitude := (coordinate->>1)::numeric;

    if longitude < -180 or longitude > 180 or latitude < -90 or latitude > 90 then
      return false;
    end if;
  end loop;

  return true;
exception
  when invalid_text_representation or numeric_value_out_of_range then
    return false;
end;
$$;

alter table public.trails
  add constraint trails_route_geojson_valid
  check (public.is_valid_route_linestring(route_geojson)) not valid;

-- Draft image metadata remains visible to administrators only.
drop policy if exists "Trail images are public" on public.trail_images;
create policy "Published trail images are public"
on public.trail_images for select
using (
  public.is_admin()
  or exists (
    select 1
    from public.trails as trail
    join public.mountains as mountain on mountain.id = trail.mountain_id
    where trail.id = trail_images.trail_id
      and trail.published = true
      and mountain.published = true
  )
);

-- Public EXECUTE is PostgreSQL's default for new functions. Admin functions
-- still perform an is_admin() check, but should not be exposed to anonymous roles.
revoke all on function public.admin_create_mountain_guide(
  text, text, text, text, integer, numeric, numeric, public.difficulty_level,
  text, text, text, text, numeric, integer, text, numeric, numeric, integer,
  integer, text, jsonb, text, jsonb, jsonb
) from public, anon;
revoke all on function public.admin_update_mountain_guide(
  text, text, text, text, text, integer, numeric, numeric, public.difficulty_level,
  text, text, text, text, numeric, integer, text, numeric, numeric, integer,
  integer, text, jsonb, text, jsonb, jsonb
) from public, anon;
revoke all on function public.admin_set_mountain_guide_published(text, text, boolean) from public, anon;
revoke all on function public.admin_delete_mountain_guide(text) from public, anon;
revoke all on function public.admin_add_trail_image(text, text, text, text, text, text, integer) from public, anon;
revoke all on function public.admin_update_trail_image(bigint, text, text, text, text, integer) from public, anon;
revoke all on function public.admin_delete_trail_image(bigint) from public, anon;
revoke all on function public.admin_moderate_comment(uuid, text, uuid, text, text) from public, anon;
revoke all on function public.admin_moderate_hike_recommendation(uuid, text, text) from public, anon;
revoke all on function public.admin_review_route_correction(uuid, text, text) from public, anon;
revoke all on function public.admin_update_route_review(text, text, date, text, date) from public, anon;
revoke all on function public.admin_moderate_community_content(text, uuid, uuid, text, text, text) from public, anon;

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

  if clean_search is not null and char_length(clean_search) > 100 then
    raise exception 'Community search must be 100 characters or fewer' using errcode = '22023';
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

create or replace function public.get_leaderboard(
  p_timeframe text default 'all_time',
  p_metric text default 'points',
  p_limit integer default 20,
  p_offset integer default 0,
  p_search text default null
)
returns table (
  rank bigint,
  user_id uuid,
  display_name text,
  avatar_url text,
  points bigint,
  unique_summits bigint,
  approved_check_ins bigint,
  score_reached_at timestamptz,
  total_count bigint
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  safe_limit integer := least(greatest(coalesce(p_limit, 20), 1), 100);
  safe_offset integer := greatest(coalesce(p_offset, 0), 0);
  clean_search text := nullif(btrim(coalesce(p_search, '')), '');
begin
  if clean_search is not null and char_length(clean_search) > 60 then
    raise exception 'Leaderboard search must be 60 characters or fewer' using errcode = '22023';
  end if;

  return query
  with filtered as (
    select rankings.*
    from public.leaderboard_rankings_at(p_timeframe, p_metric, now()) rankings
    where clean_search is null
      or rankings.display_name ilike '%' || clean_search || '%'
  )
  select
    filtered.rank,
    filtered.user_id,
    filtered.display_name,
    filtered.avatar_url,
    filtered.points,
    filtered.unique_summits,
    filtered.approved_check_ins,
    filtered.score_reached_at,
    count(*) over ()::bigint
  from filtered
  order by filtered.rank
  limit safe_limit
  offset safe_offset;
end;
$$;

revoke all on function public.get_leaderboard(text, text, integer, integer, text) from public;
grant execute on function public.get_leaderboard(text, text, integer, integer, text) to anon, authenticated;

-- A refreshed access token has a new JWT iat, so use Auth's recorded login
-- time when requiring recent authentication for destructive account deletion.
create or replace function public.delete_my_account(p_confirmation text)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  current_user_id uuid := auth.uid();
  recent_sign_in_at timestamptz;
begin
  if current_user_id is null then
    raise exception 'Sign in required' using errcode = '42501';
  end if;

  if p_confirmation is distinct from 'DELETE' then
    raise exception 'Type DELETE to confirm account deletion' using errcode = '22023';
  end if;

  select auth_user.last_sign_in_at
  into recent_sign_in_at
  from auth.users as auth_user
  where auth_user.id = current_user_id;

  if not found then
    raise exception 'Account not found' using errcode = 'P0002';
  end if;

  if recent_sign_in_at is null or recent_sign_in_at < now() - interval '15 minutes' then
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
