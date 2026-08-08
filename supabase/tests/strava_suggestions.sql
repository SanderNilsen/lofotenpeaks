-- Transactional tests for optional Strava route matching and confirmation.
-- Run after 20260808000000_strava_suggested_checkins.sql. All records roll back.

begin;

do $$
begin
  if has_table_privilege('anon', 'public.strava_connections', 'select')
    or has_table_privilege('authenticated', 'public.strava_connections', 'select')
    or has_column_privilege('authenticated', 'public.strava_connections', 'access_token', 'select')
    or has_column_privilege('authenticated', 'public.strava_connections', 'refresh_token', 'select') then
    raise exception 'Browser roles can read Strava token storage';
  end if;

  if has_function_privilege(
    'authenticated',
    'public.match_strava_activity_route(uuid,uuid,jsonb)',
    'execute'
  ) or has_function_privilege(
    'authenticated',
    'public.disconnect_strava_data(uuid)',
    'execute'
  ) or has_function_privilege(
    'authenticated',
    'public.consume_strava_oauth_state(text)',
    'execute'
  ) then
    raise exception 'Authenticated users can execute service-only Strava functions';
  end if;

  if has_function_privilege('anon', 'public.confirm_strava_checkin_suggestion(uuid)', 'execute')
    or not has_function_privilege(
      'authenticated',
      'public.confirm_strava_checkin_suggestion(uuid)',
      'execute'
    ) then
    raise exception 'Suggestion confirmation grants are incorrect';
  end if;
end;
$$;

insert into auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at,
  confirmation_token,
  recovery_token,
  email_change_token_new,
  email_change
)
select
  '00000000-0000-0000-0000-000000000000'::uuid,
  test_user.id,
  'authenticated',
  'authenticated',
  test_user.email,
  '',
  '2026-08-01 00:00:00+00'::timestamptz,
  '{"provider":"email","providers":["email"]}'::jsonb,
  jsonb_build_object(
    'display_name', test_user.display_name,
    'terms_accepted', true,
    'terms_version', (
      select current_version from public.legal_document_versions where document_type = 'terms'
    ),
    'privacy_acknowledged', true,
    'privacy_version', (
      select current_version from public.legal_document_versions where document_type = 'privacy'
    )
  ),
  '2026-08-01 00:00:00+00'::timestamptz,
  '2026-08-01 00:00:00+00'::timestamptz,
  '',
  '',
  '',
  ''
from (
  values
    ('00000000-0000-4000-8000-000000000301'::uuid, 'strava-owner@test.invalid', 'Strava Owner'),
    ('00000000-0000-4000-8000-000000000302'::uuid, 'strava-other@test.invalid', 'Other Owner')
) as test_user(id, email, display_name);

insert into public.strava_oauth_states (state_hash, user_id, expires_at)
values (
  'single-use-state-hash',
  '00000000-0000-4000-8000-000000000301',
  now() + interval '10 minutes'
);

do $$
declare
  first_result uuid;
  second_result uuid;
begin
  first_result := public.consume_strava_oauth_state('single-use-state-hash');
  second_result := public.consume_strava_oauth_state('single-use-state-hash');

  if first_result is distinct from '00000000-0000-4000-8000-000000000301'::uuid
    or second_result is not null then
    raise exception 'OAuth state was not consumed exactly once';
  end if;
end;
$$;

do $$
declare
  route_origin extensions.geography := extensions.st_setsrid(
    extensions.st_makepoint(14.000000, 68.000000),
    4326
  )::extensions.geography;
  route_north extensions.geography;
  route_south extensions.geography;
