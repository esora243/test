-- Restrict syllabus revision history to same-university active users.
-- Revision snapshots are operational class history, not public catalog data.

drop policy if exists syllabus_revisions_read_all on syllabus_class_revisions;
drop policy if exists syllabus_revisions_read_same_university on syllabus_class_revisions;

create policy syllabus_revisions_read_same_university
  on syllabus_class_revisions for select
  using (
    is_archived = false
    and exists(
      select 1
      from users u
      join syllabus_class_entries sce on sce.id = syllabus_class_revisions.syllabus_class_entry_id
      join syllabus_pages sp on sp.id = sce.syllabus_page_id
      where u.supabase_auth_uid = auth.uid()
        and u.university_id = sp.university_id
        and u.deactivated_at is null
    )
  );
