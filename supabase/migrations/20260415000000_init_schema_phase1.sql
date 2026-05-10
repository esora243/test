-- Phase 1 initial schema for Hugmeid
-- Generated from 要件定義（v1.2）+ 仕様確定メモ（2026-04-15）

create extension if not exists pgcrypto;

do $$
begin
  create type line_friend_status as enum ('active', 'unsubscribed', 'unknown');
exception
  when duplicate_object then null;
end;
$$;

do $$
begin
  create type syllabus_source_type as enum ('official', 'manual_user', 'manual_import');
exception
  when duplicate_object then null;
end;
$$;

create table if not exists universities (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  region_code text,
  prefecture text,
  city text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists admin_users (
  id uuid primary key default gen_random_uuid(),
  supabase_auth_uid uuid not null unique,
  email text not null unique,
  role text not null default 'admin',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

comment on table admin_users is
  'First admin must be inserted with the Supabase service role during bootstrap. Normal users cannot self-register as admins.';

create table if not exists admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_admin_user_id uuid not null references admin_users(id),
  action text not null,
  resource_type text not null,
  resource_id text,
  details jsonb,
  created_at timestamptz not null default now()
);

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  line_uid text not null unique,
  supabase_auth_uid uuid unique,
  line_login_provider text not null default 'line_login',
  gender text,
  university_id uuid references universities(id),
  graduation_year int4,
  is_profile_complete boolean not null default false,
  consent_marketing_at timestamptz,
  line_friend_status line_friend_status not null default 'unknown',
  push_enabled boolean not null default false,
  deactivated_at timestamptz,
  graduation_year_updated_at timestamptz,
  graduation_year_updated_by uuid references users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists clubs (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists specialties (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists user_club_memberships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  club_id uuid not null references clubs(id),
  created_at timestamptz not null default now(),
  unique (user_id, club_id)
);

create table if not exists user_desired_specialties (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  specialty_id uuid not null references specialties(id),
  created_at timestamptz not null default now(),
  unique (user_id, specialty_id),
  unique (user_id)
);

create table if not exists job_categories (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists employment_types (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists jobs (
  id uuid primary key default gen_random_uuid(),
  external_source text not null,
  external_id text not null,
  external_slug text,
  title text not null,
  job_category_id uuid not null references job_categories(id),
  employment_type_id uuid not null references employment_types(id),
  university_id uuid references universities(id),
  location_pref text,
  summary text,
  description_md text,
  is_active boolean not null default true,
  published_at timestamptz,
  source_last_modified_at timestamptz,
  synced_at timestamptz not null default now(),
  slug text,
  apply_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (external_source, external_id)
);

create table if not exists bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  job_id uuid not null references jobs(id),
  content_type text not null default 'job',
  source_system text not null default 'cms',
  created_at timestamptz not null default now(),
  unique (user_id, content_type, job_id)
);

create table if not exists push_campaigns (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  message_title text,
  message_body text,
  target_university_id uuid references universities(id),
  target_graduation_year int4,
  segment_match_mode text not null default 'and',
  is_draft boolean not null default true,
  created_by_admin_user_id uuid not null references admin_users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists push_runs (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references push_campaigns(id) on delete cascade,
  status text not null default 'queued',
  target_count int not null default 0,
  sent_count int not null default 0,
  failed_count int not null default 0,
  started_at timestamptz,
  finished_at timestamptz,
  created_by_admin_user_id uuid not null references admin_users(id),
  created_at timestamptz not null default now()
);

create table if not exists push_targets (
  id uuid primary key default gen_random_uuid(),
  push_run_id uuid not null references push_runs(id) on delete cascade,
  user_id uuid not null references users(id),
  delivery_status text not null default 'pending',
  sent_at timestamptz,
  error_code text,
  error_message text
);

create table if not exists syllabus_pages (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references universities(id),
  academic_year int4 not null,
  term_number int2 not null check (term_number between 1 and 4),
  source_kind text not null default 'ocr',
  source_file_url text,
  raw_text text,
  parsed_json jsonb,
  effective_start_date date,
  effective_end_date date,
  is_manual_override boolean not null default false,
  is_active boolean not null default true,
  source_last_modified_at timestamptz,
  synced_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (university_id, academic_year, term_number, source_kind)
);

create table if not exists syllabus_class_entries (
  id uuid primary key default gen_random_uuid(),
  syllabus_page_id uuid not null references syllabus_pages(id) on delete cascade,
  class_key text not null,
  title text not null,
  instructor text,
  room text,
  location text,
  schedule jsonb not null,
  source_type syllabus_source_type not null default 'manual_user',
  created_by_user_id uuid references users(id),
  is_official boolean not null default false,
  is_active boolean not null default true,
  revision_no int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (syllabus_page_id, class_key),
  check (
    (source_type = 'official' and is_official = true)
    or (source_type <> 'official' and is_official = false)
  )
);

create table if not exists syllabus_class_revisions (
  id uuid primary key default gen_random_uuid(),
  syllabus_class_entry_id uuid not null references syllabus_class_entries(id) on delete cascade,
  revision_no int not null,
  snapshot jsonb not null,
  changed_by_user_id uuid references users(id),
  change_note text,
  created_at timestamptz not null default now(),
  is_archived boolean not null default false,
  unique (syllabus_class_entry_id, revision_no)
);

create table if not exists syllabus_revision_prune_events (
  id uuid primary key default gen_random_uuid(),
  syllabus_class_entry_id uuid not null references syllabus_class_entries(id) on delete cascade,
  removed_revision_ids jsonb,
  removed_count int not null,
  actor_admin_user_id uuid references admin_users(id),
  reason text,
  created_at timestamptz not null default now()
);

create table if not exists user_timetable_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  syllabus_class_entry_id uuid not null references syllabus_class_entries(id) on delete cascade,
  color_label text,
  display_order int,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, syllabus_class_entry_id)
);

create table if not exists syllabus_class_resources (
  id uuid primary key default gen_random_uuid(),
  syllabus_class_entry_id uuid not null references syllabus_class_entries(id) on delete cascade,
  resource_type text not null check (resource_type in ('zoom_url', 'material_url', 'other_url')),
  title text,
  url text not null,
  is_active boolean not null default true,
  created_by_user_id uuid references users(id),
  updated_by_user_id uuid references users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists syllabus_class_tasks (
  id uuid primary key default gen_random_uuid(),
  syllabus_class_entry_id uuid not null references syllabus_class_entries(id) on delete cascade,
  title text not null,
  description text,
  due_at timestamptz,
  is_active boolean not null default true,
  created_by_user_id uuid references users(id),
  updated_by_user_id uuid references users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists user_class_task_statuses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  syllabus_class_task_id uuid not null references syllabus_class_tasks(id) on delete cascade,
  status text not null default 'todo' check (status in ('todo', 'submitted', 'skipped')),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, syllabus_class_task_id)
);

create table if not exists user_class_memos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  syllabus_class_entry_id uuid not null references syllabus_class_entries(id) on delete cascade,
  body text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, syllabus_class_entry_id)
);

