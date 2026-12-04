# Fixture and result management

The admin portal has a **Matches** tab for league fixtures, cup ties, friendlies, and other competitions. Add the season and competition for each match; scheduled games appear as fixtures and can be changed to completed results by entering both scores. Optional artwork can be uploaded or pasted as a public HTTPS image URL. It appears beside the next upcoming match on the home page and on the Match Centre.

The public Match Centre (`#fixtures`) groups games by season and competition and shows 10 matches per page. Add cup and friendly games to the same season with their own competition names; no separate spreadsheet or website page is needed for each season.

## One-time setup

Run `supabase/matches.sql` in the same Supabase SQL Editor project used for news and gallery. Artwork uploads use the existing `site-gallery` bucket, so first run `supabase/gallery.sql` if you have not already done so.

The bundled fixtures and existing Google Sheets feeds remain fallback/reference data until the first database match is added. Once database matches exist, the Match Centre treats them as the complete schedule. Going forward, use the Matches admin as the source of truth; retain the sheets for archive/reference as desired.
