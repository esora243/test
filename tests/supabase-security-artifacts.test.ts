import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

test("Supabase security verification covers Phase 1 private and public boundaries", () => {
  const sql = readFileSync(join(process.cwd(), "supabase/verify_phase1_security.sql"), "utf8");

  for (const table of [
    "users",
    "user_club_memberships",
    "user_desired_specialties",
    "bookmarks",
    "jobs",
    "push_campaigns",
    "syllabus_pages",
    "syllabus_class_entries",
    "user_timetable_entries",
    "syllabus_class_resources",
    "syllabus_class_tasks",
    "user_class_task_statuses",
    "user_class_memos",
    "user_class_tags",
    "user_notification_settings",
    "admin_audit_logs",
  ]) {
    assert.match(sql, new RegExp(`'${table}'`));
  }

  assert.match(sql, /relrowsecurity/);
  assert.match(sql, /jobs_public_policy_only_active_published/);
  assert.match(sql, /left join pg_class c on c\.relnamespace = n\.oid and c\.relname = rt\.table_name/);
  assert.match(sql, /roles @> array\['authenticated'\]::name\[\]/);
  assert.match(sql, /coalesce\(p\.qual, ''\) not ilike '%auth\.uid%'/);
  assert.match(sql, /coalesce\(p\.qual, ''\) not ilike '%is_admin_user%'/);
  assert.match(sql, /user_club_memberships/);
  assert.match(sql, /push_campaigns/);
  assert.match(sql, /syllabus_class_revisions/);
  assert.match(sql, /execute\s+'select count\(\*\) from public\.jobs/);
  assert.match(sql, /missing public\.jobs table/);
  assert.match(sql, /missing public\.syllabus_pages table/);
  assert.match(sql, /no_broad_public_read/);
  assert.match(sql, /same_university_policy/);
  assert.match(sql, /update_liff_profile/);
  assert.match(sql, /not has_function_privilege\('public', p\.oid, 'EXECUTE'\)/);
  assert.match(sql, /public_execute=/);
  assert.match(sql, /production_no_dev_job_seed/);
  assert.match(sql, /production_no_dev_timetable_seed/);
});

test("Supabase operations docs keep development seeds out of production", () => {
  const readme = readFileSync(join(process.cwd(), "supabase/README.md"), "utf8");

  assert.match(readme, /Do not run them in production/);
  assert.match(readme, /service role keys/);
  assert.match(readme, /verify_phase1_security\.sql/);
  assert.match(readme, /Apply migrations in filename order/);
  assert.match(readme, /supabase\/migrations\/20260415000000_init_schema_phase1\.sql/);
  assert.match(readme, /20260426001000_restrict_public_jobs_rls/);
  assert.match(readme, /20260510000000_restrict_syllabus_revision_reads/);
});

test("syllabus revision RLS migration removes broad read policy", () => {
  const migration = readFileSync(join(process.cwd(), "supabase/migrations/20260510000000_restrict_syllabus_revision_reads.sql"), "utf8");

  assert.match(migration, /drop policy if exists syllabus_revisions_read_all/);
  assert.match(migration, /syllabus_revisions_read_same_university/);
  assert.match(migration, /u\.supabase_auth_uid = auth\.uid\(\)/);
  assert.match(migration, /u\.university_id = sp\.university_id/);
  assert.match(migration, /u\.deactivated_at is null/);
});
