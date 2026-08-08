-- Optional Strava integration for user-confirmed summit suggestions.
-- Apply after 20260802000001_limit_check_in_radius.sql.

begin;

create table public.strava_connections (
  user_id uuid primary key references auth.users(id) on delete cascade,
  athlete_id bigint not null unique,
  athlete_first_name text,
  athlete_last_name text,
  scopes text[] not null default '{}'::text[],
  access_token text not null,
  refresh_token text not null,
  token_expires_at timestamptz not null,
  last_synced_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint strava_connection_required_scope check ('activity:read' = any(scopes))
);

create table public.strava_oauth_states (
  state_hash text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table public.strava_activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  strava_activity_id bigint not null,
  activity_name text not null,
  activity_type text not null,
  activity_started_at timestamptz not null,
  processing_status text not null default 'pending'
    check (processing_status in ('pending', 'processing', 'matched', 'no_match', 'no_gps', 'skipped', 'error')),
  processing_error text,
  processed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, strava_activity_id),
  constraint strava_activity_name_length check (char_length(activity_name) between 1 and 200),
  constraint strava_activity_type_length check (char_length(activity_type) between 1 and 80),
  constraint strava_activity_error_length check (processing_error is null or char_length(processing_error) <= 300)
);

create table public.strava_checkin_suggestions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  strava_activity_record_id uuid not null references public.strava_activities(id) on delete cascade,
  mountain_id text not null references public.mountains(id) on delete cascade,
  trail_id text references public.trails(id) on delete set null,
  activity_started_at timestamptz not null,
  minimum_distance_meters numeric(9, 2) not null check (minimum_distance_meters >= 0),
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'dismissed', 'invalid')),
  check_in_id uuid references public.check_ins(id) on delete set null,
  created_at timestamptz not null default now(),
  confirmed_at timestamptz,
  dismissed_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (user_id, strava_activity_record_id, mountain_id)
);

create index strava_oauth_states_user_expiry_idx
  on public.strava_oauth_states (user_id, expires_at);

create index strava_activities_user_started_idx
  on public.strava_activities (user_id, activity_started_at desc);

create index strava_activities_processing_idx
  on public.strava_activities (user_id, processing_status, activity_started_at desc);

create index strava_suggestions_owner_status_idx
  on public.strava_checkin_suggestions (user_id, status, activity_started_at desc);

create index if not exists mountains_summit_gist_idx
  on public.mountains using gist (summit)
  where summit is not null and published = true;

create trigger strava_connections_set_updated_at
before update on public.strava_connections
for each row execute function public.set_updated_at();

create trigger strava_activities_set_updated_at
before update on public.strava_activities
for each row execute function public.set_updated_at();

create trigger strava_suggestions_set_updated_at
before update on public.strava_checkin_suggestions
for each row execute function public.set_updated_at();

alter table public.strava_connections enable row level security;
alter table public.strava_oauth_states enable row level security;
alter table public.strava_activities enable row level security;
alter table public.strava_checkin_suggestions enable row level security;

-- Connections and OAuth state contain credentials or security material. They
-- intentionally have no browser-facing policies or table grants.
revoke all on table public.strava_connections from public, anon, authenticated;
revoke all on table public.strava_oauth_states from public, anon, authenticated;
grant all on table public.strava_connections to service_role;
grant all on table public.strava_oauth_states to service_role;

