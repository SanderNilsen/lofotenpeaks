-- Transactional tests for Community ownership, public visibility, moderation, and abuse controls.
-- Run after 20260809000000_community_forum.sql. All records are rolled back.

begin;

do $$
begin
  if not has_function_privilege(
    'anon',
    'public.get_community_discussions(text,text,text,text,integer,integer)',
    'execute'
  ) then
    raise exception 'Anonymous visitors cannot browse Community discussions';
  end if;

  if has_function_privilege(
    'anon',
    'public.create_community_discussion(text,text,text,text)',
    'execute'
  ) then
    raise exception 'Anonymous visitors can create Community discussions';
  end if;

  if has_table_privilege('anon', 'public.community_discussions', 'select')
    or has_table_privilege('authenticated', 'public.community_discussions', 'select')
    or has_table_privilege('authenticated', 'public.community_replies', 'select')
    or has_table_privilege('authenticated', 'public.community_helpful_votes', 'select') then
    raise exception 'Community clients can bypass the filtered RPC boundary';
  end if;

  if has_table_privilege('anon', 'public.content_reports', 'select') then
    raise exception 'Anonymous visitors can read private content reports';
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
  '2026-08-09 08:00:00+00'::timestamptz,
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
  '2026-08-09 08:00:00+00'::timestamptz,
  '2026-08-09 08:00:00+00'::timestamptz,
  '',
  '',
  '',
  ''
from (
  values
    ('00000000-0000-4000-8000-000000000301'::uuid, 'community-owner@test.invalid', 'Community Owner'),
    ('00000000-0000-4000-8000-000000000302'::uuid, 'community-other@test.invalid', 'Community Other'),
    ('00000000-0000-4000-8000-000000000303'::uuid, 'community-admin@test.invalid', 'Community Admin')
) as test_user(id, email, display_name);

insert into public.admin_users (user_id)
values ('00000000-0000-4000-8000-000000000303'::uuid);

