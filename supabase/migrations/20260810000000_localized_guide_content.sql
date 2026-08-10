-- Localized editorial copy for the existing mountain and trail identities.
-- English remains in the base tables; Norwegian overlays live here and safely fall back to English.

create table if not exists public.mountain_translations (
  mountain_id text not null references public.mountains(id) on delete cascade,
  locale text not null,
  summary text,
  description text,
  seo_title text,
  seo_description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (mountain_id, locale),
  constraint mountain_translations_locale_check check (locale in ('nb', 'en'))
);

create table if not exists public.trail_translations (
  trail_id text not null references public.trails(id) on delete cascade,
  locale text not null,
  summary text,
  description text,
  estimated_duration text,
  route_note text,
  safety_notes jsonb not null default '[]'::jsonb,
  guide jsonb not null default '{}'::jsonb,
  seo_title text,
  seo_description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (trail_id, locale),
  constraint trail_translations_locale_check check (locale in ('nb', 'en')),
  constraint trail_translations_safety_notes_array check (jsonb_typeof(safety_notes) = 'array'),
  constraint trail_translations_guide_object check (jsonb_typeof(guide) = 'object')
);

create table if not exists public.trail_image_translations (
  trail_image_id bigint not null references public.trail_images(id) on delete cascade,
  locale text not null,
  alt text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (trail_image_id, locale),
  constraint trail_image_translations_locale_check check (locale in ('nb', 'en'))
);

create index if not exists mountain_translations_locale_idx
  on public.mountain_translations(locale, mountain_id);
create index if not exists trail_translations_locale_idx
  on public.trail_translations(locale, trail_id);
create index if not exists trail_image_translations_locale_idx
  on public.trail_image_translations(locale, trail_image_id);

drop trigger if exists mountain_translations_set_updated_at on public.mountain_translations;
create trigger mountain_translations_set_updated_at
before update on public.mountain_translations
for each row execute function public.set_updated_at();

drop trigger if exists trail_translations_set_updated_at on public.trail_translations;
create trigger trail_translations_set_updated_at
before update on public.trail_translations
for each row execute function public.set_updated_at();

drop trigger if exists trail_image_translations_set_updated_at on public.trail_image_translations;
create trigger trail_image_translations_set_updated_at
before update on public.trail_image_translations
for each row execute function public.set_updated_at();

alter table public.mountain_translations enable row level security;
alter table public.trail_translations enable row level security;
alter table public.trail_image_translations enable row level security;

drop policy if exists "Published mountain translations are public" on public.mountain_translations;
create policy "Published mountain translations are public"
on public.mountain_translations for select
using (
  exists (
    select 1 from public.mountains
    where mountains.id = mountain_translations.mountain_id
      and (mountains.published = true or public.is_admin())
  )
);

drop policy if exists "Published trail translations are public" on public.trail_translations;
create policy "Published trail translations are public"
on public.trail_translations for select
using (
  public.is_admin()
  or exists (
    select 1
    from public.trails
    join public.mountains on mountains.id = trails.mountain_id
    where trails.id = trail_translations.trail_id
      and trails.published = true
      and mountains.published = true
  )
);

drop policy if exists "Published trail image translations are public" on public.trail_image_translations;
create policy "Published trail image translations are public"
on public.trail_image_translations for select
using (
  public.is_admin()
  or exists (
    select 1
    from public.trail_images
    join public.trails on trails.id = trail_images.trail_id
    join public.mountains on mountains.id = trails.mountain_id
    where trail_images.id = trail_image_translations.trail_image_id
      and trails.published = true
      and mountains.published = true
  )
);

drop policy if exists "Admins can insert mountain translations" on public.mountain_translations;
create policy "Admins can insert mountain translations"
on public.mountain_translations for insert
with check (public.is_admin());
drop policy if exists "Admins can update mountain translations" on public.mountain_translations;
create policy "Admins can update mountain translations"
on public.mountain_translations for update
using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Admins can delete mountain translations" on public.mountain_translations;
create policy "Admins can delete mountain translations"
on public.mountain_translations for delete
using (public.is_admin());

drop policy if exists "Admins can insert trail translations" on public.trail_translations;
create policy "Admins can insert trail translations"
on public.trail_translations for insert
with check (public.is_admin());
drop policy if exists "Admins can update trail translations" on public.trail_translations;
create policy "Admins can update trail translations"
on public.trail_translations for update
using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Admins can delete trail translations" on public.trail_translations;
create policy "Admins can delete trail translations"
on public.trail_translations for delete
using (public.is_admin());

drop policy if exists "Admins can insert trail image translations" on public.trail_image_translations;
create policy "Admins can insert trail image translations"
on public.trail_image_translations for insert
with check (public.is_admin());
drop policy if exists "Admins can update trail image translations" on public.trail_image_translations;
create policy "Admins can update trail image translations"
on public.trail_image_translations for update
using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Admins can delete trail image translations" on public.trail_image_translations;
create policy "Admins can delete trail image translations"
on public.trail_image_translations for delete
using (public.is_admin());

grant select on public.mountain_translations, public.trail_translations, public.trail_image_translations
to anon, authenticated;
grant insert, update, delete on public.mountain_translations, public.trail_translations, public.trail_image_translations
to authenticated;

comment on table public.mountain_translations is
  'Localized editorial mountain copy. Base mountain rows remain the English source and shared factual identity.';
comment on table public.trail_translations is
  'Localized editorial trail copy. Coordinates, GPX data, difficulty and other facts remain in public.trails.';
