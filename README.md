# Masters FC website

A static HTML/CSS/JavaScript public site with a Supabase-powered content and match admin on the `admin-ui` branch. GitHub Pages serves the static UI; Supabase provides authentication and persistence. The browser uses only the Supabase publishable key. Never place a service-role key in the repository.

## Local run

Serve the repository root with `python -m http.server 8000` and open `http://localhost:8000`. Configure the Supabase project and apply the SQL migrations before testing authenticated admin workflows.

## Admin and match operations

The admin interface is `admin.html`. See [`ADMIN_SETUP.md`](ADMIN_SETUP.md), [`MATCHES_SETUP.md`](MATCHES_SETUP.md), and [`SEASON_BOOKS_SETUP.md`](SEASON_BOOKS_SETUP.md). Every season has a season book. A book contains one league schedule CSV workflow and reusable Cup/Friendly competition records. League CSV replacement is previewed, archived, and performed atomically in Supabase; it preserves completed results and non-league competitions.

Supabase is the single source of truth for live matches. Google Sheets is not used as a live data source. Existing bundled match data is only a fallback for older public-page rendering until the public renderer is switched to the Supabase data model.

## Known limits

This repository has no package manifest, automated browser tests, or configured CI workflow. GitHub Pages cannot host a server-side contact form or configure custom response security headers. Apply and verify Supabase migrations in the project dashboard; repository SQL files do not execute automatically.