create table if not exists user_class_tags (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  syllabus_class_entry_id uuid not null references syllabus_class_entries(id) on delete cascade,
  label text not null,
  color text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, syllabus_class_entry_id, label)
);

create table if not exists user_notification_settings (
  user_id uuid primary key references users(id) on delete cascade,
  class_reminder_enabled boolean not null default true,
  class_reminder_minutes_before int not null default 30,
  task_due_reminder_enabled boolean not null default true,
  task_due_reminder_days_before int not null default 2,
  class_change_notification_enabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists users_line_uid_idx on users(line_uid);
create index if not exists users_university_idx on users(university_id);
create index if not exists users_graduation_year_idx on users(graduation_year);
create index if not exists jobs_category_idx on jobs(job_category_id);
create index if not exists jobs_emp_type_idx on jobs(employment_type_id);
create index if not exists jobs_univ_idx on jobs(university_id);
create index if not exists jobs_active_idx on jobs(is_active);
create index if not exists bookmarks_user_idx on bookmarks(user_id);
create index if not exists bookmarks_job_idx on bookmarks(job_id);
create index if not exists push_targets_run_idx on push_targets(push_run_id);
create index if not exists push_targets_user_idx on push_targets(user_id);
create index if not exists syllabus_pages_univ_term_idx on syllabus_pages(university_id, academic_year, term_number);
create index if not exists syllabus_class_entries_page_idx on syllabus_class_entries(syllabus_page_id);
create index if not exists syllabus_class_entries_user_idx on syllabus_class_entries(created_by_user_id);
create index if not exists syllabus_class_entries_active_idx on syllabus_class_entries(is_active);
create index if not exists syllabus_class_revisions_entry_created_idx on syllabus_class_revisions(syllabus_class_entry_id, created_at desc);
create index if not exists user_timetable_entries_user_idx on user_timetable_entries(user_id);
create index if not exists user_timetable_entries_class_idx on user_timetable_entries(syllabus_class_entry_id);
create index if not exists syllabus_class_resources_class_idx on syllabus_class_resources(syllabus_class_entry_id);
create index if not exists syllabus_class_tasks_class_idx on syllabus_class_tasks(syllabus_class_entry_id);
create index if not exists syllabus_class_tasks_due_idx on syllabus_class_tasks(due_at);
create index if not exists user_class_task_statuses_user_idx on user_class_task_statuses(user_id);
create index if not exists user_class_task_statuses_task_idx on user_class_task_statuses(syllabus_class_task_id);
create index if not exists user_class_memos_user_idx on user_class_memos(user_id);
create index if not exists user_class_tags_user_idx on user_class_tags(user_id);
create index if not exists admin_users_uid_idx on admin_users(supabase_auth_uid);
create index if not exists admin_users_email_idx on admin_users(email);

create or replace function is_admin_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from admin_users au
    where au.supabase_auth_uid = auth.uid()
      and au.is_active = true
  );
