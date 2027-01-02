-- Account deletion is an explicit administrator action. Preserve all existing
-- rows and permissions; only change what happens when a parent is deleted.
set local lock_timeout = '5s';

alter table public.slotwise_attendance_records
  drop constraint slotwise_attendance_records_user_id_fkey,
  add constraint slotwise_attendance_records_user_id_fkey
    foreign key (user_id) references public.slotwise_student_profiles(user_id) on delete cascade;

alter table public.slotwise_forecast_plans
  drop constraint slotwise_forecast_plans_user_id_fkey,
  add constraint slotwise_forecast_plans_user_id_fkey
    foreign key (user_id) references public.slotwise_student_profiles(user_id) on delete cascade;

alter table public.slotwise_student_profiles
  drop constraint slotwise_student_profiles_user_id_fkey,
  add constraint slotwise_student_profiles_user_id_fkey
    foreign key (user_id) references auth.users(id) on delete cascade;
