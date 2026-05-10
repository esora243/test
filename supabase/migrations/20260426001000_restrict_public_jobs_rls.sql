-- Restrict public job reads to rows that are actually publishable.
-- Public Data API access must not expose inactive or future-scheduled jobs.

drop policy if exists jobs_read_all on jobs;
drop policy if exists jobs_public_read on jobs;

create policy jobs_public_read
  on jobs for select
  to anon, authenticated
  using (
    is_active = true
    and (published_at is null or published_at <= now())
  );
