# Season books and match operations

The `admin-ui` branch uses Supabase as the match-data source. Apply `supabase/season-books-and-match-workflows.sql` after the existing schema and match migrations before enabling season and fixture-management workflows. The migration adds season books, reusable competitions, fixture archives, status support, and admin-only RPCs.

Each league season has one season book. Starting a season creates the book and its date range; the book is the entry point for its league schedule and cup/friendly competitions. The league CSV has one row per match and the required columns `date,opponent,home_away,season,competition,time,venue`. Import previews the full file and replacement impact before confirmation. Replacement archives the existing upcoming league fixtures for that season and replaces only those rows atomically. Completed results, cups, friendlies, and other seasons are preserved. Re-imports are archived, so corrected official schedules can be applied without losing the previous version.

Season-ending, competition creation, import, and result entry require the authenticated admin role enforced by Supabase RLS/RPC. The site owner must apply the SQL migration and verify policies in the target Supabase project. Do not deploy the admin workflow before that migration succeeds and a database backup has been taken.
