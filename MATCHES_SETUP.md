# Fixture and result management

The admin Matches workspace has **Fixtures** and **Results** views. Fixtures are separated into League, Cups, Friendlies, and Next Match. League schedules are bulk-imported from CSV; there is no extra blank league-entry form. The Next Match view shows the nearest upcoming fixture, and its artwork can be added by editing that fixture; this artwork is displayed on the public homepage.

Cup matches are added as opponents/dates are confirmed. A tie can be marked one- or two-legged; save each confirmed leg against the same tie ID and leg number. The admin calculates Masters FC and opponent aggregate totals from completed legs. Result entry is locked until the scheduled kickoff in Malawi time; if no kickoff is set, the result unlocks after the matchday.

The Results view includes all scheduled matches from every competition and their scores. Search and season filters apply to both views. The public Match Centre and homepage use Supabase as the schedule source.

## Apply the updated schema

Run `supabase/matches.sql` in the configured Supabase SQL Editor to add cup tie/leg metadata while preserving existing rows. The migration is safe to rerun. After it succeeds, refresh the admin page. Keep Google Sheets disconnected; do not delete the old sheets until the complete schedule has been verified in Supabase.

Only authenticated users with `app_metadata.role = 'admin'` can manage matches. Never expose a Supabase service-role key in browser code.
