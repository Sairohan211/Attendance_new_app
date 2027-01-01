-- Prepared locally for review. Do not apply before inspecting the hosted schema
-- and receiving explicit permission to create these tables and the summary view.
create table public.slotwise_student_profiles (
  user_id uuid primary key references auth.users(id) on delete restrict,
  name text not null check (char_length(btrim(name)) between 2 and 100),
  email text not null check (char_length(btrim(email)) between 1 and 320),
  niat_id text not null check (char_length(btrim(niat_id)) between 2 and 64),
  level text not null check (level in ('Junior', 'Senior')),
  hall_number text not null check (char_length(btrim(hall_number)) between 1 and 40),
  constraint slotwise_niat_category_match check (
    char_length(niat_id) > 3 and niat_id ~ '^[A-Z0-9]+$' and
    ((left(niat_id,3) = 'N25' and level = 'Senior') or (left(niat_id,3) = 'N26' and level = 'Junior'))
  ),
  target integer not null default 75 check (target between 1 and 100),
  opening_assigned integer not null default 0 check (opening_assigned between 0 and 100000),
  opening_attended integer not null default 0 check (opening_attended between 0 and opening_assigned)
);
create table public.slotwise_attendance_records (
  user_id uuid not null references public.slotwise_student_profiles(user_id) on delete restrict,
  date date not null check (extract(dow from date) <> 0 and date <= (now() at time zone 'Asia/Kolkata')::date),
  slots text[] not null check (
    array_ndims(slots) = 1 and cardinality(slots) = 8
    and array_position(slots, null) is null
    and slots <@ array['P', 'A', 'N']::text[]
  ),
  updated_at timestamptz not null default now(),
  primary key (user_id, date)
);

-- A submission's timestamp updates even when a student corrects a past day.
create function public.slotwise_touch_attendance_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = clock_timestamp();
  return new;
end;
$$;
create trigger slotwise_touch_attendance_updated_at
before update on public.slotwise_attendance_records
for each row execute function public.slotwise_touch_attendance_updated_at();
revoke all on function public.slotwise_touch_attendance_updated_at() from public, anon, authenticated;

-- Supabase Auth verifies each Google account. RLS independently limits every
-- direct data API request to the authenticated UUID. Anonymous requests have
-- no privileges. Profile inserts/updates must use the verified JWT email.
alter table public.slotwise_student_profiles enable row level security;
alter table public.slotwise_attendance_records enable row level security;
revoke all on table public.slotwise_student_profiles, public.slotwise_attendance_records from public, anon, authenticated;
grant select, insert, update on public.slotwise_student_profiles to authenticated;
grant select, insert, update, delete on public.slotwise_attendance_records to authenticated;
grant select, insert, update, delete on table public.slotwise_student_profiles, public.slotwise_attendance_records to service_role;

create policy slotwise_profile_select on public.slotwise_student_profiles
  for select to authenticated using (((select auth.uid()) = user_id and
    (coalesce((select auth.jwt()->'app_metadata'->>'provider'),'') = 'google'
     or coalesce((select auth.jwt()->'app_metadata'->'providers'),'[]'::jsonb) ? 'google')));
create policy slotwise_profile_insert on public.slotwise_student_profiles
  for insert to authenticated with check (
    ((select auth.uid()) = user_id and
    (coalesce((select auth.jwt()->'app_metadata'->>'provider'),'') = 'google'
     or coalesce((select auth.jwt()->'app_metadata'->'providers'),'[]'::jsonb) ? 'google')) and email = (select auth.jwt()->>'email')
  );
create policy slotwise_profile_update on public.slotwise_student_profiles
  for update to authenticated
  using (((select auth.uid()) = user_id and
    (coalesce((select auth.jwt()->'app_metadata'->>'provider'),'') = 'google'
     or coalesce((select auth.jwt()->'app_metadata'->'providers'),'[]'::jsonb) ? 'google')))
  with check (((select auth.uid()) = user_id and
    (coalesce((select auth.jwt()->'app_metadata'->>'provider'),'') = 'google'
     or coalesce((select auth.jwt()->'app_metadata'->'providers'),'[]'::jsonb) ? 'google')) and email = (select auth.jwt()->>'email'));
