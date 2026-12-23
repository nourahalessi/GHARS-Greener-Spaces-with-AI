-- =====================================================================
-- إنشاء جداول المنصة (المدن، والنباتات، والمشاريع، وخطط الغرس، وصور المتابعة) وقيودها.
-- يفعّل سياسات RLS حتى لا يرى كل مستخدم إلا بياناته، مع قراءة عامة لبيانات المدن والنباتات.
-- يُنشئ مساحة تخزين الصور ghars-photos وسياساتها (كل مستخدم في مجلده فقط).
-- مرتبط بـ: supabase/seed.sql (البيانات الأولية)، و lib/types.ts (الأنواع المقابلة في الكود).
-- =====================================================================

-- ---------- الأنواع (قيم مسموحة) ----------
-- المناخات: hot_dry (حار جاف)، coastal_humid (ساحلي رطب)، temperate (معتدل)
-- أنواع المساحات: roof (سطح)، yard (فناء)، balcony (شرفة)، school_garden (حديقة مدرسة)
-- توفر السقي: daily (يومي)، weekly (أسبوعي)، limited (محدود)
-- الاحتياج من الماء: low، medium، high
-- التقييم: good (جيد)، medium (متوسط)، needs_improvement (يحتاج إلى تحسين)

-- ---------- المدن ----------
create table if not exists public.cities (
  id        serial primary key,
  name      text not null unique,
  country   text not null default '',
  climate   text not null check (climate in ('hot_dry', 'coastal_humid', 'temperate'))
);

-- ---------- النباتات ----------
create table if not exists public.plants (
  id               serial primary key,
  name_ar          text not null unique,
  scientific_name  text not null,
  climates         text[] not null check (
                     climates <@ array['hot_dry','coastal_humid','temperate']::text[]
                     and cardinality(climates) > 0),
  water_need       text not null check (water_need in ('low', 'medium', 'high')),
  sun_min          numeric(4,1) not null check (sun_min >= 0 and sun_min <= 24),
  sun_max          numeric(4,1) not null check (sun_max >= 0 and sun_max <= 24),
  mature_size      text not null,
  space_types      text[] not null check (
                     space_types <@ array['roof','yard','balcony','school_garden']::text[]
                     and cardinality(space_types) > 0),
  care_note        text not null default '',
  source_page      integer check (source_page > 0),  -- رقم الصفحة في «دليل النباتات بمنطقة الرياض»
  check (sun_min <= sun_max)
);

create index if not exists plants_climates_idx on public.plants using gin (climates);
create index if not exists plants_space_types_idx on public.plants using gin (space_types);

-- ---------- المشاريع ----------
create table if not exists public.projects (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  city_id     integer not null references public.cities (id),
  space_type  text not null check (space_type in ('roof', 'yard', 'balcony', 'school_garden')),
  area        numeric(10,2) not null check (area > 0 and area <= 10000),
  sun_hours   numeric(4,1) not null check (sun_hours >= 0 and sun_hours <= 24),
  watering    text not null check (watering in ('daily', 'weekly', 'limited')),
  rating      text check (rating in ('good', 'medium', 'needs_improvement')),
  notes       jsonb not null default '[]'::jsonb,  -- مصفوفة ملاحظات نصية (2–5)
  ai_fallback boolean not null default false,       -- true إذا جاء التقييم من القواعد البديلة
  created_at  timestamptz not null default now()
);

create index if not exists projects_user_idx on public.projects (user_id, created_at desc);

-- ---------- نباتات خطة الغرس ----------
create table if not exists public.project_plants (
  project_id  uuid not null references public.projects (id) on delete cascade,
  plant_id    integer not null references public.plants (id),
  reason      text not null default '',
  rank        smallint not null default 1,
  added_at    timestamptz not null default now(),
  primary key (project_id, plant_id)
);

-- ---------- صور المتابعة ----------
create table if not exists public.growth_photos (
  id                 uuid primary key default gen_random_uuid(),
  project_id         uuid not null references public.projects (id) on delete cascade,
  photo_path         text not null,             -- المسار داخل حاوية ghars-photos
  uploaded_at        timestamptz not null default now(),
  comparison_report  jsonb                      -- {change, plant_status, tips[], compared_with, generated_at}
);

create index if not exists growth_photos_project_idx on public.growth_photos (project_id, uploaded_at desc);

-- =====================================================================
-- أمن مستوى الصف (RLS)
-- =====================================================================
alter table public.cities          enable row level security;
alter table public.plants          enable row level security;
alter table public.projects        enable row level security;
alter table public.project_plants  enable row level security;
alter table public.growth_photos   enable row level security;

-- المدن والنباتات: قراءة عامة فقط (لا كتابة من العملاء)
drop policy if exists "cities_read_all" on public.cities;
create policy "cities_read_all" on public.cities for select using (true);

drop policy if exists "plants_read_all" on public.plants;
create policy "plants_read_all" on public.plants for select using (true);

-- المشاريع: كل مستخدم يرى ويعدّل مشاريعه فقط
drop policy if exists "projects_owner_all" on public.projects;
create policy "projects_owner_all" on public.projects
  for all
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- نباتات الخطة: عبر ملكية المشروع
drop policy if exists "project_plants_owner_all" on public.project_plants;
create policy "project_plants_owner_all" on public.project_plants
  for all
  using (exists (select 1 from public.projects p
                 where p.id = project_id and p.user_id = (select auth.uid())))
  with check (exists (select 1 from public.projects p
                      where p.id = project_id and p.user_id = (select auth.uid())));

-- صور المتابعة: عبر ملكية المشروع، والمسار يجب أن يبدأ بمعرّف المستخدم
drop policy if exists "growth_photos_owner_all" on public.growth_photos;
create policy "growth_photos_owner_all" on public.growth_photos
  for all
  using (exists (select 1 from public.projects p
                 where p.id = project_id and p.user_id = (select auth.uid())))
  with check (
    exists (select 1 from public.projects p
            where p.id = project_id and p.user_id = (select auth.uid()))
    and split_part(photo_path, '/', 1) = (select auth.uid())::text
  );

-- =====================================================================
-- صلاحيات الوصول للجداول
-- =====================================================================
grant usage on schema public to anon, authenticated;
grant select on public.cities, public.plants to anon, authenticated;
grant select, insert, update, delete on public.projects, public.project_plants, public.growth_photos to authenticated;

-- =====================================================================
-- التخزين (Storage): حاوية خاصة للصور، 5 ميغابايت، JPG/PNG/WEBP فقط
-- كل مستخدم يرفع ويقرأ داخل مجلد باسم معرّفه فقط: <user_id>/<file>
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ghars-photos', 'ghars-photos', false, 5242880,
        array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "ghars_photos_owner_select" on storage.objects;
create policy "ghars_photos_owner_select" on storage.objects
  for select to authenticated
  using (bucket_id = 'ghars-photos'
         and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "ghars_photos_owner_insert" on storage.objects;
create policy "ghars_photos_owner_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'ghars-photos'
              and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "ghars_photos_owner_delete" on storage.objects;
create policy "ghars_photos_owner_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'ghars-photos'
         and (storage.foldername(name))[1] = (select auth.uid())::text);
