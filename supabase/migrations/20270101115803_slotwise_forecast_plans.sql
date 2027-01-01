-- Additive: retain pre-existing student profiles, daily attendance and summary.
-- One latest cumulative attendance plan per verified Google account.
create table public.slotwise_forecast_plans (
  user_id uuid primary key references public.slotwise_student_profiles(user_id) on delete restrict,
  attended_slots integer not null check (attended_slots >= 0 and attended_slots <= assigned_slots),
  assigned_slots integer not null check (assigned_slots between 0 and 1000000),
  attendance_percentage numeric(5,2) generated always as (round(100.0 * attended_slots / nullif(assigned_slots,0),2)) stored,
  as_of date not null check (as_of <= (now() at time zone 'Asia/Kolkata')::date),
  end_date date not null check (end_date between as_of and as_of + 1830),
  leave_dates date[] not null default '{}'::date[] check (cardinality(leave_dates) <= 1830 and array_position(leave_dates,null) is null),
  updated_at timestamptz not null default now()
);
create function public.slotwise_validate_forecast_plan()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  if exists(select 1 from unnest(new.leave_dates) d where d <= new.as_of or d > new.as_of+1830 or extract(dow from d)=0) then
    raise exception 'Invalid forecast leave dates' using errcode='23514';
  end if;
  if cardinality(new.leave_dates) <> (select count(distinct d) from unnest(new.leave_dates) d) then
    raise exception 'Duplicate forecast leave dates' using errcode='23514';
  end if;
  new.updated_at = clock_timestamp();
  return new;
end;
$$;
create trigger slotwise_forecast_validate before insert or update on public.slotwise_forecast_plans
for each row execute function public.slotwise_validate_forecast_plan();
revoke all on function public.slotwise_validate_forecast_plan() from public, anon, authenticated;
alter table public.slotwise_forecast_plans enable row level security;
revoke all on table public.slotwise_forecast_plans from public, anon, authenticated;
grant select, insert, update, delete on table public.slotwise_forecast_plans to authenticated, service_role;
create policy slotwise_forecast_select on public.slotwise_forecast_plans for select to authenticated
using ((select auth.uid()) = user_id and (coalesce((select auth.jwt()->'app_metadata'->>'provider'),'') = 'google' or coalesce((select auth.jwt()->'app_metadata'->'providers'),'[]'::jsonb) ? 'google'));
create policy slotwise_forecast_insert on public.slotwise_forecast_plans for insert to authenticated
with check ((select auth.uid()) = user_id and (coalesce((select auth.jwt()->'app_metadata'->>'provider'),'') = 'google' or coalesce((select auth.jwt()->'app_metadata'->'providers'),'[]'::jsonb) ? 'google'));
create policy slotwise_forecast_update on public.slotwise_forecast_plans for update to authenticated
using ((select auth.uid()) = user_id and (coalesce((select auth.jwt()->'app_metadata'->>'provider'),'') = 'google' or coalesce((select auth.jwt()->'app_metadata'->'providers'),'[]'::jsonb) ? 'google'))
with check ((select auth.uid()) = user_id and (coalesce((select auth.jwt()->'app_metadata'->>'provider'),'') = 'google' or coalesce((select auth.jwt()->'app_metadata'->'providers'),'[]'::jsonb) ? 'google'));
create policy slotwise_forecast_delete on public.slotwise_forecast_plans for delete to authenticated
using ((select auth.uid()) = user_id and (coalesce((select auth.jwt()->'app_metadata'->>'provider'),'') = 'google' or coalesce((select auth.jwt()->'app_metadata'->'providers'),'[]'::jsonb) ? 'google'));
