# Supabase Operations

This directory contains Hugmeid web-app Supabase artifacts that must travel with the application code.

## Migration Source Of Truth

The full Phase 1 schema and RLS baseline are tracked in this repo:

- `supabase/migrations/20260415000000_init_schema_phase1.sql`
- `supabase/migrations/20260426000000_add_web_job_fields.sql`
- `supabase/migrations/20260426001000_restrict_public_jobs_rls.sql`
- `supabase/migrations/20260426002000_fix_function_search_path.sql`
- `supabase/migrations/20260505000000_update_liff_profile_rpc.sql`
- `supabase/migrations/20260510000000_restrict_syllabus_revision_reads.sql`

Apply migrations in filename order. Do not rely on the app-side service role checks as the only boundary; RLS must stay enabled as defense in depth for future Supabase Auth migration.

## Verification

Run `supabase/verify_phase1_security.sql` in the Supabase SQL Editor after migrations and before production traffic. The script is read-only and returns one row per check with `passed = true/false`.

The script verifies:

- required Phase 1 tables exist in `public` and have RLS enabled;
- public `jobs` reads are restricted to active and already-published rows;
- personal tables are not publicly readable by broad `anon`/`public` policies;
- same-university class resource/task policies exist;
- `update_liff_profile` is `SECURITY DEFINER` and restricted away from `public`;
- dev seed markers are not present in production.

If any row returns `passed = false`, stop cutover and fix the database state or document an explicit non-production exception.

## Seed Rules

The design-doc seed files are development-only:

- `../システム設計書/supabase/seed_dev.sql`
- `../システム設計書/supabase/seed_timetable_dev.sql`

Do not run them in production. Production bootstrap should only create operational records that cannot be created through normal user flows, such as the first `admin_users` row, using a controlled service-role procedure outside the browser.

Never commit service role keys, LINE secrets, or SQL output containing user identifiers.