-- Atomically consumes a short-lived OAuth state so concurrent callback
-- requests cannot reuse it.
create or replace function public.consume_strava_oauth_state(p_state_hash text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  state_user_id uuid;
begin
  delete from public.strava_oauth_states state
  where state.state_hash = p_state_hash
    and state.expires_at > now()
  returning state.user_id into state_user_id;

  return state_user_id;
end;
$$;

revoke all on function public.consume_strava_oauth_state(text) from public, anon, authenticated;
grant execute on function public.consume_strava_oauth_state(text) to service_role;

create policy "Users can read their own processed Strava activities"
on public.strava_activities for select
to authenticated
using (auth.uid() = user_id);

create policy "Users can read their own Strava suggestions"
on public.strava_checkin_suggestions for select
to authenticated
using (auth.uid() = user_id);

revoke all on table public.strava_activities from public, anon, authenticated;
grant select (
  id, user_id, strava_activity_id, activity_name, activity_type,
  activity_started_at, processing_status, processing_error, processed_at,
  created_at, updated_at
) on table public.strava_activities to authenticated;
grant all on table public.strava_activities to service_role;

revoke all on table public.strava_checkin_suggestions from public, anon, authenticated;
grant select (
  id, user_id, strava_activity_record_id, mountain_id, trail_id,
  activity_started_at, minimum_distance_meters, status, check_in_id,
  created_at, confirmed_at, dismissed_at, updated_at
) on table public.strava_checkin_suggestions to authenticated;
grant all on table public.strava_checkin_suggestions to service_role;

create or replace function public.get_my_strava_connection()
returns table (
  connected boolean,
  athlete_id bigint,
  athlete_name text,
  scopes text[],
  last_synced_at timestamptz,
  connected_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  return query
  select
    true,
    connection.athlete_id,
    nullif(btrim(concat_ws(' ', connection.athlete_first_name, connection.athlete_last_name)), ''),
    connection.scopes,
    connection.last_synced_at,
    connection.created_at
  from public.strava_connections connection
  where connection.user_id = auth.uid();

  if not found then
    return query
    select false, null::bigint, null::text, '{}'::text[], null::timestamptz, null::timestamptz;
  end if;
end;
$$;

revoke all on function public.get_my_strava_connection() from public, anon;
grant execute on function public.get_my_strava_connection() to authenticated;

-- This service-only function turns a temporary route LineString into owner-only
-- suggestions. It never inserts a rewarded check-in or stores the full route.
create or replace function public.match_strava_activity_route(
  p_user_id uuid,
  p_activity_record_id uuid,
  p_route_geojson jsonb
)
returns table (matches_found integer, suggestions_created integer)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  route_geometry extensions.geometry;
  route_geography extensions.geography;
  activity_owner uuid;
  activity_time timestamptz;
  matched_count integer := 0;
  inserted_count integer := 0;
begin
  select activity.user_id, activity.activity_started_at
  into activity_owner, activity_time
  from public.strava_activities activity
  where activity.id = p_activity_record_id
    and activity.user_id = p_user_id
  for update;

  if not found then
    raise exception 'Strava activity not found' using errcode = 'P0002';
  end if;

  if p_route_geojson is null or p_route_geojson->>'type' <> 'LineString' then
    raise exception 'A GeoJSON LineString is required' using errcode = '22023';
  end if;

  begin
    route_geometry := extensions.st_setsrid(
      extensions.st_geomfromgeojson(p_route_geojson::text),
      4326
    );
  exception when others then
    raise exception 'The route contains invalid coordinates' using errcode = '22023';
  end;

  if route_geometry is null
    or extensions.st_geometrytype(route_geometry) <> 'ST_LineString'
    or extensions.st_isempty(route_geometry)
    or extensions.st_npoints(route_geometry) < 2
    or not extensions.st_isvalid(route_geometry)
  then
    raise exception 'The route must contain at least two valid coordinate points' using errcode = '22023';
  end if;

  route_geography := route_geometry::extensions.geography;

  with matches as (
    select
      mountain.id as mountain_id,
      (
        select trail.id
        from public.trails trail
        where trail.mountain_id = mountain.id
          and trail.published = true
        order by trail.created_at, trail.id
        limit 1
      ) as trail_id,
      extensions.st_distance(mountain.summit, route_geography) as minimum_distance
    from public.mountains mountain
    where mountain.published = true
      and mountain.summit is not null
      and extensions.st_dwithin(mountain.summit, route_geography, 200)
      and extensions.st_dwithin(
        mountain.summit,
        route_geography,
        mountain.check_in_radius_meters
      )
  ), inserted as (
    insert into public.strava_checkin_suggestions (
      user_id,
      strava_activity_record_id,
      mountain_id,
      trail_id,
      activity_started_at,
      minimum_distance_meters
    )
    select
      activity_owner,
      p_activity_record_id,
      match.mountain_id,
      match.trail_id,
      activity_time,
      round(match.minimum_distance::numeric, 2)
    from matches match
    on conflict (user_id, strava_activity_record_id, mountain_id) do nothing
    returning 1
  )
  select
    (select count(*)::integer from matches),
    (select count(*)::integer from inserted)
  into matched_count, inserted_count;

  update public.strava_activities
  set
    processing_status = case when matched_count > 0 then 'matched' else 'no_match' end,
    processing_error = null,
    processed_at = now()
  where id = p_activity_record_id;

  return query select matched_count, inserted_count;
end;
$$;

revoke all on function public.match_strava_activity_route(uuid, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.match_strava_activity_route(uuid, uuid, jsonb) to service_role;

-- Shared insertion path for browser geolocation and confirmed Strava matches.
-- Callers remain responsible for validating their respective evidence first.
create or replace function public.insert_authoritative_check_in(
  p_user_id uuid,
  p_mountain_id text,
  p_trail_id text,
  p_checked_in_at timestamptz,
  p_location extensions.geography,
  p_distance_to_summit_meters numeric,
  p_location_accuracy_meters numeric,
  p_verification_metadata jsonb
)
returns table (check_in_id uuid, was_created boolean)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  selected_points integer;
  selected_check_in_id uuid;
  selected_check_in_day date;
  effective_time timestamptz := coalesce(p_checked_in_at, now());
begin
  if p_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select mountain.check_in_points
  into selected_points
  from public.mountains mountain
  where mountain.id = p_mountain_id
    and mountain.published = true;

  if not found then
    raise exception 'Published mountain not found' using errcode = 'P0002';
  end if;

  if p_trail_id is not null and not exists (
    select 1
    from public.trails trail
    where trail.id = p_trail_id
      and trail.mountain_id = p_mountain_id
      and trail.published = true
  ) then
    raise exception 'Published trail not found for this mountain' using errcode = 'P0002';
  end if;

  selected_check_in_day := (effective_time at time zone 'Europe/Oslo')::date;

  insert into public.check_ins (
    user_id,
    mountain_id,
    trail_id,
    checked_in_at,
    check_in_day,
    note,
    points,
    status
  )
  values (
    p_user_id,
    p_mountain_id,
    p_trail_id,
    effective_time,
    selected_check_in_day,
    null,
    selected_points,
    'approved'
  )
  on conflict (user_id, mountain_id, check_in_day) do nothing
  returning id into selected_check_in_id;

  if selected_check_in_id is null then
    select check_in.id
    into selected_check_in_id
    from public.check_ins check_in
    where check_in.user_id = p_user_id
      and check_in.mountain_id = p_mountain_id
      and check_in.check_in_day = selected_check_in_day;

    return query select selected_check_in_id, false;
    return;
  end if;

  insert into public.check_in_verifications (
    check_in_id,
    user_id,
    location,
    distance_to_summit_meters,
    location_accuracy_meters,
    verification_metadata
  )
  values (
    selected_check_in_id,
    p_user_id,
    p_location,
    p_distance_to_summit_meters,
    p_location_accuracy_meters,
    coalesce(p_verification_metadata, '{}'::jsonb)
  );

  return query select selected_check_in_id, true;
end;
$$;

revoke all on function public.insert_authoritative_check_in(
  uuid, text, text, timestamptz, extensions.geography, numeric, numeric, jsonb
) from public, anon, authenticated;

create or replace function public.create_mountain_check_in(
  p_mountain_id text,
  p_trail_id text,
  p_note text,
  p_lat numeric,
  p_lng numeric,
  p_accuracy numeric
)
returns public.check_ins
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  current_user_id uuid := auth.uid();
  submitted_location extensions.geography;
  summit_distance_meters numeric;
  allowed_radius_meters integer;
  insertion record;
  inserted_check_in public.check_ins;
begin
  perform public.require_current_terms_acceptance();

  if current_user_id is null then
    raise exception 'Sign in required' using errcode = '42501';
  end if;

  if p_lat is null or p_lng is null then
    raise exception 'Location is required for summit check-in' using errcode = '22023';
  end if;

  if p_lat < -90 or p_lat > 90 or p_lng < -180 or p_lng > 180 then
    raise exception 'Location coordinates are outside valid latitude/longitude ranges' using errcode = '22023';
  end if;

  if p_accuracy is not null and (p_accuracy < 0 or p_accuracy > 5000) then
    raise exception 'Location accuracy is outside the accepted range' using errcode = '22023';
  end if;

  submitted_location := extensions.st_setsrid(
    extensions.st_makepoint(p_lng, p_lat),
    4326
  )::extensions.geography;

  select
    case when mountain.summit is null then null else extensions.st_distance(submitted_location, mountain.summit) end,
    mountain.check_in_radius_meters
  into summit_distance_meters, allowed_radius_meters
  from public.mountains mountain
  where mountain.id = p_mountain_id
    and mountain.published = true;

  if not found then
    raise exception 'Published mountain not found' using errcode = 'P0002';
  end if;

  if summit_distance_meters is null then
    raise exception 'Summit location is missing for this mountain' using errcode = '22023';
  end if;

  if summit_distance_meters > allowed_radius_meters then
    raise exception 'You need to be within % meters of the summit to check in.', allowed_radius_meters
      using errcode = '22023';
  end if;

  select * into insertion
  from public.insert_authoritative_check_in(
    current_user_id,
    p_mountain_id,
    p_trail_id,
    now(),
    submitted_location,
    summit_distance_meters,
    p_accuracy,
    jsonb_build_object('method', 'browser-geolocation', 'verifiedAt', now())
  );

  if not insertion.was_created then
    raise exception 'You already checked in at this summit today' using errcode = '23505';
  end if;

  select * into inserted_check_in
  from public.check_ins
  where id = insertion.check_in_id;

  return inserted_check_in;
end;
$$;

revoke all on function public.create_mountain_check_in(text, text, text, numeric, numeric, numeric) from public, anon;
grant execute on function public.create_mountain_check_in(text, text, text, numeric, numeric, numeric) to authenticated;

create or replace function public.create_mountain_check_in(
  p_mountain_id text,
  p_trail_id text,
  p_note text,
  p_lat numeric,
  p_lng numeric
)
returns public.check_ins
language sql
security definer
set search_path = public
as $$
  select public.create_mountain_check_in(
    p_mountain_id,
    p_trail_id,
    p_note,
    p_lat,
    p_lng,
    null::numeric
  );
$$;

revoke all on function public.create_mountain_check_in(text, text, text, numeric, numeric) from public, anon;
grant execute on function public.create_mountain_check_in(text, text, text, numeric, numeric) to authenticated;

create or replace function public.confirm_strava_checkin_suggestion(p_suggestion_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  current_user_id uuid := auth.uid();
  suggestion public.strava_checkin_suggestions;
  activity public.strava_activities;
  allowed_radius integer;
  insertion record;
begin
  perform public.require_current_terms_acceptance();

  if current_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select * into suggestion
  from public.strava_checkin_suggestions
  where id = p_suggestion_id
    and user_id = current_user_id
  for update;

  if not found then
    raise exception 'Strava suggestion not found' using errcode = 'P0002';
  end if;

  if suggestion.status = 'confirmed' and suggestion.check_in_id is not null then
    return jsonb_build_object(
      'status', 'confirmed',
      'checkInId', suggestion.check_in_id,
      'created', false
    );
  end if;

  if suggestion.status <> 'pending' then
    raise exception 'This Strava suggestion is no longer available' using errcode = '22023';
  end if;

  select * into activity
  from public.strava_activities
  where id = suggestion.strava_activity_record_id
    and user_id = current_user_id;

  if not found or activity.processing_status <> 'matched' then
    update public.strava_checkin_suggestions
    set status = 'invalid'
    where id = suggestion.id;

    return jsonb_build_object('status', 'invalid', 'created', false);
  end if;

  select mountain.check_in_radius_meters
  into allowed_radius
  from public.mountains mountain
  where mountain.id = suggestion.mountain_id
    and mountain.published = true
    and mountain.summit is not null;

  if not found or suggestion.minimum_distance_meters > allowed_radius then
    update public.strava_checkin_suggestions
    set status = 'invalid'
    where id = suggestion.id;

    return jsonb_build_object('status', 'invalid', 'created', false);
  end if;

  select * into insertion
  from public.insert_authoritative_check_in(
    current_user_id,
    suggestion.mountain_id,
    suggestion.trail_id,
    suggestion.activity_started_at,
    null::extensions.geography,
    suggestion.minimum_distance_meters,
    null::numeric,
    jsonb_build_object(
      'method', 'strava-user-confirmed',
      'suggestionId', suggestion.id,
      'stravaActivityId', activity.strava_activity_id,
      'confirmedAt', now()
    )
  );

  if not insertion.was_created then
    update public.strava_checkin_suggestions
    set
      status = 'invalid',
      check_in_id = insertion.check_in_id
    where id = suggestion.id;

    return jsonb_build_object(
      'status', 'already_checked_in',
      'checkInId', insertion.check_in_id,
      'created', false
    );
  end if;

  update public.strava_checkin_suggestions
  set
    status = 'confirmed',
    check_in_id = insertion.check_in_id,
    confirmed_at = now()
  where id = suggestion.id;

  return jsonb_build_object(
    'status', 'confirmed',
    'checkInId', insertion.check_in_id,
    'created', true
  );
end;
$$;

revoke all on function public.confirm_strava_checkin_suggestion(uuid) from public, anon;
grant execute on function public.confirm_strava_checkin_suggestion(uuid) to authenticated;

create or replace function public.dismiss_strava_checkin_suggestion(p_suggestion_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  update public.strava_checkin_suggestions
  set
    status = 'dismissed',
    dismissed_at = coalesce(dismissed_at, now())
  where id = p_suggestion_id
    and user_id = auth.uid()
    and status in ('pending', 'dismissed');

  if not found then
    raise exception 'Pending Strava suggestion not found' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.dismiss_strava_checkin_suggestion(uuid) from public, anon;
grant execute on function public.dismiss_strava_checkin_suggestion(uuid) to authenticated;

-- Service-only cleanup removes tokens and Strava-derived metadata while
-- preserving summit records that the user explicitly confirmed.
create or replace function public.disconnect_strava_data(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.check_in_verifications verification
  set
    location = null,
    distance_to_summit_meters = null,
    location_accuracy_meters = null,
    verification_metadata = jsonb_build_object(
      'method', 'user-confirmed-external-activity',
      'stravaDataRemovedAt', now()
    )
  where verification.user_id = p_user_id
    and verification.check_in_id in (
      select suggestion.check_in_id
      from public.strava_checkin_suggestions suggestion
      where suggestion.user_id = p_user_id
        and suggestion.status = 'confirmed'
        and suggestion.check_in_id is not null
    );

  delete from public.strava_checkin_suggestions where user_id = p_user_id;
  delete from public.strava_activities where user_id = p_user_id;
  delete from public.strava_oauth_states where user_id = p_user_id;
  delete from public.strava_connections where user_id = p_user_id;
end;
$$;

revoke all on function public.disconnect_strava_data(uuid) from public, anon, authenticated;
grant execute on function public.disconnect_strava_data(uuid) to service_role;

-- Privacy document text changes with this feature; acknowledgement remains
-- informational because requires_acceptance stays false.
insert into public.legal_document_versions (document_type, current_version, requires_acceptance)
values ('privacy', '2026-08-08', false)
on conflict (document_type) do update
set
  current_version = excluded.current_version,
  requires_acceptance = false,
  updated_at = now();

commit;
