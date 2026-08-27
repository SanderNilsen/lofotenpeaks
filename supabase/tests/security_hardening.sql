-- Read-only assertions for 20260826000000_security_hardening.sql.

do $$
declare
  leaderboard_definition text;
  discussion_definition text;
  deletion_definition text;
begin
  if not has_column_privilege('authenticated', 'public.profiles', 'display_name', 'update')
    or not has_column_privilege('authenticated', 'public.profiles', 'bio', 'update') then
    raise exception 'Authenticated users cannot update the intended profile fields';
  end if;

  if has_column_privilege('authenticated', 'public.profiles', 'points_total', 'update')
    or has_column_privilege('authenticated', 'public.profiles', 'username', 'update')
    or has_column_privilege('authenticated', 'public.profiles', 'avatar_url', 'update')
    or has_column_privilege('authenticated', 'public.profiles', 'created_at', 'update') then
    raise exception 'Profile UPDATE privileges expose protected columns';
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.profiles'::regclass and conname = 'profiles_bio_length'
  ) or not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.mountains'::regclass and conname = 'mountains_slug_format'
  ) or not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.trails'::regclass and conname = 'trails_route_geojson_valid'
  ) or not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.trail_images'::regclass and conname = 'trail_images_credit_url_format'
  ) or not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.route_corrections'::regclass
      and conname = 'route_corrections_observed_not_future'
  ) then
    raise exception 'One or more security validation constraints are missing';
  end if;

  if exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'trail_images'
      and policyname = 'Trail images are public'
  ) or not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'trail_images'
      and policyname = 'Published trail images are public'
  ) then
    raise exception 'Trail image visibility is not limited to published guides';
  end if;

  if has_function_privilege(
    'anon',
    'public.admin_create_mountain_guide(text,text,text,text,integer,numeric,numeric,public.difficulty_level,text,text,text,text,numeric,integer,text,numeric,numeric,integer,integer,text,jsonb,text,jsonb,jsonb)',
    'execute'
  ) or has_function_privilege(
    'anon',
    'public.admin_add_trail_image(text,text,text,text,text,text,integer)',
    'execute'
  ) or has_function_privilege(
    'anon',
    'public.admin_moderate_community_content(text,uuid,uuid,text,text,text)',
    'execute'
  ) then
    raise exception 'Anonymous users retain access to an administrator RPC';
  end if;

  leaderboard_definition := pg_get_functiondef(
    'public.get_leaderboard(text,text,integer,integer,text)'::regprocedure
  );
  if position('coalesce(p_limit, 20)' in leaderboard_definition) = 0
    or position('char_length(clean_search) > 60' in leaderboard_definition) = 0 then
    raise exception 'Leaderboard bounds are incomplete';
  end if;

  discussion_definition := pg_get_functiondef(
    'public.get_community_discussions(text,text,text,text,integer,integer)'::regprocedure
  );
  if position('char_length(clean_search) > 100' in discussion_definition) = 0 then
    raise exception 'Community search length is not bounded';
  end if;

  deletion_definition := pg_get_functiondef('public.delete_my_account(text)'::regprocedure);
  if position('last_sign_in_at' in deletion_definition) = 0
    or position('auth.jwt()->>''iat''' in deletion_definition) > 0 then
    raise exception 'Account deletion does not require a real recent sign-in';
  end if;
end;
$$;

select 'security_hardening assertions passed' as result;
