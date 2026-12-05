# Fixture and result management

The admin Matches tab shows the complete season schedule in one date-ordered table. Import league fixtures in bulk from CSV, and add cup ties or friendlies individually. The CSV importer previews and validates rows, skips exact duplicates, and warns about date clashes; it never replaces or postpones existing records.

Each fixture appears in the same table as its result. Before the scheduled kickoff, admins can edit fixture details or postpone it. Result entry is locked until after the kickoff time in Malawi (`Africa/Blantyre`); if no kickoff time is recorded, it unlocks after that match date ends. After it unlocks, use **Enter result** or **Edit result** to record/change both scores. Supabase enforces this rule as well as the admin interface.

The public Match Centre reads Supabase `public.matches`, groups by season and competition, and sorts by match date. The nearest upcoming fixture is shown on the homepage. Google Sheets feeds are disconnected. Keep the original sheets until the complete fixture list has been checked and imported.

## Apply the updated database schema

Because the Matches table was already created, rerun the updated `supabase/matches.sql` in the same Supabase SQL Editor project. It is designed to be rerun: it adds/upgrades the trigger and schema without deleting fixture data. The existing `site-gallery` bucket from `supabase/gallery.sql` is used for match artwork uploads.

Only authenticated users with `app_metadata.role = 'admin'` can add, edit or delete matches. Never expose a Supabase service-role key in browser code.
