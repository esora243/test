-- Add web-facing job fields needed by the current hugmeid-web screens.
-- Status: draft migration. Do not apply until the Supabase dev project is ready.

alter table jobs
  add column if not exists company_name text,
  add column if not exists company_type text,
  add column if not exists location_detail text,
  add column if not exists salary_min int4,
  add column if not exists salary_display text,
  add column if not exists work_schedule text,
  add column if not exists requirements_summary text,
  add column if not exists requirements_list jsonb not null default '[]'::jsonb,
  add column if not exists benefits jsonb not null default '[]'::jsonb;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'jobs_salary_min_non_negative'
      and conrelid = 'jobs'::regclass
  ) then
    alter table jobs
      add constraint jobs_salary_min_non_negative
      check (salary_min is null or salary_min >= 0);
  end if;
end;
$$;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'jobs_requirements_list_array'
      and conrelid = 'jobs'::regclass
  ) then
    alter table jobs
      add constraint jobs_requirements_list_array
      check (jsonb_typeof(requirements_list) = 'array');
  end if;
end;
$$;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'jobs_benefits_array'
      and conrelid = 'jobs'::regclass
  ) then
    alter table jobs
      add constraint jobs_benefits_array
      check (jsonb_typeof(benefits) = 'array');
  end if;
end;
$$;

create unique index if not exists jobs_slug_unique_idx
  on jobs(slug)
  where slug is not null;

create index if not exists jobs_salary_min_idx
  on jobs(salary_min)
  where salary_min is not null;

create index if not exists jobs_location_pref_idx
  on jobs(location_pref)
  where location_pref is not null;

comment on column jobs.company_name is
  'Company or organization name displayed on the job list/detail screens.';

comment on column jobs.company_type is
  'Short company type label displayed as a badge or avatar text.';

comment on column jobs.location_detail is
  'Human-readable work location used on the job detail screen.';

comment on column jobs.salary_min is
  'Minimum salary or hourly wage used for filtering.';

comment on column jobs.salary_display is
  'Human-readable salary string displayed in the UI.';

comment on column jobs.work_schedule is
  'Human-readable work schedule string displayed in the UI.';

comment on column jobs.requirements_summary is
  'Short requirement badge text displayed in the UI.';

comment on column jobs.requirements_list is
  'Array of detailed requirement strings for the job detail screen.';

comment on column jobs.benefits is
  'Array of benefit or supplemental strings for the job detail screen.';
