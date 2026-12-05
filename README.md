# Masters FC website

A responsive static website for Masters FC, built with plain HTML, CSS, and JavaScript. GitHub Pages serves the public site and the admin interface; Supabase provides persistent news, squad, gallery, and fixtures/results content. There is no application build step.

## Run locally

From the repository root, start a local HTTP server:

```bash
python -m http.server 8000
```

Open <http://localhost:8000>. The public site can render its bundled content without Supabase. Live CMS content and admin sign-in require the project URL and publishable key in `supabase-config.js`, plus the Supabase schema and policies described in the setup guides.

## Public site and content

- `index.html` is the public site shell and loads its styles and scripts.
- `app.js` renders the Home, Match Centre, Squad, News, About, Partners, and Contact views.
- `data.js` contains bundled presentation content and fallback news, squad, results, and contact information. Replace provisional or unverified club details with club-confirmed information.
- `fixtures-2026-27.js` provides bundled upcoming fixtures when live match data is unavailable.
- `content-live.js` replaces bundled News and Squad content with published/active Supabase records when those requests succeed, including when a table is intentionally empty. If a request fails, bundled content remains as a temporary fallback.
- `matches-public.js` loads live fixtures/results for Match Centre and updates the home-page Next Match card. `public-pagination.js` handles public News/Gallery pagination and live Gallery content.

Google Sheets fixture syncing has been disconnected. Fixtures and results are managed through the Supabase Matches workspace; do not use the legacy Sheets instructions or files as the current workflow.

## Admin and Supabase setup

The admin page is `admin.html` and is deployed with the `admin-ui` branch. It supports authorized admin sign-in and management of News, Squad, Gallery, and Matches. Setup steps, required SQL migrations, photo uploads, and the trusted admin-role procedure are documented in:

- [`ADMIN_SETUP.md`](ADMIN_SETUP.md)
- [`MATCHES_SETUP.md`](MATCHES_SETUP.md)
- [`supabase/schema.sql`](supabase/schema.sql)
- [`supabase/gallery.sql`](supabase/gallery.sql)
- [`supabase/matches.sql`](supabase/matches.sql)

The browser key in `supabase-config.js` is a public publishable key; database access must remain protected by Row Level Security. Never put a Supabase secret or service-role key in browser code. Admin authorization is based on the trusted `app_metadata.role = 'admin'` claim.

## Contact form and uploads

The Contact form is a front-end demonstration and does not send or store messages; do not enter sensitive information there. Admin gallery uploads are stored in the public `site-gallery` bucket and limited to 5 MB per image. Temporary photo previews in the public site are local to the visitor and are not uploaded.

## Security and accessibility

- Dynamic content is escaped before rendering; image and link addresses are restricted to HTTPS or same-origin relative URLs.
- Supabase Row Level Security policies allow public reads only for published news, active squad entries, published gallery entries, and match data; administrative writes require the admin role.
- The site includes semantic landmarks, keyboard-visible focus, a skip link, accessible navigation, reduced-motion support, and a dialog for news details.
- Configure suitable security headers at the host where available. Never expose a service-role key.

## Verification and capacity

There is no package manifest, build system, or automated test suite in this repository. After changes, manually check public navigation, Match Centre fixtures/results, home Next Match, News, Squad search, Gallery pagination, admin sign-in and edits, and mobile layouts. Check the browser console and Network panel for failed assets and Supabase requests.

The public HTML, CSS, JavaScript, and bundled assets are statically hosted and can benefit from the hosting CDN. Supabase serves live CMS reads and admin writes, so actual peak capacity depends on the Supabase project plan, database limits, image bandwidth, and request volume. No production load test has been run; do not assume a visitor/concurrency limit without a measured test against a defined target.
