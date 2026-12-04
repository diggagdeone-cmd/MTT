# Fixture and result management

The admin portal has a **Matches** tab for league fixtures, cup ties, friendlies, and other competitions. Add the season and competition for each match; scheduled games appear as fixtures and can be changed to completed results by entering both scores. The optional artwork field allows the admin to upload or paste next-match artwork in advance; it is displayed with the next upcoming match on the public home page and on the Match Centre.

The public Match Centre (`#fixtures`) groups games by season and competition, and shows 10 matches per page. A season with only league fixtures is fine; add cup and friendly games to the same season with their own competition names. There is no need to create a separate spreadsheet or a new website page for each season.

## One-time setup

Run `supabase/matches.sql` in the same Supabase SQL Editor project used for news and gallery. It creates the `matches` table and admin-only write policies. For artwork uploads, first run `supabase/gallery.sql` so the existing public image bucket and admin upload policies are in place.

Matches already in Google Sheets / the bundled fallback remain visible until the first database match is added. Once database matches exist, the Match Centre uses those records as its complete schedule. To avoid competing data sources, make the Matches admin the source of truth going forward; Sheets can remain as an archive/reference but should no longer be treated as the live schedule.