$$;

create or replace function preserve_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function enforce_revision_no()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'INSERT' then
    if new.revision_no is null then
      new.revision_no := 1;
    end if;
    return new;
  end if;

  if tg_op = 'UPDATE' then
    if new.revision_no <= old.revision_no then
      raise exception 'revision_no must be greater than current version';
    end if;
    return new;
  end if;

  return new;
end;
$$;

alter table universities enable row level security;
alter table users enable row level security;
alter table clubs enable row level security;
alter table specialties enable row level security;
alter table user_club_memberships enable row level security;
alter table user_desired_specialties enable row level security;
alter table job_categories enable row level security;
alter table employment_types enable row level security;
alter table jobs enable row level security;
alter table bookmarks enable row level security;
alter table push_campaigns enable row level security;
alter table push_runs enable row level security;
alter table push_targets enable row level security;
alter table syllabus_pages enable row level security;
alter table syllabus_class_entries enable row level security;
alter table syllabus_class_revisions enable row level security;
alter table syllabus_revision_prune_events enable row level security;
alter table user_timetable_entries enable row level security;
alter table syllabus_class_resources enable row level security;
alter table syllabus_class_tasks enable row level security;
alter table user_class_task_statuses enable row level security;
alter table user_class_memos enable row level security;
alter table user_class_tags enable row level security;
alter table user_notification_settings enable row level security;
alter table admin_users enable row level security;
alter table admin_audit_logs enable row level security;

create policy users_read_own
  on users for select
  using (supabase_auth_uid is not null and auth.uid() = supabase_auth_uid);
create policy users_update_own
  on users for update
  using (supabase_auth_uid is not null and auth.uid() = supabase_auth_uid)
  with check (supabase_auth_uid is not null and auth.uid() = supabase_auth_uid);

create policy universities_read_all
  on universities for select
  using (true);

