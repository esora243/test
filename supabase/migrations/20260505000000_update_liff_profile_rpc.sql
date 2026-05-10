create or replace function public.update_liff_profile(
  p_user_id uuid,
  p_gender text,
  p_university_id uuid,
  p_graduation_year integer,
  p_club_ids uuid[] default '{}'::uuid[],
  p_desired_specialty_id uuid default null,
  p_consent_marketing boolean default false,
  p_push_enabled boolean default false
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := now();
  v_user_id uuid;
  v_club_count integer;
  v_distinct_club_count integer;
begin
  select id
    into v_user_id
    from public.users
   where id = p_user_id
     and deactivated_at is null
   for update;

  if v_user_id is null then
    raise exception 'profile_user_not_active' using errcode = 'P0001';
  end if;

  if not exists (
    select 1
      from public.universities
     where id = p_university_id
       and is_active = true
  ) then
    raise exception 'profile_university_not_active' using errcode = 'P0001';
  end if;

  select count(*), count(distinct club_id)
    into v_club_count, v_distinct_club_count
    from unnest(coalesce(p_club_ids, '{}'::uuid[])) as requested(club_id);

  if v_club_count <> v_distinct_club_count then
    raise exception 'profile_duplicate_club_ids' using errcode = 'P0001';
  end if;

  if exists (
    select 1
      from unnest(coalesce(p_club_ids, '{}'::uuid[])) as requested(club_id)
      left join public.clubs c on c.id = requested.club_id and c.is_active = true
     where c.id is null
  ) then
    raise exception 'profile_club_not_active' using errcode = 'P0001';
  end if;

  if p_desired_specialty_id is not null and not exists (
    select 1
      from public.specialties
     where id = p_desired_specialty_id
       and is_active = true
  ) then
    raise exception 'profile_specialty_not_active' using errcode = 'P0001';
  end if;

  update public.users
     set gender = p_gender,
         university_id = p_university_id,
         graduation_year = p_graduation_year,
         is_profile_complete = true,
         consent_marketing_at = case when p_consent_marketing then v_now else null end,
         push_enabled = coalesce(p_push_enabled, false),
         updated_at = v_now
   where id = p_user_id;

  delete from public.user_club_memberships
   where user_id = p_user_id;

  insert into public.user_club_memberships (user_id, club_id)
  select p_user_id, requested.club_id
    from unnest(coalesce(p_club_ids, '{}'::uuid[])) as requested(club_id);

  delete from public.user_desired_specialties
   where user_id = p_user_id;

  if p_desired_specialty_id is not null then
    insert into public.user_desired_specialties (user_id, specialty_id)
    values (p_user_id, p_desired_specialty_id);
  end if;
end;
$$;

revoke all on function public.update_liff_profile(uuid, text, uuid, integer, uuid[], uuid, boolean, boolean) from public;
grant execute on function public.update_liff_profile(uuid, text, uuid, integer, uuid[], uuid, boolean, boolean) to service_role;