insert into public.mountains (
  id,
  slug,
  name,
  region,
  height_meters,
  difficulty,
  published
)
values (
  'community-test-mountain',
  'community-test-mountain',
  'Community Test Mountain',
  'Lofoten',
  500,
  'moderate'::public.difficulty_level,
  true
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000301', true);
select set_config(
  'request.jwt.claims',
  jsonb_build_object(
    'sub', '00000000-0000-4000-8000-000000000301',
    'role', 'authenticated',
    'iat', floor(extract(epoch from now()))::bigint
  )::text,
  true
);

do $$
declare
  discussion_id uuid;
  deleted_discussion_id uuid;
  short_title_blocked boolean := false;
  rate_limit_blocked boolean := false;
  own_helpful_blocked boolean := false;
  public_shape jsonb;
begin
  discussion_id := public.create_community_discussion(
    'hikes-conditions',
    'Community route conditions test',
    'Conditions from a fixed test date. <script>alert(1)</script> This must remain plain text.',
    'community-test-mountain'
  );

  deleted_discussion_id := public.create_community_discussion(
    'gear-equipment',
    'Community equipment test topic',
    'A second rollback-only discussion used to verify database rate limiting.',
    null
  );

  perform public.create_community_discussion(
    'trip-planning',
    'Community trip planning test',
    'A third rollback-only discussion used to verify database rate limiting.',
    null
  );

  perform public.create_community_reply(
    discussion_id,
    'An owner-authored reply used to verify reply ownership enforcement.'
  );

  begin
    perform public.create_community_discussion(
      'trip-planning',
      'Community rate limit test topic',
      'The fourth discussion in one hour must be blocked by the database.',
      null
    );
  exception when sqlstate 'P0001' then
    rate_limit_blocked := true;
  end;

  if not rate_limit_blocked then
    raise exception 'Community discussion rate limiting did not block the fourth post';
  end if;

  begin
    perform public.create_community_discussion(
      'trip-planning',
      'Short',
      'This body is long enough but the title is intentionally too short.',
      null
    );
  exception when sqlstate '22023' then
    short_title_blocked := true;
  end;

  if not short_title_blocked then
    raise exception 'Community title length validation was not enforced';
  end if;

  begin
    perform public.toggle_community_helpful('community_discussion', discussion_id);
  exception when sqlstate '22023' then
    own_helpful_blocked := true;
  end;

  if not own_helpful_blocked then
    raise exception 'A user can mark their own Community contribution as helpful';
  end if;

  perform public.update_own_community_discussion(
    discussion_id,
    'hikes-conditions',
    'Community route conditions test',
    'Updated conditions from a fixed date. <script>alert(1)</script> This must remain plain text.',
    'community-test-mountain'
  );

  perform public.delete_own_community_discussion(deleted_discussion_id);

  if exists (
    select 1 from public.get_community_discussions(null, null, 'recent', null, 20, 0)
    where id = deleted_discussion_id
  ) then
    raise exception 'An author-deleted discussion remains in public Community lists';
  end if;

  select to_jsonb(item) into public_shape
  from public.get_community_discussion(discussion_id) as item;

  if coalesce((public_shape->>'is_owner')::boolean, false) is not true then
    raise exception 'Discussion ownership is not represented for the signed-in author';
  end if;

  if public_shape ? 'author_user_id'
    or public_shape ? 'email'
    or public_shape ? 'location'
    or public_shape ? 'latitude'
    or public_shape ? 'longitude' then
    raise exception 'Public Community response exposes an internal or private field';
  end if;

  if public_shape->>'body' not like '%<script>alert(1)</script>%' then
    raise exception 'Community plain-text input was unexpectedly transformed';
  end if;
end;
$$;

reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000302', true);
select set_config(
  'request.jwt.claims',
  jsonb_build_object(
    'sub', '00000000-0000-4000-8000-000000000302',
    'role', 'authenticated',
    'iat', floor(extract(epoch from now()))::bigint
  )::text,
  true
);

do $$
declare
  v_discussion_id uuid;
  reply_id uuid;
  deleted_reply_id uuid;
  report_id uuid;
  cross_edit_blocked boolean := false;
  cross_delete_blocked boolean := false;
  cross_reply_edit_blocked boolean := false;
  duplicate_report_blocked boolean := false;
  own_report_blocked boolean := false;
  moderation_blocked boolean := false;
  reply_shape jsonb;
begin
  select id into v_discussion_id
  from public.get_community_discussions(null, null, 'recent', 'Community route conditions test', 10, 0)
  where title = 'Community route conditions test';

  begin
    perform public.update_own_community_discussion(
      v_discussion_id,
      'hikes-conditions',
      'Attempted cross-account edit',
      'Another user must not be able to update this Community discussion.',
      'community-test-mountain'
    );
  exception when sqlstate 'P0002' then
    cross_edit_blocked := true;
  end;

  begin
    perform public.delete_own_community_discussion(v_discussion_id);
  exception when sqlstate 'P0002' then
    cross_delete_blocked := true;
  end;

  if not cross_edit_blocked or not cross_delete_blocked then
    raise exception 'Community discussion ownership enforcement failed';
  end if;

  reply_id := public.create_community_reply(
    v_discussion_id,
    'This rollback-only reply contains a practical answer for the test discussion.'
  );

  perform public.update_own_community_reply(
    reply_id,
    'This edited rollback-only reply contains a practical answer for the test discussion.'
  );

  deleted_reply_id := public.create_community_reply(
    v_discussion_id,
    'This temporary reply is deleted to verify author deletion and thread preservation.'
  );
  perform public.delete_own_community_reply(deleted_reply_id);

  if not exists (
    select 1 from public.get_community_replies(v_discussion_id, 10, 0)
    where id = deleted_reply_id
      and deleted_at is not null
      and body = 'This reply was deleted by its author.'
  ) then
    raise exception 'Author reply deletion did not preserve a safe thread placeholder';
  end if;

  if public.toggle_community_helpful('community_discussion', v_discussion_id) is not true
    or public.toggle_community_helpful('community_discussion', v_discussion_id) is not false
    or public.toggle_community_helpful('community_discussion', v_discussion_id) is not true then
    raise exception 'Helpful toggle did not add, remove, and re-add deterministically';
  end if;

  if (
    select helpful_count from public.get_community_discussion(v_discussion_id)
  ) <> 1 then
    raise exception 'Duplicate helpful records were created for one user and discussion';
  end if;

  report_id := public.submit_content_report(
    'community_discussion',
    v_discussion_id,
    'dangerous',
    'Rollback-only report used to verify private moderation data.'
  );

  begin
    perform public.submit_content_report(
      'community_discussion',
      v_discussion_id,
      'dangerous',
      'A duplicate open report must not be accepted.'
    );
  exception when sqlstate '23505' then
    duplicate_report_blocked := true;
  end;

  begin
    perform public.submit_content_report(
      'community_reply',
      reply_id,
      'spam',
      null
    );
  exception when sqlstate '22023' then
    own_report_blocked := true;
  end;

  if not duplicate_report_blocked or not own_report_blocked then
    raise exception 'Community report duplicate or self-report protection failed';
  end if;

  if (
    select count(*) from public.content_reports where reporter_user_id = auth.uid()
  ) <> 1 then
    raise exception 'A reporter cannot read their own report or can read unexpected reports';
  end if;

  begin
    perform 1 from public.get_admin_community_reports();
  exception when insufficient_privilege then
    moderation_blocked := true;
  end;

  if not moderation_blocked then
    raise exception 'A non-admin can read the Community moderation queue';
  end if;

  select to_jsonb(item) into reply_shape
  from public.get_community_replies(v_discussion_id, 10, 0) as item
  where item.id = reply_id;

  if coalesce((reply_shape->>'is_owner')::boolean, false) is not true
    or reply_shape ? 'author_user_id'
    or reply_shape ? 'email' then
    raise exception 'Community reply response exposes private fields or loses ownership context';
  end if;

  begin
    perform public.update_own_community_reply(
      (
        select owner_reply.id from public.get_community_replies(v_discussion_id, 10, 0) as owner_reply
        where owner_reply.is_owner = false
          and owner_reply.body like 'An owner-authored reply%'
        limit 1
      ),
      'Attempted cross-account reply edit'
    );
  exception when sqlstate 'P0002' then
    cross_reply_edit_blocked := true;
  end;

  if not cross_reply_edit_blocked then
    raise exception 'Community reply ownership enforcement failed';
  end if;

  if report_id is null then
    raise exception 'Community report was not created';
  end if;
end;
$$;

reset role;

set local role anon;
select set_config('request.jwt.claim.sub', '', true);
select set_config('request.jwt.claims', '{"role":"anon"}', true);

do $$
declare
  v_discussion_id uuid;
  list_count integer;
  filtered_count integer;
  public_shape jsonb;
begin
  select id into v_discussion_id
  from public.get_community_discussions(null, null, 'recent', null, 20, 0)
  where title = 'Community route conditions test';

  if v_discussion_id is null then
    raise exception 'Logged-out visitors cannot browse a published Community discussion';
  end if;

  select count(*) into list_count
  from public.get_community_discussions(null, null, 'recent', null, 20, 0)
  where title in (
    'Community route conditions test',
    'Community equipment test topic',
    'Community trip planning test'
  );

  select count(*) into filtered_count
  from public.get_community_discussions(null, 'community-test-mountain', 'recent', null, 20, 0);

  if list_count <> 2 or filtered_count <> 1 then
    raise exception 'Community list pagination or related-hike filtering returned unexpected results';
  end if;

  select to_jsonb(item) into public_shape
  from public.get_community_discussion(v_discussion_id) as item;

  if coalesce((public_shape->>'is_owner')::boolean, true) is true
    or public_shape ? 'author_user_id'
    or public_shape ? 'email'
    or public_shape ? 'location'
    or public_shape ? 'latitude'
    or public_shape ? 'longitude' then
    raise exception 'Logged-out Community response exposes ownership, identity, or location data';
  end if;
end;
$$;

reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000303', true);
select set_config(
  'request.jwt.claims',
  jsonb_build_object(
    'sub', '00000000-0000-4000-8000-000000000303',
    'role', 'authenticated',
    'iat', floor(extract(epoch from now()))::bigint
  )::text,
  true
);

do $$
declare
  v_discussion_id uuid;
  v_report_id uuid;
begin
  select report.target_id, report.report_id into v_discussion_id, v_report_id
  from public.get_admin_community_reports() as report
  where report.title = 'Community route conditions test'
  limit 1;

  if v_report_id is null then
    raise exception 'Administrator cannot read reported Community content';
  end if;

  perform public.admin_moderate_community_content(
    'community_discussion',
    v_discussion_id,
    v_report_id,
    'hide',
    'Temporarily hidden by rollback-only test.',
    'Private rollback-only moderation note.'
  );

  if not exists (
    select 1 from public.moderation_actions
    where content_type = 'community_discussion'
      and target_id = v_discussion_id::text
      and internal_note = 'Private rollback-only moderation note.'
  ) then
    raise exception 'Community moderation action was not recorded in the audit log';
  end if;
end;
$$;

reset role;

set local role anon;
select set_config('request.jwt.claim.sub', '', true);
select set_config('request.jwt.claims', '{"role":"anon"}', true);

do $$
begin
  if exists (
    select 1 from public.get_community_discussions(null, null, 'recent', null, 20, 0)
    where title = 'Community route conditions test'
  ) then
    raise exception 'Hidden Community content remains visible in public lists';
  end if;
end;
$$;

reset role;

rollback;