begin
  route_north := extensions.st_project(route_origin, 250, radians(0));
  route_south := extensions.st_project(route_origin, 250, radians(180));

  insert into public.mountains (
    id, slug, name, region, height_meters, summit,
    check_in_radius_meters, check_in_points, difficulty, published
  ) values
    (
      'strava-route-centre', 'strava-route-centre', 'Route Centre', 'Lofoten', 500,
      route_origin, 100, 20, 'hard', true
    ),
    (
      'strava-just-inside', 'strava-just-inside', 'Just Inside', 'Lofoten', 510,
      extensions.st_project(route_origin, 99, radians(90)), 100, 15, 'moderate', true
    ),
    (
      'strava-just-outside', 'strava-just-outside', 'Just Outside', 'Lofoten', 520,
      extensions.st_project(route_origin, 101, radians(90)), 100, 15, 'moderate', true
    ),
    (
      'strava-far-away', 'strava-far-away', 'Far Away', 'Lofoten', 530,
      extensions.st_project(route_origin, 1500, radians(90)), 100, 15, 'moderate', true
    ),
    (
      'strava-unpublished', 'strava-unpublished', 'Unpublished', 'Lofoten', 540,
      route_origin, 100, 15, 'moderate', false
    );

  insert into public.trails (id, mountain_id, slug, name, difficulty, published)
  select
    mountain.id || '-trail',
    mountain.id,
    mountain.slug || '-trail',
    mountain.name || ' Trail',
    mountain.difficulty,
    mountain.published
  from public.mountains mountain
  where mountain.id like 'strava-%';

  insert into public.strava_connections (
    user_id, athlete_id, scopes, access_token, refresh_token, token_expires_at
  ) values (
    '00000000-0000-4000-8000-000000000301',
    300001,
    array['activity:read'],
    'test-access-token',
    'test-refresh-token',
    '2026-08-09 00:00:00+00'
  );

  insert into public.strava_activities (
    id, user_id, strava_activity_id, activity_name, activity_type, activity_started_at
  ) values
    (
      '00000000-0000-4000-8000-000000000311',
      '00000000-0000-4000-8000-000000000301',
      310001,
      'Morning hike',
      'Hike',
      '2026-08-08 08:00:00+00'
    ),
    (
      '00000000-0000-4000-8000-000000000312',
      '00000000-0000-4000-8000-000000000301',
      310002,
      'Evening walk',
      'Walk',
      '2026-08-08 18:00:00+00'
    );

  create temporary table strava_test_route on commit drop as
  select extensions.st_asgeojson(
    extensions.st_makeline(route_south::extensions.geometry, route_north::extensions.geometry)
  )::jsonb as geojson;
end;
$$;

do $$
declare
  match_result record;
  duplicate_activity_blocked boolean := false;
  invalid_route_blocked boolean := false;
begin
  select * into match_result
  from public.match_strava_activity_route(
    '00000000-0000-4000-8000-000000000301',
    '00000000-0000-4000-8000-000000000311',
    (select geojson from strava_test_route)
  );

  if match_result.matches_found <> 2 or match_result.suggestions_created <> 2 then
    raise exception 'Expected centre and just-inside matches, received % matches and % inserts',
      match_result.matches_found,
      match_result.suggestions_created;
  end if;

  if exists (
    select 1 from public.strava_checkin_suggestions
    where mountain_id in ('strava-just-outside', 'strava-far-away', 'strava-unpublished')
  ) then
    raise exception 'Outside, far-away, or unpublished summit produced a suggestion';
  end if;

  select * into match_result
  from public.match_strava_activity_route(
    '00000000-0000-4000-8000-000000000301',
    '00000000-0000-4000-8000-000000000311',
    (select geojson from strava_test_route)
  );

  if match_result.matches_found <> 2 or match_result.suggestions_created <> 0 then
    raise exception 'Repeated matching created duplicate suggestions';
  end if;

  select * into match_result
  from public.match_strava_activity_route(
    '00000000-0000-4000-8000-000000000301',
    '00000000-0000-4000-8000-000000000312',
    (select geojson from strava_test_route)
  );

  if match_result.suggestions_created <> 2 then
    raise exception 'A second activity should create its own two suggestions';
  end if;

  begin
    insert into public.strava_activities (
      user_id, strava_activity_id, activity_name, activity_type, activity_started_at
    ) values (
      '00000000-0000-4000-8000-000000000301',
      310001,
      'Duplicate activity',
      'Hike',
      '2026-08-08 08:00:00+00'
    );
  exception when unique_violation then
    duplicate_activity_blocked := true;
  end;

  if not duplicate_activity_blocked then
    raise exception 'Duplicate Strava activity was not blocked';
  end if;

  begin
    perform public.match_strava_activity_route(
      '00000000-0000-4000-8000-000000000301',
      '00000000-0000-4000-8000-000000000311',
      '{"type":"LineString","coordinates":[[14,95],[14.1,95.1]]}'::jsonb
    );
  exception when others then
    invalid_route_blocked := true;
  end;

  if not invalid_route_blocked then
    raise exception 'Invalid coordinates were accepted';
  end if;

  if exists (select 1 from public.check_ins where user_id = '00000000-0000-4000-8000-000000000301') then
    raise exception 'Route matching awarded a check-in before confirmation';
  end if;
end;
$$;

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000301', true);
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-000000000301","role":"authenticated"}',
  true
);