create policy clubs_read_all
  on clubs for select
  using (true);

create policy specialties_read_all
  on specialties for select
  using (true);

create policy user_club_memberships_read_own
  on user_club_memberships for select
  using (
    exists(
      select 1 from users u
      where u.id = user_club_memberships.user_id
        and u.supabase_auth_uid = auth.uid()
    )
  );

create policy user_club_memberships_insert_own
  on user_club_memberships for insert
  with check (
    exists(
      select 1 from users u
      where u.id = user_club_memberships.user_id
        and u.supabase_auth_uid = auth.uid()
        and u.deactivated_at is null
    )
  );

create policy user_club_memberships_delete_own
  on user_club_memberships for delete
  using (
    exists(
      select 1 from users u
      where u.id = user_club_memberships.user_id
        and u.supabase_auth_uid = auth.uid()
    )
  );

create policy user_desired_specialties_read_own
  on user_desired_specialties for select
  using (
    exists(
      select 1 from users u
      where u.id = user_desired_specialties.user_id
        and u.supabase_auth_uid = auth.uid()
    )
  );

create policy user_desired_specialties_insert_own
  on user_desired_specialties for insert
  with check (
    exists(
      select 1 from users u
      where u.id = user_desired_specialties.user_id
        and u.supabase_auth_uid = auth.uid()
        and u.deactivated_at is null
    )
  );

create policy user_desired_specialties_update_own
  on user_desired_specialties for update
  using (
    exists(
      select 1 from users u
      where u.id = user_desired_specialties.user_id
        and u.supabase_auth_uid = auth.uid()
    )
  )
  with check (
    exists(
      select 1 from users u
      where u.id = user_desired_specialties.user_id
        and u.supabase_auth_uid = auth.uid()
        and u.deactivated_at is null
    )
  );

create policy user_desired_specialties_delete_own
  on user_desired_specialties for delete
  using (
    exists(
      select 1 from users u
      where u.id = user_desired_specialties.user_id
        and u.supabase_auth_uid = auth.uid()
    )
  );

create policy job_cates_read_all
  on job_categories for select
  using (true);
create policy employment_read_all
  on employment_types for select
  using (true);
create policy jobs_read_all
  on jobs for select
  using (true);

create policy bookmarks_read_own
  on bookmarks for select
  using (exists(select 1 from users u where u.id = user_id and u.supabase_auth_uid = auth.uid()));
create policy bookmarks_ins_own
  on bookmarks for insert
  with check (
    exists(select 1 from users u where u.id = user_id and u.supabase_auth_uid = auth.uid())
    and exists(select 1 from users u where u.id = user_id and u.deactivated_at is null)
  );
create policy bookmarks_delete_own
  on bookmarks for delete
  using (exists(select 1 from users u where u.id = user_id and u.supabase_auth_uid = auth.uid()));

create policy push_admin_all
  on push_campaigns for all
  using (is_admin_user())
  with check (is_admin_user());
create policy push_runs_admin_all
  on push_runs for all
  using (is_admin_user())
  with check (is_admin_user());
create policy push_targets_admin_all
  on push_targets for all
  using (is_admin_user())
  with check (is_admin_user());

create policy syllabus_pages_read_all
  on syllabus_pages for select
  using (is_active = true);
create policy syllabus_pages_admin_all
  on syllabus_pages for all
  using (is_admin_user())
  with check (is_admin_user());

create policy syllabus_entries_read_all
  on syllabus_class_entries for select
  using (is_active = true);

create policy syllabus_entries_admin_all
  on syllabus_class_entries for all
  using (is_admin_user())
  with check (is_admin_user());

create policy syllabus_entries_insert_same_university_manual
  on syllabus_class_entries for insert
  with check (
    source_type <> 'official'
    and is_official = false
    and exists(
      select 1
      from users u
      join syllabus_pages sp on sp.id = syllabus_class_entries.syllabus_page_id
      where u.supabase_auth_uid = auth.uid()
        and u.university_id = sp.university_id
        and u.deactivated_at is null
    )
  );

