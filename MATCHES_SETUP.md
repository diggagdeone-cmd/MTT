# Fixture and result management

Google Sheets fixture/result feeds have been disconnected from the website. The Matches tab and public Match Centre use Supabase `public.matches` as the live source. Add or edit league, cup and friendly matches in the admin; the homepage selects the nearest upcoming fixture automatically and shows only its artwork. The Match Centre contains the other fixtures/results, ordered by date, with season and competition filters and 10 matches per page.

## Existing schedule data

Disconnecting a read-only feed does not copy its rows into Supabase. Existing bundled fixtures/results remain a temporary fallback on the public site until records are entered in the admin. Please review the Match Centre after adding records: once Supabase contains matches, those records become the complete schedule. For a full historical import, export the two Google Sheets tabs as CSV and import/verify their rows in Supabase before relying on the database as the only archive. Do not delete the source sheets until that check is complete.

## Setup

Run `supabase/matches.sql` once in the same Supabase project used for news and gallery. Match artwork uploads use the existing `site-gallery` bucket, created by `supabase/gallery.sql`.

Only authenticated users with `app_metadata.role = 'admin'` can add, edit or delete matches. Public visitors can read the fixture/result schedule. Never put a Supabase service-role key in the browser.
