# Fixture and result management

The admin Matches tab supports single-match editing and CSV bulk import. For a full league schedule, download the template from the importer, fill one row per match, select the season and competition, and upload the CSV. Required columns are `date`, `opponent`, and `home_away` (`H` or `A`); optional columns include `season`, `competition`, `time`, and `venue`. The importer previews valid rows, skips invalid rows, detects exact duplicates, and warns about same-date matches before adding new rows to Supabase.

CSV import adds records; it does not overwrite or automatically postpone existing matches. If a date clash is legitimate, confirm the import and review/edit the affected match in the admin. After import, Supabase `public.matches` is the schedule source. The nearest upcoming fixture is featured on the homepage, while all fixtures/results are listed by season and competition in the Match Centre.

Google Sheets fixture/result feeds are disconnected. Do not delete the source sheets until their full schedule has been checked and imported. Match artwork uploads use the existing `site-gallery` bucket, created by `supabase/gallery.sql`.

Only authenticated users with `app_metadata.role = 'admin'` can add, edit or delete matches. Public visitors can read the fixture/result schedule. Never put a Supabase service-role key in the browser.