create policy syllabus_entries_update_same_university_manual
  on syllabus_class_entries for update
  using (
    source_type <> 'official'
    and is_official = false
    and exists(
      select 1
      from users u
      join syllabus_pages sp on sp.id = syllabus_class_entries.syllabus_page_id
      where u.supabase_auth_uid = auth.uid()
        and u.university_id = sp.university_id
        and u.deactivated_at is null
    )
  )
  with check (
    source_type <> 'official'
    and is_official = false
    and exists(
      select 1
      from users u
      join syllabus_pages sp on sp.id = syllabus_class_entries.syllabus_page_id
      where u.supabase_auth_uid = auth.uid()
        and u.university_id = sp.university_id
        and u.deactivated_at is null
    )
  );

create policy syllabus_entries_delete_same_university_manual
  on syllabus_class_entries for delete
  using (
    source_type <> 'official'
    and is_official = false
    and exists(
      select 1
      from users u
      join syllabus_pages sp on sp.id = syllabus_class_entries.syllabus_page_id
      where u.supabase_auth_uid = auth.uid()
        and u.university_id = sp.university_id
        and u.deactivated_at is null
    )
  );

create policy syllabus_revisions_read_all
  on syllabus_class_revisions for select
  using (is_archived = false);
create policy syllabus_revisions_admin_all
  on syllabus_class_revisions for all
  using (is_admin_user())
  with check (is_admin_user());

create policy syllabus_prune_events_admin_only
  on syllabus_revision_prune_events for all
  using (is_admin_user())
  with check (is_admin_user());

create policy user_timetable_entries_read_own
  on user_timetable_entries for select
  using (
    exists(
      select 1 from users u
      where u.id = user_timetable_entries.user_id
        and u.supabase_auth_uid = auth.uid()
    )
  );

create policy user_timetable_entries_insert_own
  on user_timetable_entries for insert
  with check (
    exists(
      select 1 from users u
      where u.id = user_timetable_entries.user_id
        and u.supabase_auth_uid = auth.uid()
        and u.deactivated_at is null
    )
  );

create policy user_timetable_entries_update_own
  on user_timetable_entries for update
  using (
    exists(
      select 1 from users u
      where u.id = user_timetable_entries.user_id
        and u.supabase_auth_uid = auth.uid()
    )
  )
  with check (
    exists(
      select 1 from users u
      where u.id = user_timetable_entries.user_id
        and u.supabase_auth_uid = auth.uid()
        and u.deactivated_at is null
    )
  );

create policy user_timetable_entries_delete_own
  on user_timetable_entries for delete
  using (
    exists(
      select 1 from users u
      where u.id = user_timetable_entries.user_id
        and u.supabase_auth_uid = auth.uid()
    )
  );

create policy syllabus_class_resources_read_same_university
  on syllabus_class_resources for select
  using (
    is_active = true
    and exists(
      select 1
      from users u
      join syllabus_class_entries sce on sce.id = syllabus_class_resources.syllabus_class_entry_id
      join syllabus_pages sp on sp.id = sce.syllabus_page_id
      where u.supabase_auth_uid = auth.uid()
        and u.university_id = sp.university_id
        and u.deactivated_at is null
    )
  );

create policy syllabus_class_resources_insert_same_university
  on syllabus_class_resources for insert
  with check (
    exists(
      select 1
      from users u
      join syllabus_class_entries sce on sce.id = syllabus_class_resources.syllabus_class_entry_id
      join syllabus_pages sp on sp.id = sce.syllabus_page_id
      where u.supabase_auth_uid = auth.uid()
        and u.university_id = sp.university_id
        and u.deactivated_at is null
    )
  );

