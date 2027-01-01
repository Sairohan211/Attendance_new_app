# Slotwise — Student Attendance

A Vercel-ready Next.js version of the Slotwise university attendance calculator.
Google sign-in is powered by Supabase Auth; there is no ChatGPT account requirement.

## Features
- Google name and email, verified on the server; manual name fallback only when absent.
- NIAT ID prefix: N25 = Senior, N26 = Junior. Animated glass selection.
- Separate required hall number.
- Enter cumulative attended and assigned slots, then select leaves and an inclusive end date on one calendar.
- Monday–Saturday, eight slots a day; leaves count as missed sessions, Sundays and configured holidays add no slots.
- Live what-if hover predictions, animated glass UI, and light/dark appearance.
- Save the latest plan to the signed-in Google account; reload across devices.

## Vercel deployment
1. Import this GitHub repository into Vercel as a Next.js project.
2. In Vercel project Settings → Environment Variables, add:
   - `NEXT_PUBLIC_SUPABASE_URL` = your project URL
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` = your project publishable key
   No Supabase service-role key, database password or Google client secret is needed in this application.
3. After confirming the Vercel deployment URL, configure it as the Supabase Auth Site URL.
   Add the exact `https://YOUR-VERCEL-DOMAIN/auth/callback` to Supabase Auth Redirect URLs.
   For local testing add `http://localhost:3000/auth/callback`.
4. Keep the Supabase project's OAuth callback URL registered in the Google Auth Platform.
   In Google OAuth client settings, add the exact Vercel origin to Authorized JavaScript origins.
   The Google provider must already be enabled in Supabase. Google credentials stay there.
5. For the designated production project, both attendance and forecast migrations have been applied and verified.
   For a different Supabase project, inspect its hosted schema and approve the migration before
   applying it. They create new tables and row-level access policies for Supabase Auth UUIDs.
6. Test a Google sign-in, complete a student profile, save a forecast plan, sign out, sign in again,
   and verify that another account cannot access the first account's records.

## Local development
Install dependencies with `npm ci`, copy `.env.example` to `.env.local` and fill in the
publishable key. Run `npm run dev`. Use `npm test`, `npm run typecheck` and `npm run build` to verify.

## Database and existing records
- `slotwise_student_profiles`: Google-linked profile, NIAT ID, cohort, hall number and preferences.
- `slotwise_attendance_records`: preserved legacy records, one per user and class date.
- `slotwise_forecast_plans`: one latest cumulative plan per student with attended/assigned slots, generated current attendance percentage, as-of date, leaves, end date and update timestamp. The migration is additive. The browser computes the future projection using `lib/attendance-forecast.ts`. Confirmed holiday dates should be entered in its `UNIVERSITY_HOLIDAYS` list; no unconfirmed holiday dates are assumed.
- `slotwise_attendance_summary`: administrator-only calculated view with overall percentage,
  latest date/slots/daily percentage and latest submission time for legacy records. Current cumulative plans are stored in `slotwise_forecast_plans` instead.
- RLS enforces ownership via `auth.uid()`; no anonymous read or write access.
- This is a separate standalone codebase. The previous private Site and D1 database are not
  deleted or modified. Existing D1 records need an explicit, verified migration to new Supabase
  Auth UUIDs before any production cutover; matching by unverified input is not safe.
- Do not commit real student data, access tokens, environment files, or secrets.

## Supabase configuration
The Google OAuth provider is configured on the Supabase dashboard. Keep the actual client
secret in the Dashboard; do not commit it or send it to chat.
After the deployment URL is known, configure the specific site and callback URLs.
The SQL migration `20270101032324_slotwise_google_attendance.sql` was applied to the designated hosted project (ref `pmxmiaegkekzhphcsnil`) using the authorized Supabase connector. Its filename matches the recorded remote migration version. The additive `20270101115803_slotwise_forecast_plans.sql` migration was applied through the same connector and verified with RLS enabled, four ownership policies, no anonymous select access, and all existing profiles preserved. No student data was migrated from the previous private Site. Verify the full sign-in and attendance workflow before inviting students.
