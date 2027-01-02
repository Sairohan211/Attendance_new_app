-- Personalizations are provisioned privately by the project administrator,
-- not committed as seed data. NIAT IDs are self-reported, not verified IDs.
create table public.slotwise_personalizations (
  niat_id text primary key check (niat_id ~ '^N(25|26)H01A[0-9]{4}$'),
  nickname text not null check (char_length(btrim(nickname)) between 1 and 100),
  birthday_month smallint not null check (birthday_month between 1 and 12),
  birthday_day smallint not null check (birthday_day between 1 and
    case birthday_month when 2 then 29 when 4 then 30 when 6 then 30 when 9 then 30 when 11 then 30 else 31 end)
);
alter table public.slotwise_personalizations enable row level security;
revoke all on public.slotwise_personalizations from public, anon, authenticated;
grant select on public.slotwise_personalizations to authenticated;
grant select, insert, update, delete on public.slotwise_personalizations to service_role;
create policy slotwise_personalization_select on public.slotwise_personalizations
  for select to authenticated using (
    exists (select 1 from public.slotwise_student_profiles p
      where p.user_id = (select auth.uid()) and p.niat_id = slotwise_personalizations.niat_id)
  );