create policy slotwise_records_select on public.slotwise_attendance_records
  for select to authenticated using (((select auth.uid()) = user_id and
    (coalesce((select auth.jwt()->'app_metadata'->>'provider'),'') = 'google'
     or coalesce((select auth.jwt()->'app_metadata'->'providers'),'[]'::jsonb) ? 'google')));
create policy slotwise_records_insert on public.slotwise_attendance_records
  for insert to authenticated with check (((select auth.uid()) = user_id and
    (coalesce((select auth.jwt()->'app_metadata'->>'provider'),'') = 'google'
     or coalesce((select auth.jwt()->'app_metadata'->'providers'),'[]'::jsonb) ? 'google')));
create policy slotwise_records_update on public.slotwise_attendance_records
  for update to authenticated using (((select auth.uid()) = user_id and
    (coalesce((select auth.jwt()->'app_metadata'->>'provider'),'') = 'google'
     or coalesce((select auth.jwt()->'app_metadata'->'providers'),'[]'::jsonb) ? 'google')))
  with check (((select auth.uid()) = user_id and
    (coalesce((select auth.jwt()->'app_metadata'->>'provider'),'') = 'google'
     or coalesce((select auth.jwt()->'app_metadata'->'providers'),'[]'::jsonb) ? 'google')));
create policy slotwise_records_delete on public.slotwise_attendance_records
  for delete to authenticated using (((select auth.uid()) = user_id and
    (coalesce((select auth.jwt()->'app_metadata'->>'provider'),'') = 'google'
     or coalesce((select auth.jwt()->'app_metadata'->'providers'),'[]'::jsonb) ? 'google')));

-- One row for each student. Calculated on read, so no stale stored percentages
-- after attendance is submitted, edited or deleted. Unassigned slots are excluded.
create view public.slotwise_attendance_summary
with (security_invoker = true) as
with daily as (
  select r.user_id, r.date, r.slots, r.updated_at,
    count(*) filter (where s.slot = 'P')::integer as attended_slots,
    count(*) filter (where s.slot in ('P','A'))::integer as assigned_slots
  from public.slotwise_attendance_records r
  cross join lateral unnest(r.slots) as s(slot)
  group by r.user_id, r.date, r.slots, r.updated_at
), totals as (
  select user_id,
    sum(attended_slots) as attended_slots,
    sum(assigned_slots) as assigned_slots,
    max(updated_at) as last_submission_at
  from daily group by user_id
), latest as (
  select distinct on (user_id)
    user_id, date, slots, updated_at, attended_slots, assigned_slots
  from daily order by user_id, date desc
)
select
  p.user_id, p.name, p.email, p.niat_id, p.level, p.hall_number, p.target,
  p.opening_assigned + coalesce(t.assigned_slots,0) as total_assigned_slots,
  p.opening_attended + coalesce(t.attended_slots,0) as total_attended_slots,
  round(100.0 * (p.opening_attended + coalesce(t.attended_slots,0)) /
    nullif(p.opening_assigned + coalesce(t.assigned_slots,0),0), 2) as overall_attendance_percentage,
  l.date as latest_attendance_date,
  l.attended_slots as latest_attended_slots,
  l.assigned_slots as latest_assigned_slots,
  round(100.0 * l.attended_slots / nullif(l.assigned_slots,0), 2) as latest_daily_attendance_percentage,
  l.slots as latest_recorded_slots,
  l.updated_at as latest_attendance_updated_at,
  t.last_submission_at
from public.slotwise_student_profiles p
left join totals t on t.user_id = p.user_id
left join latest l on l.user_id = p.user_id;
revoke all on table public.slotwise_attendance_summary from public, anon, authenticated;
grant select on table public.slotwise_attendance_summary to service_role;
