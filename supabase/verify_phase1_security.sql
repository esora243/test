-- Hugmeid Phase 1 Supabase security verification.
-- Run in Supabase SQL Editor after applying migrations and before production cutover.
-- This script is read-only for application tables. It uses a temporary result table.
-- It returns one row per check with passed=true/false.
-- Do not paste secrets into this file or commit SQL output containing user data.

drop table if exists pg_temp.hugmeid_phase1_security_checks;
create temp table hugmeid_phase1_security_checks (
  check_name text primary key,
  passed boolean not null,
  detail text not null
) on commit drop;

insert into hugmeid_phase1_security_checks (check_name, passed, detail)
with required_tables(table_name) as (
  values
    ('universities'),
    ('users'),
    ('clubs'),
    ('specialties'),
    ('user_club_memberships'),
    ('user_desired_specialties'),
    ('job_categories'),
    ('employment_types'),
    ('jobs'),
    ('bookmarks'),
    ('push_campaigns'),
    ('push_runs'),
    ('push_targets'),
    ('syllabus_pages'),
    ('syllabus_class_entries'),
    ('syllabus_class_revisions'),
    ('syllabus_revision_prune_events'),
    ('user_timetable_entries'),
    ('syllabus_class_resources'),
    ('syllabus_class_tasks'),
    ('user_class_task_statuses'),
    ('user_class_memos'),
    ('user_class_tags'),
    ('user_notification_settings'),
    ('admin_users'),
    ('admin_audit_logs')
),
rls_checks as (
  select
    'rls_enabled:' || rt.table_name as check_name,
    coalesce(c.relrowsecurity, false) as passed,
    case
      when c.oid is null then 'missing public table'
      when c.relrowsecurity then 'RLS enabled'
      else 'RLS disabled'
    end as detail
  from required_tables rt
  left join pg_namespace n on n.nspname = 'public'
  left join pg_class c on c.relnamespace = n.oid and c.relname = rt.table_name
),
jobs_policy_checks as (
  select
    'jobs_public_policy_only_active_published' as check_name,
    not exists (
      select 1
      from pg_policies
      where schemaname = 'public'
        and tablename = 'jobs'
        and cmd in ('SELECT', 'ALL')
        and (roles @> array['anon']::name[] or roles @> array['authenticated']::name[] or roles @> array['public']::name[])
        and (
          coalesce(qual, '') in ('true', '(true)')
          or qual not ilike '%is_active%'
          or qual not ilike '%published_at%'
        )
    )
    and exists (
      select 1
      from pg_policies
      where schemaname = 'public'
        and tablename = 'jobs'
        and cmd in ('SELECT', 'ALL')
        and (roles @> array['anon']::name[] or roles @> array['authenticated']::name[] or roles @> array['public']::name[])
        and qual ilike '%is_active%'
        and qual ilike '%published_at%'
    ) as passed,
    coalesce(string_agg(policyname || ':' || coalesce(qual, '<no qual>'), '; ' order by policyname), 'no public jobs policy') as detail
  from pg_policies
  where schemaname = 'public'
    and tablename = 'jobs'
),
private_public_policy_checks as (
  select
    'no_broad_public_read:' || table_name as check_name,
    not exists (
      select 1
      from pg_policies p
      where p.schemaname = 'public'
        and p.tablename = private_tables.table_name
        and p.cmd in ('SELECT', 'ALL')
        and (p.roles @> array['anon']::name[] or p.roles @> array['authenticated']::name[] or p.roles @> array['public']::name[])
        and coalesce(p.qual, '') not ilike '%auth.uid%'
        and coalesce(p.qual, '') not ilike '%is_admin_user%'
    ) as passed,
    'private/operational table public-role SELECT must be scoped by auth.uid() or is_admin_user()' as detail
  from (
    values
      ('users'),
      ('user_club_memberships'),
      ('user_desired_specialties'),
      ('bookmarks'),
      ('push_campaigns'),
      ('push_runs'),
      ('push_targets'),
      ('syllabus_class_revisions'),
      ('syllabus_revision_prune_events'),
      ('user_timetable_entries'),
      ('user_class_task_statuses'),
      ('user_class_memos'),
      ('user_class_tags'),
      ('user_notification_settings'),
      ('admin_users'),
      ('admin_audit_logs')
  ) as private_tables(table_name)
),
same_university_policy_checks as (
  select
    'same_university_policy:' || table_name as check_name,
    exists (
      select 1
      from pg_policies p
      where p.schemaname = 'public'
        and p.tablename = shared_tables.table_name
        and concat_ws(' ', p.qual, p.with_check) ilike '%university_id%'
        and concat_ws(' ', p.qual, p.with_check) ilike '%auth.uid%'
        and concat_ws(' ', p.qual, p.with_check) ilike '%deactivated_at is null%'
    ) as passed,
    'shared class data must be scoped to same active university user' as detail
  from (
    values
      ('syllabus_class_resources'),
      ('syllabus_class_tasks')
  ) as shared_tables(table_name)
),
rpc_checks as (
  select
    'rpc_update_liff_profile_security_definer' as check_name,
    exists (
      select 1
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public'
        and p.proname = 'update_liff_profile'
        and p.prosecdef = true
        and not has_function_privilege('public', p.oid, 'EXECUTE')
    ) as passed,
    coalesce(
      (
        select
          'security_definer=' || p.prosecdef::text
          || ', public_execute=' || has_function_privilege('public', p.oid, 'EXECUTE')::text
          || ', acl=' || coalesce(array_to_string(p.proacl, ','), '<null>')
        from pg_proc p
        join pg_namespace n on n.oid = p.pronamespace
        where n.nspname = 'public'
          and p.proname = 'update_liff_profile'
        limit 1
      ),
      'missing function'
    ) as detail
)
select * from rls_checks
union all
select * from jobs_policy_checks
union all
select * from private_public_policy_checks
union all
select * from same_university_policy_checks
union all
select * from rpc_checks;

do $$
declare
  dev_job_count bigint;
  dev_timetable_count bigint;
begin
  if to_regclass('public.jobs') is null then
    insert into hugmeid_phase1_security_checks
      values ('production_no_dev_job_seed', false, 'missing public.jobs table');
  else
    execute
      'select count(*) from public.jobs where external_source in (''dev_seed'', ''rls_verify'')'
      into dev_job_count;
    insert into hugmeid_phase1_security_checks
      values (
        'production_no_dev_job_seed',
        dev_job_count = 0,
        'production must not contain dev_seed or rls_verify job rows; found=' || dev_job_count
      );
  end if;

  if to_regclass('public.syllabus_pages') is null then
    insert into hugmeid_phase1_security_checks
      values ('production_no_dev_timetable_seed', false, 'missing public.syllabus_pages table');
  else
    execute
      'select count(*) from public.syllabus_pages where parsed_json @> ''{"source":"dev_seed"}''::jsonb'
      into dev_timetable_count;
    insert into hugmeid_phase1_security_checks
      values (
        'production_no_dev_timetable_seed',
        dev_timetable_count = 0,
        'production must not contain dev timetable seed markers; found=' || dev_timetable_count
      );
  end if;
end
$$;

select check_name, passed, detail
from hugmeid_phase1_security_checks
order by check_name;