create policy syllabus_class_resources_update_same_university
  on syllabus_class_resources for update
  using (
    exists(
      select 1
      from users u
      join syllabus_class_entries sce on sce.id = syllabus_class_resources.syllabus_class_entry_id
      join syllabus_pages sp on sp.id = sce.syllabus_page_id
      where u.supabase_auth_uid = auth.uid()
        and u.university_id = sp.university_id
        and u.deactivated_at is null
    )
  )
  with check (
    exists(
      select 1
      from users u
      join syllabus_class_entries sce on sce.id = syllabus_class_resources.syllabus_class_entry_id
      join syllabus_pages sp on sp.id = sce.syllabus_page_id
      where u.supabase_auth_uid = auth.uid()
        and u.university_id = sp.university_id
        and u.deactivated_at is null
    )
  );

create policy syllabus_class_resources_delete_same_university
  on syllabus_class_resources for delete
  using (
    exists(
      select 1
      from users u
      join syllabus_class_entries sce on sce.id = syllabus_class_resources.syllabus_class_entry_id
      join syllabus_pages sp on sp.id = sce.syllabus_page_id
      where u.supabase_auth_uid = auth.uid()
        and u.university_id = sp.university_id
        and u.deactivated_at is null
    )
  );

create policy syllabus_class_tasks_read_same_university
  on syllabus_class_tasks for select
  using (
    is_active = true
    and exists(
      select 1
      from users u
      join syllabus_class_entries sce on sce.id = syllabus_class_tasks.syllabus_class_entry_id
      join syllabus_pages sp on sp.id = sce.syllabus_page_id
      where u.supabase_auth_uid = auth.uid()
        and u.university_id = sp.university_id
        and u.deactivated_at is null
    )
  );

create policy syllabus_class_tasks_insert_same_university
  on syllabus_class_tasks for insert
  with check (
    exists(
      select 1
      from users u
      join syllabus_class_entries sce on sce.id = syllabus_class_tasks.syllabus_class_entry_id
      join syllabus_pages sp on sp.id = sce.syllabus_page_id
      where u.supabase_auth_uid = auth.uid()
        and u.university_id = sp.university_id
        and u.deactivated_at is null
    )
  );

create policy syllabus_class_tasks_update_same_university
  on syllabus_class_tasks for update
  using (
    exists(
      select 1
      from users u
      join syllabus_class_entries sce on sce.id = syllabus_class_tasks.syllabus_class_entry_id
      join syllabus_pages sp on sp.id = sce.syllabus_page_id
      where u.supabase_auth_uid = auth.uid()
        and u.university_id = sp.university_id
        and u.deactivated_at is null
    )
  )
  with check (
    exists(
      select 1
      from users u
      join syllabus_class_entries sce on sce.id = syllabus_class_tasks.syllabus_class_entry_id
      join syllabus_pages sp on sp.id = sce.syllabus_page_id
      where u.supabase_auth_uid = auth.uid()
        and u.university_id = sp.university_id
        and u.deactivated_at is null
    )
  );

create policy syllabus_class_tasks_delete_same_university
  on syllabus_class_tasks for delete
  using (
    exists(
      select 1
      from users u
      join syllabus_class_entries sce on sce.id = syllabus_class_tasks.syllabus_class_entry_id
      join syllabus_pages sp on sp.id = sce.syllabus_page_id
      where u.supabase_auth_uid = auth.uid()
        and u.university_id = sp.university_id
        and u.deactivated_at is null
    )
  );

create policy user_class_task_statuses_read_own
  on user_class_task_statuses for select
  using (
    exists(
      select 1 from users u
      where u.id = user_class_task_statuses.user_id
        and u.supabase_auth_uid = auth.uid()
    )
  );

create policy user_class_task_statuses_write_own
  on user_class_task_statuses for all
  using (
    exists(
      select 1 from users u
      where u.id = user_class_task_statuses.user_id
        and u.supabase_auth_uid = auth.uid()
    )
  )
  with check (
    exists(
      select 1 from users u
      where u.id = user_class_task_statuses.user_id
        and u.supabase_auth_uid = auth.uid()
        and u.deactivated_at is null
    )
  );