do $$
declare
  first_suggestion uuid;
  duplicate_suggestion uuid;
  dismissed_suggestion uuid;
  first_result jsonb;
  retry_result jsonb;
  duplicate_result jsonb;
begin
  select suggestion.id into first_suggestion
  from public.strava_checkin_suggestions suggestion
  where suggestion.strava_activity_record_id = '00000000-0000-4000-8000-000000000311'
    and suggestion.mountain_id = 'strava-route-centre';

  first_result := public.confirm_strava_checkin_suggestion(first_suggestion);
  retry_result := public.confirm_strava_checkin_suggestion(first_suggestion);

  if first_result->>'status' <> 'confirmed' or (first_result->>'created')::boolean is not true then
    raise exception 'First confirmation did not create an authoritative check-in';
  end if;

  if retry_result->>'status' <> 'confirmed' or (retry_result->>'created')::boolean is not false then
    raise exception 'Confirmation retry was not idempotent';
  end if;

  select suggestion.id into duplicate_suggestion
  from public.strava_checkin_suggestions suggestion
  where suggestion.strava_activity_record_id = '00000000-0000-4000-8000-000000000312'
    and suggestion.mountain_id = 'strava-route-centre';

  duplicate_result := public.confirm_strava_checkin_suggestion(duplicate_suggestion);

  if duplicate_result->>'status' <> 'already_checked_in'
    or (duplicate_result->>'created')::boolean is not false then
    raise exception 'Existing daily summit check-in did not prevent a duplicate reward';
  end if;

  select suggestion.id into dismissed_suggestion
  from public.strava_checkin_suggestions suggestion
  where suggestion.strava_activity_record_id = '00000000-0000-4000-8000-000000000312'
    and suggestion.mountain_id = 'strava-just-inside';

  perform public.dismiss_strava_checkin_suggestion(dismissed_suggestion);
  perform public.dismiss_strava_checkin_suggestion(dismissed_suggestion);

  if not exists (
    select 1 from public.strava_checkin_suggestions
    where id = dismissed_suggestion and status = 'dismissed'
  ) then
    raise exception 'Suggestion dismissal was not retained';
  end if;
end;
$$;

reset role;

do $$
declare
  repeated_result record;
begin
  if (select count(*) from public.check_ins where user_id = '00000000-0000-4000-8000-000000000301') <> 1 then
    raise exception 'Confirmation retry or duplicate activity created more than one rewarded check-in';
  end if;

  if not exists (
    select 1 from public.check_ins
    where user_id = '00000000-0000-4000-8000-000000000301'
      and mountain_id = 'strava-route-centre'
      and points = 20
      and status = 'approved'
  ) then
    raise exception 'Authoritative mountain points or approved status were not used';
  end if;

  select * into repeated_result
  from public.match_strava_activity_route(
    '00000000-0000-4000-8000-000000000301',
    '00000000-0000-4000-8000-000000000312',
    (select geojson from strava_test_route)
  );

  if repeated_result.suggestions_created <> 0 or not exists (
    select 1 from public.strava_checkin_suggestions
    where strava_activity_record_id = '00000000-0000-4000-8000-000000000312'
      and mountain_id = 'strava-just-inside'
      and status = 'dismissed'
  ) then
    raise exception 'Dismissed suggestion reappeared after synchronization';
  end if;

  perform public.disconnect_strava_data('00000000-0000-4000-8000-000000000301');

  if exists (
    select 1 from public.strava_connections where user_id = '00000000-0000-4000-8000-000000000301'
  ) or exists (
    select 1 from public.strava_activities where user_id = '00000000-0000-4000-8000-000000000301'
  ) or exists (
    select 1 from public.strava_checkin_suggestions where user_id = '00000000-0000-4000-8000-000000000301'
  ) then
    raise exception 'Disconnect did not remove Strava-derived records';
  end if;

  if (select count(*) from public.check_ins where user_id = '00000000-0000-4000-8000-000000000301') <> 1 then
    raise exception 'Disconnect removed a confirmed Lofoten Peaks check-in';
  end if;

  if not exists (
    select 1
    from public.check_in_verifications verification
    join public.check_ins check_in on check_in.id = verification.check_in_id
    where check_in.user_id = '00000000-0000-4000-8000-000000000301'
      and verification.location is null
      and verification.distance_to_summit_meters is null
      and verification.verification_metadata->>'method' = 'user-confirmed-external-activity'
  ) then
    raise exception 'Disconnect did not scrub Strava confirmation evidence';
  end if;
end;
$$;

rollback;

select 'strava_suggestions assertions passed' as result;
