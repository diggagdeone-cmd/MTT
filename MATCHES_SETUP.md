# Fixture and result management

The Matches area is organized as a season-management workspace with separate **League**, **Cups**, **Friendlies**, and **All matches** views. Every fixture and its result remain together in one date-ordered schedule. Choose a season, search by opponent/competition, review season summary counts, and manage postponements without creating duplicate records.

Use the CSV importer to add a full league fixture list in one upload. Required columns are `date`, `opponent`, and `home_away` (`H` or `A`); optional columns include `season`, `competition_type` (`league`, `cup`, or `friendly`), `competition`, `time`, and `venue`. Cup ties can also be added individually as details are confirmed. The importer validates rows, skips exact duplicates, and warns about date clashes; it never overwrites existing matches.

Before scheduled kickoff, admins can edit fixture details or postpone the match. Result entry is locked until after the scheduled kickoff in Malawi (`Africa/Blantyre`); if no time is recorded, it unlocks after matchday ends. Supabase enforces this rule. The public Match Centre uses the same Supabase schedule, and the nearest upcoming fixture is featured on the homepage.

## Apply the updated database schema

Rerun `supabase/matches.sql` in the same Supabase SQL Editor project to add `competition_type` and its index. The migration preserves existing match data and categorizes existing competition names where possible. After it succeeds, refresh the admin page.

Google Sheets feeds are disconnected. Keep the original sheets until the complete schedule has been checked and imported. Match artwork uploads use the existing `site-gallery` bucket from `supabase/gallery.sql`. Only authenticated users with `app_metadata.role = 'admin'` can manage matches; never expose a service-role key in browser code.