create policy user_class_memos_read_own
  on user_class_memos for select
  using (
    exists(
      select 1 from users u
      where u.id = user_class_memos.user_id
        and u.supabase_auth_uid = auth.uid()
    )
  );

create policy user_class_memos_write_own
  on user_class_memos for all
  using (
    exists(
      select 1 from users u
      where u.id = user_class_memos.user_id
        and u.supabase_auth_uid = auth.uid()
    )
  )
  with check (
    exists(
      select 1 from users u
      where u.id = user_class_memos.user_id
        and u.supabase_auth_uid = auth.uid()
        and u.deactivated_at is null
    )
  );

create policy user_class_tags_read_own
  on user_class_tags for select
  using (
    exists(
      select 1 from users u
      where u.id = user_class_tags.user_id
        and u.supabase_auth_uid = auth.uid()
    )
  );

create policy user_class_tags_write_own
  on user_class_tags for all
  using (
    exists(
      select 1 from users u
      where u.id = user_class_tags.user_id
        and u.supabase_auth_uid = auth.uid()
    )
  )
  with check (
    exists(
      select 1 from users u
      where u.id = user_class_tags.user_id
        and u.supabase_auth_uid = auth.uid()
        and u.deactivated_at is null
    )
  );

create policy user_notification_settings_read_own
  on user_notification_settings for select
  using (
    exists(
      select 1 from users u
      where u.id = user_notification_settings.user_id
        and u.supabase_auth_uid = auth.uid()
    )
  );

create policy user_notification_settings_write_own
  on user_notification_settings for all
  using (
    exists(
      select 1 from users u
      where u.id = user_notification_settings.user_id
        and u.supabase_auth_uid = auth.uid()
    )
  )
  with check (
    exists(
      select 1 from users u
      where u.id = user_notification_settings.user_id
        and u.supabase_auth_uid = auth.uid()
        and u.deactivated_at is null
    )
  );

create policy admin_users_self_read
  on admin_users for select
  using (supabase_auth_uid = auth.uid());
create policy admin_users_only
  on admin_users for all
  using (is_admin_user())
  with check (is_admin_user());

create policy admin_audit_read_all
  on admin_audit_logs for select
  using (is_admin_user());
create policy admin_audit_insert_only
  on admin_audit_logs for insert
  with check (is_admin_user());

create trigger users_updated_at before update on users
for each row execute function preserve_updated_at();
create trigger universities_updated_at before update on universities
for each row execute function preserve_updated_at();
create trigger clubs_updated_at before update on clubs
for each row execute function preserve_updated_at();
create trigger specialties_updated_at before update on specialties
for each row execute function preserve_updated_at();
create trigger jobs_updated_at before update on jobs
for each row execute function preserve_updated_at();
create trigger job_categories_updated_at before update on job_categories
for each row execute function preserve_updated_at();
create trigger employment_types_updated_at before update on employment_types
for each row execute function preserve_updated_at();
create trigger syllabus_pages_updated_at before update on syllabus_pages
for each row execute function preserve_updated_at();
create trigger syllabus_entries_updated_at before update on syllabus_class_entries
for each row execute function preserve_updated_at();
create trigger user_timetable_entries_updated_at before update on user_timetable_entries
for each row execute function preserve_updated_at();
create trigger syllabus_class_resources_updated_at before update on syllabus_class_resources
for each row execute function preserve_updated_at();
create trigger syllabus_class_tasks_updated_at before update on syllabus_class_tasks
for each row execute function preserve_updated_at();
create trigger user_class_task_statuses_updated_at before update on user_class_task_statuses
for each row execute function preserve_updated_at();
create trigger user_class_memos_updated_at before update on user_class_memos
for each row execute function preserve_updated_at();
create trigger user_class_tags_updated_at before update on user_class_tags
for each row execute function preserve_updated_at();
create trigger user_notification_settings_updated_at before update on user_notification_settings
for each row execute function preserve_updated_at();

create trigger syllabus_class_entries_enforce_revision_no
before insert or update on syllabus_class_entries
for each row execute function enforce_revision_no();
